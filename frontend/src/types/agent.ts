import type { Booking, PriceQuote } from './booking';
import type { BudgetScenarioPlan } from './budget';
import type { Vendor } from './vendor';

export interface CandidateVenueSummary {
  venue_id: string;
  name: string;
  city: string;
  source?: 'eventora_verified' | 'google_places' | 'openstreetmap';
  bookable_directly?: boolean;
  capacity_max: number | null;
  price_per_hour: number | null;
  capacity_status?: string | null;
  pricing_status?: string | null;
  rating?: number | null;
  google_maps_uri?: string | null;
  similarity_score?: number;
  matched_reasons: string[];
}

export interface ToolEventSummary {
  tool_name: string;
  status: 'started' | 'completed' | 'error';
  summary?: string | null;
  duration_ms?: number | null;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'agent';
  content: string;
  timestamp: string;
  candidateVenues?: CandidateVenueSummary[];
  activeQuote?: PriceQuote;
  draftBooking?: Booking;
  confirmedBooking?: Booking;
  approvalRequired?: boolean;
  budgetScenarios?: BudgetScenarioPlan[];
  recommendedVendors?: Vendor[];
  toolEvents?: ToolEventSummary[];
  clarificationQuestions?: string[];
  isStreaming?: boolean;
}

export interface ChatRequest {
  message: string;
  thread_id?: string;
  user_email?: string;
  user_name?: string;
}

export interface ChatResumeRequest {
  decision: 'approved' | 'rejected' | 'modify';
  notes?: string;
}

export interface ChatResponse {
  reply: string;
  thread_id: string;
  approval_required: boolean;
  draft_booking?: Booking | null;
  confirmed_booking?: Booking | null;
  candidate_venues: CandidateVenueSummary[];
  active_quote?: PriceQuote | null;
  next_step: string;
  budget_scenarios?: BudgetScenarioPlan[] | null;
  recommended_vendors?: Vendor[] | null;
}

export interface ChatThreadState {
  thread_id: string;
  next_nodes: string[];
  is_interrupted: boolean;
  created_at: string;
  human_approval?: {
    status: string;
    proposal_summary?: string;
    feedback_notes?: string;
  };
  active_quote?: PriceQuote;
  draft_booking?: Booking;
  confirmed_booking?: Booking;
}

export interface AIChatRequest {
  message: string;
  thread_id?: string;
  user_id?: string;
  user_email?: string;
  user_name?: string;
  event_type?: string;
}

export interface AIChatResponse {
  reply: string;
  thread_id: string;
  provider: string;
  model: string;
  approval_required: boolean;
  draft_booking?: Booking | null;
  confirmed_booking?: Booking | null;
  candidate_venues: CandidateVenueSummary[];
  active_quote?: PriceQuote | null;
  event_specs: Record<string, any>;
  budget_scenarios?: BudgetScenarioPlan[] | null;
  recommended_vendors?: Vendor[] | null;
  tool_events: ToolEventSummary[];
  clarification_questions: string[];
}

export interface ConversationThreadSummary {
  id: string;
  title: string;
  event_type?: string | null;
  message_count: number;
  last_message_at: string;
  created_at: string;
}

export interface ConversationMessageRecord {
  id: string;
  role: string;
  content: string;
  metadata_json: Record<string, any>;
  created_at: string;
}

export interface ConversationDetail {
  id: string;
  title: string;
  user_id: string;
  event_type?: string | null;
  event_specs: Record<string, any>;
  last_message_at: string;
  created_at: string;
  messages: ConversationMessageRecord[];
  tool_logs: ToolEventSummary[];
}
