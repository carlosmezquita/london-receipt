import { monthlyBudget } from '../engine/month';
import { money } from '../format';
import type { OfferState } from '../share-state';
import { skylineUrl } from '../skyline';

function amount(value: number) {
  return (value < 0 ? '−' : '') + '£' + (Math.abs(value) / 100).toLocaleString('en-GB',
    { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

const barWidths = [2,1,1,3,2,1,4,1,1,2,3,1,2,1,1,2,2,3,1,1,3,1,1,1,3,2,1,3,2,1,4,1,2,2,1,1,1,3,2,1,1,2,3,1,1,1,2,3,2,1,1,1,4,2,1,1,2,1,2,2,1,1,3,2,2,1,1,3,1,2,3,1,1,1,2,2,2,1,4,1,1,1,3,1,1,2,1,1,2,2,3,1,1,1,2];

export function MonthlyReceipt({ a, b }: OfferState) {
  const first = monthlyBudget(a);
  const second = b && monthlyBudget(b);
  const total = second ? second.left - first.left : first.left;
  const large = [first,second].some(m => m && Object.values(m).some(x => x && Math.abs(x) >= 100_000_000));
  function row(label: string, key: keyof Omit<typeof first, 'rentShare'>, sign = -1, className = '') {
    return <div className={className}>
      <dt>{label}</dt>
      <dd>{amount(first[key]*sign)}</dd>
      {second && <dd>{amount(second[key]*sign)}</dd>}
    </div>;
  }
  return <div className="paper-wrap">
    <section className={`paper${b?' dual':''}${large?' wide':''}`} aria-label="Monthly receipt">
      <img className="skyline" src={skylineUrl} alt="" width="238" height="70"/>
      <h2>London receipt</h2>
      <div className="print-meta">{b ? 'Offer comparison' : money(a.gross)+' / year'} <span>Tax year 26/27</span></div>
      <dl className="ledger">
        {b && <div className="column-head"><dt>Per month</dt><dd>Offer A</dd><dd>Offer B</dd></div>}
        {row(b?'Gross':'Monthly gross', 'gross', 1)}
        {(a.sacrifice > 0 || !!b?.sacrifice) && row('Pension', 'pension')}
        {row(b?'Tax':'Income tax', 'tax')}
        {row(b?'NI':'National Insurance', 'ni')}
        {(a.loan || b?.loan || a.postgraduate || b?.postgraduate) && row('Loans', 'loan')}
        {row(b?'Net pay':'Take-home pay', 'net', 1, 'subtotal')}
        {row('Rent', 'rent')}
        {row('Transport', 'travel')}
        {b && row('Left', 'left', 1, 'subtotal')}
      </dl>
      <div className="balance" aria-live="polite" aria-atomic="true">
        <span>{b ? 'B − A / month' : total < 0 ? 'Short / month' : 'Left / month'}</span>
        <strong>{b && total > 0 && '+'}{amount(total)}</strong>
      </div>
      <div className="barcode" aria-hidden="true">{barWidths.map((w,i) => <i key={i} style={{ flex:w }}/>)}</div>
      <p className="print-note">{second ? 'After rent & transport' : first.rentShare === null ? 'Before bills & food' :
        `Rent takes ${first.rentShare}% of take-home pay`}</p>
    </section>
  </div>;
}
