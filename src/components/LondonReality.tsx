import { useState } from 'react';
import { ArrowRightIcon, HouseIcon, UsersIcon } from '@phosphor-icons/react';
import type { OfferState } from '../share-state';
import { monthlyBudget } from '../engine/month';
import { money } from '../format';
import './comparison.css';

import { londonExamples } from '../engine/london';

interface Props extends OfferState {
  side: 'A' | 'B';
  apply: (rent: number, travel: number) => void;
}

export function LondonReality({ a, b, side, apply }: Props) {
  const first = monthlyBudget(a);
  const second = b && monthlyBudget(b);
  const current = second && side === 'B' ? second : first;
  const [hybrid, setHybrid] = useState(() => londonExamples(true).some(({rent,travel}) =>
    current.rent === rent && current.travel === travel));
  return <section className="places" aria-label="London monthly costs">
    <div className="travel-choice">
      <h3>Travel to Zone 1</h3>
      <div className="pay-period" role="group" aria-label="Commute estimate">
        <button aria-pressed={!hybrid} onClick={() => setHybrid(false)}>Monthly pass</button>
        <button aria-pressed={hybrid} onClick={() => setHybrid(true)}>8 office days</button>
      </div>
    </div>
    <p>Money left each month after rent and travel, before council tax, bills and food.
      {b && <> Selecting a row updates <strong>Offer {side}</strong> only.</>}
    </p>
    <div className="place-list">
      {londonExamples(hybrid).map(({home,shared,rent,zones,station,travel}) => {
        const Icon = shared ? UsersIcon : HouseIcon;
        const selected = current.rent === rent && current.travel === travel;
        return <button className="place" key={home} onClick={() => apply(rent,travel)}
          aria-label={`Use ${home}${b ? ' for Offer ' + side : ''}, ${money(rent)} rent and ${money(travel)} transport`}>
          <Icon size={23}/>
          <span className="place-description"><strong>{home}</strong>
            {selected && <small>In use</small>}
            <span>From {station} · Zones {zones}</span>
            <span>{money(rent)} rent + {money(travel)} {hybrid ? 'travel cap' : 'pass'}</span>
          </span>
          <span className="place-result">
            {second ? <>
              <span>A <b>{money(first.net-rent-travel)}</b></span>
              <span>B <b>{money(second.net-rent-travel)}</b></span>
            </> : <><b>{money(first.net-rent-travel)}</b><span>left / month</span></>}
          </span>
          <ArrowRightIcon size={18} aria-hidden="true"/>
        </button>;
      })}
    </div>
    <p className="place-source">October 2026 borough averages across tenancies. Flatshares assume two people split a two-bed equally. Local asking rents can differ. ONS · <a href="https://www.ons.gov.uk/visualisations/housingpriceslocal/E09000012/">Hackney</a> · <a href="https://www.ons.gov.uk/visualisations/housingpriceslocal/E09000023/">Lewisham</a></p>
    <p className="place-source">{hybrid
      ? 'Eight daily caps on one card or device for eligible journeys. Actual fares can be lower. Other days cost extra.'
      : 'Adult monthly Travelcards from example stations. Your route may cross different zones.'} TfL · <a href="https://content.tfl.gov.uk/adult-fares.pdf">Fares</a> · <a href="https://content.tfl.gov.uk/bw-large-print-tube-map.pdf#page=2">Station zones</a></p>
  </section>;
}
