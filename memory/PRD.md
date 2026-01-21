# Rojo Script Manager - Product Requirements Document

## Original Problem Statement
Build a consumer-friendly localhost web application that integrates with Rojo to create, edit, and manage all Roblox game scripts in real time. The app should guide users step-by-step to connect an existing Rojo project, detect and validate a running Rojo server, allow full CRUD operations on Roblox scripts, and sync changes instantly to Roblox Studio via Rojo.

## User Personas
1. **Non-technical Roblox Creator** - Wants to edit game scripts without deep developer knowledge
2. **Intermediate Developer** - Familiar with Roblox Studio but prefers a cleaner editing experience
3. **Mobile User** - Needs to make quick script edits from phone/tablet

## Core Requirements (Static)
- Step-by-step onboarding wizard for Rojo project connection
- Real-time Rojo server status detection
- Script Explorer with tree view mirroring Roblox services
- Clean Lua code editor with syntax highlighting
- Create/Edit/Delete/Rename scripts
- Auto-save backups before destructive operations
- Mobile-first responsive design
- Zero technical jargon for non-developers

## Architecture
- **Backend**: FastAPI (Python) with filesystem access for Lua file operations
- **Frontend**: React with Tailwind CSS and Shadcn UI components
- **Storage**: MongoDB for settings persistence
- **Sync Engine**: Rojo (external tool, not reimplemented)

## What's Been Implemented (January 2025)

### Backend (server.py)
- `/api/project/set` - Connect to Rojo project folder
- `/api/project/current` - Get current project info
- `/api/project/status` - Real-time Rojo + project status
- `/api/project/disconnect` - Disconnect from project
- `/api/scripts` - List all Lua scripts in project
- `/api/scripts/read` - Read script content
- `/api/scripts/save` - Save script with auto-backup
- `/api/scripts/create` - Create new script (Server/Local/Module)
- `/api/scripts/delete` - Delete script with backup
- `/api/scripts/rename` - Rename/move script
- `/api/folder/create` - Create new folder

### Frontend
- **WelcomePage** - Landing page with feature highlights
- **SetupWizard** - 3-step onboarding (Welcome → Connect → Success)
- **Dashboard** - Main workspace with explorer + editor
- **CreateScriptModal** - Create scripts with type/location selection
- **DeleteConfirmModal** - Safe deletion with backup notice
- **CodeEditor** - Lua editor with line numbers
- **SettingsPanel** - Project info and disconnect option

### Design System (Neon Workbench)
- Dark theme with Zinc 950 background
- Primary Blue (#3b82f6) for actions
- Rojo Red (#f43f5e) for status
- Manrope font for UI, JetBrains Mono for code
- Mobile-first with bottom navigation

## Prioritized Backlog

### P0 - Critical (Done)
- [x] Onboarding wizard
- [x] Project connection
- [x] Script explorer tree view
- [x] Code editor with syntax highlighting
- [x] Create/Edit/Delete scripts
- [x] Auto-backup system
- [x] Rojo status detection

### P1 - High Priority
- [ ] Monaco Editor integration (VS Code-like experience)
- [ ] Search across all scripts
- [ ] Keyboard shortcuts (Ctrl+S save, etc.)
- [ ] Script templates library

### P2 - Medium Priority
- [ ] Bulk operations (multi-select delete/move)
- [ ] Git integration
- [ ] Rename refactoring
- [ ] Light theme option
- [ ] Undo/Redo functionality

### P3 - Nice to Have
- [ ] Syntax error detection
- [ ] Code snippets
- [ ] Script history/versioning
- [ ] Collaborative editing

## Next Tasks
1. Integrate Monaco Editor for better code editing experience
2. Add keyboard shortcuts for common operations
3. Implement search functionality across scripts
4. Add script templates for common patterns

## Technical Constraints
- Localhost only (no cloud services)
- Works entirely offline
- Does not modify live runtime state
- Does not bypass Roblox Studio
- All syncing via Rojo file updates
