import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "./ui/dialog";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { FileCode, Plus, Loader2 } from "lucide-react";

const SCRIPT_TYPES = [
  { value: "ServerScript", label: "Server Script", description: "Runs on the server", color: "text-blue-400" },
  { value: "LocalScript", label: "Local Script", description: "Runs on the player's device", color: "text-emerald-400" },
  { value: "ModuleScript", label: "Module Script", description: "Shared code module", color: "text-purple-400" },
];

const LOCATIONS = [
  { value: "ServerScriptService", label: "ServerScriptService", description: "Server-side scripts" },
  { value: "StarterPlayer/StarterPlayerScripts", label: "StarterPlayerScripts", description: "Client scripts for players" },
  { value: "StarterPlayer/StarterCharacterScripts", label: "StarterCharacterScripts", description: "Scripts added to characters" },
  { value: "ReplicatedStorage", label: "ReplicatedStorage", description: "Shared between server and client" },
  { value: "StarterGui", label: "StarterGui", description: "UI scripts" },
  { value: "Workspace", label: "Workspace", description: "In-game objects" },
];

const CreateScriptModal = ({ open, onClose, onSubmit }) => {
  const [name, setName] = useState("");
  const [scriptType, setScriptType] = useState("ModuleScript");
  const [location, setLocation] = useState("ReplicatedStorage");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    setIsSubmitting(true);
    await onSubmit({
      name: name.trim(),
      script_type: scriptType,
      location: location,
    });
    setIsSubmitting(false);
    setName("");
  };

  const handleClose = () => {
    setName("");
    setScriptType("ModuleScript");
    setLocation("ReplicatedStorage");
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileCode className="w-5 h-5 text-primary" />
            Create New Script
          </DialogTitle>
          <DialogDescription>
            Choose a name, type, and location for your new script
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Script Name */}
          <div className="space-y-2">
            <Label htmlFor="script-name">Script Name</Label>
            <Input
              id="script-name"
              data-testid="script-name-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="MyAwesomeScript"
              autoFocus
            />
            <p className="text-xs text-muted-foreground">
              Use PascalCase for best practices (e.g., PlayerManager, DataStore)
            </p>
          </div>

          {/* Script Type */}
          <div className="space-y-2">
            <Label>Script Type</Label>
            <div className="grid grid-cols-1 gap-2">
              {SCRIPT_TYPES.map((type) => (
                <button
                  key={type.value}
                  type="button"
                  data-testid={`type-${type.value}`}
                  className={`flex items-center gap-3 p-3 rounded-lg border transition-all ${
                    scriptType === type.value
                      ? "border-primary bg-primary/10"
                      : "border-border hover:border-primary/50"
                  }`}
                  onClick={() => setScriptType(type.value)}
                >
                  <FileCode className={`w-5 h-5 ${type.color}`} />
                  <div className="text-left">
                    <p className="font-medium text-sm">{type.label}</p>
                    <p className="text-xs text-muted-foreground">{type.description}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Location */}
          <div className="space-y-2">
            <Label htmlFor="location">Location</Label>
            <Select value={location} onValueChange={setLocation}>
              <SelectTrigger data-testid="location-select">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LOCATIONS.map((loc) => (
                  <SelectItem key={loc.value} value={loc.value}>
                    <div className="flex flex-col">
                      <span>{loc.label}</span>
                      <span className="text-xs text-muted-foreground">{loc.description}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              data-testid="cancel-create-btn"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={!name.trim() || isSubmitting}
              className="action-btn-primary"
              data-testid="submit-create-btn"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Plus className="w-4 h-4 mr-2" />
              )}
              Create Script
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default CreateScriptModal;
