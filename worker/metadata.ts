import { monthlyBudget } from '../src/engine/month';
import { money } from '../src/format';
import { serializeState, type OfferState } from '../src/share-state';

export const cardPath = '/og/london-v5.png';

export function cardURL(state: OfferState, origin: string): string {
  const url = new URL(cardPath, origin);
  url.search = serializeState(state);
  return url.href;
}

export function receiptMetadata(state: OfferState, origin: string) {
  const image = cardURL(state, origin);
  const url = new URL(image);
  url.pathname = '/';
  const {a,b} = state;
  const first = monthlyBudget(a);
  const second = b && monthlyBudget(b);
  const delta = second ? second.left - first.left : 0;
  const difference = delta === 0 ? 'Same monthly balance'
    : `${money(Math.abs(delta))} more a month with ${delta > 0 ? 'B' : 'A'}`;
  const title = b ? `${money(a.gross)} vs ${money(b.gross)} · ${difference}`
    : `${money(a.gross)} in London · ${money(Math.abs(first.left))} ${first.left < 0 ? 'short' : 'left'} a month`;
  const description = second
    ? `Monthly balances in London after deductions, rent and travel are ${money(first.left)} for A and ${money(second.left)} for B. Which would you take?`
    : `Monthly take-home of ${money(first.net)}, minus ${money(first.rent)} rent and ${money(first.travel)} transport. What’s left of your London salary?`;
  const monthlyPence = ({ rentShare, ...amounts }: typeof first) => amounts;
  const estimate = { unit: 'GBP pence per month', a: monthlyPence(first), b: second && monthlyPence(second) };
  return {url:url.href, image, title, description, estimate, alt: title + '. ' + description};
}
