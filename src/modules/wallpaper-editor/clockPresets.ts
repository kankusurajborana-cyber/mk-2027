import type {
  ClockCategory,
  ClockTemplateId,
  WallpaperClockConfig,
  WallpaperDesign,
} from '../../types/lifeos';

export const DEFAULT_CLOCK_CONFIG: WallpaperClockConfig = {
  enabled: true,
  category: 'automotive',
  templateId: 'auto-lime-carbon',
  timeFormat: '24h',
  showSeconds: true,
  showDate: true,
  showWeekday: true,
  showMonth: true,
  dateFormatStyle: 'full',
  timezone: 'local',
  timeX: 50,
  timeY: 22,
  dateX: 50,
  dateY: 13,
  fontFamily: 'Plus Jakarta Sans',
  timeFontSize: 56,
  dateFontSize: 13,
  clockScale: 1,
  color: '#F8FAFC',
  secondaryColor: '#A3E635',
  useGradient: true,
  gradientFrom: '#F8FAFC',
  gradientTo: '#A3E635',
  opacity: 0.96,
  shadow: true,
  shadowIntensity: 0.7,
};

export const TIMEZONE_OPTIONS: Array<{ id: string; label: string }> = [
  { id: 'local', label: 'Device Local Time' },
  { id: 'Asia/Kolkata', label: 'India (IST · Asia/Kolkata)' },
  { id: 'Asia/Dubai', label: 'Dubai (GST · Asia/Dubai)' },
  { id: 'Europe/London', label: 'London (GMT/BST)' },
  { id: 'Europe/Zurich', label: 'Zurich / Munich (CET)' },
  { id: 'America/New_York', label: 'New York (EST/EDT)' },
  { id: 'America/Los_Angeles', label: 'Los Angeles (PST/PDT)' },
  { id: 'Asia/Tokyo', label: 'Tokyo (JST)' },
  { id: 'Asia/Singapore', label: 'Singapore (SGT)' },
  { id: 'Australia/Sydney', label: 'Sydney (AEST)' },
];

export interface ClockTemplateMeta {
  id: ClockTemplateId;
  name: string;
  category: ClockCategory;
  badge: string;
  description: string;
  accentHex: string;
  defaults: Partial<WallpaperClockConfig>;
}

export const CLOCK_TEMPLATES: ClockTemplateMeta[] = [
  {
    id: 'digital-classic',
    name: 'Classic Flagship',
    category: 'digital',
    badge: 'Digital',
    description: 'Bold lock-screen numerals with crisp date header.',
    accentHex: '#38BDF8',
    defaults: {
      category: 'digital',
      templateId: 'digital-classic',
      fontFamily: 'Plus Jakarta Sans',
      timeFontSize: 64,
      dateFontSize: 13,
      timeX: 50,
      timeY: 22,
      dateX: 50,
      dateY: 14,
      color: '#F8FAFC',
      secondaryColor: '#38BDF8',
      useGradient: false,
    },
  },
  {
    id: 'digital-stacked',
    name: 'Stacked Kinetic',
    category: 'digital',
    badge: 'Digital',
    description: 'Giant two-line stacked hours over minutes.',
    accentHex: '#A855F7',
    defaults: {
      category: 'digital',
      templateId: 'digital-stacked',
      fontFamily: 'Plus Jakarta Sans',
      timeFontSize: 68,
      dateFontSize: 13,
      timeX: 50,
      timeY: 26,
      dateX: 50,
      dateY: 12,
      color: '#F8FAFC',
      secondaryColor: '#C084FC',
      useGradient: true,
      gradientFrom: '#F8FAFC',
      gradientTo: '#C084FC',
    },
  },
  {
    id: 'digital-glass-pill',
    name: 'Frosted HUD Pill',
    category: 'digital',
    badge: 'Digital',
    description: 'Translucent glass capsule with crisp telemetry.',
    accentHex: '#10B981',
    defaults: {
      category: 'digital',
      templateId: 'digital-glass-pill',
      fontFamily: 'JetBrains Mono',
      timeFontSize: 42,
      dateFontSize: 12,
      timeX: 50,
      timeY: 22,
      dateX: 50,
      dateY: 14,
      color: '#F8FAFC',
      secondaryColor: '#34D399',
      useGradient: false,
    },
  },
  {
    id: 'analogue-minimal',
    name: 'Swiss Minimal Dial',
    category: 'analogue',
    badge: 'Analogue',
    description: 'Clean baton indices with precision sweep hand.',
    accentHex: '#F8FAFC',
    defaults: {
      category: 'analogue',
      templateId: 'analogue-minimal',
      fontFamily: 'Plus Jakarta Sans',
      clockScale: 1,
      timeX: 50,
      timeY: 27,
      dateX: 50,
      dateY: 45,
      color: '#F8FAFC',
      secondaryColor: '#38BDF8',
      useGradient: false,
    },
  },
  {
    id: 'analogue-chronograph',
    name: 'Obsidian Chrono',
    category: 'analogue',
    badge: 'Analogue',
    description: 'Double-ringed luxury timepiece with gold accents.',
    accentHex: '#F59E0B',
    defaults: {
      category: 'analogue',
      templateId: 'analogue-chronograph',
      fontFamily: 'Playfair Display',
      clockScale: 1.05,
      timeX: 50,
      timeY: 27,
      dateX: 50,
      dateY: 46,
      color: '#F8FAFC',
      secondaryColor: '#F59E0B',
      useGradient: true,
      gradientFrom: '#FDE68A',
      gradientTo: '#F59E0B',
    },
  },
  {
    id: 'minimal-editorial',
    name: 'Editorial Serif',
    category: 'minimal',
    badge: 'Minimalist',
    description: 'High-fashion serif typography with wide letter spacing.',
    accentHex: '#EC4899',
    defaults: {
      category: 'minimal',
      templateId: 'minimal-editorial',
      fontFamily: 'Playfair Display',
      timeFontSize: 66,
      dateFontSize: 12,
      timeX: 50,
      timeY: 23,
      dateX: 50,
      dateY: 14,
      color: '#F8FAFC',
      secondaryColor: '#F472B6',
      useGradient: true,
      gradientFrom: '#FFF1F2',
      gradientTo: '#F472B6',
    },
  },
  {
    id: 'minimal-vertical',
    name: 'Architectural Split',
    category: 'minimal',
    badge: 'Minimalist',
    description: 'Thin hairline divider separating bold time & date.',
    accentHex: '#94A3B8',
    defaults: {
      category: 'minimal',
      templateId: 'minimal-vertical',
      fontFamily: 'Inter',
      timeFontSize: 56,
      dateFontSize: 12,
      timeX: 50,
      timeY: 22,
      dateX: 50,
      dateY: 31,
      color: '#F8FAFC',
      secondaryColor: '#CBD5E1',
      useGradient: false,
    },
  },
  {
    id: 'neon-cyber',
    name: 'Cyberpunk Glow',
    category: 'neon',
    badge: 'Futuristic Neon',
    description: 'Luminous cyan-magenta neon glow with mono numerals.',
    accentHex: '#22D3EE',
    defaults: {
      category: 'neon',
      templateId: 'neon-cyber',
      fontFamily: 'JetBrains Mono',
      timeFontSize: 52,
      dateFontSize: 12,
      timeX: 50,
      timeY: 23,
      dateX: 50,
      dateY: 14,
      color: '#22D3EE',
      secondaryColor: '#F472B6',
      useGradient: true,
      gradientFrom: '#22D3EE',
      gradientTo: '#E879F9',
      shadow: true,
      shadowIntensity: 0.95,
    },
  },
  {
    id: 'neon-hud-ring',
    name: 'Orbital HUD Arc',
    category: 'neon',
    badge: 'Futuristic Neon',
    description: 'Segmented progress arc synced to live seconds.',
    accentHex: '#A855F7',
    defaults: {
      category: 'neon',
      templateId: 'neon-hud-ring',
      fontFamily: 'JetBrains Mono',
      clockScale: 1.05,
      timeFontSize: 34,
      dateFontSize: 11,
      timeX: 50,
      timeY: 26,
      dateX: 50,
      dateY: 44,
      color: '#E9D5FF',
      secondaryColor: '#38BDF8',
      useGradient: true,
      gradientFrom: '#38BDF8',
      gradientTo: '#A855F7',
    },
  },
  {
    id: 'auto-m4-tachometer',
    name: 'M4 Motorsport Gauge',
    category: 'automotive',
    badge: 'Luxury Auto',
    description: 'BMW M-inspired tachometer arc + digital speed readout.',
    accentHex: '#FB7185',
    defaults: {
      category: 'automotive',
      templateId: 'auto-m4-tachometer',
      fontFamily: 'JetBrains Mono',
      clockScale: 1.08,
      timeFontSize: 38,
      dateFontSize: 11,
      timeX: 50,
      timeY: 25,
      dateX: 50,
      dateY: 43,
      color: '#F8FAFC',
      secondaryColor: '#FB7185',
      useGradient: true,
      gradientFrom: '#38BDF8',
      gradientTo: '#FB7185',
    },
  },
  {
    id: 'auto-lime-carbon',
    name: 'Lime Carbon M4',
    category: 'automotive',
    badge: 'Luxury Auto',
    description: 'Sao Paulo Lime cockpit bar with precision telemetry.',
    accentHex: '#A3E635',
    defaults: {
      category: 'automotive',
      templateId: 'auto-lime-carbon',
      fontFamily: 'Plus Jakarta Sans',
      timeFontSize: 56,
      dateFontSize: 12,
      timeX: 50,
      timeY: 22,
      dateX: 50,
      dateY: 13,
      color: '#F8FAFC',
      secondaryColor: '#A3E635',
      useGradient: true,
      gradientFrom: '#F8FAFC',
      gradientTo: '#A3E635',
    },
  },
];

export interface FormattedClockParts {
  hours24: number;
  hours12: number;
  minutes: number;
  seconds: number;
  hoursStr: string;
  minutesStr: string;
  secondsStr: string;
  period: string; // AM / PM or ''
  timeMain: string; // HH:MM
  weekday: string;
  month: string;
  day: string;
  year: string;
  dateLine: string;
  tzLabel: string;
}

export function getFormattedClockParts(
  now: Date,
  clock: WallpaperClockConfig
): FormattedClockParts {
  const tz = clock.timezone && clock.timezone !== 'local' ? clock.timezone : undefined;

  const partMap = (opts: Intl.DateTimeFormatOptions) => {
    const fmt = new Intl.DateTimeFormat('en-US', { ...opts, timeZone: tz });
    const out: Record<string, string> = {};
    for (const p of fmt.formatToParts(now)) {
      out[p.type] = p.value;
    }
    return out;
  };

  const t24 = partMap({
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
  const t12 = partMap({
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
  const dParts = partMap({
    weekday: 'long',
    month: clock.dateFormatStyle === 'compact' ? 'short' : 'long',
    day: '2-digit',
    year: 'numeric',
  });

  const hours24 = Number(t24.hour) || 0;
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  const minutes = Number(t24.minute) || 0;
  const seconds = Number(t24.second) || 0;

  const hoursStr = clock.timeFormat === '12h' ? String(hours12).padStart(2, '0') : t24.hour.padStart(2, '0');
  const minutesStr = t24.minute.padStart(2, '0');
  const secondsStr = t24.second.padStart(2, '0');
  const period = clock.timeFormat === '12h' ? (t12.dayPeriod || (hours24 >= 12 ? 'PM' : 'AM')).toUpperCase() : '';

  const weekday = (dParts.weekday || '').toUpperCase();
  const month = (dParts.month || '').toUpperCase();
  const day = dParts.day || '';
  const year = dParts.year || '';

  let dateLine = '';
  if (clock.dateFormatStyle === 'numeric') {
    const pieces = [clock.showWeekday ? weekday.slice(0, 3) : '', `${day}/${String(now.getMonth() + 1).padStart(2, '0')}/${year}`].filter(Boolean);
    dateLine = pieces.join(' · ');
  } else {
    const pieces: string[] = [];
    if (clock.showWeekday) pieces.push(weekday);
    if (clock.showMonth && month) pieces.push(`${month} ${day}`);
    else if (day) pieces.push(day);
    if (clock.dateFormatStyle === 'full' && year) pieces.push(year);
    dateLine = pieces.join(' · ');
  }

  const tzOption = TIMEZONE_OPTIONS.find((o) => o.id === clock.timezone);

  return {
    hours24,
    hours12,
    minutes,
    seconds,
    hoursStr,
    minutesStr,
    secondsStr,
    period,
    timeMain: `${hoursStr}:${minutesStr}`,
    weekday,
    month,
    day,
    year,
    dateLine,
    tzLabel: tzOption?.label || clock.timezone,
  };
}

const COLOR_PALETTES = [
  { color: '#F8FAFC', secondary: '#A3E635', from: '#F8FAFC', to: '#A3E635' },
  { color: '#F8FAFC', secondary: '#38BDF8', from: '#BAE6FD', to: '#38BDF8' },
  { color: '#FAF5FF', secondary: '#C084FC', from: '#F5D0FE', to: '#A855F7' },
  { color: '#ECFEFF', secondary: '#22D3EE', from: '#22D3EE', to: '#F472B6' },
  { color: '#FFFBEB', secondary: '#F59E0B', from: '#FDE68A', to: '#F59E0B' },
  { color: '#FFF1F2', secondary: '#FB7185', from: '#FECDD3', to: '#FB7185' },
];

const COMPOSITIONS: Array<{ timeX: number; timeY: number; dateX: number; dateY: number }> = [
  { timeX: 50, timeY: 22, dateX: 50, dateY: 13 },
  { timeX: 50, timeY: 25, dateX: 50, dateY: 36 },
  { timeX: 50, timeY: 18, dateX: 50, dateY: 28 },
  { timeX: 50, timeY: 72, dateX: 50, dateY: 62 },
  { timeX: 50, timeY: 30, dateX: 50, dateY: 16 },
];

export function randomizeClockWallpaper(current: WallpaperDesign): WallpaperDesign {
  const tpl = CLOCK_TEMPLATES[Math.floor(Math.random() * CLOCK_TEMPLATES.length)];
  const pal = COLOR_PALETTES[Math.floor(Math.random() * COLOR_PALETTES.length)];
  const comp = COMPOSITIONS[Math.floor(Math.random() * COMPOSITIONS.length)];
  const presets: WallpaperDesign['presetId'][] = ['bmw-lime', 'bmw-m4', 'bmw-dream', 'dream-horizon'];
  const gradients = ['obsidian-gold', 'midnight-sky', 'carbon-slate', 'alpine-emerald', 'twilight-steel', 'aurora-purple'];
  const usePreset = current.backgroundMode === 'upload' ? false : Math.random() > 0.35;

  const baseClock: WallpaperClockConfig = {
    ...DEFAULT_CLOCK_CONFIG,
    ...(current.clock || {}),
    ...tpl.defaults,
    enabled: true,
    timeX: comp.timeX,
    timeY: comp.timeY,
    dateX: comp.dateX,
    dateY: tpl.category === 'analogue' || tpl.id === 'neon-hud-ring' || tpl.id === 'auto-m4-tachometer'
      ? Math.min(88, comp.timeY + 17)
      : comp.dateY,
    color: pal.color,
    secondaryColor: pal.secondary,
    useGradient: Math.random() > 0.25,
    gradientFrom: pal.from,
    gradientTo: pal.to,
    shadow: true,
    shadowIntensity: 0.75,
  };

  return {
    ...current,
    backgroundMode: current.backgroundMode === 'upload' ? 'upload' : usePreset ? 'preset' : 'gradient',
    presetId: presets[Math.floor(Math.random() * presets.length)],
    gradientId: gradients[Math.floor(Math.random() * gradients.length)],
    vignette: Number((0.25 + Math.random() * 0.4).toFixed(2)),
    ambientGlow: Number((0.15 + Math.random() * 0.45).toFixed(2)),
    clock: baseClock,
    updatedAt: new Date().toISOString(),
  };
}
