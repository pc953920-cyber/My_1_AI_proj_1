import React from "react";
import {
  Code2,
  Users,
  Palette,
  BookOpen,
  Mail,
  Coffee,
  Briefcase,
  FolderGit2,
  Flame,
  CheckCircle2,
  Clock,
  Sparkles,
  Zap,
  Target,
  LucideIcon
} from "lucide-react";

const ICON_MAP: Record<string, LucideIcon> = {
  Code2,
  Users,
  Palette,
  BookOpen,
  Mail,
  Coffee,
  Briefcase,
  FolderGit2,
  Flame,
  CheckCircle2,
  Clock,
  Sparkles,
  Zap,
  Target,
};

interface CategoryIconProps {
  name: string;
  className?: string;
}

export const CategoryIcon: React.FC<CategoryIconProps> = ({ name, className = "w-4 h-4" }) => {
  const IconComponent = ICON_MAP[name] || Clock;
  return <IconComponent className={className} />;
};

export const AVAILABLE_ICONS = [
  "Code2",
  "Users",
  "Palette",
  "BookOpen",
  "Mail",
  "Coffee",
  "Briefcase",
  "FolderGit2",
  "Flame",
  "Target",
  "Zap",
  "Sparkles"
];
