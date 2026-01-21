import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { ScrollArea } from "../components/ui/scroll-area";
import { Separator } from "../components/ui/separator";
import { useApp, api } from "../App";
import { toast } from "sonner";
import { 
  Radio, 
  FileCode,
  FolderOpen,
  FolderClosed,
  Plus,
  Save,
  Trash2,
  Settings,
  ChevronRight,
  ChevronDown,
  CheckCircle2,
  AlertCircle,
  XCircle,
  RotateCw,
  Home,
  Code2,
  Menu,
  X,
  Loader2
} from "lucide-react";

import CreateScriptModal from "../components/CreateScriptModal";
import DeleteConfirmModal from "../components/DeleteConfirmModal";
import CodeEditor from "../components/CodeEditor";
import SettingsPanel from "../components/SettingsPanel";

const Dashboard = () => {
  const navigate = useNavigate();
  const { projectStatus, checkProjectStatus, disconnectProject } = useApp();
  
  const [scripts, setScripts] = useState([]);
  const [isLoadingScripts, setIsLoadingScripts] = useState(true);
  const [selectedScript, setSelectedScript] = useState(null);
  const [scriptContent, setScriptContent] = useState("");
  const [originalContent, setOriginalContent] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [expandedFolders, setExpandedFolders] = useState(new Set());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [activeTab, setActiveTab] = useState("explorer");

  const hasUnsavedChanges = scriptContent !== originalContent;

  const loadScripts = useCallback(async () => {
    try {
      setIsLoadingScripts(true);
      const response = await api.get("/scripts");
      setScripts(response.data.scripts || []);
    } catch (error) {
      toast.error("Couldn't load scripts. Check your project connection.");
    } finally {
      setIsLoadingScripts(false);
    }
  }, []);

  useEffect(() => {
    loadScripts();
  }, [loadScripts]);

  const openScript = async (script) => {
    if (hasUnsavedChanges) {
      const confirmed = window.confirm("You have unsaved changes. Discard them?");
      if (!confirmed) return;
    }

    try {
      const response = await api.get(`/scripts/read?path=${encodeURIComponent(script.path)}`);
      setSelectedScript(script);
      setScriptContent(response.data.content);
      setOriginalContent(response.data.content);
      setActiveTab("editor");
      setMobileMenuOpen(false);
    } catch (error) {
      toast.error(error.response?.data?.detail || "Couldn't open this script.");
    }
  };

  const saveScript = async () => {
    if (!selectedScript || !hasUnsavedChanges) return;

    setIsSaving(true);
    try {
      await api.post(`/scripts/save?path=${encodeURIComponent(selectedScript.path)}`, {
        content: scriptContent
      });
      setOriginalContent(scriptContent);
      toast.success("Saved! Changes will sync to Roblox Studio.");
    } catch (error) {
      toast.error(error.response?.data?.detail || "Couldn't save. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedScript) return;

    try {
      await api.delete(`/scripts/delete?path=${encodeURIComponent(selectedScript.path)}`);
      toast.success("Script deleted. A backup was saved.");
      setSelectedScript(null);
      setScriptContent("");
      setOriginalContent("");
      setShowDeleteModal(false);
      loadScripts();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Couldn't delete this script.");
    }
  };

  const handleCreateScript = async (data) => {
    try {
      const response = await api.post("/scripts/create", data);
      toast.success(response.data.message);
      setShowCreateModal(false);
      loadScripts();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Couldn't create script.");
    }
  };

  const toggleFolder = (path) => {
    setExpandedFolders(prev => {
      const next = new Set(prev);
      if (next.has(path)) {
        next.delete(path);
      } else {
        next.add(path);
      }
      return next;
    });
  };

  const getScriptIcon = (type) => {
    switch (type) {
      case "ServerScript":
        return <FileCode className="w-4 h-4 text-blue-400" />;
      case "LocalScript":
        return <FileCode className="w-4 h-4 text-emerald-400" />;
      case "ModuleScript":
        return <FileCode className="w-4 h-4 text-purple-400" />;
      default:
        return <FileCode className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const renderTreeItem = (item, depth = 0) => {
    const isFolder = item.type === "folder";
    const isExpanded = expandedFolders.has(item.path);
    const isSelected = selectedScript?.path === item.path;

    return (
      <div key={item.path}>
        <button
          data-testid={`tree-item-${item.path}`}
          className={`file-tree-item w-full text-left ${isSelected ? "selected" : ""}`}
          style={{ paddingLeft: `${16 + depth * 16}px` }}
          onClick={() => isFolder ? toggleFolder(item.path) : openScript(item)}
        >
          {isFolder ? (
            <>
              {isExpanded ? (
                <ChevronDown className="w-4 h-4 text-muted-foreground" />
              ) : (
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              )}
              {isExpanded ? (
                <FolderOpen className="w-4 h-4 text-warning" />
              ) : (
                <FolderClosed className="w-4 h-4 text-warning" />
              )}
            </>
          ) : (
            <>
              <span className="w-4" />
              {getScriptIcon(item.type)}
            </>
          )}
          <span className="flex-1 truncate text-sm">{item.name}</span>
          {!isFolder && (
            <span className={`script-badge ${item.type === "ServerScript" ? "server" : item.type === "LocalScript" ? "client" : "module"}`}>
              {item.type === "ServerScript" ? "Server" : item.type === "LocalScript" ? "Client" : "Module"}
            </span>
          )}
        </button>
        
        {isFolder && isExpanded && item.children && (
          <div className="animate-fade-in">
            {item.children.map(child => renderTreeItem(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  const connectionStatusClass = projectStatus.rojo_running 
    ? "connected" 
    : projectStatus.project_connected ? "warning" : "disconnected";
  
  const connectionStatusIcon = projectStatus.rojo_running 
    ? <CheckCircle2 className="w-4 h-4" />
    : projectStatus.project_connected 
      ? <AlertCircle className="w-4 h-4" />
      : <XCircle className="w-4 h-4" />;
  
  const connectionStatusText = projectStatus.rojo_running 
    ? "Syncing" 
    : projectStatus.project_connected ? "Rojo not running" : "Disconnected";

  return (
    <div className="flex flex-col h-screen">
      {/* Header */}
      <header className="app-header px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            data-testid="mobile-menu-btn"
            className="lg:hidden tap-target p-2 hover:bg-accent rounded-lg transition-colors"
            onClick={() => { setShowSettings(false); setMobileMenuOpen(!mobileMenuOpen); }}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <div className="flex items-center gap-2">
            <Radio className="w-5 h-5 text-primary" />
            <span className="font-semibold hidden sm:inline">{projectStatus.project_name}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className={`connection-status ${connectionStatusClass}`}>
            {connectionStatusIcon}
            <span className="hidden sm:inline">{connectionStatusText}</span>
          </div>
          <Button
            data-testid="refresh-btn"
            variant="ghost"
            size="icon"
            onClick={() => { checkProjectStatus(); loadScripts(); }}
            className="tap-target"
          >
            <RotateCw className="w-4 h-4" />
          </Button>
          <Button
            data-testid="settings-btn"
            variant="ghost"
            size="icon"
            onClick={() => setShowSettings(true)}
            className="tap-target"
          >
            <Settings className="w-4 h-4" />
          </Button>
        </div>
      </header>

      {/* Main content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar - Desktop */}
        <aside className="desktop-sidebar">
          <div className="p-4 border-b border-border">
            <Button
              data-testid="new-script-btn"
              onClick={() => setShowCreateModal(true)}
              className="w-full action-btn-primary"
            >
              <Plus className="w-4 h-4 mr-2" />
              New Script
            </Button>
          </div>
          
          <ScrollArea className="flex-1">
            <div className="p-2">
              {isLoadingScripts ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                </div>
              ) : scripts.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-sm">
                  <FolderOpen className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p>No scripts found</p>
                  <p className="text-xs mt-1">Create your first script to get started</p>
                </div>
              ) : (
                <div className="file-tree">
                  {scripts.map(item => renderTreeItem(item))}
                </div>
              )}
            </div>
          </ScrollArea>
        </aside>

        {/* Mobile sidebar overlay */}
        {mobileMenuOpen && (
          <div 
            className="fixed inset-0 bg-black/50 z-40 lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
          />
        )}

        {/* Mobile sidebar */}
        <aside className={`fixed inset-y-0 left-0 w-80 bg-card border-r border-border z-50 transform transition-transform lg:hidden ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}>
          <div className="p-4 border-b border-border flex items-center justify-between">
            <span className="font-semibold">{projectStatus.project_name}</span>
            <button
              data-testid="close-mobile-menu-btn"
              onClick={() => setMobileMenuOpen(false)}
              className="p-2 hover:bg-accent rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="p-4">
            <Button
              data-testid="new-script-mobile-btn"
              onClick={() => { setShowCreateModal(true); setMobileMenuOpen(false); }}
              className="w-full action-btn-primary"
            >
              <Plus className="w-4 h-4 mr-2" />
              New Script
            </Button>
          </div>
          <ScrollArea className="h-[calc(100vh-140px)]">
            <div className="p-2">
              {scripts.map(item => renderTreeItem(item))}
            </div>
          </ScrollArea>
        </aside>

        {/* Editor area */}
        <main className="flex-1 flex flex-col overflow-hidden">
          {selectedScript ? (
            <>
              {/* Editor header */}
              <div className="editor-header">
                <div className="flex items-center gap-3">
                  {getScriptIcon(selectedScript.type)}
                  <span className="font-medium">{selectedScript.name}</span>
                  {hasUnsavedChanges && (
                    <span className="text-xs text-warning">• Unsaved</span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    data-testid="save-script-btn"
                    onClick={saveScript}
                    disabled={!hasUnsavedChanges || isSaving}
                    className="action-btn-primary"
                    size="sm"
                  >
                    {isSaving ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4 mr-2" />
                    )}
                    Save
                  </Button>
                  <Button
                    data-testid="delete-script-btn"
                    variant="ghost"
                    size="icon"
                    onClick={() => setShowDeleteModal(true)}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              {/* Editor */}
              <div className="flex-1 overflow-hidden">
                <CodeEditor
                  value={scriptContent}
                  onChange={setScriptContent}
                  language="lua"
                />
              </div>
            </>
          ) : (
            <div className="empty-state flex-1">
              <Code2 className="empty-state-icon" />
              <h3 className="text-lg font-medium mb-2">No script selected</h3>
              <p className="text-sm mb-4">Choose a script from the sidebar to start editing</p>
              <Button
                data-testid="create-first-script-btn"
                onClick={() => setShowCreateModal(true)}
                variant="outline"
              >
                <Plus className="w-4 h-4 mr-2" />
                Create New Script
              </Button>
            </div>
          )}
        </main>
      </div>

      {/* Mobile bottom nav */}
      <nav className="mobile-nav lg:hidden">
        <button
          data-testid="nav-explorer-btn"
          className={`mobile-nav-item ${activeTab === "explorer" ? "active" : ""}`}
          onClick={() => setMobileMenuOpen(true)}
        >
          <FolderOpen className="w-5 h-5" />
          <span className="text-xs">Explorer</span>
        </button>
        <button
          data-testid="nav-editor-btn"
          className={`mobile-nav-item ${activeTab === "editor" ? "active" : ""}`}
          onClick={() => setActiveTab("editor")}
          disabled={!selectedScript}
        >
          <Code2 className="w-5 h-5" />
          <span className="text-xs">Editor</span>
        </button>
        <button
          data-testid="nav-new-btn"
          className="mobile-nav-item"
          onClick={() => setShowCreateModal(true)}
        >
          <Plus className="w-5 h-5" />
          <span className="text-xs">New</span>
        </button>
        <button
          data-testid="nav-settings-btn"
          className={`mobile-nav-item ${showSettings ? "active" : ""}`}
          onClick={() => setShowSettings(true)}
        >
          <Settings className="w-5 h-5" />
          <span className="text-xs">Settings</span>
        </button>
      </nav>

      {/* Modals */}
      <CreateScriptModal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSubmit={handleCreateScript}
      />

      <DeleteConfirmModal
        open={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleDelete}
        scriptName={selectedScript?.name}
      />

      <SettingsPanel
        open={showSettings}
        onClose={() => setShowSettings(false)}
        onDisconnect={() => {
          disconnectProject();
          navigate("/");
        }}
      />
    </div>
  );
};

export default Dashboard;
