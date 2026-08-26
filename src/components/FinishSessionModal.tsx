import React, { useState } from "react";
import { Star, CheckCircle2, X, Tag, FileText, Sparkles } from "lucide-react";
import { Category, ActiveSession } from "../types";
import { formatSeconds, formatDurationHuman, getCategoryById } from "../lib/utils";
import { CategoryIcon } from "./CategoryIcon";

interface FinishSessionModalProps {
  session: ActiveSession;
  elapsedSeconds: number;
  categories: Category[];
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: {
    customTitle: string;
    customCategoryId: string;
    notes: string;
    productivityScore: number;
  }) => void;
}

export const FinishSessionModal: React.FC<FinishSessionModalProps> = ({
  session,
  elapsedSeconds,
  categories,
  isOpen,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState(session.title);
  const [categoryId, setCategoryId] = useState(session.categoryId);
  const [notes, setNotes] = useState(session.notes || "");
  const [productivityScore, setProductivityScore] = useState<number>(5);

  if (!isOpen) return null;

  const currentCategory = getCategoryById(categories, categoryId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      customTitle: title.trim() || session.title,
      customCategoryId: categoryId,
      notes: notes.trim(),
      productivityScore,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden text-slate-100">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">Complete Session</h2>
              <p className="text-xs text-slate-400">Record focus session summary</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Duration Summary */}
          <div className="flex items-center justify-between bg-slate-950/70 border border-slate-800/80 rounded-xl p-4">
            <div>
              <span className="text-xs text-slate-400">Duration</span>
              <div className="text-2xl font-bold font-mono text-indigo-400">
                {formatSeconds(elapsedSeconds)}
              </div>
            </div>
            <div className="text-right">
              <span className="text-xs text-slate-400">Human Readable</span>
              <div className="text-sm font-semibold text-slate-200">
                {formatDurationHuman(elapsedSeconds)}
              </div>
            </div>
          </div>

          {/* Activity Title */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Task Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
              placeholder="What did you focus on?"
            />
          </div>

          {/* Category Selector */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Category
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {categories.map((cat) => {
                const isSelected = cat.id === categoryId;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryId(cat.id)}
                    className={`flex items-center gap-2 p-2 rounded-xl text-xs font-medium border transition-all text-left ${
                      isSelected
                        ? "bg-indigo-950/60 border-indigo-500 text-white shadow-sm"
                        : "bg-slate-950/40 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700"
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="truncate">{cat.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Productivity Flow Score */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Focus & Flow Rating
            </label>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((score) => {
                const isFilled = score <= productivityScore;
                return (
                  <button
                    key={score}
                    type="button"
                    onClick={() => setProductivityScore(score)}
                    className="p-1.5 rounded-lg hover:bg-slate-800 transition-all group"
                  >
                    <Star
                      className={`w-6 h-6 transition-all ${
                        isFilled
                          ? "text-amber-400 fill-amber-400 scale-105"
                          : "text-slate-600 group-hover:text-slate-400"
                      }`}
                    />
                  </button>
                );
              })}
              <span className="text-xs text-slate-400 ml-2">
                {productivityScore === 5 && "Optimal Flow ⚡"}
                {productivityScore === 4 && "Great Focus 🎯"}
                {productivityScore === 3 && "Average Progress 👍"}
                {productivityScore === 2 && "Some Distractions ⚠️"}
                {productivityScore === 1 && "Low Focus 🌧️"}
              </span>
            </div>
          </div>

          {/* Session Notes */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Notes & Key Deliverables
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all resize-none"
              placeholder="Summary of what was achieved, links, or next steps..."
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/20 transition-all active:scale-95 flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              Save Session Log
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
