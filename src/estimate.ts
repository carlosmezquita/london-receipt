import { monthlyBudget } from './engine/month';
import { DEFAULT_OFFER } from './engine/offer';
import { parseGBP } from './format';

const pounds = { type: 'number', minimum: 0, maximum: 10_000_000, multipleOf: 0.01 };
const offer = {
  type: 'object',
  properties: {
    salary: { ...pounds, description: 'Gross annual salary in GBP' },
    rent: { ...pounds, description: 'Monthly share of rent in GBP' },
    travel: { ...pounds, description: 'Monthly transport cost in GBP' },
  },
  required: ['salary', 'rent', 'travel'],
  additionalProperties: false,
};

export const tool = {
  name: 'estimate_london_pay',
  description: 'Estimate one or two London offers for England 2026/27. Uses standard tax and NI without pension or student loans. Returns monthly integer pence before bills and food.',
  inputSchema: {
    type: 'object', properties: { a: offer, b: offer }, required: ['a'], additionalProperties: false,
  },
};

function record(value: unknown, keys: string[]): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).every(key => keys.includes(key));
}

function amount(value: unknown) {
  if (typeof value !== 'number' || value > pounds.maximum) return null;
  return parseGBP(String(value));
}

function budget(value: unknown) {
  if (!record(value, offer.required)) return null;
  const gross = amount(value.salary), rent = amount(value.rent), travel = amount(value.travel);
  if (gross === null || rent === null || travel === null) return null;
  const { net, tax, ni, left } = monthlyBudget({ ...DEFAULT_OFFER, gross, rent, travel });
  return { net, tax, ni, rent, travel, left };
}

export function estimate(input: unknown) {
  if (!record(input, ['a', 'b'])) return null;
  const a = budget(input.a);
  const b = budget(input.b);
  if (!a || ('b' in input && !b)) return null;
  return { unit: 'GBP pence per month', a, b, differenceBMinusA: b ? b.left - a.left : null };
}

export function toolResult(input: unknown) {
  const result = estimate(input);
  const text = result ? JSON.stringify(result) : 'Supply salary, rent and travel in GBP for each offer, with at most two decimal places.';
  return { content: [{ type: 'text', text }], isError: !result };
}
