import React from "react";
import {
  Clock,
  BarChart3,
  ListTodo,
  Settings,
  Lock,
  Play,
  Flame,
  CheckCircle2,
  Sparkles
} from "lucide-react";
import { ActiveSession, UserSettings } from "../types";
import { formatSeconds, formatDurationHuman } from "../lib/utils";

export type ActiveTab = "tracker" | "analytics" | "history" | "settings";

interface HeaderProps {
  currentTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  activeSession: ActiveSession | null;
  todaySeconds: number;
  settings: UserSettings;
  onLock: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  onSelectTab,
  activeSession,
  todaySeconds,
  settings,
  onLock,
}) => {
  const goalSeconds = (settings.dailyGoalHours || 6) * 3600;
  const progressPercent = Math.min(100, Math.round((todaySeconds / goalSeconds) * 100));

  return (
    <header className="sticky top-0 z-40 bg-slate-900/90 backdrop-blur-md border-b border-slate-800 text-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-2">
          {/* Logo & Brand */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-blue-500 flex items-center justify-center shadow-md shadow-indigo-500/20 ring-1 ring-white/10">
              <Clock className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold tracking-tight text-white text-base sm:text-lg">
                  Chronos
                </span>
                <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 hidden sm:inline-block">
                  Secure Time
                </span>
              </div>
            </div>
          </div>

          {/* Center Navigation Tabs */}
          <nav className="hidden md:flex items-center bg-slate-950/60 p-1 rounded-xl border border-slate-800/80">
            <button
              id="nav-tab-tracker"
              type="button"
              onClick={() => onSelectTab("tracker")}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                currentTab === "tracker"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Tracker</span>
              {activeSession && (
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              )}
            </button>

            <button
              id="nav-tab-analytics"
              type="button"
              onClick={() => onSelectTab("analytics")}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                currentTab === "analytics"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Analytics</span>
            </button>

            <button
              id="nav-tab-history"
              type="button"
              onClick={() => onSelectTab("history")}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                currentTab === "history"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
              }`}
            >
              <ListTodo className="w-3.5 h-3.5" />
              <span>Timeline Logs</span>
            </button>

            <button
              id="nav-tab-settings"
              type="button"
              onClick={() => onSelectTab("settings")}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                currentTab === "settings"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Settings</span>
            </button>
          </nav>

          {/* Right Action Tools */}
          <div className="flex items-center gap-2.5">
            {/* Daily Goal Badge */}
            <div className="flex items-center gap-2 bg-slate-800/80 border border-slate-700/60 rounded-xl px-2.5 py-1 text-xs">
              <div className="relative w-4 h-4 flex items-center justify-center">
                <svg className="w-4 h-4 transform -rotate-90" viewBox="0 0 36 36">
                  <path
                    className="text-slate-700"
                    strokeWidth="4"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  <path
                    className="text-indigo-400 transition-all duration-500"
                    strokeDasharray={`${progressPercent}, 100`}
                    strokeWidth="4"
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                </svg>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] text-slate-400 leading-none">Today</span>
                <span className="font-semibold text-slate-200 leading-tight">
                  {formatDurationHuman(todaySeconds)}
                </span>
              </div>
            </div>

            {/* Quick Lock Button */}
            <button
              id="header-btn-lock"
              type="button"
              onClick={onLock}
              title="Lock Screen with PIN"
              className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl border border-slate-700 text-xs font-medium transition-all active:scale-95"
            >
              <Lock className="w-3.5 h-3.5 text-indigo-400" />
              <span className="hidden sm:inline">Lock</span>
            </button>
          </div>
        </div>

        {/* Mobile Navigation Bar */}
        <div className="md:hidden flex items-center justify-around py-2 border-t border-slate-800/80">
          <button
            type="button"
            onClick={() => onSelectTab("tracker")}
            className={`flex flex-col items-center gap-0.5 text-[11px] font-medium py-1 px-3 rounded-lg ${
              currentTab === "tracker" ? "text-indigo-400 bg-indigo-950/40" : "text-slate-400"
            }`}
          >
            <div className="relative">
              <Clock className="w-4 h-4" />
              {activeSession && (
                <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              )}
            </div>
            <span>Tracker</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab("analytics")}
            className={`flex flex-col items-center gap-0.5 text-[11px] font-medium py-1 px-3 rounded-lg ${
              currentTab === "analytics" ? "text-indigo-400 bg-indigo-950/40" : "text-slate-400"
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>Analytics</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab("history")}
            className={`flex flex-col items-center gap-0.5 text-[11px] font-medium py-1 px-3 rounded-lg ${
              currentTab === "history" ? "text-indigo-400 bg-indigo-950/40" : "text-slate-400"
            }`}
          >
            <ListTodo className="w-4 h-4" />
            <span>Timeline</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab("settings")}
            className={`flex flex-col items-center gap-0.5 text-[11px] font-medium py-1 px-3 rounded-lg ${
              currentTab === "settings" ? "text-indigo-400 bg-indigo-950/40" : "text-slate-400"
            }`}
          >
            <Settings className="w-4 h-4" />
            <span>Settings</span>
          </button>
        </div>
      </div>
    </header>
  );
};
