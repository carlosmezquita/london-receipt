import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import {
  ArrowsLeftRightIcon, ArrowUpRightIcon, CaretDownIcon, DownloadSimpleIcon, GithubLogoIcon,
  LinkSimpleIcon, SlidersHorizontalIcon, XIcon, XLogoIcon, QuestionIcon, CheckIcon, LockSimpleIcon, CalculatorIcon, SlidersIcon,
} from '@phosphor-icons/react';
import { type Offer } from './engine/offer';
import { matchingSalary, monthlyBudget } from './engine/month';
import { money } from './format';
import { shareOnXUrl } from './share-on-x';
import { countAction } from './events';
import { useOfferState } from './useOfferState';
import { Expenses, GrossControls, Settings } from './components/OfferControls';
import { MonthlyReceipt } from './components/MonthlyReceipt';
import { VisaLedger } from './components/Receipt';
import { PayBreakdown } from './components/PayBreakdown';
import { LondonReality } from './components/LondonReality';
const OfferGuide = lazy(() => import('./components/SalaryContext').then(m => ({ default: m.OfferGuide })));

type Panel = 'How it works' | 'Pay breakdown' | 'London examples' | 'London SWE guide';
function Methodology() {
  return <div className="method">
    <section><h3><CalculatorIcon/>From salary to spending money</h3>
      <p>Start with annual pay before tax. Enter your share of rent and transport per month. The highlighted amount still needs to cover council tax, bills, food and savings.</p>
      <p>Comparing jobs? Set each commute separately. If the gap is at least £5 a month, we show what the lower offer would need to pay to catch up, rounded up to £100.</p>
    </section>
    <section><h3><SlidersIcon/>What the estimate includes</h3>
      <p>We assume one job in England, the standard Personal Allowance and category A National Insurance. We average annual figures over 12 months. Your pay dates and tax code can change the result. <a href="https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027">2026/27 rates</a></p>
      <p>Enter only pension contributions made through salary sacrifice. The optional <a href="https://www.gov.uk/government/publications/salary-sacrifice-reform-for-pension-contributions-effective-from-6-april-2029/salary-sacrifice-reform-for-pension-contributions">2029 scenario</a> caps NI relief at £2,000 while keeping other rates fixed.</p>
      <p>We calculate <a href="https://www.gov.uk/repaying-your-student-loan/what-you-pay">student loan payments</a> on equal monthly pay, rounded down to whole pounds. Visa fees are one-off costs.</p>
    </section>
    <section><h3><LockSimpleIcon/>Before you share</h3>
      <p>Calculations run in your browser. The URL contains all your inputs, including visa and loan settings. Use example figures if you want to keep these private.</p>
      <p>Cloudflare measures visits and page speed. We count uses of comparison, guides and sharing tools without sending offer values in those events.</p>
    </section>
  </div>;
}

export default function App() {
  const { offers, updateOffers, getShareLink } = useOfferState();
  const [editor, setEditor] = useState<'a' | 'b'>('a');
  const modal = useRef<HTMLDialogElement>(null);
  const [panel, setPanel] = useState<Panel | null>(null);
  function open(next: Panel) {
    if (next === 'Pay breakdown') countAction('breakdown');
    if (next === 'London examples') countAction('examples');
    if (next === 'London SWE guide') countAction('guide');
    setPanel(next);
  }
  useEffect(() => {
    if (!panel) return;
    modal.current?.showModal();
    modal.current?.querySelector('.dialog-scroll')?.scrollTo(0,0);
  }, [panel]);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState(false);
  const [copied, setCopied] = useState(false);
  const [manualLink, setManualLink] = useState('');
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => { setCopied(false); setManualLink(''); }, [offers]);
  useEffect(() => () => clearTimeout(copyTimer.current), []);
  const editingB = editor === 'b' && offers.b !== null;
  const offer = editingB ? offers.b! : offers.a;
  function setOffer(next: Offer, continuous = false) {
    updateOffers({ ...offers, [editingB ? 'b' : 'a']: next }, continuous);
  }
  function toggleComparison() {
    if (!offers.b) countAction('compare');
    setEditor(offers.b ? 'a' : 'b');
    updateOffers({ a: offers.a, b: offers.b ? null : { ...offers.a } });
  }
  async function saveReceipt() {
    setDownloadError(false);
    setDownloading(true);
    try {
      const { downloadReceipt } = await import('./export-receipt');
      await downloadReceipt(offers);
      countAction('download');
    } catch {
      setDownloadError(true);
    } finally {
      setDownloading(false);
    }
  }
  async function copyLink() {
    const link = getShareLink();
    setManualLink('');
    try {
      await navigator.clipboard.writeText(link);
      countAction('copy');
      clearTimeout(copyTimer.current);
      setCopied(true);
      copyTimer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
      setManualLink(link);
    }
  }

  const budget = monthlyBudget(offer);
  const delta = offers.b ? monthlyBudget(offers.b).left - monthlyBudget(offers.a).left : 0;
  const lower = delta < 0 ? 'b' : 'a';
  const higher = lower === 'a' ? 'b' : 'a';
  const match = offers.b && Math.abs(delta) >= 500
    ? matchingSalary(offers[lower]!, monthlyBudget(offers[higher]!).left)
    : null;
  const options = [offer.sacrifice && 'Pension', (offer.loan || offer.postgraduate) && 'Loan', offer.visa !== 'none' && 'Visa'].filter(Boolean);
  return <div className="sheet">
    <a className="skip" href="#result">Skip to monthly receipt</a>
    <header className="topbar">
      <a className="brand" href="/" aria-label="London Receipt home"><img src="/receipt.svg" alt="" width="29" height="33"/>London Receipt</a>
      <nav>
        <button className="how" onClick={() => open('How it works')} aria-label="How it works"><QuestionIcon size={19}/><span>How it works</span></button>
        <button className="pill compare" aria-label={offers.b ? 'End comparison' : 'Compare offers'} aria-pressed={!!offers.b} onClick={toggleComparison}>
          {offers.b ? <XIcon/> : <ArrowsLeftRightIcon/>}
          {offers.b ? <>End<span> comparison</span></> : <>Compare<span> offers</span></>}
        </button>
      </nav>
    </header>

    <main>
      <section className="calculator" aria-label="Salary calculator">
        <h1>What’s left of your<br/><span>London<svg viewBox="0 0 220 18" preserveAspectRatio="none" aria-hidden="true"><path d="M2 14Q84 -4 213 6Q226 8 210 9Q113 6 5 18Z"/></svg></span> salary?</h1>
        <p className="intro">Your monthly take-home after tax, rent and transport.</p>
        {offers.b && <div className="tabs" role="group" aria-label="Choose offer to edit">
          <button aria-pressed={!editingB} onClick={() => setEditor('a')}>Offer A · {money(offers.a.gross)}</button>
          <button aria-pressed={editingB} onClick={() => setEditor('b')}>Offer B · {money(offers.b.gross)}</button>
        </div>}
        <GrossControls key={editingB ? 'b' : 'a'} offer={offer} onChange={setOffer}/>
        <Expenses key={editingB ? 'b-cost' : 'a-cost'} offer={offer} onChange={setOffer}/>
        <details className="options">
          <summary><SlidersHorizontalIcon size={20}/>Pension, student loan &amp; visa
            {options.length > 0 && <small>{options.length} active</small>}<CaretDownIcon size={16}/></summary>
          <Settings key={editingB ? 'b-settings' : 'a-settings'} offer={offer} onChange={setOffer}/>
          {offer.visa !== 'none' && <VisaLedger offer={offer}/>}
        </details>
        <div className="explore">
          <button onClick={() => open('Pay breakdown')}>{offers.b ? 'Full comparison' : 'See pay breakdown'}<ArrowUpRightIcon/></button>
          <button onClick={() => open('London examples')}>London examples<ArrowUpRightIcon/></button>
        </div>
        {offers.b && delta !== 0 && Math.abs(delta) < 500 && <p className="match">The two offers are within £5 a month after costs.</p>}
        {match !== null && <div className="match">
          <p>Offer {lower.toUpperCase()} needs <strong>{money(match)}</strong> a year to match {higher.toUpperCase()} after costs, rounded up to £100.</p>
          <button onClick={() => {
            setEditor(lower);
            updateOffers({...offers, [lower]: {...offers[lower]!, gross: match}});
          }}>Try {money(match)}</button>
        </div>}
        <a className="jump" href="#result">{offers.b ? 'B − A' : 'View receipt'} <strong>{money(offers.b ? delta : budget.left)} / mo</strong><CaretDownIcon/></a>
      </section>
      <div id="result" tabIndex={-1}>
        <MonthlyReceipt {...offers}/>
        <div className="actions">
          <a className="pill primary" href={shareOnXUrl(offers, window.location.href)} onClick={() => countAction('share-x')} target="_blank" rel="noopener noreferrer"><XLogoIcon size={18}/>Share on X</a>
          <button className="pill copy" onClick={copyLink}>{copied ? <CheckIcon/> : <LinkSimpleIcon/>}<span aria-live="polite">{copied ? 'Copied' : 'Copy link'}</span></button>
          <button className="pill save" onClick={saveReceipt} aria-label="Download receipt as PNG" title="Download receipt as PNG" disabled={downloading}>{downloading ? '…' : <DownloadSimpleIcon size={19}/>}</button>
        </div>
        {(options.length > 0 || (offers.b && [offers.a, offers.b].some(o => o.visa !== 'none' || o.loan || o.postgraduate || o.sacrifice))) &&
          <p className="privacy">Shared links include all inputs, even optional settings.</p>}
        {downloadError && <p role="alert">Couldn’t save the PNG. Try again or copy the link.</p>}
        {manualLink && <label>Copy this link<input type="url" readOnly value={manualLink} autoFocus onFocus={event => event.currentTarget.select()}/></label>}
      </div>
    </main>

    <footer>
      <div className="byline">Built by <a href="https://x.com/jcarlosmez" target="_blank" rel="noopener noreferrer">Carlos Mezquita<ArrowUpRightIcon/></a>
        <span>Open to software engineering roles in London</span>
      </div>
      <div className="foot-links"><button onClick={() => open('London SWE guide')}>London SWE guide</button>
        <a href="https://github.com/carlosmezquita" aria-label="Carlos on GitHub"><GithubLogoIcon size={19}/></a>
        <a href="https://x.com/jcarlosmez" aria-label="Carlos on X"><XLogoIcon size={17}/></a>
      </div>
    </footer>
    <dialog ref={modal} aria-labelledby="dialog-title" className={panel === 'Pay breakdown' ? 'pay-dialog' : ''}
      data-panel={panel ?? undefined} data-comparing={!!offers.b}
      onClose={() => setPanel(null)} onClick={e => { if(e.target === e.currentTarget) modal.current?.close(); }}>
      <div className="dialog-scroll" tabIndex={0} role="region" aria-labelledby="dialog-title">
      {panel === 'Pay breakdown' ? <PayBreakdown {...offers} close={() => modal.current?.close()}
        update={(side, next) => {
          setEditor(side);
          updateOffers({...offers, [side]:next});
        }} /> : panel === 'London SWE guide' ? <Suspense fallback={<p id="dialog-title" role="status">Loading London SWE guide…</p>}>
          <OfferGuide offer={offer} side={offers.b ? (editingB ? 'B' : 'A') : null} close={() => modal.current?.close()}/>
        </Suspense> : <div className="dialog-content">
        <header className="pay-bar"><div className="pay-heading">
          <img src="/receipt.svg" width="24" height="27" alt=""/>
          <h2 id="dialog-title">{panel}</h2><button className="pay-close" aria-label="Close" onClick={() => modal.current?.close()}><XIcon size={20}/></button>
        </div></header>
        {panel === 'How it works' && <Methodology/>}
        {panel === 'London examples' && <LondonReality {...offers} side={editingB ? 'B' : 'A'} apply={(rent, travel) => {
          setOffer({...offer, rent, travel}); modal.current?.close();
        }}/>}
      </div>}
      </div>
    </dialog>
  </div>;
}
