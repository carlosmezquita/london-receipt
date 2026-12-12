import { useEffect, useRef, useState } from 'react';
import { parseState, serializeState, type OfferState } from './share-state';

function writeQuery(query: string, replace: boolean) {
  const url = new URL(window.location.href);
  if (url.search === '?' + query) return;
  url.search = query;
  if (replace) window.history.replaceState(window.history.state, '', url);
  else window.history.pushState(window.history.state, '', url);
}

export function useOfferState() {
  const [offers, setOffers] = useState(() => parseState(window.location.search));
  const gesture = useRef(false);
  const queuedQuery = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const lastReplace = useRef(0);

  function flush() {
    clearTimeout(timer.current);
    timer.current = undefined;
    if (queuedQuery.current !== null) {
      writeQuery(queuedQuery.current, true);
      queuedQuery.current = null;
      lastReplace.current = performance.now();
    }
  }

  useEffect(() => {
    function restore() {
      clearTimeout(timer.current);
      timer.current = undefined;
      queuedQuery.current = null;
      gesture.current = false;
      const restored = parseState(window.location.search);
      if (window.location.search) writeQuery(serializeState(restored), true);
      setOffers(restored);
    }
    function finishGesture() {
      flush();
      gesture.current = false;
    }
    function finishRangeKey(event: KeyboardEvent) {
      if (event.target instanceof HTMLInputElement && event.target.type === 'range') finishGesture();
    }
    // Leave the unedited, empty-query landing URL intact.
    if (window.location.search) writeQuery(serializeState(parseState(window.location.search)), true);
    window.addEventListener('popstate', restore);
    window.addEventListener('pointerup', finishGesture);
    window.addEventListener('pointercancel', finishGesture);
    window.addEventListener('focusout', finishGesture);
    window.addEventListener('blur', finishGesture);
    window.addEventListener('pagehide', finishGesture);
    window.addEventListener('keyup', finishRangeKey);
    return () => {
      clearTimeout(timer.current);
      window.removeEventListener('popstate', restore);
      window.removeEventListener('pointerup', finishGesture);
      window.removeEventListener('pointercancel', finishGesture);
      window.removeEventListener('focusout', finishGesture);
      window.removeEventListener('blur', finishGesture);
      window.removeEventListener('pagehide', finishGesture);
      window.removeEventListener('keyup', finishRangeKey);
    };
  }, []);

  function updateOffers(next: OfferState, continuous = false) {
    const query = serializeState(next);
    setOffers(next);
    if (!continuous || !gesture.current) {
      flush();
      gesture.current = false;
      if (query === serializeState(parseState(window.location.search))) return;
      writeQuery(query, false);
      gesture.current = continuous;
      lastReplace.current = 0;
      return;
    }
    // Frequent slider input can exceed a browser's History API write limit.
    // Coalesce replacements while dragging, then flush on release or focus loss.
    queuedQuery.current = query;
    const delay = 400 - (performance.now() - lastReplace.current);
    if (delay <= 0) flush();
    else if (timer.current === undefined) timer.current = setTimeout(flush, delay);
  }
  function getShareLink() {
    // Include the default on a first visit and the last position of a rapid drag.
    flush();
    writeQuery(serializeState(offers), true);
    const link = new URL(window.location.href);
    link.hash = '';
    return link.href;
  }
  return { offers, updateOffers, getShareLink };
}
