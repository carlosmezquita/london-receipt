import { DEFAULT_OFFER, defaults, isVisa, loanThresholds, type Loan, type Offer } from './engine/offer';
import { parseGBP, plainGBP } from './format';

export interface OfferState {
  a: Offer;
  b: Offer | null;
}

function readOffer(params: URLSearchParams, suffix: string, fallback: Offer): Offer {
  const gross = parseGBP(params.get('s' + suffix) ?? '') ?? fallback.gross;
  const sacrifice = parseGBP(params.get('p' + suffix) ?? '') ?? fallback.sacrifice;
  const regime = params.get('r' + suffix);
  const visa = params.get('v' + suffix);
  const rent = parseGBP(params.get('rent' + suffix) ?? '') ?? fallback.rent ?? defaults.rent;
  const travel = parseGBP(params.get('travel' + suffix) ?? '') ?? fallback.travel ?? defaults.travel;
  const loan = params.get('loan' + suffix) ?? fallback.loan;
  const pg = params.get('pg' + suffix) ?? (fallback.postgraduate ? '1' : '0');
  return {
    gross, sacrifice: Math.min(sacrifice, gross),
    ...(rent !== defaults.rent && { rent }),
    ...(travel !== defaults.travel && { travel }),
    ...(loan && Object.hasOwn(loanThresholds, loan) && { loan: loan as Loan }),
    ...(pg === '1' && { postgraduate: true }),
    regime: regime === '2026' || regime === '2029' ? regime : fallback.regime,
    visa: visa !== null && isVisa(visa) ? visa : fallback.visa,
  };
}

export function parseState(search: string): OfferState {
  const params = new URLSearchParams(search);
  const a = readOffer(params, '', DEFAULT_OFFER);
  return { a, b: params.get('cmp') === '1' ? readOffer(params, '2', a) : null };
}

function writeOffer(params: URLSearchParams, suffix: string, offer: Offer, base: Offer = DEFAULT_OFFER) {
  params.set('s' + suffix, plainGBP(offer.gross));
  params.set('v' + suffix, offer.visa);
  params.set('p' + suffix, plainGBP(offer.sacrifice));
  params.set('r' + suffix, offer.regime);
  // A missing second value inherits A, so reset defaults explicitly on B.
  for (const key of ['rent', 'travel'] as const) {
    const value = offer[key] ?? defaults[key];
    if (value !== (base[key] ?? defaults[key])) params.set(key + suffix, plainGBP(value));
  }
  if (offer.loan !== base.loan) params.set('loan' + suffix, offer.loan ?? 'none');
  if (!!offer.postgraduate !== !!base.postgraduate) params.set('pg' + suffix, offer.postgraduate ? '1' : '0');
}

export function serializeState({ a, b }: OfferState): string {
  const params = new URLSearchParams();
  writeOffer(params, '', a);
  params.set('cmp', b ? '1' : '0');
  if (b) writeOffer(params, '2', b, a);
  return params.toString();
}
