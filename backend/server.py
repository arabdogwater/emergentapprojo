from fastapi import FastAPI, APIRouter, HTTPException
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import json
import subprocess
import socket
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone
import shutil

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Store current project path in memory (can be persisted in DB)
current_project: Dict[str, Any] = {"path": None, "name": None}

# Models
class ProjectPath(BaseModel):
    path: str

class ScriptCreate(BaseModel):
    name: str
    script_type: str  # "ServerScript", "LocalScript", "ModuleScript"
    location: str  # Service path like "ServerScriptService", "StarterPlayer/StarterPlayerScripts"
    content: Optional[str] = ""

class ScriptUpdate(BaseModel):
    content: str

class ScriptRename(BaseModel):
    old_path: str
    new_path: str

class ScriptNode(BaseModel):
    name: str
    path: str
    type: str  # "folder", "ServerScript", "LocalScript", "ModuleScript"
    children: Optional[List['ScriptNode']] = None

# Utility functions
def get_script_type_from_extension(filename: str) -> str:
    """Determine script type from filename conventions"""
    if filename.endswith('.server.lua') or filename.endswith('.server.luau'):
        return "ServerScript"
    elif filename.endswith('.client.lua') or filename.endswith('.client.luau'):
        return "LocalScript"
    elif filename.endswith('.lua') or filename.endswith('.luau'):
        return "ModuleScript"
    return "unknown"

def get_extension_for_type(script_type: str) -> str:
    """Get appropriate file extension for script type"""
    if script_type == "ServerScript":
        return ".server.lua"
    elif script_type == "LocalScript":
        return ".client.lua"
    else:
        return ".lua"

def scan_directory(dir_path: Path, base_path: Path) -> List[Dict]:
    """Recursively scan directory for Lua files"""
    items = []
    
    if not dir_path.exists():
        return items
    
    for item in sorted(dir_path.iterdir()):
        relative_path = str(item.relative_to(base_path))
        
        if item.is_dir():
            # Skip hidden directories
            if item.name.startswith('.'):
                continue
            
            children = scan_directory(item, base_path)
            items.append({
                "name": item.name,
                "path": relative_path,
                "type": "folder",
                "children": children
            })
        elif item.suffix in ['.lua', '.luau']:
            script_type = get_script_type_from_extension(item.name)
            # Clean up display name
            display_name = item.name
            for ext in ['.server.lua', '.client.lua', '.server.luau', '.client.luau', '.lua', '.luau']:
                if display_name.endswith(ext):
                    display_name = display_name[:-len(ext)]
                    break
            
            items.append({
                "name": display_name,
                "path": relative_path,
                "type": script_type,
                "children": None
            })
    
    return items

def check_rojo_server(port: int = 34872) -> bool:
    """Check if Rojo server is running on default port"""
    try:
        sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        sock.settimeout(1)
        result = sock.connect_ex(('127.0.0.1', port))
        sock.close()
        return result == 0
    except Exception:
        return False

def parse_project_json(project_path: Path) -> Dict:
    """Parse default.project.json to get project structure"""
    try:
        with open(project_path / 'default.project.json', 'r') as f:
            return json.load(f)
    except Exception as e:
        logger.error(f"Failed to parse project.json: {e}")
        return {}

# API Endpoints

@api_router.get("/")
async def root():
    return {"message": "Rojo Script Manager API", "version": "1.0.0"}

@api_router.post("/project/set")
async def set_project(project: ProjectPath):
    """Set the current Rojo project path"""
    global current_project
    
    path = Path(project.path).expanduser().resolve()
    
    if not path.exists():
        raise HTTPException(status_code=404, detail="The folder you selected doesn't exist. Please check the path and try again.")
    
    if not path.is_dir():
        raise HTTPException(status_code=400, detail="This path points to a file, not a folder. Please select the folder containing your Rojo project.")
    
    project_file = path / 'default.project.json'
    if not project_file.exists():
        raise HTTPException(status_code=400, detail="No Rojo project found in this folder. Make sure there's a 'default.project.json' file in your project folder.")
    
    try:
        project_data = parse_project_json(path)
        project_name = project_data.get('name', path.name)
        
        current_project = {
            "path": str(path),
            "name": project_name
        }
        
        # Save to database for persistence
        await db.settings.update_one(
            {"key": "current_project"},
            {"$set": {"value": current_project, "updated_at": datetime.now(timezone.utc).isoformat()}},
            upsert=True
        )
        
        return {
            "success": True,
            "project_name": project_name,
            "path": str(path)
        }
    except json.JSONDecodeError:
        raise HTTPException(status_code=400, detail="The project file seems corrupted. Try opening it in a text editor to check for errors.")

@api_router.get("/project/current")
async def get_current_project():
    """Get the current project info"""
    global current_project
    
    # Try to load from database if not in memory
    if not current_project.get("path"):
        saved = await db.settings.find_one({"key": "current_project"}, {"_id": 0})
        if saved and saved.get("value"):
            current_project = saved["value"]
    
    if not current_project.get("path"):
        return {"connected": False, "message": "No project connected yet"}
    
    # Verify project still exists
    path = Path(current_project["path"])
    if not path.exists() or not (path / 'default.project.json').exists():
        current_project = {"path": None, "name": None}
        return {"connected": False, "message": "Previously connected project is no longer available"}
    
    return {
        "connected": True,
        "project_name": current_project.get("name"),
        "path": current_project.get("path")
    }

@api_router.get("/project/status")
async def get_project_status():
    """Get comprehensive project and Rojo status"""
    global current_project
    
    # Load from DB if needed
    if not current_project.get("path"):
        saved = await db.settings.find_one({"key": "current_project"}, {"_id": 0})
        if saved and saved.get("value"):
            current_project = saved["value"]
    
    status = {
        "project_connected": False,
        "rojo_running": False,
        "project_name": None,
        "project_path": None,
        "status_message": "No project connected"
    }
    
    if current_project.get("path"):
        path = Path(current_project["path"])
        if path.exists() and (path / 'default.project.json').exists():
            status["project_connected"] = True
            status["project_name"] = current_project.get("name")
            status["project_path"] = current_project.get("path")
            
            # Check Rojo server
            rojo_running = check_rojo_server()
            status["rojo_running"] = rojo_running
            
            if rojo_running:
                status["status_message"] = "Connected and syncing"
            else:
                status["status_message"] = "Project found, but Rojo server is not running"
        else:
            status["status_message"] = "Project folder moved or deleted"
    
    return status

@api_router.post("/project/disconnect")
async def disconnect_project():
    """Disconnect from current project"""
    global current_project
    current_project = {"path": None, "name": None}
    await db.settings.delete_one({"key": "current_project"})
    return {"success": True}

@api_router.get("/scripts")
async def list_scripts():
    """List all scripts in the current project"""
    global current_project
    
    if not current_project.get("path"):
        raise HTTPException(status_code=400, detail="Please connect a project first")
    
    project_path = Path(current_project["path"])
    
    if not project_path.exists():
        raise HTTPException(status_code=404, detail="Project folder not found. It may have been moved or deleted.")
    
    # Parse project.json to find source directories
    project_data = parse_project_json(project_path)
    
    # Common Rojo project structure - look for src folder
    src_path = project_path / 'src'
    if not src_path.exists():
        # Try to find from project.json tree
        tree = project_data.get('tree', {})
        # Default to project root if no src
        src_path = project_path
    
    scripts = scan_directory(src_path, src_path)
    
    return {
        "project_name": current_project.get("name"),
        "scripts": scripts,
        "base_path": str(src_path)
    }

@api_router.get("/scripts/read")
async def read_script(path: str):
    """Read a script file's content"""
    global current_project
    
    if not current_project.get("path"):
        raise HTTPException(status_code=400, detail="Please connect a project first")
    
    project_path = Path(current_project["path"])
    src_path = project_path / 'src'
    if not src_path.exists():
        src_path = project_path
    
    file_path = src_path / path
    
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="This script was moved or deleted outside the app.")
    
    if not file_path.is_file():
        raise HTTPException(status_code=400, detail="This is a folder, not a script file.")
    
    try:
        content = file_path.read_text(encoding='utf-8')
        return {
            "path": path,
            "content": content,
            "name": file_path.stem,
            "type": get_script_type_from_extension(file_path.name)
        }
    except Exception as e:
        logger.error(f"Failed to read script: {e}")
        raise HTTPException(status_code=500, detail="Couldn't read this file. It might be locked by another program.")

@api_router.post("/scripts/save")
async def save_script(path: str, update: ScriptUpdate):
    """Save changes to a script file"""
    global current_project
    
    if not current_project.get("path"):
        raise HTTPException(status_code=400, detail="Please connect a project first")
    
    project_path = Path(current_project["path"])
    src_path = project_path / 'src'
    if not src_path.exists():
        src_path = project_path
    
    file_path = src_path / path
    
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="This script no longer exists. It may have been deleted.")
    
    try:
        # Create backup before saving
        backup_dir = project_path / '.rojo-manager-backups'
        backup_dir.mkdir(exist_ok=True)
        backup_name = f"{file_path.stem}_{datetime.now().strftime('%Y%m%d_%H%M%S')}{file_path.suffix}"
        shutil.copy2(file_path, backup_dir / backup_name)
        
        # Save the file
        file_path.write_text(update.content, encoding='utf-8')
        
        return {
            "success": True,
            "message": "Script saved! Changes will sync to Roblox Studio automatically.",
            "path": path
        }
    except PermissionError:
        raise HTTPException(status_code=403, detail="Can't save this file. Check if it's open in another program.")
    except Exception as e:
        logger.error(f"Failed to save script: {e}")
        raise HTTPException(status_code=500, detail="Something went wrong while saving. Your changes weren't lost - try again.")

@api_router.post("/scripts/create")
async def create_script(script: ScriptCreate):
    """Create a new script file"""
    global current_project
    
    if not current_project.get("path"):
        raise HTTPException(status_code=400, detail="Please connect a project first")
    
    project_path = Path(current_project["path"])
    src_path = project_path / 'src'
    if not src_path.exists():
        src_path.mkdir(parents=True)
    
    # Build the file path
    location_path = src_path / script.location
    location_path.mkdir(parents=True, exist_ok=True)
    
    # Get appropriate extension
    extension = get_extension_for_type(script.script_type)
    filename = f"{script.name}{extension}"
    file_path = location_path / filename
    
    if file_path.exists():
        raise HTTPException(status_code=400, detail=f"A script named '{script.name}' already exists in this location.")
    
    try:
        # Default content based on type
        default_content = script.content or get_default_content(script.script_type, script.name)
        file_path.write_text(default_content, encoding='utf-8')
        
        relative_path = str(file_path.relative_to(src_path))
        
        return {
            "success": True,
            "message": f"Created '{script.name}' successfully!",
            "path": relative_path,
            "type": script.script_type
        }
    except Exception as e:
        logger.error(f"Failed to create script: {e}")
        raise HTTPException(status_code=500, detail="Couldn't create the script. Please try again.")

def get_default_content(script_type: str, name: str) -> str:
    """Generate default content for new scripts"""
    if script_type == "ServerScript":
        return f"""-- {name} (Server Script)
-- This script runs on the Roblox server

local Players = game:GetService("Players")

-- Your code here

"""
    elif script_type == "LocalScript":
        return f"""-- {name} (Local Script)
-- This script runs on the player's device

local Players = game:GetService("Players")
local player = Players.LocalPlayer

-- Your code here

"""
    else:
        return f"""-- {name} (Module Script)
-- This module can be required by other scripts

local {name} = {{}}

function {name}.new()
    -- Create new instance
end

return {name}
"""

@api_router.delete("/scripts/delete")
async def delete_script(path: str):
    """Delete a script file"""
    global current_project
    
    if not current_project.get("path"):
        raise HTTPException(status_code=400, detail="Please connect a project first")
    
    project_path = Path(current_project["path"])
    src_path = project_path / 'src'
    if not src_path.exists():
        src_path = project_path
    
    file_path = src_path / path
    
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="This script doesn't exist anymore.")
    
    try:
        # Create backup before deleting
        backup_dir = project_path / '.rojo-manager-backups' / 'deleted'
        backup_dir.mkdir(parents=True, exist_ok=True)
        backup_name = f"{file_path.stem}_{datetime.now().strftime('%Y%m%d_%H%M%S')}{file_path.suffix}"
        shutil.copy2(file_path, backup_dir / backup_name)
        
        # Delete the file
        if file_path.is_file():
            file_path.unlink()
        else:
            shutil.rmtree(file_path)
        
        return {
            "success": True,
            "message": "Script deleted. A backup was saved just in case.",
            "path": path
        }
    except Exception as e:
        logger.error(f"Failed to delete script: {e}")
        raise HTTPException(status_code=500, detail="Couldn't delete this script. It might be in use.")

@api_router.post("/scripts/rename")
async def rename_script(data: ScriptRename):
    """Rename or move a script file"""
    global current_project
    
    if not current_project.get("path"):
        raise HTTPException(status_code=400, detail="Please connect a project first")
    
    project_path = Path(current_project["path"])
    src_path = project_path / 'src'
    if not src_path.exists():
        src_path = project_path
    
    old_path = src_path / data.old_path
    new_path = src_path / data.new_path
    
    if not old_path.exists():
        raise HTTPException(status_code=404, detail="The original script no longer exists.")
    
    if new_path.exists():
        raise HTTPException(status_code=400, detail="A file with this name already exists.")
    
    try:
        # Ensure parent directory exists
        new_path.parent.mkdir(parents=True, exist_ok=True)
        
        old_path.rename(new_path)
        
        return {
            "success": True,
            "message": "Script renamed successfully!",
            "old_path": data.old_path,
            "new_path": data.new_path
        }
    except Exception as e:
        logger.error(f"Failed to rename script: {e}")
        raise HTTPException(status_code=500, detail="Couldn't rename this script. Please try again.")

@api_router.post("/folder/create")
async def create_folder(name: str, parent: str = ""):
    """Create a new folder"""
    global current_project
    
    if not current_project.get("path"):
        raise HTTPException(status_code=400, detail="Please connect a project first")
    
    project_path = Path(current_project["path"])
    src_path = project_path / 'src'
    if not src_path.exists():
        src_path.mkdir(parents=True)
    
    folder_path = src_path / parent / name if parent else src_path / name
    
    if folder_path.exists():
        raise HTTPException(status_code=400, detail="A folder with this name already exists.")
    
    try:
        folder_path.mkdir(parents=True)
        return {
            "success": True,
            "message": f"Created folder '{name}'",
            "path": str(folder_path.relative_to(src_path))
        }
    except Exception as e:
        logger.error(f"Failed to create folder: {e}")
        raise HTTPException(status_code=500, detail="Couldn't create the folder.")

# Include the router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
