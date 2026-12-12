import type { Offer } from '../engine/offer';
import { payBreakdown, type Period } from '../engine/breakdown';
import { money } from '../format';

function signed(value: number) {
  return (value > 0 ? '+' : '') + money(value);
}

export function Comparison({ a, b, period }: { a: Offer; b: Offer; period: Period }) {
  const first = payBreakdown(a, period);
  const second = payBreakdown(b, period);
  const delta = second.left - first.left;
  const unit = period === 'monthly' ? 'month' : 'year';
  function row(label: string, left: number, right: number, total = false) {
    return <tr className={total ? 'pay-subtotal' : ''}>
      <th scope="row">{label}</th>
      <td>{money(left)}</td><td>{money(right)}</td>
      <td>{signed(right - left)}</td>
    </tr>;
  }
  return <div className="pay-compare">
    <p className="pay-verdict" aria-live="polite">
      {delta === 0 ? <>Both offers leave you <mark>the same</mark> after costs.</>
        : <>Offer {delta > 0 ? 'B' : 'A'} leaves you <mark>{money(Math.abs(delta))} more</mark> a {unit}.</>}
    </p>
    <table aria-label={`Pay per ${unit}, after deductions and London costs`}>
      <thead><tr>
        <th scope="col">Per {unit}</th><th scope="col">Offer A</th>
        <th scope="col">Offer B</th><th scope="col">B − A</th>
      </tr></thead>
      <tbody>
        {row('Gross pay', first.gross, second.gross)}
        {row('Income tax', -first.tax, -second.tax)}
        {row('National Insurance', -first.ni, -second.ni)}
        {(a.sacrifice > 0 || b.sacrifice > 0) && row('Pension sacrifice', -first.pension, -second.pension)}
        {(a.loan || b.loan || a.postgraduate || b.postgraduate) && row('Student loans', -first.loan, -second.loan)}
        {row('Take-home pay', first.net, second.net, true)}
        {row('Rent', -first.rent, -second.rent)}
        {row('Transport', -first.travel, -second.travel)}
        {row('Left after costs', first.left, second.left, true)}
      </tbody>
    </table>
    <details className="pay-more">
      <summary>Employer costs &amp; a £1,000 pay rise</summary>
      <table aria-label="Annual employer and pay rise comparison">
        <thead><tr><th scope="col">Per year</th><th scope="col">Offer A</th><th scope="col">Offer B</th><th scope="col">B − A</th></tr></thead>
        <tbody>
          {row('Employer cost', first.annual.startupCost, second.annual.startupCost)}
          {row('Pay before loans', first.annual.takeHome, second.annual.takeHome)}
          <tr><th scope="rowgroup" colSpan={4}>With a £1,000 annual pay rise</th></tr>
          {row('Extra employer cost', first.raise.cost, second.raise.cost)}
          {row('Extra taxes and NI', first.raise.hmrc, second.raise.hmrc)}
          {row('Extra pay before loans', first.raise.keep, second.raise.keep)}
          {row('Extra take-home pay', first.raise.keep - 12*first.extraLoan, second.raise.keep - 12*second.extraLoan, true)}
          {row('Cost per £1 before loans', Math.round(first.raise.costPerNet*100), Math.round(second.raise.costPerNet*100))}
          <tr>
            <th scope="row">HMRC share of extra cost</th>
            <td>{first.raise.wedge.toFixed(2)}%</td><td>{second.raise.wedge.toFixed(2)}%</td>
            <td>{(second.raise.wedge-first.raise.wedge).toFixed(2)} pp</td>
          </tr>
          {(a.visa !== 'none' || b.visa !== 'none') && <>
            <tr><th scope="rowgroup" colSpan={4}>One-off visa fees</th></tr>
            {row('Sponsor pays', first.annual.fees.sponsor, second.annual.fees.sponsor)}
            {row('Applicant pays', first.annual.fees.applicant, second.annual.fees.applicant)}
          </>}
        </tbody>
      </table>
    </details>
  </div>;
}
