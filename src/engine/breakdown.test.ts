import { expect, test } from 'bun:test';
import { payBreakdown } from './breakdown';
import { DEFAULT_OFFER, MAX_MONEY, type Offer } from './offer';
import { monthlyBudget } from './month';

test('the £65k example matches the receipt in both views', () => {
  const monthly = payBreakdown(DEFAULT_OFFER, 'monthly');
  const yearly = payBreakdown(DEFAULT_OFFER, 'yearly');
  expect(monthly).toMatchObject({net:402145, left:234145, extraNet:4833, employer:616667});
  expect(yearly).toMatchObject({net:4825740, left:2809740, extraNet:58000, employer:7400000});
  expect(yearly.annual.bands).toMatchObject({basic:3770000, higher:1473000, additional:0});
});

test('take-home and the increase include each applicable loan payment', () => {
  const offer: Offer = {...DEFAULT_OFFER, loan:'2', postgraduate:true};
  const monthly = payBreakdown(offer, 'monthly');
  const yearly = payBreakdown(offer, 'yearly');
  expect(monthly.loan).toBe(48700);
  expect(yearly.loan).toBe(584400);
  expect(yearly.net).toBe(4241340);
  expect(monthly.extraNet).toBe(monthlyBudget({...offer, gross:6600000}).net - monthlyBudget(offer).net);
  expect(yearly.extraNet).toBe(yearly.raise.keep - 12 * monthly.extraLoan);
});

test('all period totals reconcile, even at the input limit and with no cash pay', () => {
  const cases: Offer[] = [
    {...DEFAULT_OFFER, gross:0},
    {...DEFAULT_OFFER, gross:MAX_MONEY, loan:'4'},
    {...DEFAULT_OFFER, gross:10500013, sacrifice:100044, loan:'5', travel:0, rent:400},
    {...DEFAULT_OFFER, sacrifice:DEFAULT_OFFER.gross, regime:'2029', loan:'1'},
  ];
  for (const offer of cases) {
    for (const period of ['monthly','yearly'] as const) {
      const p = payBreakdown(offer,period);
      expect(p.net).toBe(p.gross - p.tax - p.ni - p.pension - p.loan);
      expect(p.left).toBe(p.net - p.rent - p.travel);
      expect(p.employer).toBe(p.cashSalary + p.pension + p.employerNI);
      expect(Number.isFinite(p.extraNet)).toBe(true);
    }
  }
});
