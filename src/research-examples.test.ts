import { expect, test } from 'bun:test';
import { calculateOffer, DEFAULT_OFFER } from './engine/offer';
import { monthlyPence } from './format';

test('the research guide distinguishes guaranteed pay from full bonus payout', () => {
  const takeHome = [9_500_000, 10_200_000, 10_450_000].map(gross =>
    calculateOffer({ ...DEFAULT_OFFER, gross }).takeHome);
  expect(takeHome).toEqual([6_565_740, 6_931_740, 7_026_740]);
  expect(takeHome.map(monthlyPence)).toEqual([547_145, 577_645, 585_562]);
});

test('the £5,000 sacrifice illustration distinguishes cash given up from employer NI saved', () => {
  const cliff = { ...DEFAULT_OFFER, gross: 10_500_000 };
  const current = calculateOffer(cliff);
  const optimized = calculateOffer({ ...cliff, sacrifice: 500_000 });
  expect(current.takeHome - optimized.takeHome).toBe(190_000);
  expect(current.employerNI - optimized.employerNI).toBe(75_000);
});
