import { calculateOffer, type Offer } from '../engine/offer'
import { money } from '../format'
import './receipt.css'

interface OfferProps {
  offer: Offer
}

function MoneyLine({ label, pence }: { label: string; pence: number }) {
  return (
    <div className="money-line">
      <dt>{label}</dt>
      <dd>{money(pence)}</dd>
    </div>
  )
}

export function VisaLedger({ offer }: OfferProps) {
  const { fees } = calculateOffer(offer)
  return (
    <details key={offer.visa} className="visa-ledger" open={offer.visa !== 'none'}>
      <summary>
        <span>Day-one visa fees</span>
        <span className="visa-summary-cost">Combined <strong>{money(fees.total)}</strong></span>
      </summary>
      <div className="visa-sides">
        <section>
          <h3>Sponsor pays <strong>{money(fees.sponsor)}</strong></h3>
          <dl>
            <MoneyLine label="Certificate of Sponsorship" pence={fees.cos} />
            <MoneyLine label="Immigration Skills Charge" pence={fees.isc} />
          </dl>
        </section>
        <section>
          <h3>Applicant pays <strong>{money(fees.applicant)}</strong></h3>
          <dl>
            <MoneyLine label="Visa application" pence={fees.application} />
            <MoneyLine label="Immigration Health Surcharge" pence={fees.ihs} />
          </dl>
        </section>
      </div>
      <div className="visa-notes">
        <p>These estimates cover one adult at standard fees and assume exactly three or five chargeable years. The sponsor pays the certificate and any skills charge. The applicant pays the visa fee and health surcharge unless the offer covers them. Actual permission dates can add a further half-year of health surcharge (<span className="money">£517.50</span> for an adult). <a href="https://www.gov.uk/healthcare-immigration-application/how-much-pay">Health surcharge rules</a> · <a href="https://www.gov.uk/government/publications/visa-regulations-revised-table/home-office-immigration-and-nationality-fees-8-october-2026">Home Office fees</a></p>
        <p>Check sponsorship eligibility separately. For the standard route, software developers in occupation 2134 normally need the higher of <span className="money">£41,700</span> and the going rate of <span className="money">£54,700</span> at 37.5 hours a week. The going rate scales with hours. Different thresholds can apply, including for qualifying new entrants. <a href="https://www.gov.uk/skilled-worker-visa/your-job">Salary requirement</a> · <a href="https://www.gov.uk/government/publications/skilled-worker-visa-going-rates-for-eligible-occupations/skilled-worker-visa-going-rates-for-eligible-occupation-codes">Occupation rates</a></p>
      </div>
    </details>
  )
}
