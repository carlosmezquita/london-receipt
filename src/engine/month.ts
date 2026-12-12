import { calculateOffer, defaults, loanThresholds, MAX_MONEY, type Offer } from './offer';
import { monthlyPence } from '../format';

// Equal monthly pay, annual threshold divided by 12, each loan rounded down to £1.
// Use integer arithmetic until the last division.
function repayment(earnings: number, threshold: number, rate: number) {
  return Math.floor(Math.max(0, earnings - threshold * 100) * rate / 120_000) * 100;
}

// Search £100 salary steps. At smaller intervals whole-pound loan deductions
// can cause downward jumps. Even at the taper, £100 adds at least £3.16/month
// before loans, and each of the two loan deductions can rise by at most £1.
export function matchingSalary(offer: Offer, targetLeft: number) {
  const step = 10_000;
  let low = Math.ceil(offer.sacrifice / step);
  let high = Math.floor(MAX_MONEY / step);
  const reachesTarget = (n: number) => monthlyBudget({...offer, gross:n*step}).left >= targetLeft;
  if (low > high || !reachesTarget(high)) return null;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (reachesTarget(mid)) high = mid;
    else low = mid + 1;
  }
  return low * step;
}

export function monthlyLoan(offer: Offer, earnings: number) {
  return (offer.loan ? repayment(earnings, loanThresholds[offer.loan], 9) : 0)
    + (offer.postgraduate ? repayment(earnings, 21_000, 6) : 0);
}

export function monthlyBudget(offer: Offer) {
  const p = calculateOffer(offer);
  const loan = monthlyLoan(offer, p.niEarnings);
  const net = monthlyPence(p.takeHome) - loan;
  const rent = offer.rent ?? defaults.rent;
  const travel = offer.travel ?? defaults.travel;
  const left = net - rent - travel;
  const rentShare = net > 0 ? Math.round(rent * 100 / net) : null;
  // Allocate fractional pennies by largest remainder, keeping both gross and net
  // at their rounded monthly averages so the printed ledger always adds up.
  const gross = monthlyPence(offer.gross);
  const deductions = [offer.sacrifice, p.incomeTax, p.employeeNI];
  const rounded = deductions.map(value => Math.floor(value / 12));
  const pennies = gross - net - loan - rounded.reduce((sum, n) => sum + n, 0);
  const order = [0,1,2].sort((a,b) => deductions[b] % 12 - deductions[a] % 12);
  for (const i of order.slice(0, pennies)) rounded[i]++;
  return {
    gross, pension: rounded[0], tax: rounded[1], ni: rounded[2],
    loan, net, rent, travel, left, rentShare,
  };
}
