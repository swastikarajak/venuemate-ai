import React from 'react';
import { useEventTheme } from '../../theme/ThemeContext';
import type { EventCategory } from '../../theme/types';
import {
  Sparkles,
  Heart,
  Code2,
  Briefcase,
  PartyPopper,
  Mic,
  GalleryVertical,
  Palette,
  RotateCcw,
} from 'lucide-react';

export const ThemeSwitcherBar: React.FC = () => {
  const { activeCategory, theme, setCategory, resetTheme, availableCategories } = useEventTheme();

  const getIcon = (id: EventCategory) => {
    switch (id) {
      case 'wedding':
        return <Heart className="w-3.5 h-3.5" />;
      case 'hackathon':
        return <Code2 className="w-3.5 h-3.5" />;
      case 'corporate':
        return <Briefcase className="w-3.5 h-3.5" />;
      case 'birthday':
        return <PartyPopper className="w-3.5 h-3.5" />;
      case 'conference':
        return <Mic className="w-3.5 h-3.5" />;
      case 'exhibition':
        return <GalleryVertical className="w-3.5 h-3.5" />;
      case 'cultural':
        return <Palette className="w-3.5 h-3.5" />;
      case 'default':
      default:
        return <Sparkles className="w-3.5 h-3.5" />;
    }
  };

  return (
    <div
      style={{
        backgroundColor: 'var(--bg-card)',
        borderColor: 'var(--border-primary)',
        boxShadow: 'var(--card-shadow)',
      }}
      className="p-3 sm:p-4 rounded-2xl border transition-all duration-300"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <div
            style={{
              backgroundColor: 'var(--badge-bg)',
              color: 'var(--badge-text)',
            }}
            className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
          >
            {getIcon(activeCategory)}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span
                style={{ color: 'var(--text-primary)' }}
                className="text-xs lg:text-sm font-bold uppercase tracking-wider"
              >
                Dynamic Event Theme:
              </span>
              <span
                style={{
                  color: 'var(--accent-primary)',
                  fontFamily: 'var(--font-serif)',
                }}
                className="text-sm lg:text-base font-semibold italic"
              >
                {theme.name}
              </span>
            </div>
            <p style={{ color: 'var(--text-muted)' }} className="text-xs lg:text-[13px] leading-none mt-0.5">
              {theme.tagline} • <span className="italic">{theme.vibe}</span>
            </p>
          </div>
        </div>

        {activeCategory !== 'default' && (
          <button
            type="button"
            onClick={resetTheme}
            style={{ color: 'var(--text-secondary)' }}
            className="flex items-center gap-1.5 text-xs lg:text-sm px-3 py-1.5 rounded-lg border border-transparent hover:border-current transition-all cursor-pointer self-start sm:self-auto"
            title="Reset to Eventora Signature theme"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Theme</span>
          </button>
        )}
      </div>

      {/* Categories Horizontal Selector */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {availableCategories.map((cat) => {
          const isActive = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              style={
                isActive
                  ? {
                      backgroundColor: 'var(--accent-primary)',
                      color: '#FFFFFF',
                    }
                  : {
                      backgroundColor: 'var(--bg-surface)',
                      color: 'var(--text-secondary)',
                      borderColor: 'var(--border-primary)',
                    }
              }
              className={`flex-shrink-0 flex items-center gap-1.5 px-3.5 py-2 text-xs lg:text-sm font-medium rounded-xl border transition-all duration-200 cursor-pointer ${
                isActive ? 'shadow-sm font-semibold' : 'hover:opacity-85'
              }`}
            >
              {getIcon(cat.id)}
              <span>{cat.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
