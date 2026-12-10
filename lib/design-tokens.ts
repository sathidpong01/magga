export const maggaTypography = {
  fontFamily: 'var(--font-magga), Tahoma, Arial, sans-serif',
  // Thai above/below-base marks need more space for body text, while display headings stay cohesive.
  lineHeight: 1.75,
  headingLineHeight: 1.3,
  weight: { body: 400, label: 500, emphasis: 600, heading: 700 },
  cardTitleHeight: "1.61rem",
  cardAuthorHeight: "1.365rem",
  cardStatsHeight: "1.4rem",
} as const;

export const maggaColors = {
  background: "#141416",
  midnightCanvas: "#0a0a0a",
  surface: "#1e1e22",
  charcoalSurface: "#1e1e22",
  surfaceElevated: "#26262c",
  surfaceAlt: "#24242a",
  surfaceMuted: "#17181c",
  ironSurface: "#262626",
  border: "rgba(255,255,255,0.08)",
  borderSubtle: "rgba(255,255,255,0.05)",
  borderStrong: "rgba(255,255,255,0.14)",
  softDivider: "#404040",
  textPrimary: "#f4f4f5",
  textSecondary: "#a1a1aa",
  textMuted: "#8b8b94",
  archiveGold: "#d97706",
  archiveGoldHover: "#f59e0b",
  archiveGoldSoft: "rgba(217, 119, 6, 0.15)",
  archiveGoldBorder: "rgba(217, 119, 6, 0.35)",
  adminGold: "#FABF06",
  trustEmerald: "#10b981",
  dangerRed: "#ef4444",
  dangerRedText: "#f87171",
} as const;

export const maggaRadii = {
  sm: 4,
  md: 8,
  card: 10,
  lg: 16,
  pill: 50,
} as const;

export const maggaShadows = {
  cardSurface: "0 4px 16px -2px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.05)",
  popoverDepth: "0 16px 40px -8px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.07)",
  cardHoverLift: "0 8px 24px -4px rgba(0, 0, 0, 0.5)",
  cardAmberHoverLift: "0 8px 24px -4px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(217, 119, 6, 0.35)",
  goldGlow: "0 0 20px rgba(217, 119, 6, 0.3)",
  authPanelDepth: "0 25px 60px rgba(0,0,0,0.5)",
  thumbnailLift: "0 4px 12px rgba(0,0,0,0.3)",
} as const;

export const maggaMotion = {
  standardFeedback: "0.3s cubic-bezier(0.4, 0, 0.2, 1)",
  quickState: "0.2s ease",
} as const;

// Shared geometry for content and its loading state.
export const maggaLayout = {
  readerHero: { columns: { xs: "minmax(0, 1fr) minmax(0, 2fr)", md: "256px minmax(0, 1fr)" }, rows: { md: "auto 1fr" }, columnGap: { xs: 2, md: 3 }, rowGap: { xs: 2, md: 1.5 } },
  mangaGrid: { spacing: { xs: 1.5, sm: 2, md: 3 }, columns: { xs: 6, sm: 6, md: 4, lg: 3 } },
  taxonomyGrid: { spacing: { xs: 1.5, sm: 2, md: 2.5 }, columns: { xs: 6, sm: 4, md: 3, lg: 2.4 } },
  reader: { gap: { xs: "8px", sm: "12px" }, maxWidth: { xs: "none", lg: "1000px" }, aspectRatio: "900 / 1273" },
} as const;
