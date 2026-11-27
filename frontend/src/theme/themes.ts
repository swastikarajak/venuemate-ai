import type { EventCategory, ThemeMeta } from './types';

export const EVENT_THEMES: Record<EventCategory, ThemeMeta> = {
  // 1. Eventora Signature Default Theme (Minimalist, Warm Editorial, Sage & Cream)
  default: {
    id: 'default',
    name: 'Eventora Signature',
    tagline: 'The Art of Extraordinary Spaces',
    vibe: 'Warm, calm, editorial, hospitality-inspired',
    serifFont: "'Cormorant Garamond', 'Playfair Display', serif",
    sansFont: "'Plus Jakarta Sans', system-ui, sans-serif",
    isDark: false,
    cardShadow: '0 8px 30px rgba(41, 42, 38, 0.05)',
    decorativeShape: 'rounded-2xl',
    colors: {
      bgPrimary: '#F2EFE7',      // Warm cream
      bgSurface: '#FAF9F6',      // Soft white
      bgCard: '#FFFFFF',         // Crisp clean card
      bgSubtle: '#E8E4DA',       // Soft neutral beige
      textPrimary: '#292A26',    // Charcoal
      textSecondary: '#59574E',  // Muted charcoal
      textMuted: '#8C8B83',      // Muted grey
      accentPrimary: '#87947C',  // Primary sage green
      accentHover: '#35483A',    // Deep forest green
      accentSubtle: '#E5EADF',   // Tinted sage mist
      borderPrimary: '#DCD5C5',  // Beige border
      borderFocus: '#87947C',    // Sage border focus
      badgeBg: '#E9EFE6',        // Soft sage badge
      badgeText: '#35483A',      // Forest green badge text
    },
  },

  // 2. Wedding Theme (Romantic, Luxurious Ivory, Soft Blush & Gold Accents)
  wedding: {
    id: 'wedding',
    name: 'Weddings & Nuptials',
    tagline: 'Timeless Romance, Curated Grandeur',
    vibe: 'Romantic, poetic, champagne & dusty rose elegance',
    serifFont: "'Playfair Display', 'Cormorant Garamond', serif",
    sansFont: "'Plus Jakarta Sans', system-ui, sans-serif",
    isDark: false,
    cardShadow: '0 10px 35px rgba(184, 142, 137, 0.08)',
    decorativeShape: 'rounded-3xl',
    colors: {
      bgPrimary: '#FAF6F0',      // Ivory silk
      bgSurface: '#FFFDF9',      // Pure porcelain
      bgCard: '#FFFFFF',         // Wedding card
      bgSubtle: '#F4ECE4',       // Warm champagne mist
      textPrimary: '#2C2325',    // Deep espresso rose
      textSecondary: '#6B5859',  // Dusty mauve brown
      textMuted: '#A39293',      // Soft blush grey
      accentPrimary: '#C28E87',  // Dusty rose / Antique blush
      accentHover: '#8A554E',    // Deep burgundy rose
      accentSubtle: '#FCEFEB',   // Softest petal pink
      borderPrimary: '#EAD9D4',  // Delicate blush border
      borderFocus: '#C28E87',    // Antique blush focus
      badgeBg: '#F8EBE8',        // Champagne blush badge
      badgeText: '#7B4C46',      // Deep rose text
    },
  },

  // 3. Hackathon / Tech Event Theme (Modern, Geometric, Deep Indigo & Electric Blue)
  hackathon: {
    id: 'hackathon',
    name: 'Hackathons & Innovation',
    tagline: 'Code, Innovate, Build the Future',
    vibe: 'Sleek, focused, geometric electric blue & dark navy',
    serifFont: "'Plus Jakarta Sans', system-ui, sans-serif",
    sansFont: "'Plus Jakarta Sans', monospace, sans-serif",
    isDark: true,
    cardShadow: '0 12px 35px rgba(0, 0, 0, 0.45)',
    decorativeShape: 'rounded-xl',
    colors: {
      bgPrimary: '#0A0F1D',      // Deep midnight navy
      bgSurface: '#121A2E',      // Dark slate navy
      bgCard: '#17223B',         // Tech card
      bgSubtle: '#1D2A47',       // Elevated panel
      textPrimary: '#F8FAFC',    // Crisp white
      textSecondary: '#94A3B8',  // Cool metallic grey
      textMuted: '#64748B',      // Code comment grey
      accentPrimary: '#38BDF8',  // Electric cyan / blue
      accentHover: '#0284C7',    // Deep cyan
      accentSubtle: '#0F3354',   // Electric glow
      borderPrimary: '#2A3B5C',  // Grid border
      borderFocus: '#38BDF8',    // Cyan focus
      badgeBg: '#0C2D48',        // Blue terminal badge
      badgeText: '#7DD3FC',      // Cyan glow text
    },
  },

  // 4. Corporate Event Theme (Executive, Slate, Navy & Structured Precision)
  corporate: {
    id: 'corporate',
    name: 'Corporate & Summits',
    tagline: 'Flawless Executive Execution',
    vibe: 'Prestigious, structured, architectural precision',
    serifFont: "'Cormorant Garamond', 'Playfair Display', serif",
    sansFont: "'Plus Jakarta Sans', system-ui, sans-serif",
    isDark: false,
    cardShadow: '0 8px 25px rgba(30, 41, 59, 0.06)',
    decorativeShape: 'rounded-xl',
    colors: {
      bgPrimary: '#F8FAFC',      // Crisp executive off-white
      bgSurface: '#FFFFFF',      // Pure white
      bgCard: '#FFFFFF',         // Card white
      bgSubtle: '#EEF2F6',       // Cool grey tone
      textPrimary: '#0F172A',    // Midnight slate
      textSecondary: '#475569',  // Cool corporate slate
      textMuted: '#94A3B8',      // Light slate
      accentPrimary: '#2563EB',  // Royal corporate cobalt
      accentHover: '#1D4ED8',    // Deep cobalt
      accentSubtle: '#EFF6FF',   // Executive tint
      borderPrimary: '#E2E8F0',  // Minimal slate border
      borderFocus: '#2563EB',    // Cobalt focus
      badgeBg: '#E0E7FF',        // Executive badge
      badgeText: '#1E40AF',      // Deep navy text
    },
  },

  // 5. Birthday / Celebration Theme (Joyful Peach, Coral & Warm Champagne)
  birthday: {
    id: 'birthday',
    name: 'Birthdays & Private Parties',
    tagline: 'Life’s Golden Moments, Celebrated',
    vibe: 'Joyful, warm, peach and soft coral festivities',
    serifFont: "'Playfair Display', 'Cormorant Garamond', serif",
    sansFont: "'Plus Jakarta Sans', system-ui, sans-serif",
    isDark: false,
    cardShadow: '0 10px 30px rgba(235, 131, 107, 0.09)',
    decorativeShape: 'rounded-2xl',
    colors: {
      bgPrimary: '#FDF7F2',      // Warm peach cream
      bgSurface: '#FFFBF7',      // Soft champagne
      bgCard: '#FFFFFF',         // Clean card
      bgSubtle: '#F9ECE3',       // Subdued apricot
      textPrimary: '#2E221E',    // Deep warm bark
      textSecondary: '#6E554D',  // Muted clay
      textMuted: '#A88D84',      // Soft rosewood
      accentPrimary: '#E76F51',  // Vibrant terracotta coral
      accentHover: '#C75135',    // Deep coral
      accentSubtle: '#FDEAE4',   // Peach glow
      borderPrimary: '#F1D9CE',  // Peach blush border
      borderFocus: '#E76F51',    // Coral focus
      badgeBg: '#FCE7DF',        // Celebratory badge
      badgeText: '#A34129',      // Deep coral text
    },
  },

  // 6. Conference / Seminar Theme (Academic Forest Green, Slate & Structured Knowledge)
  conference: {
    id: 'conference',
    name: 'Conferences & Seminars',
    tagline: 'Where Thought Leaders Convene',
    vibe: 'Authoritative, academic, forest green & polished slate',
    serifFont: "'Cormorant Garamond', serif",
    sansFont: "'Plus Jakarta Sans', system-ui, sans-serif",
    isDark: false,
    cardShadow: '0 8px 30px rgba(30, 63, 32, 0.06)',
    decorativeShape: 'rounded-xl',
    colors: {
      bgPrimary: '#F5F7F5',      // Forest mist off-white
      bgSurface: '#FFFFFF',      // Pure white
      bgCard: '#FFFFFF',         // Structured card
      bgSubtle: '#E9EFE9',       // Pale sage tint
      textPrimary: '#172A1B',    // Dark forest charcoal
      textSecondary: '#3C5241',  // Deep sage
      textMuted: '#7A8F7F',      // Muted pine
      accentPrimary: '#2E5B37',  // Academic forest green
      accentHover: '#1B3A22',    // Deep pine
      accentSubtle: '#E2ECE3',   // Subtle green wash
      borderPrimary: '#D4E0D6',  // Forest mist border
      borderFocus: '#2E5B37',    // Forest focus
      badgeBg: '#E2ECE3',        // Academic badge
      badgeText: '#1B3A22',      // Pine text
    },
  },

  // 7. Exhibition / Product Launch Theme (Contemporary Minimalist Monochrome & Silver)
  exhibition: {
    id: 'exhibition',
    name: 'Exhibitions & Launches',
    tagline: 'High-Impact Architectural Showcases',
    vibe: 'Contemporary, gallery-grade, monochrome & silver sophistication',
    serifFont: "'Playfair Display', 'Cormorant Garamond', serif",
    sansFont: "'Plus Jakarta Sans', system-ui, sans-serif",
    isDark: false,
    cardShadow: '0 12px 40px rgba(24, 24, 27, 0.08)',
    decorativeShape: 'rounded-none',
    colors: {
      bgPrimary: '#F4F4F5',      // Architectural cool off-white
      bgSurface: '#FFFFFF',      // Gallery white
      bgCard: '#FFFFFF',         // Monolithic card
      bgSubtle: '#E4E4E7',       // Brushed concrete
      textPrimary: '#09090B',    // Obsidian black
      textSecondary: '#3F3F46',  // Deep zinc
      textMuted: '#71717A',      // Neutral stone
      accentPrimary: '#18181B',  // High-contrast obsidian
      accentHover: '#27272A',    // Deep graphite
      accentSubtle: '#E4E4E7',   // Silver mist
      borderPrimary: '#D4D4D8',  // Gallery line
      borderFocus: '#09090B',    // Black precision line
      badgeBg: '#18181B',        // Obsidian badge
      badgeText: '#FAFAFA',      // White text
    },
  },

  // 8. Social / Cultural Event Theme (Warm Terracotta, Earthy Mustard & Heritage Ochre)
  cultural: {
    id: 'cultural',
    name: 'Cultural & Heritage Gatherings',
    tagline: 'Art, Heritage & Soulful Celebrations',
    vibe: 'Earth-rooted, warm terracotta, artisanal ochre & olive',
    serifFont: "'Cormorant Garamond', 'Playfair Display', serif",
    sansFont: "'Plus Jakarta Sans', system-ui, sans-serif",
    isDark: false,
    cardShadow: '0 10px 30px rgba(184, 80, 42, 0.07)',
    decorativeShape: 'rounded-2xl',
    colors: {
      bgPrimary: '#F7F2EC',      // Warm sun-baked earth
      bgSurface: '#FFFDF9',      // Heritage cream
      bgCard: '#FFFFFF',         // Artisanal card
      bgSubtle: '#EDE2D5',       // Sandstone
      textPrimary: '#382216',    // Deep teak brown
      textSecondary: '#6E4E37',  // Rich ochre brown
      textMuted: '#9E7E65',      // Earthy sienna
      accentPrimary: '#B8502A',  // Warm terracotta
      accentHover: '#8A3416',    // Deep terracotta red
      accentSubtle: '#FCEFE9',   // Terracotta wash
      borderPrimary: '#DFCEBD',  // Sandstone border
      borderFocus: '#B8502A',    // Terracotta focus
      badgeBg: '#F7E7D9',        // Heritage badge
      badgeText: '#7B2E14',      // Deep red-earth text
    },
  },
};
