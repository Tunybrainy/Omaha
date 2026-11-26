/**
 * Single source of truth for brand identity. Names, marks, colours, contact
 * details and currency must not be hardcoded anywhere else in the app.
 * Colours are turned into CSS custom properties at runtime by `applyBrandTheme`.
 */
export const brand = {
  name: 'OMAHA',
  shortName: 'Omaha',
  legalName: 'Omaha Atelier Ltd.',
  tagline: 'Bags made to be kept.',
  description:
    'OMAHA is a Lagos atelier making quietly exceptional leather bags and small goods — cut, stitched and finished by hand in small batches.',
  foundedYear: 2019,
  logo: {
    wordmark: 'OMAHA',
    /** Optional image mark; the wordmark is used when this is empty. */
    mark: '',
  },
  currency: {
    code: 'NGN',
    symbol: '₦',
    locale: 'en-NG',
    /** All amounts are stored as integers in minor units (kobo). */
    minorUnits: 100,
  },
  colors: {
    bone: '#F1EDE5',
    paper: '#FBF8F3',
    ink: '#17150F',
    muted: '#6E675C',
    line: '#DBD4C6',
    accent: '#7B3A28',
    accentContrast: '#FBF8F3',
    success: '#3B5B4A',
    warning: '#8A6418',
    danger: '#8E2F2F',
  },
  fonts: {
    display: "'Instrument Serif', 'Iowan Old Style', Georgia, serif",
    sans: "'Inter', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif",
  },
  contact: {
    email: 'hello@omahabags.com',
    ordersEmail: 'orders@omahabags.com',
    phone: '+234 801 234 5678',
    whatsapp: '+2348012345678',
    addressLines: ['12 Ladoke Akintola Street', 'Ikoyi, Lagos 101233', 'Nigeria'],
    hours: 'Monday – Friday, 9:00 – 17:00 WAT',
  },
  social: [
    { label: 'Instagram', href: 'https://instagram.com' },
    { label: 'Pinterest', href: 'https://pinterest.com' },
    { label: 'TikTok', href: 'https://tiktok.com' },
  ],
  policies: {
    shippingSummary: 'Complimentary delivery within Lagos on orders over ₦250,000. Nationwide delivery in 2–5 working days.',
    returnsSummary: 'Unused pieces may be returned within 14 days of delivery in their original packaging.',
  },
} as const;

export type Brand = typeof brand;
