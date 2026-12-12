import { expect, test } from 'bun:test';
import { money, monthlyPence } from './format';

test('sterling drops whole-pound decimals and retains both nonzero pence digits', () => {
  expect([18_000_000, 20_625_000, 125_500, 17_170, 303, -110, 0, -0].map(money))
    .toEqual(['£180,000', '£206,250', '£1,255', '£171.70', '£3.03', '-£1.10', '£0', '£0']);
});

test('monthly figures round once to a penny, including half pennies in either direction', () => {
  expect(monthlyPence(7_045_740)).toBe(587_145);
  expect(monthlyPence(12_000_000)).toBe(1_000_000);
  expect(monthlyPence(6)).toBe(1);
  expect(monthlyPence(-6)).toBe(-1);
});
