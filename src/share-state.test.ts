import { expect, test } from 'bun:test';
import { DEFAULT_OFFER, MAX_MONEY, raiseBreakdown } from './engine/offer';
import { parseState, serializeState } from './share-state';
import { plainGBP } from './format';

test('the landing example starts at £65k and the cliff link keeps the £3.03 marginal cost', () => {
  expect(parseState('').a.gross).toBe(6_500_000);
  const state = parseState('?s=105000');
  const raise = raiseBreakdown(state.a);
  expect(raise.wedge.toFixed(2)).toBe('66.96');
  expect(raise.costPerNet.toFixed(2)).toBe('3.03');
});

test('default and specified share link restore canonical offer fields', () => {
  expect(parseState('')).toEqual({ a: DEFAULT_OFFER, b: null });
  const query = 's=105000&v=small-3yr&p=0&r=2026&cmp=0';
  expect(parseState('?' + query)).toEqual({ a: { ...DEFAULT_OFFER, gross: 10_500_000, visa: 'small-3yr' }, b: null });
  expect(serializeState(parseState(query))).toBe(query);
});

test('invalid values fall back by field and unknown keys do not affect state', () => {
  for (const gross of ['NaN', 'Infinity', '-2', '2e5', '1.001', '0x10', '99,000', '99999999999999']) {
    expect(parseState('s=' + gross).a.gross).toBe(DEFAULT_OFFER.gross);
  }
  for (const visa of ['unknown', 'constructor', '__proto__', 'toString']) {
    expect(parseState('v=' + visa).a.visa).toBe('none');
  }
  expect(parseState('p=-500&r=2028&cmp=true&s2=10&other=123')).toEqual({ a: DEFAULT_OFFER, b: null });
});

test('B inherits validated A fields and its sacrifice is bounded by its own gross', () => {
  const state = parseState('s=90000&p=4000&v=large-5yr&r=2029&cmp=1&s2=2&p2=x&v2=bad&r2=bad');
  expect(state.b).toEqual({ gross: 200, sacrifice: 200, visa: 'large-5yr', regime: '2029' });
  expect(parseState('s=100&p=999&cmp=1').b?.sacrifice).toBe(10000);
  expect(parseState('s=0&p=2&cmp=1&s2=0').a.gross).toBe(0);
});

test('links round-trip pence, zero, independent offers, large exact inputs and omitted B', () => {
  const a = { ...DEFAULT_OFFER, gross: 10_500_025, sacrifice: 500_009, regime: '2029' as const, visa: 'student-3yr' as const };
  const b = { ...DEFAULT_OFFER, gross: 0, visa: 'large-5yr' as const };
  const query = serializeState({ a, b });
  expect(query).toBe('s=105000.25&v=student-3yr&p=5000.09&r=2029&cmp=1&s2=0&v2=large-5yr&p2=0&r2=2026');
  expect(parseState(query)).toEqual({ a, b });
  expect(serializeState({ a, b: null })).not.toContain('s2=');
  expect(parseState('s=' + plainGBP(MAX_MONEY)).a.gross).toBe(MAX_MONEY);
  expect(parseState('s=' + plainGBP(MAX_MONEY + 1)).a.gross).toBe(DEFAULT_OFFER.gross);
});
