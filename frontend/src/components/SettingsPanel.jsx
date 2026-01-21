import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "./ui/sheet";
import { Button } from "./ui/button";
import { Separator } from "./ui/separator";
import { useApp } from "../App";
import { 
  Settings, 
  FolderOpen, 
  Radio, 
  LogOut, 
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Info
} from "lucide-react";

const SettingsPanel = ({ open, onClose, onDisconnect }) => {
  const { projectStatus } = useApp();

  const getStatusIcon = () => {
    if (projectStatus.rojo_running) {
      return <CheckCircle2 className="w-5 h-5 text-success" />;
    } else if (projectStatus.project_connected) {
      return <AlertCircle className="w-5 h-5 text-warning" />;
    }
    return <XCircle className="w-5 h-5 text-destructive" />;
  };

  const getStatusText = () => {
    if (projectStatus.rojo_running) {
      return "Connected & Syncing";
    } else if (projectStatus.project_connected) {
      return "Rojo server not running";
    }
    return "Disconnected";
  };

  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Settings
          </SheetTitle>
          <SheetDescription>
            Manage your project connection and preferences
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-6">
          {/* Connection Status */}
          <div className="space-y-3">
            <h3 className="text-sm font-medium text-muted-foreground">Connection Status</h3>
            <div className="p-4 rounded-lg border border-border bg-card/50">
              <div className="flex items-center gap-3 mb-3">
                {getStatusIcon()}
                <div>
                  <p className="font-medium">{getStatusText()}</p>
                  <p className="text-sm text-muted-foreground">{projectStatus.status_message}</p>
                </div>
              </div>
              
              {!projectStatus.rojo_running && projectStatus.project_connected && (
                <div className="mt-3 p-3 bg-secondary/50 rounded-lg">
                  <p className="text-sm text-muted-foreground mb-2">
                    Start the Rojo server to sync changes:
                  </p>
                  <code className="text-xs font-mono bg-background px-2 py-1 rounded block">
                    rojo serve
                  </code>
                </div>
              )}
            </div>
          </div>

          <Separator />

          {/* Project Info */}
          <div className="space-y-3">
            <h3 className="text-sm font-medium text-muted-foreground">Project</h3>
            <div className="space-y-2">
              <div className="flex items-center gap-3 p-3 rounded-lg border border-border">
                <Radio className="w-5 h-5 text-primary" />
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{projectStatus.project_name || "No project"}</p>
                  <p className="text-xs text-muted-foreground truncate font-mono">
                    {projectStatus.project_path || "Not connected"}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <Separator />

          {/* Helpful Links */}
          <div className="space-y-3">
            <h3 className="text-sm font-medium text-muted-foreground">Resources</h3>
            <div className="space-y-2">
              <a
                href="https://rojo.space/docs"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-3 rounded-lg border border-border hover:border-primary/50 transition-colors"
              >
                <ExternalLink className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm">Rojo Documentation</span>
              </a>
              <a
                href="https://create.roblox.com/docs"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 p-3 rounded-lg border border-border hover:border-primary/50 transition-colors"
              >
                <ExternalLink className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm">Roblox Creator Hub</span>
              </a>
            </div>
          </div>

          <Separator />

          {/* About */}
          <div className="space-y-3">
            <h3 className="text-sm font-medium text-muted-foreground">About</h3>
            <div className="p-3 rounded-lg border border-border bg-card/50">
              <div className="flex items-start gap-3">
                <Info className="w-4 h-4 text-muted-foreground mt-0.5" />
                <div className="text-sm text-muted-foreground">
                  <p>Rojo Script Manager v1.0</p>
                  <p className="mt-1">
                    A simple tool to edit Roblox game scripts through Rojo. 
                    Everything runs locally on your computer.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <Separator />

          {/* Disconnect */}
          <div className="space-y-3">
            <Button
              data-testid="disconnect-btn"
              variant="outline"
              className="w-full text-destructive hover:text-destructive hover:bg-destructive/10"
              onClick={onDisconnect}
            >
              <LogOut className="w-4 h-4 mr-2" />
              Disconnect Project
            </Button>
            <p className="text-xs text-muted-foreground text-center">
              This won't delete any files. You can reconnect anytime.
            </p>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default SettingsPanel;
