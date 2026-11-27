import React from 'react';
import { Sparkles, Brain, Calculator, ShieldAlert, CheckCircle2 } from 'lucide-react';

interface ReasoningBadgeProps {
  status: 'thinking' | 'searching' | 'quoting' | 'approval_required' | 'confirmed' | 'idle';
  label?: string;
}

export const ReasoningBadge: React.FC<ReasoningBadgeProps> = ({ status, label }) => {
  if (status === 'idle') return null;

  switch (status) {
    case 'searching':
      return (
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-purple-950/70 border border-purple-500/40 text-purple-200 text-xs font-medium animate-pulse shadow-sm">
          <Brain className="w-3.5 h-3.5 text-purple-400" />
          <span>{label || 'Querying ChromaDB Vector Store & Semantic Vibes...'}</span>
        </div>
      );
    case 'quoting':
      return (
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-950/70 border border-indigo-500/40 text-indigo-200 text-xs font-medium animate-pulse shadow-sm">
          <Calculator className="w-3.5 h-3.5 text-indigo-400" />
          <span>{label || 'Calculating Exact Deterministic Pricing Schedule...'}</span>
        </div>
      );
    case 'approval_required':
      return (
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-950/80 border border-amber-500/50 text-amber-200 text-xs font-bold shadow-md shadow-amber-500/10">
          <ShieldAlert className="w-4 h-4 text-amber-400 animate-bounce" />
          <span>{label || 'Paused at Human Approval Gate — Client Confirmation Required'}</span>
        </div>
      );
    case 'confirmed':
      return (
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-950/80 border border-emerald-500/50 text-emerald-200 text-xs font-bold shadow-md shadow-emerald-500/10">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{label || 'Reservation Confirmed & Locked via ACID Database Transaction'}</span>
        </div>
      );
    case 'thinking':
    default:
      return (
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-800/80 border border-slate-700/60 text-slate-300 text-xs font-medium animate-pulse">
          <Sparkles className="w-3.5 h-3.5 text-indigo-400 animate-spin" />
          <span>{label || 'LangGraph Supervisor Orchestrating Agents...'}</span>
        </div>
      );
  }
};
