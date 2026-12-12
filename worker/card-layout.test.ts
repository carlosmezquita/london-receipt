import { expect, test } from 'bun:test';
import { parseState } from '../src/share-state';
import { drawOfferCard, type CardPainter } from './card-layout';

function textRuns(query: string) {
  const result: Parameters<CardPainter['text']>[] = [];
  drawOfferCard(parseState(query), { text: (...args) => { result.push(args); }, rule() {} });
  return result;
}

test('a share card shows negative monthly balances and the exact annual salary', () => {
  const text = textRuns('s=105000.01&p=105000.01&r=2029&v=large-5yr').map(([label])=>label);
  expect(text).toContain('£105,000.01 in London');
  expect(text).toContain('-£339.22');
  expect(text).toContain('-£2,019.22');
  expect(text).toContain('short each month');
  expect(text).not.toContain('Offer B');
});

test('the monthly summary starts at net pay and lists only housing and travel costs', () => {
  const labels = textRuns('').map(([label]) => label);
  expect(labels.slice(-8)).toEqual(['Take-home', '£4,021.45', 'Rent', '-£1,500', 'Travel', '-£180', 'Left', '£2,341.45']);
});

test('comparison card uses each offer’s own costs and shows the difference', () => {
  const runs = textRuns('s=65000&travel=0&cmp=1&s2=75000&rent2=1850&travel2=180');
  function column(heading: string) {
    const headingX = runs.find(([text]) => text === heading)?.[1];
    return runs.filter(([, x]) => x === headingX).map(([label]) => label);
  }
  expect(column('Offer A')).toEqual(expect.arrayContaining(['£4,021.45','-£1,500','£2,521.45']));
  expect(column('Offer B')).toEqual(expect.arrayContaining(['£4,504.78','-£1,850','-£180','£2,474.78']));
  expect(runs.map(([label]) => label)).toEqual(expect.arrayContaining(['£46.67', 'more a month with A']));
});
