import { useNavigate } from "react-router-dom";
import { Button } from "../components/ui/button";
import { Card, CardContent } from "../components/ui/card";
import { Radio, FileCode, Zap, Shield } from "lucide-react";

const WelcomePage = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6">
      <div className="max-w-2xl w-full space-y-12 animate-fade-in">
        {/* Logo & Title */}
        <div className="text-center space-y-4">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-primary/20 to-rojo/20 border border-primary/30 mb-4">
            <Radio className="w-10 h-10 text-primary" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
            Rojo Script Manager
          </h1>
          <p className="text-lg text-muted-foreground max-w-md mx-auto">
            Edit your Roblox game scripts with ease. Changes sync instantly to Roblox Studio.
          </p>
        </div>

        {/* Features */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="bg-card/50 border-border card-hover">
            <CardContent className="p-6 text-center">
              <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center mx-auto mb-4">
                <FileCode className="w-6 h-6 text-blue-400" />
              </div>
              <h3 className="font-semibold mb-2">Easy Editing</h3>
              <p className="text-sm text-muted-foreground">
                Clean code editor with Lua syntax highlighting
              </p>
            </CardContent>
          </Card>

          <Card className="bg-card/50 border-border card-hover">
            <CardContent className="p-6 text-center">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center mx-auto mb-4">
                <Zap className="w-6 h-6 text-emerald-400" />
              </div>
              <h3 className="font-semibold mb-2">Real-time Sync</h3>
              <p className="text-sm text-muted-foreground">
                Changes appear in Roblox Studio instantly via Rojo
              </p>
            </CardContent>
          </Card>

          <Card className="bg-card/50 border-border card-hover">
            <CardContent className="p-6 text-center">
              <div className="w-12 h-12 rounded-xl bg-purple-500/10 flex items-center justify-center mx-auto mb-4">
                <Shield className="w-6 h-6 text-purple-400" />
              </div>
              <h3 className="font-semibold mb-2">Safe & Local</h3>
              <p className="text-sm text-muted-foreground">
                Everything stays on your computer. Auto-backups included.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* CTA */}
        <div className="flex flex-col items-center gap-4">
          <Button
            data-testid="connect-project-btn"
            onClick={() => navigate("/setup")}
            className="action-btn-primary text-lg px-8 py-6 h-auto"
            size="lg"
          >
            <Radio className="w-5 h-5 mr-2" />
            Connect My Project
          </Button>
          <p className="text-sm text-muted-foreground">
            You will need a Rojo project to get started
          </p>
        </div>

        {/* Footer note */}
        <div className="text-center">
          <p className="text-xs text-muted-foreground">
            Works with any existing Rojo project • No account required
          </p>
        </div>
      </div>
    </div>
  );
};

export default WelcomePage;
