import React, { createContext, useContext, useState, useEffect } from 'react';
import type { EventCategory, ThemeMeta, ThemeContextType } from './types';
import { EVENT_THEMES } from './themes';

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const AVAILABLE_CATEGORIES: Array<{ id: EventCategory; name: string; iconName: string }> = [
  { id: 'default', name: 'Signature', iconName: 'Sparkles' },
  { id: 'wedding', name: 'Weddings', iconName: 'Heart' },
  { id: 'hackathon', name: 'Hackathons', iconName: 'Code' },
  { id: 'corporate', name: 'Corporate', iconName: 'Briefcase' },
  { id: 'birthday', name: 'Birthdays', iconName: 'PartyPopper' },
  { id: 'conference', name: 'Conferences', iconName: 'Mic' },
  { id: 'exhibition', name: 'Exhibitions', iconName: 'GalleryVertical' },
  { id: 'cultural', name: 'Cultural', iconName: 'Palette' },
];

export const ThemeProvider: React.FC<{ children: React.ReactNode; defaultCategory?: EventCategory }> = ({
  children,
  defaultCategory = 'default',
}) => {
  const [activeCategory, setActiveCategory] = useState<EventCategory>(() => {
    const saved = localStorage.getItem('eventora_active_theme');
    return (saved && EVENT_THEMES[saved as EventCategory]) ? (saved as EventCategory) : defaultCategory;
  });

  const currentTheme: ThemeMeta = EVENT_THEMES[activeCategory] || EVENT_THEMES.default;

  // Apply theme tokens to root CSS variables dynamically
  useEffect(() => {
    const root = document.documentElement;
    const colors = currentTheme.colors;

    root.style.setProperty('--bg-primary', colors.bgPrimary);
    root.style.setProperty('--bg-surface', colors.bgSurface);
    root.style.setProperty('--bg-card', colors.bgCard);
    root.style.setProperty('--bg-subtle', colors.bgSubtle);

    root.style.setProperty('--text-primary', colors.textPrimary);
    root.style.setProperty('--text-secondary', colors.textSecondary);
    root.style.setProperty('--text-muted', colors.textMuted);

    root.style.setProperty('--accent-primary', colors.accentPrimary);
    root.style.setProperty('--accent-hover', colors.accentHover);
    root.style.setProperty('--accent-subtle', colors.accentSubtle);

    root.style.setProperty('--border-primary', colors.borderPrimary);
    root.style.setProperty('--border-focus', colors.borderFocus);

    root.style.setProperty('--badge-bg', colors.badgeBg);
    root.style.setProperty('--badge-text', colors.badgeText);

    root.style.setProperty('--card-shadow', currentTheme.cardShadow);
    root.style.setProperty('--font-serif', currentTheme.serifFont);
    root.style.setProperty('--font-sans', currentTheme.sansFont);

    // Set theme attribute on root element
    root.setAttribute('data-event-theme', activeCategory);

    if (currentTheme.isDark) {
      document.body.classList.add('dark');
    } else {
      document.body.classList.remove('dark');
    }

    localStorage.setItem('eventora_active_theme', activeCategory);
  }, [activeCategory, currentTheme]);

  const setCategory = (cat: EventCategory) => {
    if (EVENT_THEMES[cat]) {
      setActiveCategory(cat);
    }
  };

  const resetTheme = () => {
    setActiveCategory('default');
  };

  return (
    <ThemeContext.Provider
      value={{
        activeCategory,
        theme: currentTheme,
        setCategory,
        resetTheme,
        availableCategories: AVAILABLE_CATEGORIES,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useEventTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useEventTheme must be used within a ThemeProvider');
  }
  return context;
};
