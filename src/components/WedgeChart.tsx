import { useEffect, useId, useMemo, useRef, useState, type PointerEvent } from 'react';
import { MAX_MONEY, THRESHOLDS, raiseBreakdown, type Offer } from '../engine/offer';
import { money } from '../format';
import './wedge.css';

function sampleWedge(offer: Offer, end: number, current: number) {
  const t = THRESHOLDS;
  // NI earnings can exceed ANI by the sacrifice above the future exemption.
  const niOffset = offer.regime === '2029' ? Math.max(0, offer.sacrifice - t.pensionCap) : 0;
  const boundaries = [
    t.allowance, t.allowance + t.basicBand, t.taperStart, t.taperEnd,
    t.employerNI - niOffset, t.employeeNI - niOffset, t.upperNI - niOffset,
  ];
  const positions = new Set([0, end, current]);
  // Both ends of each £1,000 transition are exact samples. The short interior
  // samples capture the changing denominator when a raise crosses employer NI.
  for (const boundary of boundaries) {
    for (let offset = 0; offset <= t.raise; offset += t.raise / 10) {
      const ani = boundary - offset;
      if (ani > 0 && ani < end) positions.add(ani);
    }
  }
  return Array.from(positions).sort((a, b) => a - b).map(ani => ({
    ani, wedge: raiseBreakdown({ ...offer, gross: ani + offer.sacrifice }).wedge,
  }));
}

function axisAmount(pence: number) {
  const pounds = pence / 100;
  if (pounds >= 1_000_000) {
    return new Intl.NumberFormat('en-GB', {
      style: 'currency', currency: 'GBP', notation: 'compact', maximumFractionDigits: 1,
    }).format(pounds);
  }
  if (pounds >= 1000 && pounds % 1000 === 0) return `£${pounds / 1000}k`;
  return new Intl.NumberFormat('en-GB', {
    style: 'currency', currency: 'GBP', maximumFractionDigits: pounds < 1 ? 2 : 0,
    minimumFractionDigits: 0,
  }).format(pounds);
}

interface WedgeChartProps {
  offer: Offer;
  offerLabel: string;
  onChange: (offer: Offer) => void;
}

export function WedgeChart({ offer, offerLabel, onChange }: WedgeChartProps) {
  const id = useId();
  const container = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(600);
  const [preview, setPreview] = useState<number | null>(null);
  const gesture = useRef<{ id: number; startX: number; startY: number; dragged: boolean } | null>(null);
  useEffect(() => {
    const element = container.current;
    if (!element) return;
    const update = () => setWidth(Math.max(1, Math.round(element.getBoundingClientRect().width)));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const current = offer.gross - offer.sacrifice;
  const currentRaise = raiseBreakdown(offer);
  const currentWedge = currentRaise.wedge;
  const end = Math.min(MAX_MONEY - offer.sacrifice, Math.max(20_000_000, current));
  const left = 35, right = width - 9, top = 33, bottom = width < 470 ? 172 : 208;
  const x = (ani: number) => left + ani / Math.max(1, end) * (right - left);
  const y = (percent: number) => bottom - percent / 75 * (bottom - top);
  const points = useMemo(() => sampleWedge(offer, end, current), [offer, end, current]);
  const line = points.map(({ ani, wedge }) => `${x(ani)},${y(wedge)}`).join(' ');
  const cliffStart = THRESHOLDS.taperStart, cliffEnd = THRESHOLDS.taperEnd;
  const bandVisible = end >= cliffStart;
  const bandWidth = x(Math.min(end, cliffEnd)) - x(cliffStart);
  const boundaryLabelsFit = bandVisible && x(cliffStart) - left > 65 && right - x(cliffEnd) > 67;
  const tickCount = width < 580 ? 2 : 4;
  const ticks = end === 0 ? [0] : Array.from({ length: tickCount + 1 }, (_, i) => Math.round(end * i / tickCount));
  const maxGross = offer.sacrifice + end;
  const previewGross = preview === null ? null : Math.max(offer.sacrifice, Math.min(preview, maxGross));
  const previewRaise = previewGross === null ? null : raiseBreakdown({ ...offer, gross: previewGross });
  const previewX = x((previewGross ?? offer.gross) - offer.sacrifice);
  const tooltipWidth = Math.min(246, width);
  const tooltipLeft = Math.max(0, Math.min(width - tooltipWidth,
    previewX < width / 2 ? previewX + 10 : previewX - tooltipWidth - 10));

  // The axis is ANI. The slider and tooltip use gross, including the fixed sacrifice.
  function grossAt(event: PointerEvent<SVGRectElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const fraction = Math.max(0, Math.min(1, (event.clientX - rect.left) / Math.max(1, rect.width)));
    return offer.sacrifice + Math.round(fraction * end);
  }

  function selectSalary(gross: number) {
    const step = THRESHOLDS.raise;
    const firstStep = Math.ceil(offer.sacrifice / step);
    const lastStep = Math.floor(maxGross / step);
    const next = firstStep <= lastStep
      ? Math.max(firstStep, Math.min(lastStep, Math.round(gross / step))) * step
      : gross; // At the engine ceiling the entire valid domain may be narrower than one step.
    setPreview(next);
    if (next !== offer.gross) onChange({ ...offer, gross: next });
  }

  return <section className="wedge-chart analysis-block" aria-labelledby={`${id}-heading`}>
    <header className="wedge-heading">
      <div>
        <h3 id={`${id}-heading`}>How much goes to HMRC?</h3>
        <p>Share of the extra employer cost paid in tax and NI.</p>
      </div>
      <div className="wedge-readout">
        <strong className="money">{currentWedge.toFixed(2)}%</strong>
        <span>{money(current)} adjusted income</span>
      </div>
    </header>
    <figure>
      <div ref={container} className="wedge-plot">
        <svg viewBox={`0 0 ${width} ${bottom + 34}`} role="group" aria-labelledby={`${id}-title`}>
          <title id={`${id}-title`}>Marginal tax wedge by starting adjusted net income</title>
          <desc id={`${id}-desc`}>The dot marks {offerLabel}. The allowance cliff spans £100,000 to £125,140 adjusted net income.
            Use the arrow keys to change gross salary by £1,000.</desc>
          {bandVisible && <rect className="wedge-band" x={x(cliffStart)} y={top}
            width={Math.max(0, bandWidth)} height={bottom - top} />}
          {[0, 25, 50, 75].map(percent => <g key={percent}>
            <line className={percent === 0 ? 'wedge-axis' : 'wedge-grid'} x1={left} x2={right} y1={y(percent)} y2={y(percent)} />
            <text className="wedge-tick" x={left - 7} y={y(percent)} dy="0.32em" textAnchor="end">{percent}%</text>
          </g>)}
          {[cliffStart, cliffEnd].filter(ani => ani <= end).map(ani =>
            <line key={ani} className="wedge-limit" x1={x(ani)} x2={x(ani)} y1={top - 4} y2={bottom} />)}
          {boundaryLabelsFit && <g className="wedge-limits">
            <text x={x(cliffStart) - 3} y={top - 11} textAnchor="end">£100,000</text>
            <text x={x(cliffEnd) + 3} y={top - 11}>£125,140</text>
          </g>}
          <polyline className="wedge-curve" points={line} />
          <circle className="wedge-marker" cx={x(current)} cy={y(currentWedge)} r="4.5" />
          {previewRaise && <g aria-hidden="true">
            <line className="wedge-crosshair" x1={previewX} x2={previewX} y1={top} y2={bottom} />
            <circle className="wedge-marker" cx={previewX} cy={y(previewRaise.wedge)} r="5.5" />
          </g>}
          {ticks.map((ani, i) => <text className="wedge-tick" key={i} x={x(ani)} y={bottom + 20}
            textAnchor={i === 0 ? 'start' : i === ticks.length - 1 ? 'end' : 'middle'}>{axisAmount(ani)}</text>)}
          <rect className="wedge-hit" x={left} y={top} width={Math.max(1, right - left)} height={bottom - top}
            role="slider" tabIndex={0} aria-label={`${offerLabel} gross salary on the marginal tax wedge chart`}
            aria-describedby={`${id}-desc`} aria-valuemin={offer.sacrifice / 100} aria-valuemax={maxGross / 100}
            aria-valuenow={offer.gross / 100} aria-valuetext={`${money(offer.gross)} gross, ${currentWedge.toFixed(2)}% marginal wedge, ${money(Math.round(currentRaise.costPerNet * 100))} per £1 net`}
            onFocus={() => setPreview(offer.gross)} onBlur={() => setPreview(null)}
            onKeyDown={event => {
              const step = THRESHOLDS.raise;
              let next: number;
              switch (event.key) {
                case 'ArrowRight': case 'ArrowUp': next = (Math.floor(offer.gross / step) + 1) * step; break;
                case 'ArrowLeft': case 'ArrowDown': next = (Math.ceil(offer.gross / step) - 1) * step; break;
                case 'Home': next = offer.sacrifice; break;
                case 'End': next = maxGross; break;
                case 'Escape': setPreview(null); return;
                default: return;
              }
              event.preventDefault();
              selectSalary(Math.max(offer.sacrifice, Math.min(maxGross, next)));
            }}
            onPointerDown={event => {
              if (!event.isPrimary || event.button !== 0) return;
              gesture.current = { id: event.pointerId, startX: event.clientX, startY: event.clientY, dragged: false };
              event.currentTarget.setPointerCapture(event.pointerId);
              setPreview(grossAt(event));
            }}
            onPointerMove={event => {
              if (!event.isPrimary) return;
              const active = gesture.current;
              if (active && active.id === event.pointerId && Math.hypot(event.clientX - active.startX, event.clientY - active.startY) > 6) active.dragged = true;
              setPreview(grossAt(event));
            }}
            onPointerUp={event => {
              const active = gesture.current;
              if (active?.id !== event.pointerId) return;
              gesture.current = null;
              if (!active.dragged) selectSalary(grossAt(event));
            }}
            onPointerCancel={() => { gesture.current = null; setPreview(null); }}
            onPointerLeave={() => { if (!gesture.current) setPreview(null); }}
          />
        </svg>
        {previewRaise && previewGross !== null && <dl className="wedge-tooltip" aria-hidden="true" style={{
          left: tooltipLeft, width: tooltipWidth, top: y(previewRaise.wedge) < (top + bottom) / 2 ? bottom - 75 : top,
        }}>
          <dt>Gross</dt><dd>{money(previewGross)}</dd>
          <dt>HMRC share</dt><dd>{previewRaise.wedge.toFixed(2)}%</dd>
          <dt>Cost per £1 net</dt><dd>{money(Math.round(previewRaise.costPerNet * 100))}</dd>
        </dl>}
      </div>
      <figcaption>
        <span>Adjusted net income</span>
        <span className="wedge-legend">Allowance taper <span className="money">£100,000–£125,140</span></span>
      </figcaption>
    </figure>
    <p className="wedge-note">Drag to preview. Tap to change {offerLabel === 'Your salary' ? 'your salary' : offerLabel} to the nearest £1,000.
      {offer.sacrifice > 0 && <> Pension sacrifice stays at {money(offer.sacrifice)} a year.</>}
      {offer.regime === '2029' && <> NI applies to sacrifice above <span className="money">£2,000</span> under the April 2029 rules.</>}</p>
  </section>;
}
