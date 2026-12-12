// Integer pence. October 2026 ONS borough averages by bedroom count.
// Stations illustrate a Zone 1 commute, not a rent estimate near the station.
const areas = [
  { borough: 'Lewisham', oneBed: 146_200, twoBed: 179_800, station: 'Forest Hill', zones: '1–3' },
  { borough: 'Hackney', oneBed: 201_500, twoBed: 251_000, station: 'Hackney Central', zones: '1–2' },
] as const;

// TfL adult fares, 2026. Keep the pass and daily caps separate.
const fares = {
  '1–2': { pass: 17_170, cap: 890 },
  '1–3': { pass: 20_160, cap: 1_050 },
};

export function londonExamples(hybrid: boolean) {
  return [true, false].flatMap(shared => areas.map(({borough, station, zones, oneBed, twoBed}) => ({
    home: borough + (shared ? ' flatshare' : ' one-bed'),
    station, zones, shared,
    rent: shared ? twoBed / 2 : oneBed,
    travel: hybrid ? 8 * fares[zones].cap : fares[zones].pass,
  })));
}
