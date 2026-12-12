import { expect, test } from 'bun:test';
import { MAX_MONEY } from './engine/offer';
import { plainGBP } from './format';
import { parseState, serializeState } from './share-state';
import { shareOnXUrl } from './share-on-x';

function draft(query: string) {
  const state = parseState(query);
  const root = 'https://receipt.example/';
  const intent = new URL(shareOnXUrl(state, root+'?s=1#result'));
  expect(intent.origin + intent.pathname).toBe('https://twitter.com/intent/tweet');
  expect(intent.searchParams.getAll('url')).toEqual([root+'?'+serializeState(state)]);
  const text = intent.searchParams.get('text')!;
  expect(text).not.toContain('http');
  return text;
}

test('X draft carries the live link with monthly costs even during a drag', () => {
  expect(draft('')).toContain('£2,341.45 left');
  expect(draft('?s=65000&travel=0&rent=1800')).toContain('£2,221.45 left');
  expect(draft('?s=0')).toContain('£1,680 short');
  expect(draft('')).toStartWith('Is £65,000 enough to live in London?');
});

test('the headline follows the higher salary in either offer order', () => {
  const hook = '£10,000 more a year, £46.67 less a month in London.';
  expect(draft('?s=65000&travel=0&cmp=1&s2=75000&rent2=1850&travel2=180')).toStartWith(hook);
  expect(draft('?s=75000&rent=1850&cmp=1&s2=65000&rent2=1500&travel2=0')).toStartWith(hook);
  expect(draft('?cmp=1')).toContain('Same monthly balance');
  expect(draft('?cmp=1&s2=75000&rent2=1983.33')).toContain('the same each month');
});

test('X comparison identifies both offers even when salaries match', () => {
  const text = draft('?s=105000&cmp=1&s2=105000&v2=small-3yr&p2=5000&r2=2029');
  expect(text).toContain('A: £105,000 → £4,191.45/mo');
  expect(text).toContain('B: £105,000 → £4,028.12/mo');
});

test('X drafts fit a standard post with the largest figures and a shortened link', () => {
  const max = plainGBP(MAX_MONEY);
  for (const cmp of [0,1]) {
    const text = draft(`?s=${max}&cmp=${cmp}&s2=${max}&p2=${max}&r2=2029&travel=${max}&rent=${max}`);
    expect(text.length + 1 + 23).toBeLessThanOrEqual(280);
  }
});
