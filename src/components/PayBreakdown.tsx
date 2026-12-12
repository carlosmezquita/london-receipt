import { useState, type ReactNode } from 'react';
import {
  BuildingsIcon, CaretDownIcon, HouseIcon, TrendUpIcon, XIcon,
} from '@phosphor-icons/react';
import { THRESHOLDS, type Offer } from '../engine/offer';
import { payBreakdown, type Breakdown, type Period } from '../engine/breakdown';
import { money } from '../format';
import type { OfferState } from '../share-state';
import { Comparison } from './Comparison';
import { WedgeChart } from './WedgeChart';
import './pay-breakdown.css';

type Side = 'a' | 'b';
interface Props extends OfferState {
  close: () => void;
  update: (side: Side, offer: Offer) => void;
}

const labels = {
  net: 'Take-home pay',
  tax: 'Income tax',
  ni: 'National Insurance',
  pension: 'Pension sacrifice',
  loan: 'Student loans',
};
type Slice = keyof typeof labels;
const slices = Object.keys(labels) as Slice[];

function PayRing({ pay, active }: { pay: Breakdown; active: Slice | null }) {
  const valid = pay.gross > 0 && pay.net >= 0;
  const selected = active || 'net';
  const share = (key: Slice) => valid ? 100 * pay[key] / pay.gross : 0;
  const parts = slices.filter(key => share(key) > 0);
  const percent = valid ? share(selected).toFixed(1) + '%' : '—';
  return <div className="pay-ring" role="img" aria-label={valid
    ? parts.map(key => labels[key] + ' ' + share(key).toFixed(1) + '%').join(', ')
    : 'No positive pay split'}>
    <svg viewBox="0 0 200 200" aria-hidden="true">
      <circle cx="100" cy="100" r="86" stroke="var(--line)" />
      {parts.map((key, index) => {
        const start = parts.slice(0, index).reduce((sum, item) => sum + share(item), 0);
        const gap = parts.length === 1 ? 0 : Math.min(.65, share(key) / 3);
        return <circle key={key} className={active && key !== active ? 'dim' : ''}
          cx="100" cy="100" r="86" pathLength="100" stroke={`var(--part-${key})`}
          strokeDasharray={`${share(key) - gap} 100`} strokeDashoffset={-start - gap / 2}/>;
      })}
    </svg>
    <div><strong>{percent}</strong><span>{active ? labels[active] : 'You keep'}</span></div>
  </div>;
}

function Line({ label, value }: { label: string; value: number }) {
  return <div className="pay-line"><span>{label}</span><b>{money(value)}</b></div>;
}

function Deductions({ pay, type }: { pay: Breakdown; type: 'tax' | 'ni' }) {
  const { allowance, bands, ani, niEarnings } = pay.annual;
  return <div className="pay-bands">
    {type === 'tax' ? <>
      <p>Annual income after pension sacrifice</p>
      <Line label="Tax-free" value={Math.min(ani,allowance)}/>
      <Line label="Taxed at 20%" value={bands.basic}/>
      {bands.higher > 0 && <Line label="Taxed at 40%" value={bands.higher}/>}
      {bands.additional > 0 && <Line label="Taxed at 45%" value={bands.additional}/>}
      {ani > THRESHOLDS.taperStart && <p>Your Personal Allowance falls by £1 for every £2 above £100,000. You have {money(allowance)} left.</p>}
    </> : <>
      <p>Annual earnings by NI rate</p>
      <Line label="Exempt" value={niEarnings - bands.mainNI - bands.upperNI}/>
      <Line label="Charged at 8%" value={bands.mainNI}/>
      {bands.upperNI > 0 && <Line label="Charged at 2%" value={bands.upperNI}/>}
    </>}
  </div>;
}

function PaySplit({ pay, offer }: { pay: Breakdown; offer: Offer }) {
  const [active, setActive] = useState<Slice | null>(null);
  const visible = slices.filter(key => key !== 'net' &&
    (key !== 'pension' || offer.sacrifice) && (key !== 'loan' || offer.loan || offer.postgraduate));
  function row(key: Slice) {
    const content = <>
      <i style={{background:`var(--part-${key})`}}/>
      <span>{labels[key]}{(key === 'tax' || key === 'ni') && <CaretDownIcon size={13}/>}</span>
      <b>{money(key === 'net' ? pay.net : -pay[key])}</b>
    </>;
    const hover = {
      onMouseEnter: () => setActive(key),
      onMouseLeave: () => setActive(null),
    };
    return key === 'tax' || key === 'ni'
      ? <details key={key} className="deduction">
          <summary className="pay-line" {...hover}
            onFocus={event => { if (event.currentTarget.matches(':focus-visible')) setActive(key); }}
            onBlur={() => setActive(null)}>{content}</summary>
          <Deductions type={key} pay={pay}/>
        </details>
      : <div key={key} className={`pay-line pay-${key}`} {...hover}>{content}</div>;
  }
  return <section className="pay-split" aria-label="Salary and deductions">
    <PayRing pay={pay} active={active}/>
    <div className="pay-list">
      <Line label="Gross pay" value={pay.gross}/>
      {visible.map(row)}
      {row('net')}
    </div>
  </section>;
}

function Fold({ icon, label, value, children }: {
  icon: ReactNode; label: string; value: string; children: ReactNode;
}) {
  return <details className="pay-fold">
    <summary>{icon}<span>{label}</span><strong>{value}</strong><CaretDownIcon size={16}/></summary>
    <div className="pay-content">{children}</div>
  </details>;
}

function OfferDetail({ offer, pay, label, change }: {
  offer: Offer; pay: Breakdown; label: string; change: (next: Offer) => void;
}) {
  const { raise } = pay;
  return <>
    <PaySplit pay={pay} offer={offer}/>
    <div className="pay-folds">
      <Fold icon={<HouseIcon/>} label="After rent & transport" value={money(pay.left)}>
        <Line label="Take-home pay" value={pay.net}/>
        <Line label="Rent" value={-pay.rent}/>
        <Line label="Transport" value={-pay.travel}/>
        <p>This leaves {money(pay.left)} before bills, food and other spending.</p>
      </Fold>
      <Fold icon={<TrendUpIcon/>} label="£1,000 pay rise" value={'+' + money(pay.extraNet)}>
        <p>How a £1,000 annual increase changes your pay over a full year.</p>
        <Line label="Extra gross pay" value={THRESHOLDS.raise}/>
        <Line label="Income tax" value={-raise.incomeTax}/>
        <Line label="National Insurance" value={-raise.employeeNI}/>
        {(offer.loan || offer.postgraduate) && <Line label="Student loans" value={-12 * pay.extraLoan}/>}
        <Line label="Extra take-home pay" value={raise.keep - 12 * pay.extraLoan}/>
        <p>Your employer pays {money(raise.cost)} extra, including {money(raise.employerNI)} in employer NI.
          HMRC gets {money(raise.hmrc)} in taxes and NI. Each £1 of net pay before loans costs your employer {money(Math.round(raise.costPerNet * 100))}.</p>
        <WedgeChart offer={offer} offerLabel={label} onChange={change}/>
      </Fold>
      <Fold icon={<BuildingsIcon/>} label="Employer cost" value={money(pay.employer)}>
        <Line label="Cash salary" value={pay.cashSalary}/>
        {offer.sacrifice > 0 && <Line label="Pension sacrifice" value={pay.pension}/>}
        <Line label="Employer NI" value={pay.employerNI}/>
        <p>Excludes employer pension contributions, benefits and NI reliefs.</p>
      </Fold>
    </div>
    <div className="pay-caption"><span>{money(offer.gross)} annual salary</span>
      <span>{offer.regime === '2029' ? '2029 pension scenario' : 'England · 2026/27'}</span>
    </div>
  </>;
}

export function PayBreakdown({a, b, close, update}: Props) {
  const [period, setPeriod] = useState<Period>('monthly');
  const [view, setView] = useState<'compare' | Side>(b ? 'compare' : 'a');
  const side = b && view === 'b' ? 'b' : 'a';
  const offer = side === 'b' ? b! : a;
  return <div className="pay-body">
    <header className="pay-bar">
      <div className="pay-heading">
        <img src="/receipt.svg" width="24" height="27" alt=""/>
        <h2 id="dialog-title">Pay breakdown</h2>
        <div className="pay-period" role="group" aria-label="Pay period">
          <button aria-pressed={period === 'monthly'} onClick={() => setPeriod('monthly')}>Monthly</button>
          <button aria-pressed={period === 'yearly'} onClick={() => setPeriod('yearly')}>Yearly</button>
        </div>
        <button className="pay-close" aria-label="Close" onClick={close}><XIcon size={20}/></button>
      </div>
      {b && <div className="pay-views" role="group" aria-label="Offer view">
        {(['compare','a','b'] as const).map(item =>
          <button key={item} aria-pressed={view === item} onClick={event => {
            event.currentTarget.closest('.dialog-scroll')?.scrollTo(0,0);
            setView(item);
          }}>
            {item === 'compare' ? 'Compare' : 'Offer ' + item.toUpperCase()}
          </button>)}
      </div>}
    </header>
    {b && view === 'compare'
      ? <Comparison a={a} b={b} period={period}/>
      : <OfferDetail key={side} offer={offer} pay={payBreakdown(offer,period)}
          label={b ? 'Offer ' + side.toUpperCase() : 'Your salary'}
          change={next => update(side,next)}/>}
  </div>;
}
