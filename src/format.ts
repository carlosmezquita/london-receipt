import { MAX_MONEY, type Visa } from './engine/offer';

const sterling = new Intl.NumberFormat('en-GB', {
  style: 'currency', currency: 'GBP', minimumFractionDigits: 2, maximumFractionDigits: 2,
});

export function money(pence: number): string {
  return sterling.format(pence === 0 ? 0 : pence / 100).replace(/\.00$/, '');
}

/** Annual pence to a monthly average, rounding half a penny away from zero. */
export function monthlyPence(annualPence: number): number {
  return Math.sign(annualPence) * Math.floor((Math.abs(annualPence) + 6) / 12);
}

export function plainGBP(pence: number): string {
  const pounds = String(Math.floor(pence / 100));
  const pennies = String(pence % 100).padStart(2, '0').replace(/0+$/, '');
  return pennies ? `${pounds}.${pennies}` : pounds;
}

export function parseGBP(text: string): number | null {
  if (!/^\d+(?:\.\d{1,2})?$/.test(text)) return null;
  const [pounds, fraction = ''] = text.split('.');
  const pence = Number(pounds + fraction.padEnd(2, '0'));
  return Number.isSafeInteger(pence) && pence <= MAX_MONEY ? pence : null;
}

export const visaLabels: Record<Visa, string> = {
  none: 'None',
  'small-3yr': 'Small sponsor · 3 years · Outside UK',
  'student-3yr': 'Small sponsor · 3 years · Student switch (ISC exempt)',
  'large-5yr': 'Medium/large sponsor · 5 years · Outside UK',
};
