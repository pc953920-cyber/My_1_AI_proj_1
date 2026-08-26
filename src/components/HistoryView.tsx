import React, { useState, useMemo } from "react";
import {
  ListTodo,
  Search,
  Filter,
  Plus,
  Trash2,
  Edit2,
  Download,
  Calendar,
  Clock,
  Star,
  FileSpreadsheet
} from "lucide-react";
import { TimeLog, Category } from "../types";
import { formatDurationHuman, formatClockTime, formatDateLabel, getCategoryById } from "../lib/utils";
import { CategoryIcon } from "./CategoryIcon";
import { ManualLogModal } from "./ManualLogModal";

interface HistoryViewProps {
  logs: TimeLog[];
  categories: Category[];
  onAddManualLog: (log: Omit<TimeLog, "id">) => void;
  onUpdateLog: (id: string, updates: Partial<TimeLog>) => void;
  onDeleteLog: (id: string) => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  logs,
  categories,
  onAddManualLog,
  onUpdateLog,
  onDeleteLog,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [editingLog, setEditingLog] = useState<TimeLog | null>(null);

  // Filter logs by search keyword and category
  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      const matchesCategory =
        categoryFilter === "all" || log.categoryId === categoryFilter;

      const q = searchQuery.toLowerCase();
      const matchesSearch =
        !searchQuery ||
        log.title.toLowerCase().includes(q) ||
        (log.notes && log.notes.toLowerCase().includes(q)) ||
        (log.tags && log.tags.some((t) => t.toLowerCase().includes(q)));

      return matchesCategory && matchesSearch;
    });
  }, [logs, searchQuery, categoryFilter]);

  // Group filtered logs by calendar date
  const groupedLogs = useMemo(() => {
    const groups: Array<{ dateKey: string; label: string; logs: TimeLog[]; totalSeconds: number }> = [];
    const map = new Map<string, TimeLog[]>();

    filteredLogs.forEach((log) => {
      const date = new Date(log.startTime);
      const dateKey = `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, "0")}-${date.getDate().toString().padStart(2, "0")}`;

      const existing = map.get(dateKey) || [];
      existing.push(log);
      map.set(dateKey, existing);
    });

    // Sort date keys descending
    const sortedKeys = Array.from(map.keys()).sort((a, b) => b.localeCompare(a));

    sortedKeys.forEach((key) => {
      const items = map.get(key) || [];
      const totalSec = items.reduce((acc, i) => acc + i.durationSeconds, 0);
      const firstTimestamp = items[0]?.startTime || Date.now();
      groups.push({
        dateKey: key,
        label: formatDateLabel(firstTimestamp),
        logs: items,
        totalSeconds: totalSec,
      });
    });

    return groups;
  }, [filteredLogs]);

  const totalFilteredSeconds = useMemo(
    () => filteredLogs.reduce((acc, l) => acc + l.durationSeconds, 0),
    [filteredLogs]
  );

  // Export to CSV
  const handleExportCSV = () => {
    if (logs.length === 0) return;

    const headers = ["Title", "Category", "Start Time", "End Time", "Duration (Minutes)", "Rating", "Notes", "Tags"];
    const rows = logs.map((log) => {
      const cat = getCategoryById(categories, log.categoryId);
      return [
        `"${log.title.replace(/"/g, '""')}"`,
        `"${cat.name.replace(/"/g, '""')}"`,
        `"${new Date(log.startTime).toISOString()}"`,
        `"${new Date(log.endTime).toISOString()}"`,
        (log.durationSeconds / 60).toFixed(1),
        log.productivityScore || 5,
        `"${(log.notes || "").replace(/"/g, '""')}"`,
        `"${(log.tags || []).join(", ")}"`,
      ];
    });

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `chronos_time_logs_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export to JSON
  const handleExportJSON = () => {
    if (logs.length === 0) return;
    const jsonStr = JSON.stringify(logs, null, 2);
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `chronos_time_logs_${new Date().toISOString().split("T")[0]}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 text-slate-100">
      {/* Control Toolbar */}
      <div className="bg-slate-900 border border-slate-800 p-4 sm:p-5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
            <ListTodo className="w-5 h-5 text-indigo-400" />
            <span>Detailed Timeline Logs</span>
          </h2>
          <p className="text-xs text-slate-400">
            {filteredLogs.length} total logged sessions • {formatDurationHuman(totalFilteredSeconds)} tracked
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Export Options */}
          <button
            type="button"
            onClick={handleExportCSV}
            title="Download CSV report"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium transition-all active:scale-95"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span>Export CSV</span>
          </button>

          {/* Manual Entry Button */}
          <button
            type="button"
            onClick={() => {
              setEditingLog(null);
              setIsManualModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-md shadow-indigo-600/20 transition-all active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Log Past Session</span>
          </button>
        </div>
      </div>

      {/* Filters: Search & Category */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search sessions by title, notes, or #tag..."
            className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3.5 py-2 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Grouped Logs List */}
      <div className="space-y-6">
        {groupedLogs.map((group) => (
          <div key={group.dateKey} className="space-y-2.5">
            {/* Group Header */}
            <div className="flex items-center justify-between px-2 py-1">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-indigo-400" />
                <span className="text-sm font-bold text-white tracking-tight">
                  {group.label}
                </span>
                <span className="text-xs text-slate-500 font-mono">
                  ({group.logs.length} {group.logs.length === 1 ? "session" : "sessions"})
                </span>
              </div>
              <span className="text-xs font-mono font-semibold text-indigo-300 bg-indigo-950/60 border border-indigo-500/20 px-2.5 py-0.5 rounded-full">
                {formatDurationHuman(group.totalSeconds)}
              </span>
            </div>

            {/* List of Sessions for this day */}
            <div className="space-y-2">
              {group.logs.map((log) => {
                const category = getCategoryById(categories, log.categoryId);
                return (
                  <div
                    key={log.id}
                    className="bg-slate-900/90 border border-slate-800/90 hover:border-slate-700/90 rounded-2xl p-4 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 group"
                  >
                    {/* Left Details */}
                    <div className="space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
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

                        <span className="text-xs text-slate-400 font-mono">
                          {formatClockTime(log.startTime)} – {formatClockTime(log.endTime)}
                        </span>

                        {log.productivityScore && (
                          <span className="inline-flex items-center gap-0.5 text-xs text-amber-400 font-semibold bg-amber-950/40 border border-amber-800/40 px-1.5 py-0.5 rounded">
                            <Star className="w-3 h-3 fill-amber-400" />
                            {log.productivityScore}
                          </span>
                        )}
                      </div>

                      <h4 className="text-sm sm:text-base font-semibold text-white">
                        {log.title}
                      </h4>

                      {log.notes && (
                        <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                          {log.notes}
                        </p>
                      )}

                      {log.tags && log.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-1">
                          {log.tags.map((tag, idx) => (
                            <span
                              key={idx}
                              className="text-[10px] bg-slate-950/80 border border-slate-800 text-slate-400 px-1.5 py-0.5 rounded"
                            >
                              #{tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Right Duration & Actions */}
                    <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-800/60">
                      <div className="text-left sm:text-right">
                        <div className="text-base sm:text-lg font-bold font-mono text-white">
                          {formatDurationHuman(log.durationSeconds)}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          {(log.durationSeconds / 3600).toFixed(2)}h
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div className="flex items-center gap-1 opacity-90 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingLog(log);
                            setIsManualModalOpen(true);
                          }}
                          title="Edit session"
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (confirm(`Delete session "${log.title}"?`)) {
                              onDeleteLog(log.id);
                            }
                          }}
                          title="Delete session"
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-950/80 text-slate-400 hover:text-rose-400 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}

        {groupedLogs.length === 0 && (
          <div className="text-center py-16 bg-slate-900/60 border border-slate-800 rounded-2xl p-8">
            <p className="text-sm text-slate-400 mb-3">No matching time logs found.</p>
            <button
              type="button"
              onClick={() => {
                setEditingLog(null);
                setIsManualModalOpen(true);
              }}
              className="text-xs font-medium text-indigo-400 hover:underline inline-flex items-center gap-1"
            >
              <Plus className="w-4 h-4" />
              Log a manual session
            </button>
          </div>
        )}
      </div>

      {/* Manual / Edit Modal */}
      {isManualModalOpen && (
        <ManualLogModal
          categories={categories}
          isOpen={isManualModalOpen}
          editingLog={editingLog}
          onClose={() => {
            setIsManualModalOpen(false);
            setEditingLog(null);
          }}
          onSave={(logData) => {
            if (editingLog) {
              onUpdateLog(editingLog.id, logData);
            } else {
              onAddManualLog(logData);
            }
          }}
        />
      )}
    </div>
  );
};
