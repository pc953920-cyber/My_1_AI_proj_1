export interface Category {
  id: string;
  name: string;
  color: string; // Tailwind/Hex color
  icon: string; // Lucide icon name
  isDefault?: boolean;
}

export interface TaskPreset {
  id: string;
  title: string;
  categoryId: string;
  icon?: string;
  color?: string;
  tags?: string[];
}

export interface TimeLog {
  id: string;
  title: string;
  categoryId: string;
  startTime: number; // unix timestamp ms
  endTime: number; // unix timestamp ms
  durationSeconds: number;
  notes?: string;
  productivityScore?: number; // 1-5
  tags?: string[];
}

export interface ActiveSession {
  id: string;
  title: string;
  categoryId: string;
  startTime: number;
  pausedAt?: number | null;
  accumulatedSeconds: number;
  isPaused: boolean;
  notes?: string;
  tags?: string[];
}

export interface UserSettings {
  dailyGoalHours: number;
  autoLockMinutes: number;
  soundEnabled: boolean;
  timeFormat: '12h' | '24h';
}

export interface AppData {
  categories: Category[];
  presets: TaskPreset[];
  logs: TimeLog[];
  activeSession: ActiveSession | null;
  settings: UserSettings;
}

export interface AuthStatus {
  isPinSet: boolean;
  isAuthenticated: boolean;
}
