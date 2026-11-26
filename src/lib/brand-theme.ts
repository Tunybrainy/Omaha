import { brand } from '@/config/brand';

/**
 * Project brand tokens onto :root so Tailwind theme colours (which reference
 * the --brand-* variables) resolve to values from src/config/brand.ts only.
 */
export function applyBrandTheme() {
  const root = document.documentElement;
  const { colors, fonts } = brand;

  const colorTokens: Record<string, string> = {
    '--brand-bone': colors.bone,
    '--brand-paper': colors.paper,
    '--brand-ink': colors.ink,
    '--brand-muted': colors.muted,
    '--brand-line': colors.line,
    '--brand-accent': colors.accent,
    '--brand-accent-contrast': colors.accentContrast,
    '--brand-success': colors.success,
    '--brand-warning': colors.warning,
    '--brand-danger': colors.danger,
  };

  for (const [token, value] of Object.entries(colorTokens)) {
    root.style.setProperty(token, value);
  }
  root.style.setProperty('--brand-font-display', fonts.display);
  root.style.setProperty('--brand-font-sans', fonts.sans);
}
