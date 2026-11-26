import { describe, expect, it } from 'vitest';
import { formatMoney, formatNaira, koboToNaira, nairaToKobo } from './money';

describe('money helpers', () => {
  it('formats kobo as Naira', () => {
    const formatted = formatMoney(28500000);
    expect(formatted).toContain('285,000');
  });

  it('formats zero and invalid values', () => {
    expect(formatMoney(0)).toContain('0');
    expect(formatMoney(undefined)).toBe('—');
    expect(formatMoney(Number.NaN)).toBe('—');
  });

  it('converts naira to integer kobo', () => {
    expect(nairaToKobo(2500)).toBe(250000);
    expect(nairaToKobo(19.99)).toBe(1999);
    expect(nairaToKobo(0.1 + 0.2)).toBe(30);
  });

  it('converts kobo back to naira', () => {
    expect(koboToNaira(28500000)).toBe(285000);
    expect(koboToNaira(0)).toBe(0);
  });

  it('formats major units directly', () => {
    expect(formatNaira(1250)).toContain('1,250');
  });
});
