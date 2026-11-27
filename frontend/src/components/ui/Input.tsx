import React from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  icon?: React.ReactNode;
  label?: string;
  helperText?: string;
  error?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ icon, label, helperText, error, className = '', id, style, ...props }, ref) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label
            htmlFor={inputId}
            style={{ color: 'var(--text-secondary)' }}
            className="block text-xs font-semibold uppercase tracking-wider"
          >
            {label}
          </label>
        )}

        <div className="relative flex items-center">
          {icon && (
            <div
              style={{ color: 'var(--text-muted)' }}
              className="absolute left-3.5 flex items-center pointer-events-none"
            >
              {icon}
            </div>
          )}
          <input
            ref={ref}
            id={inputId}
            style={{
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              borderColor: error ? '#DC2626' : 'var(--border-primary)',
              ...style,
            }}
            className={`w-full py-2.5 text-sm rounded-xl border focus:outline-none transition-all duration-200 placeholder:text-stone-400 ${
              icon ? 'pl-10 pr-4' : 'px-4'
            } ${className}`}
            {...props}
          />
        </div>

        {error ? (
          <p className="text-[11px] text-red-600 font-medium">{error}</p>
        ) : helperText ? (
          <p style={{ color: 'var(--text-muted)' }} className="text-[11px]">
            {helperText}
          </p>
        ) : null}
      </div>
    );
  }
);

Input.displayName = 'Input';
