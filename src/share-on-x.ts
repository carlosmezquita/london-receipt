import { monthlyBudget } from './engine/month';
import { money } from './format';
import { serializeState, type OfferState } from './share-state';

function draft({ a, b }: OfferState) {
  const first = monthlyBudget(a);
  const scenario = a.regime === '2029' || b?.regime === '2029' ? '2029 pension scenario\n' : '';
  if (!b) {
    const balance = first.left < 0
      ? `${money(-first.left)} short before bills and food.`
      : `${money(first.left)} left for council tax, bills, food and savings.`;
    return `Is ${money(a.gross)} enough to live in London?\n\n${scenario}${money(first.net)} take-home per month\n- ${money(first.rent)} rent\n- ${money(first.travel)} travel\n\n${balance}`;
  }

  const second = monthlyBudget(b);
  const gap = b.gross - a.gross;
  const delta = second.left - first.left;
  const change = gap < 0 ? -delta : delta;
  const outcome = change === 0 ? 'the same each month'
    : `${money(Math.abs(change))} ${change > 0 ? 'more' : 'less'} a month`;
  const headline = gap === 0
    ? delta === 0 ? 'Same London salary. Same monthly balance.'
      : `Same London salary, ${money(Math.abs(delta))} a month apart.`
    : `${money(Math.abs(gap))} more a year, ${outcome} in London.`;
  const lines = `A: ${money(a.gross)} → ${money(first.left)}/mo\nB: ${money(b.gross)} → ${money(second.left)}/mo`;
  const summary = `${scenario}After deductions, rent and travel\n${lines}\n\nWhich would you take?`;
  const post = `${headline}\n\n${summary}`;
  return post.length <= 250 ? post : `Two London offers\n\n${summary}`;
}

export function shareOnXUrl(offers: OfferState, currentHref: string): string {
  const receipt = new URL('/', currentHref);
  receipt.search = serializeState(offers);
  const intent = new URL('https://twitter.com/intent/tweet');
  intent.searchParams.set('text', draft(offers));
  intent.searchParams.set('url', receipt.href);
  return intent.href;
}
