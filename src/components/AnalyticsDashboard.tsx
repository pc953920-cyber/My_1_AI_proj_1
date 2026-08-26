import React, { useState, useMemo } from "react";
import {
  BarChart3,
  PieChart,
  Calendar,
  Clock,
  TrendingUp,
  Target,
  Flame,
  Award,
  Zap,
  CheckCircle2,
  Filter
} from "lucide-react";
import { TimeLog, Category, UserSettings } from "../types";
import { formatDurationHuman, getCategoryById } from "../lib/utils";
import { CategoryIcon } from "./CategoryIcon";

interface AnalyticsDashboardProps {
  logs: TimeLog[];
  categories: Category[];
  settings: UserSettings;
}

type TimeFilterRange = "today" | "yesterday" | "7days" | "30days" | "all";

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({
  logs,
  categories,
  settings,
}) => {
  const [rangeFilter, setRangeFilter] = useState<TimeFilterRange>("7days");
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);

  // Filter logs based on selected time window
  const filteredLogs = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const dayMs = 24 * 60 * 60 * 1000;

    return logs.filter((log) => {
      if (rangeFilter === "today") {
        return log.startTime >= startOfToday;
      }
      if (rangeFilter === "yesterday") {
        return log.startTime >= startOfToday - dayMs && log.startTime < startOfToday;
      }
      if (rangeFilter === "7days") {
        return log.startTime >= startOfToday - 6 * dayMs;
      }
      if (rangeFilter === "30days") {
        return log.startTime >= startOfToday - 29 * dayMs;
      }
      return true;
    });
  }, [logs, rangeFilter]);

  // Aggregate Metrics
  const totalSeconds = useMemo(
    () => filteredLogs.reduce((acc, log) => acc + log.durationSeconds, 0),
    [filteredLogs]
  );

  const totalSessions = filteredLogs.length;

  const averageProductivity = useMemo(() => {
    const scoredLogs = filteredLogs.filter((l) => l.productivityScore);
    if (scoredLogs.length === 0) return 0;
    const sum = scoredLogs.reduce((acc, l) => acc + (l.productivityScore || 0), 0);
    return Number((sum / scoredLogs.length).toFixed(1));
  }, [filteredLogs]);

  // Category Breakdown Aggregation
  const categoryStats = useMemo(() => {
    const map = new Map<string, { seconds: number; count: number }>();

    filteredLogs.forEach((log) => {
      const current = map.get(log.categoryId) || { seconds: 0, count: 0 };
      map.set(log.categoryId, {
        seconds: current.seconds + log.durationSeconds,
        count: current.count + 1,
      });
    });

    const result = Array.from(map.entries()).map(([catId, data]) => {
      const cat = getCategoryById(categories, catId);
      const percentage = totalSeconds > 0 ? (data.seconds / totalSeconds) * 100 : 0;
      return {
        category: cat,
        seconds: data.seconds,
        count: data.count,
        percentage,
      };
    });

    // Sort descending by total duration
    return result.sort((a, b) => b.seconds - a.seconds);
  }, [filteredLogs, categories, totalSeconds]);

  // Daily Trend Bars Aggregation (Past 7 or 14 days)
  const dailyTrends = useMemo(() => {
    const now = new Date();
    const daysToShow = rangeFilter === "30days" ? 14 : rangeFilter === "7days" ? 7 : 7;
    const days = [];

    for (let i = daysToShow - 1; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(now.getDate() - i);
      const dayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
      const dayEnd = dayStart + 24 * 60 * 60 * 1000;

      const dayLogs = logs.filter((l) => l.startTime >= dayStart && l.startTime < dayEnd);
      const daySeconds = dayLogs.reduce((acc, l) => acc + l.durationSeconds, 0);
      const dayHours = Number((daySeconds / 3600).toFixed(1));

      days.push({
        label: date.toLocaleDateString([], { weekday: "short", day: "numeric" }),
        dateStr: date.toISOString().split("T")[0],
        hours: dayHours,
        seconds: daySeconds,
        sessions: dayLogs.length,
      });
    }

    return days;
  }, [logs, rangeFilter]);

  const maxDailyHours = useMemo(() => {
    const maxVal = Math.max(...dailyTrends.map((d) => d.hours), settings.dailyGoalHours || 6);
    return Math.max(maxVal, 8);
  }, [dailyTrends, settings.dailyGoalHours]);

  // Productivity Rating Distribution
  const scoreCounts = useMemo(() => {
    const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    filteredLogs.forEach((l) => {
      const score = (l.productivityScore || 5) as 1 | 2 | 3 | 4 | 5;
      if (counts[score] !== undefined) counts[score]++;
    });
    return counts;
  }, [filteredLogs]);

  // Donut SVG circumference calculation
  const radius = 68;
  const circumference = 2 * Math.PI * radius;
  let cumulativeOffset = 0;

  return (
    <div className="space-y-6 text-slate-100">
      {/* Header & Filter Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-4 sm:p-5 rounded-2xl">
        <div>
          <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-indigo-400" />
            <span>Time Distribution & Productivity Analytics</span>
          </h2>
          <p className="text-xs text-slate-400">
            Deep breakdown of where your focus time is spent across categories and trends.
          </p>
        </div>

        {/* Range Selector */}
        <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 self-start sm:self-auto">
          {(
            [
              { id: "today", label: "Today" },
              { id: "yesterday", label: "Yesterday" },
              { id: "7days", label: "7 Days" },
              { id: "30days", label: "30 Days" },
              { id: "all", label: "All Time" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setRangeFilter(t.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                rangeFilter === t.id
                  ? "bg-indigo-600 text-white font-semibold shadow-sm"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Card 1: Total Duration */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Total Time Tracked</span>
            <Clock className="w-4 h-4 text-indigo-400" />
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-bold font-mono text-white tracking-tight">
              {formatDurationHuman(totalSeconds)}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              {(totalSeconds / 3600).toFixed(1)} focus hours
            </p>
          </div>
        </div>

        {/* Card 2: Completed Sessions */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Sessions Logged</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-bold font-mono text-white tracking-tight">
              {totalSessions}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Avg {totalSessions > 0 ? formatDurationHuman(Math.round(totalSeconds / totalSessions)) : "0m"} / session
            </p>
          </div>
        </div>

        {/* Card 3: Productivity Score */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Focus Flow Rating</span>
            <Flame className="w-4 h-4 text-amber-400" />
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-bold text-white tracking-tight flex items-baseline gap-1">
              <span>{averageProductivity > 0 ? averageProductivity : "—"}</span>
              <span className="text-xs text-slate-400">/ 5.0</span>
            </div>
            <p className="text-[11px] text-amber-300/80 mt-1">
              {averageProductivity >= 4.5
                ? "Optimal Flow State"
                : averageProductivity >= 3.5
                ? "Solid Focus"
                : "Active Progress"}
            </p>
          </div>
        </div>

        {/* Card 4: Top Category */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Primary Focus Category</span>
            <Award className="w-4 h-4 text-pink-400" />
          </div>
          <div>
            <div className="text-base sm:text-lg font-bold text-white truncate">
              {categoryStats[0]?.category.name || "None"}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              {categoryStats[0]
                ? `${categoryStats[0].percentage.toFixed(0)}% of tracked focus`
                : "No data in range"}
            </p>
          </div>
        </div>
      </div>

      {/* Main Visuals Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left / Donut Chart: Category Time Breakdown (5 cols) */}
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <PieChart className="w-4 h-4 text-indigo-400" />
                <span>Category Share</span>
              </h3>
              <span className="text-xs text-slate-400">{categoryStats.length} active</span>
            </div>

            {/* Donut SVG */}
            {totalSeconds > 0 ? (
              <div className="flex flex-col items-center justify-center my-4">
                <div className="relative w-48 h-48 flex items-center justify-center">
                  <svg className="w-48 h-48 transform -rotate-90" viewBox="0 0 180 180">
                    {/* Background ring */}
                    <circle
                      cx="90"
                      cy="90"
                      r={radius}
                      className="text-slate-800"
                      strokeWidth="22"
                      stroke="currentColor"
                      fill="none"
                    />

                    {/* Donut Segments */}
                    {categoryStats.map((stat, idx) => {
                      const segmentLength = (stat.percentage / 100) * circumference;
                      const offset = cumulativeOffset;
                      cumulativeOffset += segmentLength;

                      const isHovered = hoveredCategory === stat.category.id;

                      return (
                        <circle
                          key={stat.category.id}
                          cx="90"
                          cy="90"
                          r={radius}
                          stroke={stat.category.color}
                          strokeWidth={isHovered ? "26" : "22"}
                          strokeDasharray={`${segmentLength} ${circumference - segmentLength}`}
                          strokeDashoffset={-offset}
                          fill="none"
                          className="transition-all duration-300 cursor-pointer"
                          onMouseEnter={() => setHoveredCategory(stat.category.id)}
                          onMouseLeave={() => setHoveredCategory(null)}
                        />
                      );
                    })}
                  </svg>

                  {/* Donut Center Label */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-4">
                    <span className="text-xs text-slate-400">Total</span>
                    <span className="text-lg font-bold font-mono text-white">
                      {formatDurationHuman(totalSeconds)}
                    </span>
                  </div>
                </div>

                {/* Category Legend List */}
                <div className="w-full space-y-2 mt-4">
                  {categoryStats.map((stat) => {
                    const isHovered = hoveredCategory === stat.category.id;
                    return (
                      <div
                        key={stat.category.id}
                        onMouseEnter={() => setHoveredCategory(stat.category.id)}
                        onMouseLeave={() => setHoveredCategory(null)}
                        className={`flex items-center justify-between p-2 rounded-xl text-xs transition-all cursor-pointer ${
                          isHovered
                            ? "bg-slate-800 text-white"
                            : "hover:bg-slate-800/50 text-slate-300"
                        }`}
                      >
                        <div className="flex items-center gap-2 truncate pr-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: stat.category.color }}
                          />
                          <span className="font-medium truncate">{stat.category.name}</span>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-slate-400 font-mono text-[11px]">
                            {formatDurationHuman(stat.seconds)}
                          </span>
                          <span className="font-semibold text-white font-mono w-10 text-right">
                            {stat.percentage.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="text-center py-16 text-slate-500 text-xs">
                No time logs recorded in this period.
              </div>
            )}
          </div>
        </div>

        {/* Right / Daily Focus Trend Chart (7 cols) */}
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-indigo-400" />
                  <span>Daily Focus Duration (Hours)</span>
                </h3>
                <p className="text-[11px] text-slate-400">
                  Target goal: {settings.dailyGoalHours}h / day
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="w-3 h-0.5 bg-indigo-400 rounded" />
                <span className="text-slate-400">Tracked Hours</span>
              </div>
            </div>

            {/* Daily Bars Visualizer */}
            <div className="h-56 flex items-end gap-2 sm:gap-4 pt-6 pb-2 px-2">
              {dailyTrends.map((d, index) => {
                const heightPercent = Math.min(100, Math.max(6, (d.hours / maxDailyHours) * 100));
                const isTargetMet = d.hours >= (settings.dailyGoalHours || 6);

                return (
                  <div
                    key={index}
                    className="flex-1 flex flex-col items-center justify-end h-full group relative"
                  >
                    {/* Tooltip on Hover */}
                    <div className="absolute -top-10 bg-slate-950 border border-slate-700 text-white text-[10px] py-1 px-2 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-20 shadow-lg">
                      <span className="font-semibold">{d.label}</span>: {d.hours}h ({d.sessions} sessions)
                    </div>

                    {/* Value on top of bar */}
                    <span className="text-[10px] font-mono text-slate-400 mb-1 group-hover:text-white transition-colors">
                      {d.hours > 0 ? `${d.hours}h` : ""}
                    </span>

                    {/* Bar */}
                    <div className="w-full max-w-[42px] bg-slate-800/80 rounded-t-xl overflow-hidden flex flex-col justify-end h-full">
                      <div
                        className={`w-full rounded-t-xl transition-all duration-500 ${
                          isTargetMet
                            ? "bg-gradient-to-t from-indigo-600 to-indigo-400 group-hover:to-indigo-300"
                            : "bg-gradient-to-t from-slate-700 to-slate-500 group-hover:to-slate-400"
                        }`}
                        style={{ height: `${heightPercent}%` }}
                      />
                    </div>

                    {/* Date label */}
                    <span className="text-[10px] text-slate-400 mt-2 font-medium truncate w-full text-center">
                      {d.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Productivity Score Distribution */}
          <div className="pt-4 border-t border-slate-800 mt-4">
            <h4 className="text-xs font-semibold text-slate-300 mb-2">
              Productivity Flow Distribution
            </h4>
            <div className="grid grid-cols-5 gap-2 text-center">
              {[5, 4, 3, 2, 1].map((rating) => {
                const count = scoreCounts[rating as 1 | 2 | 3 | 4 | 5];
                const pct = totalSessions > 0 ? ((count / totalSessions) * 100).toFixed(0) : "0";
                return (
                  <div
                    key={rating}
                    className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-2"
                  >
                    <div className="text-xs text-amber-400 font-bold">
                      {rating} ★
                    </div>
                    <div className="text-sm font-semibold text-white font-mono mt-0.5">
                      {count}
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono">
                      {pct}%
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Comprehensive Category Details Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-lg">
        <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">
            Category Performance Matrix
          </h3>
          <span className="text-xs text-slate-400">
            {filteredLogs.length} total recorded items
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/60 text-slate-400 uppercase tracking-wider font-semibold border-b border-slate-800">
              <tr>
                <th className="px-5 py-3">Category</th>
                <th className="px-4 py-3">Total Time</th>
                <th className="px-4 py-3">Sessions</th>
                <th className="px-4 py-3">Avg Length</th>
                <th className="px-4 py-3">Share</th>
                <th className="px-5 py-3 text-right">Visual Bar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {categoryStats.map((item) => {
                const avgSec = item.count > 0 ? Math.round(item.seconds / item.count) : 0;
                return (
                  <tr key={item.category.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="px-5 py-3.5 flex items-center gap-2.5 font-medium text-white">
                      <span
                        className="w-3 h-3 rounded-md shrink-0 flex items-center justify-center text-[10px]"
                        style={{ backgroundColor: item.category.color }}
                      />
                      <span>{item.category.name}</span>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-slate-200">
                      {formatDurationHuman(item.seconds)}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-slate-300">
                      {item.count}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-slate-400">
                      {formatDurationHuman(avgSec)}
                    </td>
                    <td className="px-4 py-3.5 font-mono font-semibold text-indigo-300">
                      {item.percentage.toFixed(1)}%
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="w-24 sm:w-32 bg-slate-800 h-2 rounded-full overflow-hidden ml-auto">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${item.percentage}%`,
                            backgroundColor: item.category.color,
                          }}
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
