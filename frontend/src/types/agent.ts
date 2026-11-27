import type { Booking, PriceQuote } from './booking';
import type { BudgetScenarioPlan } from './budget';
import type { Vendor } from './vendor';

export interface CandidateVenueSummary {
  venue_id: string;
  name: string;
  city: string;
  capacity_max: number;
  price_per_hour: number;
  similarity_score?: number;
  matched_reasons: string[];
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
