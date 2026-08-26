import React, { useState } from "react";
import {
  Settings,
  KeyRound,
  Shield,
  Target,
  Palette,
  Plus,
  Trash2,
  CheckCircle2,
  RotateCcw,
  Sparkles,
  Lock,
  Clock
} from "lucide-react";
import { Category, UserSettings } from "../types";
import { CategoryIcon, AVAILABLE_ICONS } from "./CategoryIcon";

const PRESET_COLORS = [
  "#3B82F6", // Blue
  "#8B5CF6", // Purple
  "#EC4899", // Pink
  "#10B981", // Emerald
  "#F59E0B", // Amber
  "#06B6D4", // Cyan
  "#EF4444", // Red
  "#84CC16", // Lime
  "#6366F1", // Indigo
  "#F97316", // Orange
  "#14B8A6", // Teal
  "#A855F7", // Violet
];

interface SettingsViewProps {
  categories: Category[];
  settings: UserSettings;
  onChangePin: (currentPin: string, newPin: string) => Promise<boolean>;
  onUpdateSettings: (settings: Partial<UserSettings>) => void;
  onAddCategory: (category: { name: string; color: string; icon: string }) => void;
  onDeleteCategory: (id: string) => void;
  onResetDemo: () => void;
  onLock: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  categories,
  settings,
  onChangePin,
  onUpdateSettings,
  onAddCategory,
  onDeleteCategory,
  onResetDemo,
  onLock,
}) => {
  // Change PIN state
  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmNewPin, setConfirmNewPin] = useState("");
  const [pinStatusMsg, setPinStatusMsg] = useState<{ text: string; isError: boolean } | null>(null);
  const [isChangingPin, setIsChangingPin] = useState(false);

  // New Category State
  const [newCatName, setNewCatName] = useState("");
  const [newCatColor, setNewCatColor] = useState(PRESET_COLORS[0]);
  const [newCatIcon, setNewCatIcon] = useState("Target");
  const [isAddCatOpen, setIsAddCatOpen] = useState(false);

  // Daily goal input
  const [dailyHours, setDailyHours] = useState(settings.dailyGoalHours.toString());

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinStatusMsg(null);

    if (!/^\d{4}$/.test(currentPin)) {
      setPinStatusMsg({ text: "Current PIN must be 4 digits", isError: true });
      return;
    }
    if (!/^\d{4}$/.test(newPin)) {
      setPinStatusMsg({ text: "New PIN must be exactly 4 digits", isError: true });
      return;
    }
    if (newPin !== confirmNewPin) {
      setPinStatusMsg({ text: "New PIN and confirmation do not match", isError: true });
      return;
    }

    setIsChangingPin(true);
    try {
      const ok = await onChangePin(currentPin, newPin);
      if (ok) {
        setPinStatusMsg({ text: "Security PIN updated successfully!", isError: false });
        setCurrentPin("");
        setNewPin("");
        setConfirmNewPin("");
      } else {
        setPinStatusMsg({ text: "Current PIN was incorrect", isError: true });
      }
    } catch (err: any) {
      setPinStatusMsg({ text: err.message || "Failed to change PIN", isError: true });
    } finally {
      setIsChangingPin(false);
    }
  };

  const handleGoalSave = () => {
    const hours = parseFloat(dailyHours);
    if (!isNaN(hours) && hours > 0 && hours <= 24) {
      onUpdateSettings({ dailyGoalHours: hours });
    }
  };

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;

    onAddCategory({
      name: newCatName.trim(),
      color: newCatColor,
      icon: newCatIcon,
    });

    setNewCatName("");
    setIsAddCatOpen(false);
  };

  return (
    <div className="space-y-6 text-slate-100 max-w-4xl mx-auto">
      {/* Header */}
      <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
            <Settings className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white tracking-tight">Preferences & Security</h2>
            <p className="text-xs text-slate-400">Manage 4-digit PIN, targets, and task categories</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onLock}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium transition-all"
        >
          <Lock className="w-3.5 h-3.5 text-indigo-400" />
          <span>Lock App Now</span>
        </button>
      </div>

      {/* 4-Digit Security PIN Section */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-lg">
        <div className="flex items-center gap-2 mb-4">
          <KeyRound className="w-4 h-4 text-indigo-400" />
          <h3 className="text-sm font-semibold text-white">4-Digit Passcode Security</h3>
        </div>
        <p className="text-xs text-slate-400 mb-6">
          Your time logs and habits are secured with your 4-digit PIN. Change your passcode below anytime.
        </p>

        <form onSubmit={handlePinSubmit} className="space-y-4 max-w-md">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Current 4-Digit PIN
            </label>
            <input
              type="password"
              maxLength={4}
              required
              value={currentPin}
              onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, ""))}
              placeholder="••••"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-center text-lg tracking-widest font-mono text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                New PIN
              </label>
              <input
                type="password"
                maxLength={4}
                required
                value={newPin}
                onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ""))}
                placeholder="••••"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-center text-lg tracking-widest font-mono text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Confirm New PIN
              </label>
              <input
                type="password"
                maxLength={4}
                required
                value={confirmNewPin}
                onChange={(e) => setConfirmNewPin(e.target.value.replace(/\D/g, ""))}
                placeholder="••••"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-center text-lg tracking-widest font-mono text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {pinStatusMsg && (
            <p
              className={`text-xs font-medium p-2.5 rounded-xl text-center ${
                pinStatusMsg.isError
                  ? "bg-rose-950/60 border border-rose-800/60 text-rose-300"
                  : "bg-emerald-950/60 border border-emerald-800/60 text-emerald-300"
              }`}
            >
              {pinStatusMsg.text}
            </p>
          )}

          <button
            type="submit"
            disabled={isChangingPin || !currentPin || !newPin || !confirmNewPin}
            className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white font-semibold text-xs transition-all shadow-md active:scale-95"
          >
            {isChangingPin ? "Updating Passcode..." : "Update Security PIN"}
          </button>
        </form>
      </div>

      {/* Daily Target Goal */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-lg">
        <div className="flex items-center gap-2 mb-4">
          <Target className="w-4 h-4 text-indigo-400" />
          <h3 className="text-sm font-semibold text-white">Daily Focus Target</h3>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs text-slate-400">
              Set your target deep focus goal per calendar day for tracking daily milestones.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 w-32">
              <input
                type="number"
                step="0.5"
                min="1"
                max="24"
                value={dailyHours}
                onChange={(e) => setDailyHours(e.target.value)}
                className="w-full bg-transparent text-sm font-mono text-white text-right focus:outline-none"
              />
              <span className="text-xs text-slate-400 ml-1.5">hours</span>
            </div>

            <button
              type="button"
              onClick={handleGoalSave}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-medium border border-slate-700 transition-all active:scale-95"
            >
              Save Target
            </button>
          </div>
        </div>
      </div>

      {/* Categories Manager */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-lg">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Palette className="w-4 h-4 text-indigo-400" />
            <h3 className="text-sm font-semibold text-white">Categories & Color Coding</h3>
          </div>

          <button
            type="button"
            onClick={() => setIsAddCatOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-sm transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Category</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between gap-3 group"
            >
              <div className="flex items-center gap-2.5 truncate">
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ring-1 ring-white/10"
                  style={{ backgroundColor: `${cat.color}20`, color: cat.color }}
                >
                  <CategoryIcon name={cat.icon} className="w-4 h-4" />
                </div>
                <div className="truncate">
                  <div className="text-xs font-semibold text-white truncate">{cat.name}</div>
                  <div className="text-[10px] text-slate-500 font-mono">
                    {cat.isDefault ? "Default" : "Custom"}
                  </div>
                </div>
              </div>

              {!cat.isDefault && (
                <button
                  type="button"
                  onClick={() => {
                    if (confirm(`Delete category "${cat.name}"?`)) {
                      onDeleteCategory(cat.id);
                    }
                  }}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-950/40 opacity-0 group-hover:opacity-100 transition-all"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Add Category Modal */}
      {isAddCatOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6 text-slate-100 space-y-4">
            <h3 className="text-base font-semibold text-white">Create Custom Category</h3>

            <form onSubmit={handleCreateCategory} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Category Name
                </label>
                <input
                  type="text"
                  required
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="e.g., Client Freelance, Writing, Side Project..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Color Tag
                </label>
                <div className="flex flex-wrap gap-2">
                  {PRESET_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setNewCatColor(c)}
                      className={`w-6 h-6 rounded-full transition-transform ${
                        newCatColor === c ? "scale-125 ring-2 ring-white ring-offset-2 ring-offset-slate-900" : "hover:scale-110"
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Icon
                </label>
                <div className="grid grid-cols-6 gap-2">
                  {AVAILABLE_ICONS.map((iconName) => (
                    <button
                      key={iconName}
                      type="button"
                      onClick={() => setNewCatIcon(iconName)}
                      className={`p-2 rounded-xl border flex items-center justify-center ${
                        newCatIcon === iconName
                          ? "bg-indigo-950 border-indigo-500 text-indigo-300"
                          : "bg-slate-950 border-slate-800 text-slate-400 hover:text-white"
                      }`}
                    >
                      <CategoryIcon name={iconName} className="w-4 h-4" />
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddCatOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-md transition-all"
                >
                  Save Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Demo Data Reset Card */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 flex items-center justify-between gap-4">
        <div>
          <h4 className="text-xs font-semibold text-slate-300">Reload Sample History</h4>
          <p className="text-[11px] text-slate-500">
            Populate sample time logs and activities to test graphs and analytics.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (confirm("Reload sample test logs and presets?")) {
              onResetDemo();
            }
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium border border-slate-700 transition-all shrink-0 active:scale-95"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reload Sample Data</span>
        </button>
      </div>
    </div>
  );
};
