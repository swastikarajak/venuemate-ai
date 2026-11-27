import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'sage';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  isLoading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  icon,
  iconPosition = 'left',
  isLoading = false,
  className = '',
  disabled,
  style,
  ...props
}) => {
  const sizeClasses = {
    sm: 'px-3.5 py-1.5 text-xs font-medium rounded-lg gap-1.5',
    md: 'px-5 py-2.5 text-sm font-medium rounded-xl gap-2',
    lg: 'px-7 py-3.5 text-base font-semibold rounded-2xl gap-2.5',
  };

  const getVariantStyles = (): { className: string; style?: React.CSSProperties } => {
    switch (variant) {
      case 'primary':
        return {
          className: 'text-white shadow-sm transition-all duration-300 hover:opacity-95 active:scale-[0.98]',
          style: {
            backgroundColor: 'var(--accent-primary)',
          },
        };
      case 'secondary':
        return {
          className: 'transition-all duration-300 border hover:opacity-90 active:scale-[0.98]',
          style: {
            backgroundColor: 'var(--bg-subtle)',
            color: 'var(--text-primary)',
            borderColor: 'var(--border-primary)',
          },
        };
      case 'outline':
        return {
          className: 'bg-transparent border transition-all duration-300 hover:opacity-80 active:scale-[0.98]',
          style: {
            borderColor: 'var(--border-primary)',
            color: 'var(--text-primary)',
          },
        };
      case 'ghost':
        return {
          className: 'bg-transparent transition-all duration-300 hover:opacity-80 active:scale-[0.98]',
          style: {
            color: 'var(--text-secondary)',
          },
        };
      case 'sage':
        return {
          className: 'bg-[#87947C] hover:bg-[#35483A] text-white shadow-sm transition-all duration-300 active:scale-[0.98]',
        };
      default:
        return { className: '' };
    }
  };

  const variantStyle = getVariantStyles();

  return (
    <button
      disabled={disabled || isLoading}
      style={{ ...variantStyle.style, ...style }}
      className={`inline-flex items-center justify-center cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed select-none ${sizeClasses[size]} ${variantStyle.className} ${className}`}
      {...props}
    >
      {isLoading ? (
        <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-1" />
      ) : (
        icon && iconPosition === 'left' && <span className="flex-shrink-0">{icon}</span>
      )}
      <span>{children}</span>
      {!isLoading && icon && iconPosition === 'right' && (
        <span className="flex-shrink-0">{icon}</span>
      )}
    </button>
  );
};
