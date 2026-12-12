import { monthlyBudget } from '../src/engine/month';
import { money } from '../src/format';
import { serializeState, type OfferState } from '../src/share-state';

export const cardPath = '/og/london-v3.png';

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
  const title = b ? `Offer A ${money(a.gross)} vs Offer B ${money(b.gross)} | London Receipt`
    : `${money(a.gross)} in London · ${money(first.left)} left a month`;
  const description = second
    ? `After rent and transport, A leaves ${money(first.left)} and B leaves ${money(second.left)} per month. Compare your offers.`
    : `Monthly take-home of ${money(first.net)}, minus ${money(first.rent)} rent and ${money(first.travel)} transport. What’s left of your London salary?`;
  return {url:url.href, image, title, description, alt: title + '. ' + description};
}
