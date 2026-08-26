import React, { useState } from "react";
import { Plus, X, Clock, Calendar, Star, CheckCircle2 } from "lucide-react";
import { Category, TimeLog } from "../types";
import { getCategoryById } from "../lib/utils";

interface ManualLogModalProps {
  categories: Category[];
  isOpen: boolean;
  onClose: () => void;
  onSave: (log: Omit<TimeLog, "id">) => void;
  editingLog?: TimeLog | null;
}

export const ManualLogModal: React.FC<ManualLogModalProps> = ({
  categories,
  isOpen,
  onClose,
  onSave,
  editingLog,
}) => {
  const [title, setTitle] = useState(editingLog?.title || "");
  const [categoryId, setCategoryId] = useState(editingLog?.categoryId || categories[0]?.id || "");
  const [hours, setHours] = useState(
    editingLog ? Math.floor(editingLog.durationSeconds / 3600).toString() : "1"
  );
  const [minutes, setMinutes] = useState(
    editingLog ? Math.floor((editingLog.durationSeconds % 3600) / 60).toString() : "0"
  );
  const [notes, setNotes] = useState(editingLog?.notes || "");
  const [score, setScore] = useState<number>(editingLog?.productivityScore || 5);
  const [dateStr, setDateStr] = useState(
    editingLog
      ? new Date(editingLog.startTime).toISOString().split("T")[0]
      : new Date().toISOString().split("T")[0]
  );
  const [tagsStr, setTagsStr] = useState(editingLog?.tags?.join(", ") || "");

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const totalSeconds = (parseInt(hours) || 0) * 3600 + (parseInt(minutes) || 0) * 60;
    if (totalSeconds <= 0) return;

    // Parse date timestamp
    const logDate = new Date(`${dateStr}T12:00:00`);
    const endTime = logDate.getTime();
    const startTime = endTime - totalSeconds * 1000;

    const parsedTags = tagsStr
      .split(",")
      .map((t) => t.trim().replace(/^#/, ""))
      .filter(Boolean);

    onSave({
      title: title.trim(),
      categoryId,
      startTime,
      endTime,
      durationSeconds: totalSeconds,
      notes: notes.trim(),
      productivityScore: score,
      tags: parsedTags,
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden text-slate-100">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <h2 className="text-base font-semibold text-white flex items-center gap-2">
            <Clock className="w-4 h-4 text-indigo-400" />
            <span>{editingLog ? "Edit Time Log" : "Log Past Session Manually"}</span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Task Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="What did you work on?"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Category
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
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
                Session Date
              </label>
              <input
                type="date"
                required
                value={dateStr}
                onChange={(e) => setDateStr(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Duration Inputs */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Duration
            </label>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2">
                <input
                  type="number"
                  min="0"
                  max="24"
                  value={hours}
                  onChange={(e) => setHours(e.target.value)}
                  className="w-full bg-transparent text-sm text-white focus:outline-none text-right font-mono"
                />
                <span className="text-xs text-slate-400">hours</span>
              </div>
              <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2">
                <input
                  type="number"
                  min="0"
                  max="59"
                  value={minutes}
                  onChange={(e) => setMinutes(e.target.value)}
                  className="w-full bg-transparent text-sm text-white focus:outline-none text-right font-mono"
                />
                <span className="text-xs text-slate-400">minutes</span>
              </div>
            </div>
          </div>

          {/* Productivity Rating */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Focus Flow Score
            </label>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setScore(s)}
                  className="p-1 rounded hover:bg-slate-800"
                >
                  <Star
                    className={`w-5 h-5 ${
                      s <= score ? "text-amber-400 fill-amber-400" : "text-slate-600"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Tags (comma separated)
            </label>
            <input
              type="text"
              value={tagsStr}
              onChange={(e) => setTagsStr(e.target.value)}
              placeholder="Backend, Sprint, Roadmap"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Key notes or achievements..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-md transition-all"
            >
              {editingLog ? "Update Log" : "Save Manual Log"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
