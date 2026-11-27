import React from 'react';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'theme' | 'sage' | 'outline';
  size?: 'sm' | 'md';
  icon?: React.ReactNode;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'theme',
  size = 'md',
  icon,
  className = '',
  style,
  ...props
}) => {
  const sizeClasses = {
    sm: 'px-2 py-0.5 text-[10px] gap-1',
    md: 'px-3 py-1 text-xs gap-1.5',
  };

  const getStyles = () => {
    if (variant === 'sage') {
      return {
        className: 'bg-[#E9EFE6] text-[#35483A] border border-[#87947C]/30',
      };
    }
    if (variant === 'outline') {
      return {
        className: 'border bg-transparent',
        style: {
          borderColor: 'var(--border-primary)',
          color: 'var(--text-secondary)',
        },
      };
    }
    // Default theme badge
    return {
      className: 'border',
      style: {
        backgroundColor: 'var(--badge-bg)',
        color: 'var(--badge-text)',
        borderColor: 'var(--border-primary)',
      },
    };
  };

  const badgeStyle = getStyles();

  return (
    <span
      style={{ ...badgeStyle.style, ...style }}
      className={`inline-flex items-center font-medium rounded-full tracking-wide uppercase select-none ${sizeClasses[size]} ${badgeStyle.className} ${className}`}
      {...props}
    >
      {icon && <span className="flex-shrink-0">{icon}</span>}
      <span>{children}</span>
    </span>
  );
};
