import { expect, test } from 'bun:test';
import { parseState, serializeState } from '../share-state';
import { DEFAULT_OFFER } from './offer';
import { matchingSalary, monthlyBudget } from './month';

test('the Hackney comparison keeps travel fixed and accounts for the rent increase', () => {
  const { a, b } = parseState('?s=65000&rent=1255&travel=180&cmp=1&s2=80000&rent2=2015&travel2=180');
  if (!b) throw new Error('Expected two offers');
  const shared = monthlyBudget(a);
  const solo = monthlyBudget(b);
  expect(solo.travel).toBe(shared.travel);
  expect(solo.net - shared.net).toBe(72_500);
  expect(solo.rent - shared.rent).toBe(76_000);
  expect(solo.left - shared.left).toBe(-3_500);
  expect(matchingSalary(b, shared.left)).toBe(8_080_000);
});

test('the salary match rounds up to the first £100 that covers the gap', () => {
  expect(matchingSalary({...DEFAULT_OFFER,rent:185000},252145)).toBe(7600000);
  const offer = {...DEFAULT_OFFER, loan:'2' as const, postgraduate:true, sacrifice:500000};
  for (const target of [0,150000,350000,450000,600000]) {
    const gross = matchingSalary(offer,target)!;
    expect(monthlyBudget({...offer,gross}).left).toBeGreaterThanOrEqual(target);
    expect(monthlyBudget({...offer,gross:gross-10000}).left).toBeLessThan(target);
  }
});

test('default monthly budget and a shortfall with zero income', () => {
  expect(monthlyBudget(DEFAULT_OFFER)).toMatchObject({net:402145, left:234145, rentShare:37});
  expect(monthlyBudget({...DEFAULT_OFFER,gross:0})).toMatchObject({left:-168000,rentShare:null});
});

test('independent monthly loan repayments are rounded down to whole pounds', () => {
  const offer = {...DEFAULT_OFFER,gross:3_300_000};
  expect(monthlyBudget({...offer,loan:'1'}).loan).toBe(4500);
  expect(monthlyBudget({...offer,loan:'2'}).loan).toBe(2700);
  expect(monthlyBudget({...offer,loan:'4'}).loan).toBe(0);
  expect(monthlyBudget({...offer,loan:'5',postgraduate:true}).loan).toBe(12000);
  expect(monthlyBudget({...offer,loan:'5',sacrifice:800000}).loan).toBe(0);
});

test('rounding never changes the sum of the printed rows', () => {
  for (let gross = 0; gross < 20_000_000; gross += 12571) {
    const m = monthlyBudget({...DEFAULT_OFFER,gross,sacrifice:Math.floor(gross/11),loan:'2'});
    expect(m.gross-m.pension-m.tax-m.ni-m.loan-m.rent-m.travel).toBe(m.left);
  }
});

test('second offer can clear loans and reset costs, including actual zeroes', () => {
  const state = parseState('?rent=2500.51&travel=0&loan=5&pg=1&cmp=1&loan2=none&pg2=0&rent2=1500&travel2=180');
  expect(state.a).toMatchObject({rent:250051,travel:0,loan:'5',postgraduate:true});
  expect(state.b).toEqual(DEFAULT_OFFER);
  expect(parseState(serializeState(state))).toEqual(state);
  expect(parseState('?loan=constructor&rent=-5&travel=bad').a).toEqual(DEFAULT_OFFER);
});
