import { expect, it } from 'vitest'

import { toLocalIso } from './datetime'
import { distanceKm, isDistanceLine } from './geo'

it('misst die Luftlinie', () => {
  const zurich = { lat: 47.3667, lon: 8.5417 }
  expect(distanceKm(zurich, zurich)).toBe(0)
  expect(distanceKm(zurich, { lat: 46.948, lon: 7.4474 })).toBeCloseTo(95, -1)
  // über die Datumsgrenze den kurzen Weg
  expect(distanceKm({ lat: 0, lon: 179.5 }, { lat: 0, lon: -179.5 })).toBeCloseTo(111, 0)
})

it('erkennt alte Distanzzeilen', () => {
  expect(isDistanceLine('12 km seit Piha · 80 km gesamt')).toBe(true)
  expect(isDistanceLine('12 km gewandert')).toBe(false)
})

it('schreibt die lokale Zeit für IonDatetime', () => {
  expect(toLocalIso(new Date(2026, 0, 5, 7, 5))).toBe('2026-01-05T07:05')
})
