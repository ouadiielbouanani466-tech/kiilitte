import {
  CarFront,
  Trophy,
  Sparkles,
  PawPrint,
  Flame,
  Gamepad2,
  Clapperboard,
  Cpu,
  Globe2,
  Shuffle,
  Zap,
  Crown,
  Brain,
  Compass,
  Shield,
  CalendarCheck2,
  type LucideIcon,
} from 'lucide-react';

const ICONS: Record<string, LucideIcon> = {
  CarFront,
  Trophy,
  Sparkles,
  PawPrint,
  Flame,
  Gamepad2,
  Clapperboard,
  Cpu,
  Globe2,
  Shuffle,
  Zap,
  Crown,
  Brain,
  Compass,
  Shield,
  CalendarCheck2,
};

export function DynamicIcon({
  name,
  className = 'w-5 h-5',
  strokeWidth = 2,
}: {
  name: string;
  className?: string;
  strokeWidth?: number;
}) {
  const Icon = ICONS[name] ?? Sparkles;
  return <Icon className={className} strokeWidth={strokeWidth} />;
}
