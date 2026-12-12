import { useState } from 'react';
import { ArrowRightIcon, CheckIcon, CopyIcon, DownloadSimpleIcon, XIcon } from '@phosphor-icons/react';
import { MAX_MONEY, THRESHOLDS, type Offer } from '../engine/offer';
import { monthlyBudget } from '../engine/month';
import { money } from '../format';
import { MoneyField } from './OfferControls';
import { BenefitsGuide } from './BenefitsGuide';
import './offer-guide.css';

const ons = 'https://www.ons.gov.uk/employmentandlabourmarket/peopleinwork/earningsandworkinghours/datasets/';
const jobs = 'https://www.itjobswatch.co.uk/jobs/';
const sections = ['Salaries', 'Negotiate', 'Checklist'] as const;
type Section = typeof sections[number];

function SalaryContext({next}: {next: () => void}) {
  return <section className="salary-context" aria-labelledby="salary-heading">
    <h3 id="salary-heading">What London software jobs pay</h3>
    <p>Median annual pay before tax. UK figures include London.</p>
    <table aria-label="Software engineering salary medians">
      <thead><tr><th scope="col">Pay measure</th><th scope="col">London</th><th scope="col">UK</th></tr></thead>
      <tbody>
        <tr>
          <th scope="row">Employee earnings <small>Year to 5 April 2026</small></th>
          <td>£78,629</td><td>£59,863</td>
        </tr>
        <tr>
          <th scope="row">Advertised salary <small>6 months to 11 Dec 2026</small></th>
          <td>£95,000</td><td>£70,000</td>
        </tr>
      </tbody>
    </table>
    <p>London employers quoted pay in <strong>804 of 1,429</strong> permanent Software Engineer adverts.
      The middle half of those salaries ran from <strong>£76,813 to £100,000</strong> across experience levels.</p>
    <p>Ask the recruiter which level you’re interviewing for, the London base salary range for that level and what would put you near the top.</p>
    <details>
      <summary>How does seniority change the numbers?</summary>
      <p>The median for Senior Software Engineer adverts was £100,000 across 267 quoted London salaries in the same six months.
        Graduate adverts had a £46,250 median, but only eight quoted pay in the six months to 26 November. That’s a small sample to base a decision on.</p>
      <p className="source-line">IT Jobs Watch · <a href={jobs+'london/senior%20software%20engineer.do'}>Senior</a> · <a href={jobs+'london/graduate%20software%20engineer.do'}>Graduate</a></p>
    </details>
    <details>
      <summary>What’s included in each figure?</summary>
      <p>ONS counts full-time programmers and software development professionals who held their job for over a year. Pay can include overtime and bonuses. London means the workplace.</p>
      <p className="source-line">ONS provisional 2026 · <a href={ons+'regionbyoccupation4digitsoc2010ashetable15'}>London</a> · <a href={ons+'occupation4digitsoc2010ashetable14'}>UK</a></p>
      <p>IT Jobs Watch counts published salaries for permanent vacancies. Bonuses and benefits are excluded. The UK sample had 4,673 salaries in 7,189 adverts. These samples cover different people, so the gap between the rows can’t predict a pay rise.</p>
      <p className="source-line">IT Jobs Watch · <a href={jobs+'london/software%20engineer.do'}>London</a> · <a href={jobs+'uk/software%20engineer.do'}>UK</a> · <a href="https://www.itjobswatch.co.uk/about">Method</a></p>
    </details>
    <button className="guide-next" onClick={next}>Try a counteroffer <ArrowRightIcon size={17}/></button>
  </section>;
}

interface GuideProps {
  offer: Offer;
  side: 'A' | 'B' | null;
  close: () => void;
}

function Counteroffer({offer, side, target, setTarget}: Omit<GuideProps, 'close'> & {
  target: number; setTarget: (value: number) => void;
}) {
  const [copy, setCopy] = useState<'ready' | 'done' | 'manual'>('ready');
  const current = monthlyBudget(offer);
  const valid = target > offer.gross;
  const proposed = valid ? monthlyBudget({...offer, gross:target}) : null;
  const gain = proposed ? proposed.net - current.net : 0;
  const draft = `Thanks for the offer. I’m excited about joining the team. Given the scope we discussed, could we bring the base salary to ${money(target)}?`;
  async function copyDraft() {
    try {
      await navigator.clipboard.writeText(draft);
      setCopy('done');
    } catch {
      setCopy('manual');
    }
  }
  function change(amount: number) {
    setCopy('ready');
    setTarget(amount);
  }
  return <section className="negotiation" aria-labelledby="negotiation-heading">
    <h3 id="negotiation-heading">What’s a higher salary worth?</h3>
    <p>{side ? 'Offer '+side : 'Your offer'} pays <strong>{money(offer.gross)}</strong> a year.
      Try a different base with the same pension sacrifice and loan plan. Your receipt stays unchanged.</p>
    <label htmlFor="target">Target annual salary</label>
    <div className="target-control">
      <MoneyField id="target" value={target} onValue={change}/>
      {[2,5,10].map(k => <button className="preset" key={k}
        aria-pressed={target===offer.gross + k*100_000}
        disabled={offer.gross + k*100_000 > MAX_MONEY}
        onClick={()=>change(offer.gross + k*100_000)}>+£{k}k</button>)}
    </div>
    {proposed ? <>
      <dl aria-live="polite">
        <div><dt>Monthly take-home now</dt><dd>{money(current.net)}</dd></div>
        <div><dt>At {money(target)}</dt><dd>{money(proposed.net)}</dd></div>
        <div><dt>Monthly difference</dt><dd><mark>{gain > 0 && '+'}{money(gain)}</mark></dd></div>
      </dl>
      {target - offer.sacrifice > THRESHOLDS.taperStart && offer.gross - offer.sacrifice < THRESHOLDS.taperEnd &&
        <p className="source-line">Part of this increase falls in the <a href="https://www.gov.uk/income-tax-rates/income-over-100000">Personal Allowance taper</a> between £100,000 and £125,140 of adjusted net income.</p>}
      <h4>How to ask</h4>
      <p>Replace “the scope we discussed” with a responsibility like owning a service or leading a migration. If the base is fixed, ask about a signing bonus or an earlier review with written criteria.</p>
      <blockquote>{draft}</blockquote>
      {copy === 'manual' ? <textarea readOnly autoFocus aria-label="Copy counteroffer draft" value={draft} onFocus={e=>e.currentTarget.select()}/>
        : <button className="pill" onClick={copyDraft}>{copy === 'done' ? <CheckIcon/> : <CopyIcon/>}
          <span aria-live="polite">{copy === 'done' ? 'Copied' : 'Copy draft'}</span></button>}
    </> : <p role="status">Enter a salary higher than {money(offer.gross)} to compare.</p>}
  </section>;
}

export function OfferGuide({offer,side,close}: GuideProps) {
  const [section,setSection] = useState<Section>('Salaries');
  const [target,setTarget] = useState(Math.min(MAX_MONEY,offer.gross + 500_000));
  function choose(next: Section) {
    setSection(next);
    document.getElementById('guide')?.closest('.dialog-scroll')?.scrollTo(0,0);
  }
  return <div id="guide" className="dialog-content guide">
    <header className="pay-bar">
      <div className="pay-heading">
        <img src="/receipt.svg" width="24" height="27" alt=""/>
        <h2 id="dialog-title">London SWE guide</h2>
        <button className="pay-close" aria-label="Close" onClick={close}><XIcon size={20}/></button>
      </div>
      <div className="pay-views" role="group" aria-label="Guide section">
        {sections.map(item => <button key={item} aria-pressed={item === section}
          onClick={()=>choose(item)}>{item}</button>)}
      </div>
    </header>
    {section === 'Salaries' && <SalaryContext next={()=>choose('Negotiate')}/>}
    {section === 'Negotiate' && <Counteroffer offer={offer} side={side} target={target} setTarget={setTarget}/>}
    {section === 'Checklist' && <BenefitsGuide/>}
    <a className="guide-download" href="/uk-salary-and-benefits.md" download><DownloadSimpleIcon size={16}/>Research notes &amp; examples (.md)</a>
  </div>;
}
