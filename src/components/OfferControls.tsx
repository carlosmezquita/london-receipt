import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { defaults, loanThresholds, MAX_MONEY, THRESHOLDS, optimizeCliffSacrifice, type Loan, type Offer, type Regime, type Visa } from '../engine/offer';
import { HouseIcon, TrainIcon, PencilSimpleIcon } from '@phosphor-icons/react';
import { money, parseGBP, visaLabels } from '../format';

interface ControlsProps {
  offer: Offer;
  onChange: (next: Offer, continuous?: boolean) => void;
}

interface MoneyFieldProps {
  id: string;
  value: number;
  maximum?: number;
  onValue: (pence: number) => void;
  onCommit?: () => void;
  kind?: 'salary' | 'monthly';
}

function parseField(text: string) {
  if (text.includes(',') && !/^\d{1,3}(?:,\d{3})+(?:\.\d{0,2})?$/.test(text)) return null;
  return parseGBP(text.replaceAll(',', '').replace(/\.$/, ''));
}

export function MoneyField({ id, value, maximum = MAX_MONEY, onValue, onCommit, kind }: MoneyFieldProps) {
  // Preserve incomplete decimals while editing. External changes supersede the draft.
  const [draft, setDraft] = useState<{ text: string; committed: number } | null>(null);
  const text = draft?.committed === value ? draft.text : money(value).slice(1);
  const parsed = parseField(text);
  const invalid = text !== '' && (parsed === null || parsed > maximum);
  return (
    <span className={`money-input ${kind ?? ''} ${text.length > 10 ? 'long' : ''}`}>
      <span aria-hidden="true">£</span>
      <input id={id} type="text" inputMode="decimal" autoComplete="off" spellCheck={false}
        value={text} aria-invalid={invalid} aria-describedby={invalid ? `${id}-error` : `${id}-unit`}
        onFocus={event => {
          const editable = text.replaceAll(',', '');
          if (text === editable) return;
          // Keep the whole amount selected when removing display separators.
          event.currentTarget.value = editable;
          event.currentTarget.select();
          setDraft({ text: editable, committed: value });
        }}
        onBlur={() => { setDraft(null); onCommit?.(); }}
        onKeyDown={event => { if (event.key === 'Enter') event.currentTarget.blur(); }}
        onChange={event => {
          const next = event.target.value.trim().replace(/^£\s*/, '');
          const amount = parseField(next);
          if (amount !== null && amount <= maximum) {
            setDraft({ text: next, committed: amount });
            onValue(amount);
          } else {
            setDraft({ text: next, committed: value });
          }
        }}
      />
      <span hidden id={`${id}-unit`}>{kind === 'monthly' ? 'Pounds per month' : 'Pounds per year'}</span>
      {kind === 'monthly' && <small>/mo</small>}
      {kind === 'salary' && <PencilSimpleIcon size={20} aria-hidden="true" />}
      {invalid && <small id={`${id}-error`} className="field-error" role="status">
        Enter an amount from <span className="money">£0</span> to <span className="money">{money(maximum)}</span> with up to two decimal places.
      </small>}
    </span>
  );
}

const presets = [35, 50, 65, 85, 100, 125];

export function GrossControls({ offer, onChange }: ControlsProps) {
  const id = useId();
  const [ceiling, setCeiling] = useState(() => Math.max(20_000_000, offer.gross));
  const maximum = Math.max(ceiling, offer.gross);
  useEffect(() => {
    if (offer.gross > ceiling) setCeiling(offer.gross);
  }, [ceiling, offer.gross]);

  const gesture = useRef<{ kind: 'text' | 'range'; sacrifice: number } | null>(null);
  function endEdit() { gesture.current = null; }
  useEffect(() => {
    function endDrag() { if (gesture.current?.kind === 'range') endEdit(); }
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    window.addEventListener('popstate', endEdit);
    return () => {
      window.removeEventListener('pointerup', endDrag);
      window.removeEventListener('pointercancel', endDrag);
      window.removeEventListener('popstate', endEdit);
    };
  }, []);

  function setGross(gross: number, kind?: 'text' | 'range') {
    if (!kind) endEdit();
    else if (gesture.current?.kind !== kind) gesture.current = { kind, sacrifice: offer.sacrifice };
    // An intermediate digit or slider position may be below the intended pension.
    // Every live receipt is valid; its temporary clamp need not change the next one.
    const sacrifice = Math.min(gesture.current?.sacrifice ?? offer.sacrifice, gross);
    onChange({ ...offer, gross, sacrifice }, !!kind);
  }

  return (
    <div className="gross-controls">
      <div className="salary-field">
        <label htmlFor={id}>Annual salary</label>
        <div className="salary-value" onClick={e => e.currentTarget.querySelector('input')?.focus()}>
          <MoneyField kind="salary" id={id} value={offer.gross} onValue={amount => setGross(amount, 'text')} onCommit={endEdit} />
        </div>
      </div>
      <div className="presets" role="group" aria-label="Salary presets">
        {presets.map(k => (
          <button type="button" className="preset" key={k} aria-pressed={offer.gross === k*100_000}
            onClick={() => setGross(k*100_000)}>
            £{k}k
          </button>
        ))}
      </div>
      <div className="salary-track">
        <input type="range" aria-label="Gross annual salary slider" aria-valuetext={money(offer.gross)}
          min={0} max={maximum} step={1} value={offer.gross}
          style={{ '--progress': `${offer.gross / maximum * 100}%` } as CSSProperties}
          onChange={event => {
            const raw = event.target.valueAsNumber;
            setGross(raw === maximum ? maximum : Math.min(maximum, Math.round(raw / 10_000) * 10_000), 'range');
          }}
          onBlur={endEdit} onKeyUp={endEdit}
          onKeyDown={event => {
            const direction = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[event.key];
            if (!direction) return;
            event.preventDefault();
            setGross(Math.max(0, Math.min(maximum, offer.gross + direction * 100_000)), 'range');
          }}
        />
      </div>
    </div>
  );
}

export function Expenses({ offer, onChange }: ControlsProps) {
  const id = useId();
  return <div className="expenses">
    {(['rent','travel'] as const).map(key => <div key={key}>
      <label htmlFor={id + key}>{key === 'rent' ? <><HouseIcon/>Rent</> : <><TrainIcon/>Transport</>}</label>
      <MoneyField id={id + key} kind="monthly" value={offer[key] ?? defaults[key]}
        onValue={amount => onChange({ ...offer, [key]: amount }, true)} />
    </div>)}
  </div>;
}

export function Settings({ offer, onChange }: ControlsProps) {
  const id = useId();
  const eligible = offer.gross - offer.sacrifice > THRESHOLDS.taperStart;
  return (
    <div className="offer-settings">
      <div className="settings-grid">
        <div className="field">
          <label htmlFor={id+'loan'}>Student loan</label>
          <select id={id+'loan'} value={offer.loan ?? ''}
            onChange={event => onChange({...offer, loan: event.target.value as Loan || undefined})}>
            <option value="">None</option>
            {Object.keys(loanThresholds).map(plan => <option value={plan} key={plan}>Plan {plan}</option>)}
          </select>
        </div>
        <label className="postgrad"><input type="checkbox" checked={!!offer.postgraduate}
          onChange={event => onChange({...offer, postgraduate: event.target.checked})}/>Postgraduate loan</label>
        <div className="field">
          <label htmlFor={`${id}-sacrifice`}>Pension sacrifice / yr</label>
          <MoneyField id={`${id}-sacrifice`} value={offer.sacrifice} maximum={offer.gross}
            onValue={sacrifice => onChange({ ...offer, sacrifice }, true)} />
        </div>
        <div className="field">
          <label htmlFor={`${id}-regime`}>Pension NI regime</label>
          <select id={`${id}-regime`} value={offer.regime}
            onChange={event => onChange({ ...offer, regime: event.target.value as Regime })}>
            <option value="2026">2026/27 Rules</option>
            <option value="2029">From Apr 2029</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor={`${id}-visa`}>Skilled Worker visa</label>
          <select id={`${id}-visa`} value={offer.visa}
            onChange={event => onChange({ ...offer, visa: event.target.value as Visa })}>
            {Object.entries(visaLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </div>
      </div>
      {eligible && <button className="optimizer" type="button"
        onClick={() => onChange({ ...offer, sacrifice: optimizeCliffSacrifice(offer.gross) })}>
        Set pension to {money(optimizeCliffSacrifice(offer.gross))} for £100k adjusted net income
      </button>}
    </div>
  );
}
