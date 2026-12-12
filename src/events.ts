import type { events } from './event-names';

type Action = typeof events[number];

export function countAction(action: Action) {
  if (location.origin !== 'https://london.carlosmezquita.dev' || navigator.doNotTrack === '1') return;
  void fetch('/events/' + action, {
    method: 'POST',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    keepalive: true,
  }).catch(() => { /* Analytics must never interrupt the calculator. */ });
}
