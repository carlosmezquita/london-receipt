import { calculateOffer, raiseBreakdown, THRESHOLDS, type Offer } from './offer';
import { monthlyBudget, monthlyLoan } from './month';
import { monthlyPence } from '../format';

export type Period = 'monthly' | 'yearly';

export function payBreakdown(offer: Offer, period: Period) {
  const annual = calculateOffer(offer);
  const month = monthlyBudget(offer);
  const monthly = period === 'monthly';
  const inPeriod = monthly ? monthlyPence : (pence: number) => pence;
  const months = monthly ? 1 : 12;
  const gross = monthly ? month.gross : offer.gross;
  const net = monthly ? month.net : annual.takeHome - 12 * month.loan;
  const pension = monthly ? month.pension : offer.sacrifice;
  const rent = month.rent * months;
  const travel = month.travel * months;
  const employer = inPeriod(annual.startupCost);

  // A fixed sacrifice means the full raise is added to NI earnings.
  const raise = raiseBreakdown(offer);
  const extraLoan = monthlyLoan(offer, annual.niEarnings + THRESHOLDS.raise) - month.loan;
  const extraNet = inPeriod(annual.takeHome + raise.keep) - inPeriod(annual.takeHome) - extraLoan * months;
  return {
    gross, pension, net, rent, travel, left: net - rent - travel,
    tax: monthly ? month.tax : annual.incomeTax,
    ni: monthly ? month.ni : annual.employeeNI,
    loan: month.loan * months,
    employer, employerNI: employer - gross, cashSalary: gross - pension,
    annual, raise, extraLoan, extraNet,
  };
}

export type Breakdown = ReturnType<typeof payBreakdown>;
