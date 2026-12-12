import { expect, test } from 'bun:test';
import { londonExamples } from './london';

test('London examples combine the correct ONS rent with each station’s monthly pass', () => {
  expect(londonExamples(false).map(s => [s.home, s.station, s.rent, s.travel])).toEqual([
    ['Lewisham flatshare','Forest Hill',89900,20160],
    ['Hackney flatshare','Hackney Central',125500,17170],
    ['Lewisham one-bed','Forest Hill',146200,20160],
    ['Hackney one-bed','Hackney Central',201500,17170],
  ]);
});

test('eight capped office days change only the transport budget', () => {
  const passes = londonExamples(false);
  const hybrid = londonExamples(true);
  expect(hybrid.map(s => s.travel)).toEqual([8400,7120,8400,7120]);
  hybrid.forEach((s,i) => expect(s).toEqual({...passes[i],travel:s.travel}));
  const costs = passes.map(s => s.rent + s.travel);
  expect(costs[3]-costs[2]).toBe(52310);
});
