import React from 'react';
import type { Venue } from '../../types/venue';
import type { SelectedLocation } from '../../types/location';
import type { EventCategory } from '../../theme/types';
import { HeroSection } from './HeroSection';
import { BrandNarrativeSection } from './BrandNarrativeSection';
import { EventCategoriesSection } from './EventCategoriesSection';
import { FeaturedVenuesSection } from './FeaturedVenuesSection';
import { AIPlannerSection } from './AIPlannerSection';
import { HowItWorksSection } from './HowItWorksSection';
import { PopularCitiesSection } from './PopularCitiesSection';
import { VenueOwnerCTASection } from './VenueOwnerCTASection';
import { TestimonialsSection } from './TestimonialsSection';
import { FAQSection } from './FAQSection';

interface LandingPageProps {
  onExploreVenues: (filters?: {
    city?: string;
    locationDetail?: SelectedLocation;
    category?: string;
    query?: string;
  }) => void;
  onOpenAIPlanner: (query?: string) => void;
  onSelectVenue: (venue: Venue) => void;
  onSelectCategory: (category: EventCategory) => void;
  onOpenOwnerPortal: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onExploreVenues,
  onOpenAIPlanner,
  onSelectVenue,
  onSelectCategory,
  onOpenOwnerPortal,
}) => {
  return (
    <div className="space-y-4">
      {/* 1. Immersive Editorial Hero */}
      <HeroSection
        onExploreVenues={onExploreVenues}
        onOpenAIPlanner={onOpenAIPlanner}
        onSelectCategory={onSelectCategory}
      />

      {/* 2. Asymmetric Brand Narrative (Make Every Event Unforgettable) */}
      <BrandNarrativeSection onExploreVenues={() => onExploreVenues()} />

      {/* 3. Explore by Event Categories with Dynamic Theme Switching */}
      <EventCategoriesSection
        onSelectCategoryAndExplore={(cat) => {
          onSelectCategory(cat);
          onExploreVenues({ category: cat });
        }}
      />

      {/* 4. Curated Featured Venues Grid */}
      <FeaturedVenuesSection
        onSelectVenue={onSelectVenue}
        onExploreAll={() => onExploreVenues()}
      />

      {/* 5. Autonomous AI Event Planner Section */}
      <AIPlannerSection onPlanWithAI={onOpenAIPlanner} />

      {/* 6. Step-by-Step 'How It Works' Section */}
      <HowItWorksSection />

      {/* 7. Popular Indian Cities & Regional Destinations */}
      <PopularCitiesSection
        onSelectCity={(city) => onExploreVenues({ city })}
      />

      {/* 8. Venue Owner / Host Invitation CTA */}
      <VenueOwnerCTASection onOpenOwnerPortal={onOpenOwnerPortal} />

      {/* 9. Editorial Testimonials */}
      <TestimonialsSection />

      {/* 10. Frequently Asked Questions Accordion */}
      <FAQSection />
    </div>
  );
};
