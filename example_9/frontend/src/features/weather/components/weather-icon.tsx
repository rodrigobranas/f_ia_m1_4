import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudRainWind,
  CloudSnow,
  CloudSun,
  HelpCircle,
  Sun,
  type LucideIcon,
} from 'lucide-react';
import type { WeatherIcon as WeatherIconType } from '../types';
import { cn } from '@/lib/utils';

const ICON_MAP: Record<WeatherIconType, LucideIcon> = {
  clear: Sun,
  'partly-cloudy': CloudSun,
  cloudy: Cloud,
  fog: CloudFog,
  drizzle: CloudDrizzle,
  rain: CloudRain,
  'rain-heavy': CloudRainWind,
  snow: CloudSnow,
  thunderstorm: CloudLightning,
  unknown: HelpCircle,
};

type WeatherIconProps = {
  icon: WeatherIconType;
  label: string;
  className?: string;
};

export function WeatherIcon({ icon, label, className }: WeatherIconProps) {
  const IconComponent = ICON_MAP[icon];
  return (
    <IconComponent
      role="img"
      aria-label={label}
      className={cn('text-primary', className)}
      strokeWidth={1.5}
    />
  );
}
