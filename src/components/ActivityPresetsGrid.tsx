import React, { useState } from "react";
import {
  Play,
  Plus,
  Trash2,
  Tag,
  CheckCircle2,
  Sparkles,
  Layers,
  X
} from "lucide-react";
import { Category, TaskPreset, ActiveSession } from "../types";
import { getCategoryById } from "../lib/utils";
import { CategoryIcon } from "./CategoryIcon";

interface ActivityPresetsGridProps {
  presets: TaskPreset[];
  categories: Category[];
  activeSession: ActiveSession | null;
  onStartPreset: (preset: TaskPreset) => void;
  onAddPreset: (preset: { title: string; categoryId: string; tags: string[] }) => void;
  onDeletePreset: (id: string) => void;
}

export const ActivityPresetsGrid: React.FC<ActivityPresetsGridProps> = ({
  presets,
  categories,
  activeSession,
  onStartPreset,
  onAddPreset,
  onDeletePreset,
}) => {
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>("all");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newCategoryId, setNewCategoryId] = useState(categories[0]?.id || "cat_deep_work");
  const [newTags, setNewTags] = useState("");

  const filteredPresets = presets.filter((p) => {
    if (selectedCategoryFilter === "all") return true;
    return p.categoryId === selectedCategoryFilter;
  });

  const handleCreatePreset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const parsedTags = newTags
      .split(",")
      .map((t) => t.trim().replace(/^#/, ""))
      .filter(Boolean);

    onAddPreset({
      title: newTitle.trim(),
      categoryId: newCategoryId,
      tags: parsedTags,
    });

    setNewTitle("");
    setNewTags("");
    setIsAddModalOpen(false);
  };

  return (
    <div className="space-y-4">
      {/* Category Tabs & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full scrollbar-none">
          <button
            type="button"
            onClick={() => setSelectedCategoryFilter("all")}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium shrink-0 transition-all ${
              selectedCategoryFilter === "all"
                ? "bg-slate-100 text-slate-900 font-semibold shadow-sm"
                : "bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:border-slate-700"
            }`}
          >
            All Activities ({presets.length})
          </button>

          {categories.map((cat) => {
            const isSelected = selectedCategoryFilter === cat.id;
            const count = presets.filter((p) => p.categoryId === cat.id).length;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategoryFilter(cat.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium shrink-0 transition-all border ${
                  isSelected
                    ? "bg-slate-800 text-white border-slate-600 shadow-sm"
                    : "bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700"
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: cat.color }}
                />
                <span>{cat.name}</span>
                <span className="text-[10px] text-slate-500 font-mono">({count})</span>
              </button>
            );
          })}
        </div>

        {/* Add Preset Button */}
        <button
          type="button"
          id="btn-open-add-preset"
          onClick={() => setIsAddModalOpen(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-indigo-300 hover:text-white border border-slate-700 text-xs font-medium transition-all self-start sm:self-auto shrink-0 active:scale-95"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Preset</span>
        </button>
      </div>

      {/* Presets Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {filteredPresets.map((preset) => {
          const category = getCategoryById(categories, preset.categoryId);
          const isActive =
            activeSession &&
            activeSession.title === preset.title &&
            activeSession.categoryId === preset.categoryId;

          return (
            <div
              key={preset.id}
              className={`group relative rounded-2xl p-4 transition-all duration-200 border flex flex-col justify-between ${
                isActive
                  ? "bg-indigo-950/40 border-indigo-500 shadow-md shadow-indigo-500/10 ring-1 ring-indigo-500/30"
                  : "bg-slate-900/90 border-slate-800 hover:border-slate-700 hover:bg-slate-900"
              }`}
            >
              <div>
                {/* Category Header with color tag and icon */}
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span
                    className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium"
                    style={{
                      backgroundColor: `${category.color}15`,
                      color: category.color,
                      border: `1px solid ${category.color}30`,
                    }}
                  >
                    <CategoryIcon name={category.icon} className="w-3 h-3" />
                    <span>{category.name}</span>
                  </span>

                  {/* Delete Preset Button */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (confirm(`Remove preset "${preset.title}"?`)) {
                        onDeletePreset(preset.id);
                      }
                    }}
                    title="Remove Preset"
                    className="opacity-0 group-hover:opacity-100 p-1 text-slate-500 hover:text-rose-400 rounded transition-all"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Preset Title */}
                <h3 className="text-sm font-semibold text-white tracking-tight mb-2 group-hover:text-indigo-200 transition-colors line-clamp-2">
                  {preset.title}
                </h3>

                {/* Tags */}
                {preset.tags && preset.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-4">
                    {preset.tags.map((t, idx) => (
                      <span
                        key={idx}
                        className="text-[10px] bg-slate-950/80 border border-slate-800 text-slate-400 px-1.5 py-0.5 rounded"
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* One-Tap Start / Active Status Button */}
              <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
                <span className="text-[11px] text-slate-400">
                  {isActive ? "Currently Running" : "One-tap start"}
                </span>

                <button
                  type="button"
                  id={`start-preset-${preset.id}`}
                  onClick={() => onStartPreset(preset)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all active:scale-95 ${
                    isActive
                      ? "bg-emerald-600 text-white cursor-default shadow-sm"
                      : "bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm shadow-indigo-600/20"
                  }`}
                >
                  {isActive ? (
                    <>
                      <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                      <span>Tracking</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3 h-3 fill-white" />
                      <span>Start</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {filteredPresets.length === 0 && (
        <div className="text-center py-12 bg-slate-900/40 rounded-2xl border border-slate-800/60 p-6">
          <p className="text-sm text-slate-400 mb-2">No activities in this category yet.</p>
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="text-xs text-indigo-400 hover:underline inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            Create activity preset
          </button>
        </div>
      )}

      {/* Add Custom Preset Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden text-slate-100">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">Add Quick Activity Preset</h2>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreatePreset} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Activity Name
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g., Code Review, User Research, Team Standup..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Category
                </label>
                <select
                  value={newCategoryId}
                  onChange={(e) => setNewCategoryId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Tags (comma separated)
                </label>
                <input
                  type="text"
                  value={newTags}
                  onChange={(e) => setNewTags(e.target.value)}
                  placeholder="Frontend, Bug, Design"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-md transition-all"
                >
                  Create Preset
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
