import React from 'react';

export interface SectionHeaderProps {
  eyebrow?: string;
  title: string;
  italicWord?: string;
  description?: string;
  align?: 'left' | 'center';
  action?: React.ReactNode;
  className?: string;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  eyebrow,
  title,
  italicWord,
  description,
  align = 'left',
  action,
  className = '',
}) => {
  const isCenter = align === 'center';

  return (
    <div
      className={`flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8 sm:mb-12 ${
        isCenter ? 'text-center md:flex-col md:items-center' : 'text-left'
      } ${className}`}
    >
      <div className={`space-y-2.5 max-w-2xl ${isCenter ? 'mx-auto' : ''}`}>
        {eyebrow && (
          <div
            style={{ color: 'var(--accent-primary)' }}
            className="text-xs uppercase font-semibold tracking-widest flex items-center gap-2"
          >
            <span className="w-5 h-px bg-current opacity-60 inline-block" />
            <span>{eyebrow}</span>
          </div>
        )}

        <h2
          style={{
            fontFamily: 'var(--font-serif)',
            color: 'var(--text-primary)',
          }}
          className="text-3xl sm:text-4xl md:text-5xl font-normal tracking-tight leading-[1.15]"
        >
          {title}{' '}
          {italicWord && (
            <span
              style={{ color: 'var(--accent-primary)' }}
              className="italic font-serif font-light"
            >
              {italicWord}
            </span>
          )}
        </h2>

        {description && (
          <p
            style={{ color: 'var(--text-secondary)' }}
            className="text-sm sm:text-base leading-relaxed pt-1"
          >
            {description}
          </p>
        )}
      </div>

      {action && <div className="flex-shrink-0 pt-2 md:pt-0">{action}</div>}
    </div>
  );
};
