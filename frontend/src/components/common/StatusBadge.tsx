import React from 'react';

interface StatusBadgeProps {
  status: 'online' | 'offline' | 'checking' | 'connected' | 'disconnected' | 'unknown';
  label?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, label }) => {
  const isHealthy = status === 'online' || status === 'connected';
  const isChecking = status === 'checking';

  const dotColor = isHealthy
    ? 'bg-emerald-400'
    : isChecking
    ? 'bg-amber-400 animate-ping'
    : 'bg-rose-500';

  const badgeBg = isHealthy
    ? 'bg-emerald-950/60 text-emerald-300 border-emerald-800/60'
    : isChecking
    ? 'bg-amber-950/60 text-amber-300 border-amber-800/60'
    : 'bg-rose-950/60 text-rose-300 border-rose-800/60';

  return (
    <span
      className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium border transition-colors ${badgeBg}`}
    >
      <span className={`w-2 h-2 rounded-full ${dotColor}`} />
      <span>{label || status.toUpperCase()}</span>
    </span>
  );
};

