import React, { useState, useEffect, useCallback, useMemo } from "react";
import { AppData, TaskPreset, TimeLog, ActiveSession, Category, UserSettings } from "./types";
import { api, getAuthToken, setAuthToken, clearAuthToken } from "./lib/api";
import { PinLockScreen } from "./components/PinLockScreen";
import { Header, ActiveTab } from "./components/Header";
import { ActiveTimerWidget } from "./components/ActiveTimerWidget";
import { FinishSessionModal } from "./components/FinishSessionModal";
import { ActivityPresetsGrid } from "./components/ActivityPresetsGrid";
import { AnalyticsDashboard } from "./components/AnalyticsDashboard";
import { HistoryView } from "./components/HistoryView";
import { SettingsView } from "./components/SettingsView";
import { Clock, ShieldAlert } from "lucide-react";

export default function App() {
  const [authChecked, setAuthChecked] = useState(false);
  const [isPinConfigured, setIsPinConfigured] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const [currentTab, setCurrentTab] = useState<ActiveTab>("tracker");
  const [appData, setAppData] = useState<AppData | null>(null);
  const [loadingData, setLoadingData] = useState(false);

  // Live timer state
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isFinishModalOpen, setIsFinishModalOpen] = useState(false);

  // Check auth status on initial load
  const checkAuth = useCallback(async () => {
    try {
      const status = await api.getAuthStatus();
      setIsPinConfigured(status.isPinSet);

      const token = getAuthToken();
      if (status.isPinSet && token) {
        // Try fetching data to verify token
        try {
          const data = await api.getData();
          setAppData(data);
          setIsAuthenticated(true);
        } catch {
          clearAuthToken();
          setIsAuthenticated(false);
        }
      } else if (!status.isPinSet) {
        setIsAuthenticated(false);
      }
    } catch (err) {
      console.error("Failed to check auth status:", err);
    } finally {
      setAuthChecked(true);
    }
  }, []);

  useEffect(() => {
    checkAuth();

    const handleUnauthorized = () => {
      setIsAuthenticated(false);
    };

    window.addEventListener("auth_unauthorized", handleUnauthorized);
    return () => window.removeEventListener("auth_unauthorized", handleUnauthorized);
  }, [checkAuth]);

  // Load app data
  const loadData = useCallback(async () => {
    try {
      setLoadingData(true);
      const data = await api.getData();
      setAppData(data);
    } catch (err) {
      console.error("Failed to load app data:", err);
    } finally {
      setLoadingData(false);
    }
  }, []);

  // Handle PIN unlock
  const handleUnlock = async (pin: string): Promise<boolean> => {
    try {
      const res = await api.verifyPin(pin);
      if (res.success && res.token) {
        setAuthToken(res.token);
        setIsAuthenticated(true);
        await loadData();
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  // Handle initial PIN setup
  const handleSetupPin = async (pin: string): Promise<boolean> => {
    try {
      const res = await api.setupPin(pin);
      if (res.success && res.token) {
        setAuthToken(res.token);
        setIsPinConfigured(true);
        setIsAuthenticated(true);
        await loadData();
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  // Handle Lock
  const handleLock = () => {
    clearAuthToken();
    setIsAuthenticated(false);
  };

  // Live Timer Interval Engine
  useEffect(() => {
    if (!appData?.activeSession) {
      setElapsedSeconds(0);
      return;
    }

    const session = appData.activeSession;
    const calculateElapsed = () => {
      let total = session.accumulatedSeconds || 0;
      if (!session.isPaused) {
        const now = Date.now();
        const runSeconds = Math.max(0, Math.floor((now - session.startTime) / 1000));
        total += runSeconds;
      }
      return total;
    };

    setElapsedSeconds(calculateElapsed());

    if (!session.isPaused) {
      const interval = setInterval(() => {
        setElapsedSeconds(calculateElapsed());
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [appData?.activeSession]);

  // Timer Session Actions
  const handleStartCustom = async (title: string, categoryId: string) => {
    try {
      const res = await api.startSession(title, categoryId);
      setAppData((prev) => (prev ? { ...prev, activeSession: res.activeSession, logs: res.logs } : null));
    } catch (err: any) {
      alert(err.message || "Failed to start timer");
    }
  };

  const handleStartPreset = async (preset: TaskPreset) => {
    try {
      const res = await api.startSession(preset.title, preset.categoryId, preset.tags);
      setAppData((prev) => (prev ? { ...prev, activeSession: res.activeSession, logs: res.logs } : null));
    } catch (err: any) {
      alert(err.message || "Failed to start preset session");
    }
  };

  const handlePauseSession = async () => {
    try {
      const res = await api.pauseSession();
      setAppData((prev) => (prev ? { ...prev, activeSession: res.activeSession } : null));
    } catch (err: any) {
      alert(err.message || "Failed to pause session");
    }
  };

  const handleResumeSession = async () => {
    try {
      const res = await api.resumeSession();
      setAppData((prev) => (prev ? { ...prev, activeSession: res.activeSession } : null));
    } catch (err: any) {
      alert(err.message || "Failed to resume session");
    }
  };

  const handleStopSessionClick = () => {
    setIsFinishModalOpen(true);
  };

  const handleSaveCompletedSession = async (data: {
    customTitle: string;
    customCategoryId: string;
    notes: string;
    productivityScore: number;
  }) => {
    try {
      const res = await api.stopSession(data);
      if (res.success) {
        setAppData((prev) => (prev ? { ...prev, activeSession: null, logs: res.logs } : null));
        setIsFinishModalOpen(false);
      }
    } catch (err: any) {
      alert(err.message || "Failed to complete session");
    }
  };

  const handleDiscardSession = async () => {
    if (confirm("Are you sure you want to discard this timer without saving?")) {
      try {
        await api.discardSession();
        setAppData((prev) => (prev ? { ...prev, activeSession: null } : null));
      } catch (err: any) {
        alert(err.message || "Failed to discard session");
      }
    }
  };

  // Manual Logs Management
  const handleAddManualLog = async (log: Omit<TimeLog, "id">) => {
    try {
      const res = await api.addManualLog(log);
      if (res.success) {
        setAppData((prev) => (prev ? { ...prev, logs: res.logs } : null));
      }
    } catch (err: any) {
      alert(err.message || "Failed to add manual log");
    }
  };

  const handleUpdateLog = async (id: string, updates: Partial<TimeLog>) => {
    try {
      const res = await api.updateLog(id, updates);
      if (res.success) {
        setAppData((prev) => (prev ? { ...prev, logs: res.logs } : null));
      }
    } catch (err: any) {
      alert(err.message || "Failed to update log");
    }
  };

  const handleDeleteLog = async (id: string) => {
    try {
      const res = await api.deleteLog(id);
      if (res.success) {
        setAppData((prev) => (prev ? { ...prev, logs: res.logs } : null));
      }
    } catch (err: any) {
      alert(err.message || "Failed to delete log");
    }
  };

  // Preset Management
  const handleAddPreset = async (preset: { title: string; categoryId: string; tags: string[] }) => {
    try {
      const res = await api.addPreset(preset);
      if (res.success) {
        setAppData((prev) => (prev ? { ...prev, presets: res.presets } : null));
      }
    } catch (err: any) {
      alert(err.message || "Failed to add preset");
    }
  };

  const handleDeletePreset = async (id: string) => {
    try {
      const res = await api.deletePreset(id);
      if (res.success) {
        setAppData((prev) => (prev ? { ...prev, presets: res.presets } : null));
      }
    } catch (err: any) {
      alert(err.message || "Failed to remove preset");
    }
  };

  // Categories Management
  const handleAddCategory = async (cat: { name: string; color: string; icon: string }) => {
    try {
      const res = await api.addCategory(cat);
      if (res.success) {
        setAppData((prev) => (prev ? { ...prev, categories: res.categories } : null));
      }
    } catch (err: any) {
      alert(err.message || "Failed to add category");
    }
  };

  const handleDeleteCategory = async (id: string) => {
    try {
      const res = await api.deleteCategory(id);
      if (res.success) {
        setAppData((prev) => (prev ? { ...prev, categories: res.categories } : null));
      }
    } catch (err: any) {
      alert(err.message || "Failed to delete category");
    }
  };

  // Settings & PIN Change
  const handleChangePin = async (currentPin: string, newPin: string): Promise<boolean> => {
    try {
      const res = await api.changePin(currentPin, newPin);
      if (res.success && res.token) {
        setAuthToken(res.token);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  const handleUpdateSettings = async (newSettings: Partial<UserSettings>) => {
    try {
      const res = await api.updateSettings(newSettings);
      if (res.success) {
        setAppData((prev) => (prev ? { ...prev, settings: res.settings } : null));
      }
    } catch (err: any) {
      alert(err.message || "Failed to update settings");
    }
  };

  const handleResetDemo = async () => {
    try {
      await api.resetDemoData();
      await loadData();
    } catch (err: any) {
      alert(err.message || "Failed to reset demo data");
    }
  };

  // Today's total seconds tracked calculation
  const todayTrackedSeconds = useMemo(() => {
    if (!appData?.logs) return 0;
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    let total = appData.logs
      .filter((l) => l.startTime >= startOfToday)
      .reduce((sum, l) => sum + l.durationSeconds, 0);

    if (appData.activeSession && !appData.activeSession.isPaused) {
      total += elapsedSeconds;
    }
    return total;
  }, [appData?.logs, appData?.activeSession, elapsedSeconds]);

  // Loading Splash
  if (!authChecked) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-slate-400">
        <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-xs font-mono">Initializing Chronos Engine...</p>
      </div>
    );
  }

  // If not authenticated or PIN not set, show PIN Lock Screen
  if (!isAuthenticated) {
    return (
      <PinLockScreen
        isPinSet={isPinConfigured}
        onUnlock={handleUnlock}
        onSetupPin={handleSetupPin}
      />
    );
  }

  if (!appData) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-slate-400">
        <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-xs font-mono">Loading your tracker dataset...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col selection:bg-indigo-500 selection:text-white font-sans antialiased">
      {/* Top Header */}
      <Header
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        activeSession={appData.activeSession}
        todaySeconds={todayTrackedSeconds}
        settings={appData.settings}
        onLock={handleLock}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {currentTab === "tracker" && (
          <div className="space-y-8 animate-in fade-in duration-200">
            {/* Active Stopwatch / Hero Timer Component */}
            <ActiveTimerWidget
              activeSession={appData.activeSession}
              categories={appData.categories}
              onStartCustom={handleStartCustom}
              onPause={handlePauseSession}
              onResume={handleResumeSession}
              onStop={handleStopSessionClick}
              onDiscard={handleDiscardSession}
              elapsedSeconds={elapsedSeconds}
            />

            {/* One-Tap Activity Presets & Categorized Quick Logging */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white tracking-tight">
                  One-Tap Activity Presets
                </h3>
                <span className="text-xs text-slate-400">
                  Tap any card to start session
                </span>
              </div>

              <ActivityPresetsGrid
                presets={appData.presets}
                categories={appData.categories}
                activeSession={appData.activeSession}
                onStartPreset={handleStartPreset}
                onAddPreset={handleAddPreset}
                onDeletePreset={handleDeletePreset}
              />
            </div>
          </div>
        )}

        {currentTab === "analytics" && (
          <div className="animate-in fade-in duration-200">
            <AnalyticsDashboard
              logs={appData.logs}
              categories={appData.categories}
              settings={appData.settings}
            />
          </div>
        )}

        {currentTab === "history" && (
          <div className="animate-in fade-in duration-200">
            <HistoryView
              logs={appData.logs}
              categories={appData.categories}
              onAddManualLog={handleAddManualLog}
              onUpdateLog={handleUpdateLog}
              onDeleteLog={handleDeleteLog}
            />
          </div>
        )}

        {currentTab === "settings" && (
          <div className="animate-in fade-in duration-200">
            <SettingsView
              categories={appData.categories}
              settings={appData.settings}
              onChangePin={handleChangePin}
              onUpdateSettings={handleUpdateSettings}
              onAddCategory={handleAddCategory}
              onDeleteCategory={handleDeleteCategory}
              onResetDemo={handleResetDemo}
              onLock={handleLock}
            />
          </div>
        )}
      </main>

      {/* Finish Session Rating & Notes Modal */}
      {isFinishModalOpen && appData.activeSession && (
        <FinishSessionModal
          session={appData.activeSession}
          elapsedSeconds={elapsedSeconds}
          categories={appData.categories}
          isOpen={isFinishModalOpen}
          onClose={() => setIsFinishModalOpen(false)}
          onSave={handleSaveCompletedSession}
        />
      )}

      {/* Footer info */}
      <footer className="border-t border-slate-900 py-4 text-center text-[11px] text-slate-500">
        Chronos • Encrypted PIN Persistence • High Performance Minimal Footprint
      </footer>
    </div>
  );
}
