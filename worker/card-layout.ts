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
  const right = 1140, left = 636;
  function line(label: string, x: string, y?: string) {
    draw.text(label, left, row, 28, 'sans', 'ink', 'left', second ? 156 : 288);
    if (y) draw.text(y, right, row, 29, 'mono', 'ink', 'right', 164);
    draw.text(x, y ? 966 : right, row, 29, 'mono', 'ink', 'right', y ? 164 : 210);
    row += 46;
  }
  let row = 88;
  line('MONTHLY', second ? 'Offer A' : a.regime === '2029' ? '2029 scenario' : '2026/27', second ? 'Offer B' : undefined);
  draw.rule(114, left, right);
  row = 166;
  function amounts(label: string, key: Exclude<keyof typeof first, 'rentShare'>, sign = -1) {
    line(label, money(sign * first[key]), second ? money(sign * second[key]) : undefined);
  }
  amounts('Gross pay', 'gross', 1);
  amounts('Income tax', 'tax');
  amounts(second ? 'NI' : 'National Insurance', 'ni');
  amounts('Pension', 'pension');
  amounts('Loans', 'loan');
  amounts('Net pay', 'net', 1);
  amounts('Rent', 'rent');
  amounts('Transport', 'travel');
  draw.rule(520, left, right);
  row = 574;
  amounts('Left', 'left', 1);
}
