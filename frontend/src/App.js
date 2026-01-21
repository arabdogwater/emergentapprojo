import { useState, useEffect, useCallback } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import axios from "axios";
import { Toaster, toast } from "sonner";

// Pages
import WelcomePage from "./pages/WelcomePage";
import SetupWizard from "./pages/SetupWizard";
import Dashboard from "./pages/Dashboard";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

// Create axios instance with defaults
export const api = axios.create({
  baseURL: API,
  timeout: 30000,
});

// Global state context
import { createContext, useContext } from "react";

const AppContext = createContext(null);

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp must be used within AppProvider");
  }
  return context;
};

function App() {
  const [projectStatus, setProjectStatus] = useState({
    loading: true,
    project_connected: false,
    rojo_running: false,
    project_name: null,
    project_path: null,
    status_message: "Checking connection...",
  });

  const checkProjectStatus = useCallback(async () => {
    try {
      const response = await api.get("/project/status");
      setProjectStatus({
        loading: false,
        ...response.data,
      });
    } catch (error) {
      console.error("Failed to check project status:", error);
      setProjectStatus({
        loading: false,
        project_connected: false,
        rojo_running: false,
        project_name: null,
        project_path: null,
        status_message: "Unable to connect to the server",
      });
    }
  }, []);

  useEffect(() => {
    // Initial check
    const fetchStatus = async () => {
      try {
        const response = await api.get("/project/status");
        setProjectStatus({
          loading: false,
          ...response.data,
        });
      } catch (error) {
        console.error("Failed to check project status:", error);
        setProjectStatus({
          loading: false,
          project_connected: false,
          rojo_running: false,
          project_name: null,
          project_path: null,
          status_message: "Unable to connect to the server",
        });
      }
    };
    
    fetchStatus();
    
    // Poll status every 5 seconds
    const interval = setInterval(fetchStatus, 5000);
    return () => clearInterval(interval);
  }, []);

  const connectProject = async (path) => {
    try {
      const response = await api.post("/project/set", { path });
      toast.success(`Connected to ${response.data.project_name}`);
      await checkProjectStatus();
      return { success: true, data: response.data };
    } catch (error) {
      const message = error.response?.data?.detail || "Failed to connect to project";
      toast.error(message);
      return { success: false, error: message };
    }
  };

  const disconnectProject = async () => {
    try {
      await api.post("/project/disconnect");
      toast.success("Disconnected from project");
      await checkProjectStatus();
    } catch (error) {
      toast.error("Failed to disconnect");
    }
  };

  const contextValue = {
    projectStatus,
    checkProjectStatus,
    connectProject,
    disconnectProject,
  };

  // Show loading state
  if (projectStatus.loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <AppContext.Provider value={contextValue}>
      <div className="app-container bg-grid">
        <BrowserRouter>
          <Routes>
            <Route
              path="/"
              element={
                projectStatus.project_connected ? (
                  <Navigate to="/dashboard" replace />
                ) : (
                  <WelcomePage />
                )
              }
            />
            <Route path="/setup" element={<SetupWizard />} />
            <Route
              path="/dashboard"
              element={
                projectStatus.project_connected ? (
                  <Dashboard />
                ) : (
                  <Navigate to="/" replace />
                )
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
        <Toaster
          position="top-center"
          toastOptions={{
            style: {
              background: "hsl(var(--card))",
              color: "hsl(var(--foreground))",
              border: "1px solid hsl(var(--border))",
            },
          }}
        />
      </div>
    </AppContext.Provider>
  );
}

export default App;
