export type EventCategory =
  | 'default'
  | 'wedding'
  | 'hackathon'
  | 'corporate'
  | 'birthday'
  | 'conference'
  | 'exhibition'
  | 'cultural';

export interface ThemeColors {
  bgPrimary: string;
  bgSurface: string;
  bgCard: string;
  bgSubtle: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accentPrimary: string;
  accentHover: string;
  accentSubtle: string;
  borderPrimary: string;
  borderFocus: string;
  badgeBg: string;
  badgeText: string;
}

export interface ThemeMeta {
  id: EventCategory;
  name: string;
  tagline: string;
  vibe: string;
  serifFont: string;
  sansFont: string;
  isDark: boolean;
  colors: ThemeColors;
  cardShadow: string;
  decorativeShape: string;
}

export interface ThemeContextType {
  activeCategory: EventCategory;
  theme: ThemeMeta;
  setCategory: (category: EventCategory) => void;
  resetTheme: () => void;
  availableCategories: Array<{ id: EventCategory; name: string; iconName: string }>;
}
