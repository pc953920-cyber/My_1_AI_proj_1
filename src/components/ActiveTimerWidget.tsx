import React, { useState, useEffect } from "react";
import {
  Play,
  Pause,
  Square,
  Trash2,
  Clock,
  Sparkles,
  Tag,
  FileEdit,
  Flame,
  ArrowRight
} from "lucide-react";
import { ActiveSession, Category } from "../types";
import { formatSeconds, formatClockTime, getCategoryById } from "../lib/utils";
import { CategoryIcon } from "./CategoryIcon";

interface ActiveTimerWidgetProps {
  activeSession: ActiveSession | null;
  categories: Category[];
  onStartCustom: (title: string, categoryId: string) => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  onDiscard: () => void;
  elapsedSeconds: number;
}

export const ActiveTimerWidget: React.FC<ActiveTimerWidgetProps> = ({
  activeSession,
  categories,
  onStartCustom,
  onPause,
  onResume,
  onStop,
  onDiscard,
  elapsedSeconds,
}) => {
  const [customTitle, setCustomTitle] = useState("");
  const [customCategory, setCustomCategory] = useState(categories[0]?.id || "cat_deep_work");

  // Keep customCategory updated if categories change
  useEffect(() => {
    if (categories.length > 0 && !categories.some(c => c.id === customCategory)) {
      setCustomCategory(categories[0].id);
    }
  }, [categories, customCategory]);

  const handleCustomStart = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle.trim()) return;
    onStartCustom(customTitle.trim(), customCategory);
    setCustomTitle("");
  };

  const activeCategory = activeSession
    ? getCategoryById(categories, activeSession.categoryId)
    : null;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl overflow-hidden text-slate-100">
      {activeSession ? (
        /* Running Active Timer Display */
        <div className="p-6 sm:p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            {/* Left: Task Info & Badge */}
            <div className="space-y-2 max-w-lg">
              <div className="flex items-center gap-2">
                <span
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ring-1 ring-inset"
                  style={{
                    backgroundColor: `${activeCategory?.color}20`,
                    color: activeCategory?.color,
                    borderColor: `${activeCategory?.color}40`,
                  }}
                >
                  <CategoryIcon name={activeCategory?.icon || "Clock"} className="w-3.5 h-3.5" />
                  {activeCategory?.name}
                </span>

                <div className="flex items-center gap-1 text-xs text-slate-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  <span>Started {formatClockTime(activeSession.startTime)}</span>
                </div>
              </div>

              <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight leading-snug">
                {activeSession.title}
              </h2>

              {activeSession.tags && activeSession.tags.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  {activeSession.tags.map((t, idx) => (
                    <span
                      key={idx}
                      className="text-[11px] bg-slate-800/80 border border-slate-700/60 text-slate-300 px-2 py-0.5 rounded-md"
                    >
                      #{t}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Center / Right: Large Digital Stopwatch Display & Primary Controls */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
              {/* Digital Timer */}
              <div className="flex flex-col items-start sm:items-end">
                <div className="text-4xl sm:text-5xl lg:text-6xl font-mono font-bold tracking-tight text-white flex items-baseline gap-1">
                  <span>{formatSeconds(elapsedSeconds)}</span>
                  {activeSession.isPaused && (
                    <span className="text-xs uppercase font-sans font-semibold tracking-wider px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                      Paused
                    </span>
                  )}
                </div>
                <span className="text-xs text-slate-400 mt-1">Elapsed Duration</span>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 w-full sm:w-auto">
                {activeSession.isPaused ? (
                  <button
                    type="button"
                    id="timer-btn-resume"
                    onClick={onResume}
                    className="flex-1 sm:flex-none px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm shadow-lg shadow-emerald-600/20 transition-all active:scale-95 flex items-center justify-center gap-2"
                  >
                    <Play className="w-4 h-4 fill-white" />
                    <span>Resume</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    id="timer-btn-pause"
                    onClick={onPause}
                    className="flex-1 sm:flex-none px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 font-semibold text-sm border border-slate-700 transition-all active:scale-95 flex items-center justify-center gap-2"
                  >
                    <Pause className="w-4 h-4 fill-amber-300" />
                    <span>Pause</span>
                  </button>
                )}

                <button
                  type="button"
                  id="timer-btn-stop"
                  onClick={onStop}
                  className="flex-1 sm:flex-none px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm shadow-lg shadow-indigo-600/20 transition-all active:scale-95 flex items-center justify-center gap-2"
                >
                  <Square className="w-4 h-4 fill-white" />
                  <span>Stop & Log</span>
                </button>

                <button
                  type="button"
                  id="timer-btn-discard"
                  onClick={onDiscard}
                  title="Discard Timer (Don't Save)"
                  className="p-3 rounded-xl bg-slate-800/80 hover:bg-rose-950/60 hover:text-rose-400 hover:border-rose-800 text-slate-400 border border-slate-700/80 transition-all active:scale-95"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Idle State & Quick Start Form */
        <div className="p-6 sm:p-8 bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950/30">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-1 max-w-md">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-400 bg-indigo-500/10 px-2.5 py-1 rounded-full border border-indigo-500/20">
                <Clock className="w-3.5 h-3.5" />
                <span>Ready to Focus</span>
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
                What are you working on right now?
              </h2>
              <p className="text-xs text-slate-400">
                Tap any one-click preset below, or type a custom task title to start tracking immediately.
              </p>
            </div>

            {/* Custom Task Entry Form */}
            <form onSubmit={handleCustomStart} className="flex-1 max-w-xl">
              <div className="flex flex-col sm:flex-row gap-2 bg-slate-950/80 p-2 rounded-2xl border border-slate-800 shadow-inner">
                <input
                  type="text"
                  id="custom-task-input"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="e.g., Implementing payment gateway, Debugging memory leak..."
                  className="flex-1 bg-transparent px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none"
                />

                <select
                  id="custom-task-category"
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  className="bg-slate-900 border border-slate-800 text-slate-200 text-xs rounded-xl px-3 py-2 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>

                <button
                  type="submit"
                  id="custom-task-start-btn"
                  disabled={!customTitle.trim()}
                  className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:hover:bg-indigo-600 text-white text-xs font-semibold transition-all active:scale-95 flex items-center justify-center gap-1.5 shadow-md shadow-indigo-600/20 shrink-0"
                >
                  <Play className="w-3.5 h-3.5 fill-white" />
                  <span>Start Timer</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
