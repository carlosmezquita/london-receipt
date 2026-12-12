import { expect, test } from 'bun:test'
import {
  calculateOffer, MAX_MONEY, optimizeCliffSacrifice, raiseBreakdown,
  type Offer,
} from './offer'

function offer(gross: number, overrides: Partial<Offer> = {}): Offer {
  return { gross, sacrifice: 0, regime: '2026', visa: 'none', ...overrides }
}

test('five annual receipts match the independent penny fixtures', () => {
  // Gross, allowance, income tax, employee NI, employer NI, take-home, startup cost.
  const rows = [
    [5_027_000, 1_257_000, 754_000, 301_600, 679_050, 3_971_400, 5_706_050],
    [10_000_000, 1_257_000, 2_743_200, 401_060, 1_425_000, 6_855_740, 11_425_000],
    [10_500_000, 1_007_000, 3_043_200, 411_060, 1_500_000, 7_045_740, 12_000_000],
    [12_514_000, 0, 4_251_600, 451_340, 1_802_100, 7_811_060, 14_316_100],
    [15_000_000, 0, 5_370_300, 501_060, 2_175_000, 9_128_640, 17_175_000],
  ]
  for (const [gross, allowance, incomeTax, employeeNI, employerNI, takeHome, startupCost] of rows) {
    expect(calculateOffer(offer(gross))).toMatchObject({
      ani: gross, allowance, incomeTax, employeeNI, employerNI, takeHome, startupCost,
    })
  }
})

test('£1,000 raises reconcile, including raises entering and leaving the cliff', () => {
  // Gross, increase in income tax, employee keeps, HMRC takes.
  for (const [gross, tax, keep, hmrc] of [
    [5_027_000, 40_000, 58_000, 57_000],
    [10_000_000, 60_000, 38_000, 77_000],
    [10_500_000, 60_000, 38_000, 77_000],
    [12_514_000, 45_000, 53_000, 62_000],
    [15_000_000, 45_000, 53_000, 62_000],
    [9_950_000, 50_000, 48_000, 67_000],
    [12_464_000, 52_500, 45_500, 69_500],
  ]) {
    const delta = raiseBreakdown(offer(gross))
    expect(delta).toMatchObject({ cost: 115_000, keep, hmrc, incomeTax: tax, employeeNI: 2_000, employerNI: 15_000 })
    expect(delta.keep + delta.hmrc).toBe(delta.cost)
    expect(delta.incomeTax + delta.employeeNI + delta.employerNI).toBe(delta.hmrc)
  }
  const cliff = raiseBreakdown(offer(10_500_000))
  expect(cliff.wedge).toBeCloseTo(100 * 770 / 1150, 10)
  expect(cliff.costPerNet).toBeCloseTo(1150 / 380, 10)
  expect(cliff.wedge.toFixed(2)).toBe('66.96')
  expect(cliff.costPerNet.toFixed(2)).toBe('3.03')
  expect(raiseBreakdown(offer(5_100_000, { sacrifice: 100_000 }))).toMatchObject({
    cost: 115_000, keep: 61_780, hmrc: 53_220, incomeTax: 34_600, employeeNI: 3_620, employerNI: 15_000,
  })
})

test('the 2029 cap affects both NI bills while preserving the full income tax deduction', () => {
  const current = calculateOffer(offer(10_500_000, { sacrifice: 500_000 }))
  const future = calculateOffer(offer(10_500_000, { sacrifice: 500_000, regime: '2029' }))
  expect(current).toMatchObject({
    ani: 10_000_000, niEarnings: 10_000_000, incomeTax: 2_743_200, employeeNI: 401_060,
    employerNI: 1_425_000, takeHome: 6_855_740, startupCost: 11_925_000,
  })
  expect(future).toMatchObject({
    ani: 10_000_000, niEarnings: 10_300_000, incomeTax: 2_743_200, employeeNI: 407_060,
    employerNI: 1_470_000, takeHome: 6_849_740, startupCost: 11_970_000,
  })
  for (const sacrifice of [0, 199_999, 200_000]) {
    const base = offer(10_500_000, { sacrifice })
    const a = calculateOffer(base)
    const b = calculateOffer({ ...base, regime: '2029' })
    expect(b.niEarnings).toBe(a.niEarnings)
    expect(b.employeeNI).toBe(a.employeeNI)
    expect(b.employerNI).toBe(a.employerNI)
  }
  const aboveCap = offer(10_500_000, { sacrifice: 200_100 })
  expect(calculateOffer(aboveCap)).toMatchObject({ employeeNI: 407_058, employerNI: 1_469_985 })
  expect(calculateOffer({ ...aboveCap, regime: '2029' })).toMatchObject({ employeeNI: 407_060, employerNI: 1_470_000 })
})

test('all four day-one stacks retain separate payers and preserve recurring economics', () => {
  const base = offer(10_500_000)
  const rows = [
    ['none', 0, 0, 0, 0, 0, 0, 0],
    ['small-3yr', 52_500, 144_000, 81_900, 310_500, 196_500, 392_400, 588_900],
    ['student-3yr', 52_500, 0, 94_300, 310_500, 52_500, 404_800, 457_300],
    ['large-5yr', 52_500, 660_000, 161_800, 517_500, 712_500, 679_300, 1_391_800],
  ] as const
  for (const [visa, cos, isc, application, ihs, sponsor, applicant, total] of rows) {
    const selected = { ...base, visa }
    const receipt = calculateOffer(selected)
    expect(receipt.fees).toMatchObject({ cos, isc, application, ihs, sponsor, applicant, total })
    expect(receipt.takeHome).toBe(7_045_740)
    expect(receipt.startupCost).toBe(12_000_000)
    expect(raiseBreakdown(selected)).toEqual(raiseBreakdown(base))
  }
})

test('thresholds, whole-pound allowance taper, and half-penny rounding', () => {
  expect(calculateOffer(offer(0))).toMatchObject({ incomeTax: 0, employeeNI: 0, employerNI: 0, takeHome: 0, startupCost: 0 })
  expect(calculateOffer(offer(500_000)).employerNI).toBe(0)
  expect(calculateOffer(offer(500_010)).employerNI).toBe(1)
  expect(calculateOffer(offer(1_257_000))).toMatchObject({ incomeTax: 0, employeeNI: 0 })
  expect(calculateOffer(offer(1_257_100))).toMatchObject({ incomeTax: 20, employeeNI: 8 })
  expect(calculateOffer(offer(5_026_900))).toMatchObject({ incomeTax: 753_980, employeeNI: 301_592 })
  expect(calculateOffer(offer(5_027_100))).toMatchObject({ incomeTax: 754_040, employeeNI: 301_602 })
  expect(calculateOffer(offer(10_000_100)).allowance).toBe(1_257_000)
  expect(calculateOffer(offer(10_000_200)).allowance).toBe(1_256_900)
  expect(calculateOffer(offer(12_513_900))).toMatchObject({ allowance: 100, incomeTax: 4_251_520 })
  expect(calculateOffer(offer(12_514_010))).toMatchObject({ allowance: 0, incomeTax: 4_251_605 })
})

test('receipts reconcile under both regimes, including a full salary sacrifice', () => {
  for (const regime of ['2026', '2029'] as const) {
    for (const [gross, sacrifice] of [[0, 0], [6_000_000, 6_000_000], [10_400_025, 250_001], [18_000_000, 230_000]]) {
      const receipt = calculateOffer(offer(gross, { sacrifice, regime }))
      const { takeHome, employeeNI, employerNI, incomeTax } = receipt
      expect(takeHome + sacrifice + employeeNI + employerNI + incomeTax).toBe(receipt.startupCost)
    }
  }
})

test('optimizer gives the exact replacement sacrifice in pence', () => {
  for (const [gross, target] of [
    [0, 0], [9_999_999, 0], [10_000_000, 0], [10_000_001, 1], [10_500_000, 500_000], [18_000_042, 8_000_042],
  ]) {
    expect(optimizeCliffSacrifice(gross)).toBe(target)
  }
})

test('engine rejects invalid money and can still price the raise at its input ceiling', () => {
  for (const invalid of [NaN, Infinity, -1, 0.1, Number.MAX_SAFE_INTEGER + 1]) {
    expect(() => calculateOffer(offer(invalid))).toThrow()
    expect(() => calculateOffer(offer(10_500_000, { sacrifice: invalid }))).toThrow()
  }
  expect(() => calculateOffer(offer(1_000, { sacrifice: 1_001 }))).toThrow()
  expect(raiseBreakdown(offer(MAX_MONEY))).toMatchObject({ cost: 115_000, keep: 53_000, hmrc: 62_000 })
})
