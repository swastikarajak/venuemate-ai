import { useState, useEffect } from 'react';
import { Navbar, type NavView } from './components/common/Navbar';
import { getSystemStatus } from './api/client';
import type { SystemStatus } from './types/api';
import type { Venue } from './types/venue';
import type { Booking } from './types/booking';

import { LandingPage } from './components/landing/LandingPage';
import { VenueExplorer } from './components/customer/VenueExplorer';
import { VenueDetailModal } from './components/customer/VenueDetailModal';
import { BudgetDashboard } from './components/budget/BudgetDashboard';
import { VendorMarketplace } from './components/vendor/VendorMarketplace';
import { ChatInterface } from './components/agent/ChatInterface';
import { CustomerDashboard } from './components/customer/CustomerDashboard';
import { OwnerDashboard } from './components/owner/OwnerDashboard';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { ThemeSwitcherBar } from './components/ui/ThemeSwitcherBar';
import { Footer } from './components/landing/Footer';
import { useEventTheme } from './theme/ThemeContext';

import { Bot, X, CheckCircle2 } from 'lucide-react';

export function App() {
  const [currentView, setCurrentView] = useState<NavView>('landing');
  const [status, setStatus] = useState<SystemStatus>({
    backend: 'checking',
    database: 'unknown',
    appName: 'Eventora',
    environment: 'production',
    lastChecked: null,
  });
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Cross-view state pass-through (e.g. from Explorer or Landing to Concierge)
  const [conciergeQuery, setConciergeQuery] = useState<string | undefined>(undefined);
  const [explorerFilters, setExplorerFilters] = useState<any>({});
  const [notification, setNotification] = useState<{ title: string; message: string } | null>(null);
  const [selectedVenueForModal, setSelectedVenueForModal] = useState<Venue | null>(null);

  const { setCategory } = useEventTheme();

  const checkStatus = async () => {
    setIsRefreshing(true);
    try {
      const res = await getSystemStatus();
      setStatus(res);
    } catch {
      setStatus({
        backend: 'offline',
        database: 'disconnected',
        appName: 'Eventora',
        environment: 'offline',
        lastChecked: new Date().toLocaleTimeString(),
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    checkStatus();
  }, []);

  const handleOpenConcierge = (venue?: Venue, customQuery?: string) => {
    if (venue) {
      setConciergeQuery(
        customQuery || `I would like to check availability and book ${venue.name} in ${venue.city}.`
      );
    } else if (customQuery) {
      setConciergeQuery(customQuery);
    }
    setCurrentView('concierge');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDraftCreated = (booking: Booking) => {
    setNotification({
      title: 'Tentative Reservation Proposal Drafted',
      message: `Booking #${booking.id.slice(0, 8)} is pending human approval. You can review it in the AI Planner or Host Dashboard.`,
    });
    setTimeout(() => setNotification(null), 8000);
  };

  return (
    <div
      style={{
        backgroundColor: 'var(--bg-primary)',
        color: 'var(--text-primary)',
      }}
      className="min-h-screen flex flex-col font-sans transition-colors duration-350 selection:bg-[#87947C]/30"
    >
      {/* Sticky Global Navigation */}
      <Navbar
        currentView={currentView}
        onViewChange={(view) => {
          setCurrentView(view);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        systemStatus={status}
        onRefresh={checkStatus}
        isRefreshing={isRefreshing}
      />

      {/* Global Toast Notification */}
      {notification && (
        <div
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-primary)',
            boxShadow: 'var(--card-shadow)',
          }}
          className="fixed top-24 right-6 z-50 max-w-md border rounded-2xl p-4 shadow-2xl animate-fade-in flex items-start gap-3"
        >
          <div
            style={{
              backgroundColor: 'var(--badge-bg)',
              color: 'var(--badge-text)',
            }}
            className="p-2 rounded-xl"
          >
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <h4 className="text-sm font-bold">{notification.title}</h4>
            <p
              style={{ color: 'var(--text-secondary)' }}
              className="text-xs mt-0.5 leading-relaxed"
            >
              {notification.message}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setNotification(null)}
            style={{ color: 'var(--text-muted)' }}
            className="hover:opacity-80 p-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main View Container */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 w-full space-y-8">
        {/* Dynamic Event Theme Switcher Bar for Live Theme Testing */}
        <ThemeSwitcherBar />

        {/* 1. Brand New Editorial Landing Page */}
        {currentView === 'landing' && (
          <LandingPage
            onExploreVenues={(landingFilters) => {
              if (landingFilters) {
                setExplorerFilters({
                  city: landingFilters.city,
                  locationDetail: landingFilters.locationDetail,
                  search_query: landingFilters.query || undefined,
                });
              }
              setCurrentView('explore');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenAIPlanner={(query) => handleOpenConcierge(undefined, query)}
            onSelectVenue={(venue) => setSelectedVenueForModal(venue)}
            onSelectCategory={(cat) => setCategory(cat)}
            onOpenOwnerPortal={() => {
              setCurrentView('owner');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {/* 2. Customer Venue Discovery Explorer */}
        {currentView === 'explore' && (
          <VenueExplorer
            initialFilters={explorerFilters}
            onOpenConciergeWithVenue={handleOpenConcierge}
            onBookingDraftCreated={handleDraftCreated}
          />
        )}

        {/* 2b. Intelligent Budget Optimizer Dashboard */}
        {currentView === 'budget' && (
          <BudgetDashboard
            onExploreVenues={() => {
              setCurrentView('explore');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {/* 2c. Event Vendor Marketplace & Recommendations */}
        {currentView === 'vendors' && (
          <VendorMarketplace />
        )}

        {/* 3. AI Concierge & HITL Interface */}
        {currentView === 'concierge' && (
          <ChatInterface
            initialQuery={conciergeQuery}
            onClearInitialQuery={() => setConciergeQuery(undefined)}
          />
        )}

        {/* 4. Customer Event Dashboard & Bookings */}
        {currentView === 'dashboard' && (
          <CustomerDashboard
            onOpenAIPlanner={(q) => handleOpenConcierge(undefined, q)}
            onSelectVenue={(venue) => setSelectedVenueForModal(venue)}
            onExploreVenues={() => {
              setCurrentView('explore');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {/* 5. Venue Operator Portal */}
        {currentView === 'owner' && <OwnerDashboard />}

        {/* 6. Platform Admin & Audit Dashboard */}
        {currentView === 'admin' && <AdminDashboard />}
      </main>

      {/* Venue Detail Modal triggered from Landing or Explorer */}
      {selectedVenueForModal && (
        <VenueDetailModal
          venue={selectedVenueForModal}
          onClose={() => setSelectedVenueForModal(null)}
          onBookingDraftCreated={(draft) => {
            handleDraftCreated(draft);
            setSelectedVenueForModal(null);
          }}
          onAskConcierge={(venue, prefill) => {
            setSelectedVenueForModal(null);
            handleOpenConcierge(venue, prefill);
          }}
        />
      )}

      {/* Persistent Floating AI Planner Summoner Button (when not on Concierge tab) */}
      {currentView !== 'concierge' && (
        <button
          type="button"
          onClick={() => {
            setCurrentView('concierge');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          style={{
            backgroundColor: 'var(--accent-primary)',
            color: '#FFFFFF',
          }}
          className="fixed bottom-6 right-6 z-40 px-4 py-3 font-semibold text-xs rounded-2xl shadow-xl flex items-center gap-2.5 transition-all hover:scale-105 cursor-pointer border border-white/20"
        >
          <div className="relative">
            <Bot className="w-5 h-5" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-400 rounded-full animate-ping" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-400 rounded-full" />
          </div>
          <span>Ask AI Planner</span>
        </button>
      )}

      {/* Editorial Footer */}
      <Footer
        onNavigate={(view) => {
          setCurrentView(view);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    </div>
  );
}
export default App;
