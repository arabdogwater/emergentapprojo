import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { useApp } from "../App";
import { 
  Radio, 
  FolderOpen, 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  ArrowLeft, 
  ArrowRight,
  Loader2,
  ExternalLink,
  Terminal,
  Plug
} from "lucide-react";

const SetupWizard = () => {
  const navigate = useNavigate();
  const { connectProject, projectStatus } = useApp();
  
  const [step, setStep] = useState(1);
  const [projectPath, setProjectPath] = useState("");
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectionResult, setConnectionResult] = useState(null);

  const handleConnect = async () => {
    if (!projectPath.trim()) return;
    
    setIsConnecting(true);
    setConnectionResult(null);
    
    const result = await connectProject(projectPath.trim());
    setConnectionResult(result);
    setIsConnecting(false);
    
    if (result.success) {
      setStep(3);
    }
  };

  const renderStep1 = () => (
    <div className="space-y-6 animate-fade-in">
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold">Welcome!</h2>
        <p className="text-muted-foreground">
          Let's connect your Rojo project. This only takes a minute.
        </p>
      </div>

      <Card className="bg-card/50 border-border">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Radio className="w-5 h-5 text-rojo" />
            What is Rojo?
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Rojo is a tool that syncs your game scripts between your computer and Roblox Studio. 
            This app uses Rojo to let you edit scripts in a clean, simple interface.
          </p>
          <div className="bg-secondary/50 rounded-lg p-4 space-y-2">
            <p className="text-sm font-medium">You'll need:</p>
            <ul className="text-sm text-muted-foreground space-y-1">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-success" />
                Rojo installed on your computer
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-success" />
                A Rojo project (with default.project.json)
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-success" />
                The Rojo plugin in Roblox Studio
              </li>
            </ul>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-between">
        <Button
          data-testid="back-to-home-btn"
          variant="ghost"
          onClick={() => navigate("/")}
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
        <Button
          data-testid="continue-step-1-btn"
          onClick={() => setStep(2)}
          className="action-btn-primary"
        >
          Continue
          <ArrowRight className="w-4 h-4 ml-2" />
        </Button>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="space-y-6 animate-fade-in">
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold">Connect Your Project</h2>
        <p className="text-muted-foreground">
          Enter the path to your Rojo project folder
        </p>
      </div>

      <Card className="bg-card/50 border-border">
        <CardContent className="pt-6 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="project-path" className="text-sm font-medium">
              Project Folder Path
            </Label>
            <div className="flex gap-2">
              <Input
                id="project-path"
                data-testid="project-path-input"
                placeholder="/Users/you/MyRobloxGame"
                value={projectPath}
                onChange={(e) => setProjectPath(e.target.value)}
                className="font-mono text-sm"
              />
            </div>
            <p className="text-xs text-muted-foreground">
              This folder should contain a <code className="bg-secondary px-1 rounded">default.project.json</code> file
            </p>
          </div>

          {connectionResult && !connectionResult.success && (
            <div className="flex items-start gap-3 p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
              <XCircle className="w-5 h-5 text-destructive mt-0.5" />
              <div>
                <p className="text-sm font-medium text-destructive">Connection Failed</p>
                <p className="text-sm text-muted-foreground">{connectionResult.error}</p>
              </div>
            </div>
          )}

          <Button
            data-testid="connect-btn"
            onClick={handleConnect}
            disabled={!projectPath.trim() || isConnecting}
            className="w-full action-btn-primary"
          >
            {isConnecting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Connecting...
              </>
            ) : (
              <>
                <FolderOpen className="w-4 h-4 mr-2" />
                Connect Project
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      <Card className="bg-card/50 border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <Terminal className="w-4 h-4" />
            Don't have Rojo yet?
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Follow these steps to set up Rojo:
          </p>
          <ol className="text-sm text-muted-foreground space-y-2 list-decimal list-inside">
            <li>Install Rojo from <a href="https://rojo.space" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline inline-flex items-center gap-1">rojo.space <ExternalLink className="w-3 h-3" /></a></li>
            <li>Create a new project or use an existing one</li>
            <li>Install the Rojo plugin in Roblox Studio</li>
            <li>Come back here and enter your project path</li>
          </ol>
        </CardContent>
      </Card>

      <div className="flex justify-between">
        <Button
          data-testid="back-step-2-btn"
          variant="ghost"
          onClick={() => setStep(1)}
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="space-y-6 animate-fade-in">
      <div className="text-center space-y-2">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-success/10 mb-4">
          <CheckCircle2 className="w-8 h-8 text-success" />
        </div>
        <h2 className="text-2xl font-bold">Project Connected!</h2>
        <p className="text-muted-foreground">
          {connectionResult?.data?.project_name || "Your project"} is ready to edit
        </p>
      </div>

      <Card className="bg-card/50 border-border">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Plug className="w-5 h-5 text-primary" />
            Start Rojo Server
          </CardTitle>
          <CardDescription>
            To sync changes to Roblox Studio, you need to run the Rojo server
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="bg-secondary rounded-lg p-4 font-mono text-sm">
            <p className="text-muted-foreground mb-1"># Open terminal and run:</p>
            <p className="text-foreground">cd {connectionResult?.data?.path || projectPath}</p>
            <p className="text-foreground">rojo serve</p>
          </div>

          <div className={`flex items-center gap-3 p-3 rounded-lg border ${
            projectStatus.rojo_running 
              ? "bg-success/10 border-success/20" 
              : "bg-warning/10 border-warning/20"
          }`}>
            {projectStatus.rojo_running ? (
              <>
                <CheckCircle2 className="w-5 h-5 text-success" />
                <div>
                  <p className="text-sm font-medium text-success">Rojo Server Running</p>
                  <p className="text-xs text-muted-foreground">Changes will sync automatically</p>
                </div>
              </>
            ) : (
              <>
                <AlertCircle className="w-5 h-5 text-warning" />
                <div>
                  <p className="text-sm font-medium text-warning">Rojo Server Not Detected</p>
                  <p className="text-xs text-muted-foreground">Run the command above to start syncing</p>
                </div>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      <Button
        data-testid="go-to-dashboard-btn"
        onClick={() => navigate("/dashboard")}
        className="w-full action-btn-primary"
        size="lg"
      >
        Open Script Manager
        <ArrowRight className="w-4 h-4 ml-2" />
      </Button>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6">
      <div className="max-w-lg w-full">
        {/* Step indicators */}
        <div className="flex items-center justify-center gap-2 mb-8">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`wizard-step-indicator ${
                s === step ? "active" : s < step ? "completed" : "pending"
              }`}
            />
          ))}
        </div>

        {step === 1 && renderStep1()}
        {step === 2 && renderStep2()}
        {step === 3 && renderStep3()}
      </div>
    </div>
  );
};

export default SetupWizard;
