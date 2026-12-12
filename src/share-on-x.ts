import { monthlyBudget } from './engine/month';
import { money } from './format';
import { serializeState, type OfferState } from './share-state';

export function shareOnXUrl(offers: OfferState, currentHref: string): string {
  const {a,b} = offers;
  const first = monthlyBudget(a);
  const second = b && monthlyBudget(b);
  const text = b && second
    ? `Which London offer would you take?\n\nA: ${money(a.gross)} → ${money(first.left)}/mo\nB: ${money(b.gross)} → ${money(second.left)}/mo\n\nThat’s after deductions, rent and transport.`
    : `${money(a.gross)} in London.\n\n${money(first.net)} take-home a month\n${money(first.rent)} rent\n${money(first.travel)} transport\n\n${money(first.left)} left before bills and food. Would you take it?`;
  const receipt = new URL('/',currentHref);
  receipt.search = serializeState(offers);
  const intent = new URL('https://twitter.com/intent/tweet');
  intent.searchParams.set('text',text);
  intent.searchParams.set('url',receipt.href);
  return intent.href;
}
