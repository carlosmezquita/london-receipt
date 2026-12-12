import type { OfferState } from '../src/share-state';
import { money } from '../src/format';
import { monthlyBudget } from '../src/engine/month';

export interface CardPainter {
  text(text: string, x: number, baseline: number, size: number, style: 'mono' | 'sans',
    color?: 'ink' | 'muted' | 'cliff', align?: 'left' | 'right', maxWidth?: number): void;
  rule(y: number, x1: number, x2: number): void;
}

export function drawOfferCard({ a, b }: OfferState, draw: CardPainter): void {
  const first = monthlyBudget(a);
  const second = b && monthlyBudget(b);
  const result = second ? second.left - first.left : first.left;
  const gross = b ? money(a.gross) + ' vs ' + money(b.gross) : money(a.gross) + ' in London';
  draw.text(gross, 60, 280, 44, 'mono', 'ink', 'left', 515);
  draw.text(money(Math.abs(result)), 60, 390, 88, 'mono', 'cliff', 'left', 510);
  const caption = result === 0 ? 'Same monthly balance' : `more a month with ${result > 0 ? 'B' : 'A'}`;
  draw.text(second ? caption : result < 0 ? 'short each month' : 'left each month',
    60, 455, 39, 'sans', 'ink', 'left', 520);
  draw.text('LONDON RECEIPT', 60, 574, 29, 'mono');
  draw.text('by @jcarlosmez', 560, 574, 24, 'mono', 'muted', 'right');
  const left = 632, right = 1150;
  const firstColumn = second ? 946 : right;
  const width = second ? 178 : 258;
  const labelWidth = second ? 116 : 238;

  draw.text('Monthly budget', left, 104, 48, 'sans');
  if (!second) {
    draw.text(a.regime === '2029' ? '2029 scenario' : '2026/27', right, 104, 31, 'mono', 'muted', 'right', 166);
  } else {
    draw.text('Offer A', firstColumn, 174, 36, 'sans', 'muted', 'right');
    draw.text('Offer B', right, 174, 36, 'sans', 'muted', 'right');
  }
  draw.rule(second ? 199 : 152, left, right);

  function line(label: string, key: 'net' | 'rent' | 'travel' | 'left', row: number) {
    const sign = key === 'rent' || key === 'travel' ? -1 : 1;
    const size = second ? 36 : key === 'left' ? 48 : 42;
    draw.text(label, left, row, size, 'sans', 'ink', 'left', labelWidth);
    draw.text(money(sign * first[key]), firstColumn, row, size, 'mono', 'ink', 'right', width);
    if (second) draw.text(money(sign * second[key]), right, row, size, 'mono', 'ink', 'right', width);
  }
  line(second ? 'Net pay' : 'Take-home', 'net', second ? 265 : 236);
  line('Rent', 'rent', second ? 347 : 330);
  line('Travel', 'travel', 427);
  draw.rule(478, left, right);
  line('Left', 'left', 561);
}
