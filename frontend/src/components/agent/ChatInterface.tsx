import React, { useState, useEffect, useRef } from 'react';
import type { ChatMessage, CandidateVenueSummary } from '../../types/agent';
import { sendChatMessage, resumeChatWithApproval } from '../../api/chat';
import { ReasoningBadge } from './ReasoningBadge';
import { ChatVenueCard } from './ChatVenueCard';
import { HumanApprovalCard } from './HumanApprovalCard';
import { BookingReceiptCard } from './BookingReceiptCard';
import { useEventTheme } from '../../theme/ThemeContext';
import type { EventCategory } from '../../theme/types';
import {
  Send,
  Sparkles,
  Bot,
  User,
  Plus,
  MessageSquare,
  AlertCircle,
  Trash2,
  Cpu,
  Heart,
  Briefcase,
  PartyPopper,
  Star,
  TrendingDown,
  Calculator,
  Store,
} from 'lucide-react';

interface ChatInterfaceProps {
  initialQuery?: string;
  onClearInitialQuery?: () => void;
}

const INDIAN_QUICK_PROMPTS = [
  {
    category: 'hackathon' as EventCategory,
    label: 'Hackathon in Gwalior',
    icon: Cpu,
    prompt:
      'I need to organize a hackathon in Gwalior for 150 students. My budget is ₹80,000 and I need gigabit Wi-Fi, food, parking and projectors.',
  },
  {
    category: 'wedding' as EventCategory,
    label: 'Royal Wedding in Bhopal/Indore',
    icon: Heart,
    prompt:
      'Looking for a royal heritage palace or ballroom in Bhopal or Indore for a 500-guest destination wedding reception with mandap and royal lawns.',
  },
  {
    category: 'corporate' as EventCategory,
    label: 'AI Summit in New Delhi',
    icon: Briefcase,
    prompt:
      'Plan an executive AI leadership summit in New Delhi for 200 delegates with plenary AV, hybrid livestreaming, and executive luncheon.',
  },
  {
    category: 'birthday' as EventCategory,
    label: 'Celebration in Jabalpur',
    icon: PartyPopper,
    prompt:
      'Find an elegant celebration lawn in Jabalpur for an 80-guest milestone birthday banquet with live music setup.',
  },
];

interface SavedThread {
  id: string;
  title: string;
  timestamp: string;
  category?: EventCategory;
}

export const ChatInterface: React.FC<ChatInterfaceProps> = ({
  initialQuery,
  onClearInitialQuery,
}) => {
  const { theme, setCategory } = useEventTheme();

  const [threadId, setThreadId] = useState<string>(
    () => `thread_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`
  );

  const [savedThreads] = useState<SavedThread[]>([
    {
      id: 'thread_welcome',
      title: 'Gwalior Hackathon Planning',
      timestamp: 'Today',
      category: 'hackathon',
    },
    {
      id: 'thread_bhopal_wedding',
      title: 'Bhopal Heritage Palace Wedding',
      timestamp: 'Yesterday',
      category: 'wedding',
    },
  ]);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'agent',
      content:
        'Namaste! Welcome to **Eventora AI Concierge**.\n\nI am your autonomous multi-agent planning partner. Tell me about your upcoming gathering — whether a **regal destination wedding**, **24-hour tech hackathon**, **corporate leadership summit**, or **joyous milestone celebration** across India.\n\nI can verify real-time availability, calculate exact deterministic quotations, and prepare reservation proposals with human approval.',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const [inputText, setInputText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [reasoningStatus, setReasoningStatus] = useState<
    'thinking' | 'searching' | 'quoting' | 'approval_required' | 'confirmed' | 'idle'
  >('idle');
  const [reasoningLabel, setReasoningLabel] = useState<string | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, reasoningStatus]);

  // Handle external query pre-fill
  useEffect(() => {
    if (initialQuery) {
      setInputText(initialQuery);
      if (onClearInitialQuery) {
        onClearInitialQuery();
      }
    }
  }, [initialQuery, onClearInitialQuery]);

  // Reset / New Conversation
  const handleNewConversation = () => {
    const newId = `thread_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    setThreadId(newId);
    setMessages([
      {
        id: 'welcome_new',
        sender: 'agent',
        content:
          'Started a fresh planning session. How can I assist you in discovering extraordinary event spaces today?',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
    setError(null);
    setReasoningStatus('idle');
  };

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputText).trim();
    if (!text || isProcessing) return;

    setInputText('');
    setError(null);

    // Auto-detect event theme from text
    const textLower = text.toLowerCase();
    if (textLower.includes('hackathon') || textLower.includes('coding') || textLower.includes('tech')) {
      setCategory('hackathon');
    } else if (textLower.includes('wedding') || textLower.includes('mandap') || textLower.includes('shaadi')) {
      setCategory('wedding');
    } else if (textLower.includes('corporate') || textLower.includes('summit') || textLower.includes('conclave')) {
      setCategory('corporate');
    } else if (textLower.includes('birthday') || textLower.includes('celebration') || textLower.includes('party')) {
      setCategory('birthday');
    }

    // 1. Add User Message
    const userMsg: ChatMessage = {
      id: `usr_${Date.now()}`,
      sender: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setMessages((prev) => [...prev, userMsg]);

    // 2. Set dynamic reasoning state
    setIsProcessing(true);
    setReasoningStatus('thinking');
    setReasoningLabel('Eventora LangGraph Multi-Agent Orchestration...');

    try {
      const response = await sendChatMessage({
        message: text,
        thread_id: threadId,
      });

      setReasoningStatus('idle');
      setReasoningLabel(undefined);

      // 3. Add Agent Message
      const agentMsg: ChatMessage = {
        id: `agent_${Date.now()}`,
        sender: 'agent',
        content: response.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        candidateVenues: response.candidate_venues,
        approvalRequired: response.approval_required,
        draftBooking: response.draft_booking || undefined,
        activeQuote: response.active_quote || undefined,
        budgetScenarios: (response.budget_scenarios as any) || undefined,
        recommendedVendors: (response.recommended_vendors as any) || undefined,
      };

      setMessages((prev) => [...prev, agentMsg]);

      if (response.approval_required) {
        setReasoningStatus('approval_required');
        setReasoningLabel('Human Verification Required for Database Lock');
      }
    } catch (err: any) {
      setError(err.message || 'AI Concierge encountered an error communicating with agent backend');
      setReasoningStatus('idle');
    } finally {
      setIsProcessing(false);
    }
  };

  // Resume Chat after Human Approval or Rejection
  const handleApprovalResume = async (approved: boolean, feedback: string) => {
    setIsProcessing(true);
    setReasoningStatus('quoting');
    setReasoningLabel(
      approved ? 'ACID Transaction Commit in Progress...' : 'Processing Rejection Feedback...'
    );

    try {
      const response = await resumeChatWithApproval(threadId, {
        decision: approved ? 'approved' : 'rejected',
        notes: feedback,
      });

      const followUpMsg: ChatMessage = {
        id: `agent_resume_${Date.now()}`,
        sender: 'agent',
        content: response.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        draftBooking: response.confirmed_booking || response.draft_booking || undefined,
      };

      setMessages((prev) => [...prev, followUpMsg]);

      if (approved && response.confirmed_booking) {
        setReasoningStatus('confirmed');
        setReasoningLabel('Reservation Finalized & Slot Locked in Database');
      } else {
        setReasoningStatus('idle');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to resume workflow after approval decision');
      setReasoningStatus('idle');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: 'var(--border-primary)',
        boxShadow: 'var(--card-shadow)',
      }}
      className="rounded-3xl border overflow-hidden max-w-7xl mx-auto flex flex-col md:flex-row h-[780px] max-h-[85vh] transition-colors duration-300"
    >
      {/* Sidebar: Conversation Sessions & Quick Launchers */}
      <div
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-primary)',
        }}
        className="w-full md:w-72 border-r flex flex-col justify-between p-4 flex-shrink-0 hidden sm:flex"
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bot style={{ color: 'var(--accent-primary)' }} className="w-4 h-4" />
              <span
                style={{ color: 'var(--text-primary)' }}
                className="text-xs uppercase font-semibold tracking-wider"
              >
                AI Conversations
              </span>
            </div>

            <button
              type="button"
              onClick={handleNewConversation}
              style={{
                backgroundColor: 'var(--accent-subtle)',
                color: 'var(--accent-hover)',
                borderColor: 'var(--border-primary)',
              }}
              className="p-1.5 rounded-xl border hover:opacity-80 transition-all cursor-pointer"
              title="Start New Conversation"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* New Chat Primary Button */}
          <button
            type="button"
            onClick={handleNewConversation}
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: '#FFFFFF',
            }}
            className="w-full py-2 px-3 rounded-2xl text-xs font-semibold flex items-center justify-center gap-2 shadow-sm hover:opacity-90 transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Event Conversation</span>
          </button>

          {/* Session History List */}
          <div className="space-y-1 pt-2">
            <span
              style={{ color: 'var(--text-muted)' }}
              className="text-[10px] uppercase font-semibold tracking-wider block px-2 mb-1"
            >
              Recent Planning Sessions
            </span>
            {savedThreads.map((t) => (
              <div
                key={t.id}
                style={{
                  backgroundColor: t.id === threadId ? 'var(--accent-subtle)' : 'transparent',
                  color: t.id === threadId ? 'var(--accent-hover)' : 'var(--text-secondary)',
                }}
                className="p-2.5 rounded-xl flex items-center gap-2 text-xs font-medium cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition-colors group"
              >
                <MessageSquare className="w-3.5 h-3.5 opacity-70 flex-shrink-0" />
                <span className="truncate flex-1">{t.title}</span>
                <span style={{ color: 'var(--text-muted)' }} className="text-[10px]">
                  {t.timestamp}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Sidebar Footer Status */}
        <div
          className="pt-3 border-t text-[11px] space-y-2"
          style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
        >
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>LangGraph Multi-Agent Connected</span>
          </div>
          <div className="truncate">Active Theme: <span className="font-semibold">{theme.name}</span></div>
        </div>
      </div>

      {/* Main Chat Flow Area */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Top Chat Header */}
        <div
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-primary)',
          }}
          className="px-5 py-3.5 border-b flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: '#FFFFFF',
              }}
              className="w-9 h-9 rounded-xl flex items-center justify-center shadow-sm"
            >
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3
                  style={{ color: 'var(--text-primary)' }}
                  className="text-sm font-bold leading-tight"
                >
                  Eventora Agentic AI Concierge
                </h3>
                <span
                  style={{
                    backgroundColor: 'var(--badge-bg)',
                    color: 'var(--badge-text)',
                  }}
                  className="px-2 py-0.2 rounded-full text-[10px] font-semibold uppercase"
                >
                  v2.0 Orchestrator
                </span>
              </div>
              <p style={{ color: 'var(--text-muted)' }} className="text-[11px]">
                Deterministic quotations, hybrid semantic vector search, and HITL authorization
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleNewConversation}
            style={{ color: 'var(--text-muted)' }}
            className="p-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
            title="Clear Chat"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>

        {/* Dynamic Reasoning Progress Badge */}
        {reasoningStatus !== 'idle' && (
          <div className="px-5 py-2 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
            <ReasoningBadge status={reasoningStatus} label={reasoningLabel} />
          </div>
        )}

        {/* Messages Stream Container */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {error && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-2xl text-xs text-rose-600 dark:text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {messages.map((msg) => {
            const isUser = msg.sender === 'user';
            return (
              <div
                key={msg.id}
                className={`flex gap-3 max-w-3xl ${isUser ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}
              >
                {/* Avatar Icon */}
                <div
                  style={
                    isUser
                      ? {
                          backgroundColor: 'var(--bg-subtle)',
                          borderColor: 'var(--border-primary)',
                          color: 'var(--text-primary)',
                        }
                      : {
                          backgroundColor: 'var(--accent-primary)',
                          color: '#FFFFFF',
                        }
                  }
                  className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 border shadow-sm text-xs mt-1"
                >
                  {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4 text-white" />}
                </div>

                {/* Message Bubble */}
                <div className="space-y-3 flex-1 min-w-0">
                  <div
                    style={
                      isUser
                        ? {
                            backgroundColor: 'var(--accent-primary)',
                            color: '#FFFFFF',
                          }
                        : {
                            backgroundColor: 'var(--bg-card)',
                            borderColor: 'var(--border-primary)',
                            color: 'var(--text-primary)',
                          }
                    }
                    className={`p-4 rounded-2xl text-xs sm:text-sm leading-relaxed whitespace-pre-line shadow-sm border ${
                      isUser ? 'rounded-tr-none' : 'rounded-tl-none'
                    }`}
                  >
                    {msg.content}
                  </div>

                  {/* Candidate Venue Cards if emitted by LangGraph agent */}
                  {msg.candidateVenues && msg.candidateVenues.length > 0 && (
                    <div className="space-y-2 pt-1">
                      <div
                        style={{ color: 'var(--text-muted)' }}
                        className="text-[11px] uppercase tracking-wider font-semibold"
                      >
                        Recommended Landmark Spaces ({msg.candidateVenues.length})
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {msg.candidateVenues.map((cv: CandidateVenueSummary) => (
                          <ChatVenueCard
                            key={cv.venue_id}
                            venue={cv}
                            onSelectVenue={(vName) =>
                              handleSendMessage(`I want to explore booking ${vName}. Please check available dates and calculate a quotation.`)
                            }
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Budget Scenarios Comparison Card if emitted */}
                  {msg.budgetScenarios && msg.budgetScenarios.length > 0 && (
                    <div className="space-y-2 pt-1">
                      <div
                        style={{ color: 'var(--text-muted)' }}
                        className="text-[11px] uppercase tracking-wider font-semibold flex items-center gap-1.5"
                      >
                        <Calculator className="w-3.5 h-3.5" />
                        <span>Optimized Budget Scenarios ({msg.budgetScenarios.length})</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        {msg.budgetScenarios.map((plan: any) => (
                          <div
                            key={plan.plan_id}
                            style={{
                              backgroundColor: 'var(--bg-surface)',
                              borderColor: 'var(--border-primary)',
                            }}
                            className="p-3.5 rounded-2xl border space-y-2 transition-all hover:border-[var(--accent-primary)] shadow-sm"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                                {plan.plan_name ? plan.plan_name.split(':')[0] : 'Scenario'}
                              </span>
                              {plan.budget_variance > 0 && (
                                <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded-md flex items-center gap-0.5">
                                  <TrendingDown className="w-2.5 h-2.5" />
                                  <span>-₹{Math.round(plan.budget_variance).toLocaleString('en-IN')}</span>
                                </span>
                              )}
                            </div>
                            <div className="text-sm font-bold" style={{ color: 'var(--accent-primary)' }}>
                              ₹{Math.round(plan.total_estimated_cost).toLocaleString('en-IN')}
                            </div>
                            <p className="text-[11px] leading-tight font-light line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
                              {plan.strategy_summary}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Vendor Recommendations Card if emitted */}
                  {msg.recommendedVendors && msg.recommendedVendors.length > 0 && (
                    <div className="space-y-2 pt-1">
                      <div
                        style={{ color: 'var(--text-muted)' }}
                        className="text-[11px] uppercase tracking-wider font-semibold flex items-center gap-1.5"
                      >
                        <Store className="w-3.5 h-3.5" />
                        <span>Verified Event Partners ({msg.recommendedVendors.length})</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {msg.recommendedVendors.slice(0, 4).map((vendor: any) => (
                          <div
                            key={vendor.id}
                            style={{
                              backgroundColor: 'var(--bg-surface)',
                              borderColor: 'var(--border-primary)',
                            }}
                            className="p-3.5 rounded-2xl border space-y-1.5 transition-all hover:border-[var(--accent-primary)] shadow-sm"
                          >
                            <div className="flex items-start justify-between gap-1">
                              <h5 className="text-xs font-semibold line-clamp-1" style={{ color: 'var(--text-primary)' }}>
                                {vendor.name}
                              </h5>
                              <span className="text-[10px] font-bold flex items-center gap-0.5 text-amber-500">
                                <Star className="w-2.5 h-2.5 fill-current" />
                                <span>{(vendor.rating || 4.8).toFixed(1)}</span>
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-[10px]" style={{ color: 'var(--text-muted)' }}>
                              <span>{vendor.category_name || 'Vendor Partner'}</span>
                              <span>•</span>
                              <span>{vendor.city}</span>
                            </div>
                            <div className="text-xs font-bold" style={{ color: 'var(--accent-primary)' }}>
                              Base: ₹{vendor.base_price ? Math.round(vendor.base_price).toLocaleString('en-IN') : 'Quote'}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Human-in-the-Loop Approval Card if draft booking is pending approval */}
                  {msg.approvalRequired && msg.draftBooking && (
                    <HumanApprovalCard
                      draftBooking={msg.draftBooking}
                      quote={msg.activeQuote}
                      onApprove={(notes) => handleApprovalResume(true, notes)}
                      onReject={(reason) => handleApprovalResume(false, reason)}
                      isSubmitting={isProcessing}
                    />
                  )}

                  {/* Booking Receipt Card if booking is confirmed */}
                  {msg.draftBooking && msg.draftBooking.status === 'CONFIRMED' && (
                    <BookingReceiptCard booking={msg.draftBooking} />
                  )}

                  {/* Timestamp */}
                  <div
                    style={{ color: 'var(--text-muted)' }}
                    className={`text-[10px] ${isUser ? 'text-right' : 'text-left'}`}
                  >
                    {msg.timestamp}
                  </div>
                </div>
              </div>
            );
          })}

          <div ref={messagesEndRef} />
        </div>

        {/* Quick Suggestion Prompt Chips */}
        {messages.length <= 2 && (
          <div
            className="px-5 py-2.5 border-t overflow-x-auto scrollbar-none flex gap-2"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            {INDIAN_QUICK_PROMPTS.map((qp, idx) => {
              const Icon = qp.icon;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSendMessage(qp.prompt)}
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-primary)',
                    color: 'var(--text-secondary)',
                  }}
                  className="px-3 py-1.5 rounded-full text-xs font-medium border flex items-center gap-1.5 whitespace-nowrap hover:border-current hover:opacity-90 transition-all cursor-pointer"
                >
                  <Icon className="w-3.5 h-3.5 text-current" />
                  <span>{qp.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Input Bar Form */}
        <div
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-primary)',
          }}
          className="p-4 border-t"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Ask Eventora about venues, dates, capacity, or quotations in India..."
              disabled={isProcessing}
              style={{
                backgroundColor: 'var(--bg-input)',
                borderColor: 'var(--border-primary)',
                color: 'var(--text-primary)',
              }}
              className="flex-1 px-4 py-3 rounded-2xl border text-xs sm:text-sm placeholder:opacity-50 focus:outline-none focus:border-current transition-all"
            />

            <button
              type="submit"
              disabled={!inputText.trim() || isProcessing}
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: '#FFFFFF',
              }}
              className="p-3 rounded-2xl shadow-sm hover:opacity-90 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center flex-shrink-0"
              title="Send Message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
