/** All monetary inputs and outputs are annual integer pence, except one-off visa fees. */
export const THRESHOLDS = {
  allowance: 1_257_000,
  basicBand: 3_770_000,
  taperStart: 10_000_000,
  taperEnd: 12_514_000,
  employeeNI: 1_257_000,
  upperNI: 5_027_000,
  employerNI: 500_000,
  pensionCap: 200_000,
  raise: 100_000,
} as const;

// Reserve headroom for a raise, exact percentage numerators and penny rounding.
export const MAX_MONEY = Math.floor(Number.MAX_SAFE_INTEGER / 1024);

const VISA_FEES = {
  none: { cos: 0, isc: 0, application: 0, ihs: 0 },
  'small-3yr': { cos: 52_500, isc: 48_000 * 3, application: 81_900, ihs: 103_500 * 3 },
  'student-3yr': { cos: 52_500, isc: 0, application: 94_300, ihs: 103_500 * 3 },
  'large-5yr': { cos: 52_500, isc: 132_000 * 5, application: 161_800, ihs: 103_500 * 5 },
} as const;

export type Visa = keyof typeof VISA_FEES;
export type Regime = '2026' | '2029';
export interface Offer {
  gross: number;
  sacrifice: number;
  regime: Regime;
  visa: Visa;
  /** Monthly costs in pence. Older links use the London examples. */
  rent?: number;
  travel?: number;
  loan?: Loan;
  postgraduate?: boolean;
}

export const loanThresholds = { '1': 26900, '2': 29385, '4': 33795, '5': 25000 } as const;
export type Loan = keyof typeof loanThresholds;
export const defaults = { rent: 150_000, travel: 18_000 } as const;
export const DEFAULT_OFFER: Readonly<Offer> = Object.freeze({
  gross: 6_500_000, sacrifice: 0, regime: '2026', visa: 'none',
});

export function isVisa(value: string): value is Visa {
  return Object.prototype.hasOwnProperty.call(VISA_FEES, value);
}

function validateMoney(value: number) {
  if (!Number.isSafeInteger(value) || value < 0 || value > MAX_MONEY) {
    throw new RangeError('Expected a non-negative amount in whole pence within the supported range.');
  }
}

function validateOffer({ gross, sacrifice, regime, visa }: Offer) {
  validateMoney(gross);
  validateMoney(sacrifice);
  if (sacrifice > gross) throw new RangeError('Pension sacrifice exceeds gross salary.');
  if (regime !== '2026' && regime !== '2029') throw new RangeError('Unknown pension regime.');
  if (!isVisa(visa)) throw new RangeError('Unknown visa preset.');
}

function payroll({ gross, sacrifice, regime, visa }: Offer) {
  const t = THRESHOLDS;
  const ani = gross - sacrifice;
  const lostAllowancePounds = Math.floor(Math.max(0, ani - t.taperStart) / 200);
  const allowance = Math.max(0, t.allowance - 100 * lostAllowancePounds);
  const taxable = Math.max(0, ani - allowance);
  const basic = Math.min(taxable, t.basicBand);
  const additional = Math.max(0, taxable - t.taperEnd);
  const higher = taxable - basic - additional;
  const incomeTax = Math.floor((20 * basic + 40 * higher + 45 * additional + 50) / 100);

  const exemptSacrifice = regime === '2026' ? sacrifice : Math.min(sacrifice, t.pensionCap);
  const niEarnings = gross - exemptSacrifice;
  const mainNI = Math.max(0, Math.min(niEarnings, t.upperNI) - t.employeeNI);
  const upperNI = Math.max(0, niEarnings - t.upperNI);
  // Integer hundredths of a penny: 50 rounds down for NI; 51 rounds up.
  const employeeNI = Math.floor((8 * mainNI + 2 * upperNI + 49) / 100);
  const employerNI = Math.floor((15 * Math.max(0, niEarnings - t.employerNI) + 49) / 100);

  const lines = VISA_FEES[visa];
  const sponsor = lines.cos + lines.isc;
  const applicant = lines.application + lines.ihs;
  return {
    ani, allowance, taxable, incomeTax, niEarnings, employeeNI, employerNI,
    bands: { basic, higher, additional, mainNI, upperNI },
    takeHome: ani - incomeTax - employeeNI,
    startupCost: gross + employerNI,
    fees: { ...lines, sponsor, applicant, total: sponsor + applicant },
  };
}

export function calculateOffer(offer: Offer) {
  validateOffer(offer);
  return payroll(offer);
}

export function raiseBreakdown(offer: Offer) {
  const current = calculateOffer(offer);
  const raised = payroll({ ...offer, gross: offer.gross + THRESHOLDS.raise });
  const cost = raised.startupCost - current.startupCost;
  const keep = raised.takeHome - current.takeHome;
  const incomeTax = raised.incomeTax - current.incomeTax;
  const employeeNI = raised.employeeNI - current.employeeNI;
  const employerNI = raised.employerNI - current.employerNI;
  const hmrc = incomeTax + employeeNI + employerNI;
  return {
    cost, keep, hmrc, incomeTax, employeeNI, employerNI,
    wedge: 100 * hmrc / cost,
    costPerNet: cost / keep,
  };
}

export function optimizeCliffSacrifice(gross: number) {
  validateMoney(gross);
  return Math.max(0, gross - THRESHOLDS.taperStart);
}
