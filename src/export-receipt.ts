import { renderCard } from '../worker/render-card';
import type { OfferState } from './share-state';

// Use the same local renderer as the social crawler, even on a static host.
export async function downloadReceipt(offers: OfferState) {
  const bytes = await renderCard(offers, { fetch: request => fetch(request) }, window.location.origin);
  const objectUrl = URL.createObjectURL(new Blob([bytes], {type: 'image/png'}));
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = offers.b ? 'london-comparison.png' : 'london-receipt.png';
  document.body.append(link);
  try {
    link.click();
  } finally {
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 30_000);
  }
}
