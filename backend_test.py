#!/usr/bin/env python3
"""
Backend API Testing for Rojo Script Manager
Tests all API endpoints for functionality and error handling
"""

import requests
import json
import sys
import tempfile
import os
from pathlib import Path
from datetime import datetime

class RojoAPITester:
    def __init__(self, base_url="https://luaflow.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.test_project_path = None
        
    def log(self, message):
        print(f"[{datetime.now().strftime('%H:%M:%S')}] {message}")
        
    def run_test(self, name, method, endpoint, expected_status, data=None, params=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        self.tests_run += 1
        self.log(f"🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, params=params, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, params=params, timeout=10)
            else:
                raise ValueError(f"Unsupported method: {method}")

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                self.log(f"✅ {name} - Status: {response.status_code}")
                try:
                    return True, response.json()
                except:
                    return True, response.text
            else:
                self.log(f"❌ {name} - Expected {expected_status}, got {response.status_code}")
                try:
                    error_detail = response.json()
                    self.log(f"   Error: {error_detail}")
                except:
                    self.log(f"   Response: {response.text}")
                return False, {}

        except requests.exceptions.RequestException as e:
            self.log(f"❌ {name} - Network Error: {str(e)}")
            return False, {}
        except Exception as e:
            self.log(f"❌ {name} - Error: {str(e)}")
            return False, {}

    def setup_test_project(self):
        """Create a temporary Rojo project for testing"""
        try:
            # Create temporary directory
            temp_dir = tempfile.mkdtemp(prefix="rojo_test_")
            self.test_project_path = temp_dir
            
            # Create project structure
            project_json = {
                "name": "TestProject",
                "tree": {
                    "$className": "DataModel",
                    "ServerScriptService": {
                        "$className": "ServerScriptService"
                    },
                    "ReplicatedStorage": {
                        "$className": "ReplicatedStorage"
                    }
                }
            }
            
            # Write project file
            with open(os.path.join(temp_dir, 'default.project.json'), 'w') as f:
                json.dump(project_json, f, indent=2)
            
            # Create src directory with sample script
            src_dir = os.path.join(temp_dir, 'src')
            os.makedirs(src_dir, exist_ok=True)
            
            # Create a sample script
            with open(os.path.join(src_dir, 'TestScript.server.lua'), 'w') as f:
                f.write('-- Test Server Script\nprint("Hello from test script!")\n')
            
            self.log(f"📁 Created test project at: {temp_dir}")
            return temp_dir
            
        except Exception as e:
            self.log(f"❌ Failed to create test project: {e}")
            return None

    def cleanup_test_project(self):
        """Clean up temporary test project"""
        if self.test_project_path and os.path.exists(self.test_project_path):
            try:
                import shutil
                shutil.rmtree(self.test_project_path)
                self.log(f"🧹 Cleaned up test project")
            except Exception as e:
                self.log(f"⚠️  Failed to cleanup: {e}")

    def test_root_endpoint(self):
        """Test API root endpoint"""
        return self.run_test("API Root", "GET", "", 200)

    def test_project_status_no_project(self):
        """Test project status when no project is connected"""
        return self.run_test("Project Status (No Project)", "GET", "project/status", 200)

    def test_project_connection(self):
        """Test project connection with valid path"""
        if not self.test_project_path:
            self.log("❌ No test project available")
            return False, {}
            
        return self.run_test(
            "Connect Project", 
            "POST", 
            "project/set", 
            200,
            data={"path": self.test_project_path}
        )

    def test_project_connection_invalid_path(self):
        """Test project connection with invalid path"""
        return self.run_test(
            "Connect Invalid Path", 
            "POST", 
            "project/set", 
            404,
            data={"path": "/nonexistent/path"}
        )

    def test_project_connection_no_project_file(self):
        """Test project connection with folder that has no project.json"""
        temp_dir = tempfile.mkdtemp(prefix="no_project_")
        try:
            success, response = self.run_test(
                "Connect No Project File", 
                "POST", 
                "project/set", 
                400,
                data={"path": temp_dir}
            )
            return success, response
        finally:
            try:
                import shutil
                shutil.rmtree(temp_dir)
            except:
                pass

    def test_project_current(self):
        """Test getting current project info"""
        return self.run_test("Get Current Project", "GET", "project/current", 200)

    def test_project_status_with_project(self):
        """Test project status when project is connected"""
        return self.run_test("Project Status (With Project)", "GET", "project/status", 200)

    def test_scripts_list(self):
        """Test listing scripts in project"""
        return self.run_test("List Scripts", "GET", "scripts", 200)

    def test_scripts_list_no_project(self):
        """Test listing scripts when no project connected"""
        # First disconnect
        self.run_test("Disconnect Project", "POST", "project/disconnect", 200)
        return self.run_test("List Scripts (No Project)", "GET", "scripts", 400)

    def test_script_read(self):
        """Test reading a script file"""
        # Reconnect project first
        self.test_project_connection()
        return self.run_test(
            "Read Script", 
            "GET", 
            "scripts/read", 
            200,
            params={"path": "TestScript.server.lua"}
        )

    def test_script_read_nonexistent(self):
        """Test reading non-existent script"""
        return self.run_test(
            "Read Non-existent Script", 
            "GET", 
            "scripts/read", 
            404,
            params={"path": "NonExistent.lua"}
        )

    def test_script_save(self):
        """Test saving script content"""
        new_content = "-- Updated test script\nprint('Updated content!')\n"
        return self.run_test(
            "Save Script", 
            "POST", 
            "scripts/save", 
            200,
            data={"content": new_content},
            params={"path": "TestScript.server.lua"}
        )

    def test_script_create(self):
        """Test creating a new script"""
        return self.run_test(
            "Create Script", 
            "POST", 
            "scripts/create", 
            200,
            data={
                "name": "NewTestScript",
                "script_type": "ModuleScript",
                "location": "ReplicatedStorage",
                "content": "-- New module script\nlocal Module = {}\nreturn Module"
            }
        )

    def test_script_create_duplicate(self):
        """Test creating script with duplicate name"""
        return self.run_test(
            "Create Duplicate Script", 
            "POST", 
            "scripts/create", 
            400,
            data={
                "name": "NewTestScript",  # Same name as previous test
                "script_type": "ModuleScript", 
                "location": "ReplicatedStorage"
            }
        )

    def test_script_delete(self):
        """Test deleting a script"""
        return self.run_test(
            "Delete Script", 
            "DELETE", 
            "scripts/delete", 
            200,
            params={"path": "ReplicatedStorage/NewTestScript.lua"}
        )

    def test_script_delete_nonexistent(self):
        """Test deleting non-existent script"""
        return self.run_test(
            "Delete Non-existent Script", 
            "DELETE", 
            "scripts/delete", 
            404,
            params={"path": "NonExistent.lua"}
        )

    def test_folder_create(self):
        """Test creating a folder"""
        return self.run_test(
            "Create Folder", 
            "POST", 
            "folder/create", 
            200,
            params={"name": "TestFolder", "parent": ""}
        )

    def run_all_tests(self):
        """Run all API tests"""
        self.log("🚀 Starting Rojo Script Manager API Tests")
        self.log(f"🌐 Testing against: {self.base_url}")
        
        # Setup
        self.log("\n📋 Setting up test environment...")
        test_project = self.setup_test_project()
        if not test_project:
            self.log("❌ Failed to setup test project, aborting")
            return False
        
        try:
            # Basic API tests
            self.log("\n🔧 Testing basic API functionality...")
            self.test_root_endpoint()
            self.test_project_status_no_project()
            
            # Project connection tests
            self.log("\n📁 Testing project connection...")
            self.test_project_connection_invalid_path()
            self.test_project_connection_no_project_file()
            self.test_project_connection()
            self.test_project_current()
            self.test_project_status_with_project()
            
            # Script management tests
            self.log("\n📝 Testing script management...")
            self.test_scripts_list()
            self.test_script_read()
            self.test_script_read_nonexistent()
            self.test_script_save()
            self.test_script_create()
            self.test_script_create_duplicate()
            
            # Folder tests
            self.log("\n📂 Testing folder operations...")
            self.test_folder_create()
            
            # Cleanup tests
            self.log("\n🧹 Testing cleanup operations...")
            self.test_script_delete()
            self.test_script_delete_nonexistent()
            self.test_scripts_list_no_project()
            
        finally:
            self.cleanup_test_project()
        
        # Results
        self.log(f"\n📊 Test Results:")
        self.log(f"   Tests Run: {self.tests_run}")
        self.log(f"   Tests Passed: {self.tests_passed}")
        self.log(f"   Tests Failed: {self.tests_run - self.tests_passed}")
        self.log(f"   Success Rate: {(self.tests_passed/self.tests_run*100):.1f}%")
        
        return self.tests_passed == self.tests_run

def main():
    """Main test runner"""
    tester = RojoAPITester()
    success = tester.run_all_tests()
    
    if success:
        print("\n🎉 All tests passed!")
        return 0
    else:
        print(f"\n💥 {tester.tests_run - tester.tests_passed} tests failed!")
        return 1

if __name__ == "__main__":
    sys.exit(main())