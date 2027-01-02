import { describe, expect, it } from 'vitest'

import { cleanLinks, describeLink, normalizeUrl } from './links'

describe('normalizeUrl', () => {
  it.each([
    ['littlefootnotes.app', 'https://littlefootnotes.app/'],
    ['  http://example.com/a ', 'http://example.com/a'],
    ['', null],
    ['kein link', null],
    ['localhost', null],
    ['javascript://example.com/%0aalert(1)', null],
    ['ftp://example.com', null],
  ])('%s → %s', (raw, expected) => expect(normalizeUrl(raw)).toBe(expected))

  it('entfernt leere, ungültige und doppelte Links', () => {
    expect(cleanLinks(['example.com', '', 'https://example.com/', 'x'])).toEqual(['https://example.com/'])
  })
})

describe('describeLink', () => {
  const show = (url: string, title?: string) => { const { label, service } = describeLink(url, title); return { label, service } }

  it('zeigt bei Google Maps den Ort statt der Adresse', () => {
    expect(show('https://www.google.com/maps/place/Te+Papa+Tongarewa/@-41,174')).toEqual({ label: 'Te Papa Tongarewa', service: 'Google Maps' })
  })
  it('erkennt Instagram-Profile, aber keine Beiträge', () => {
    expect(show('https://instagram.com/littefootnotes').label).toBe('@littefootnotes')
    expect(show('https://instagram.com/p/abc').label).toBe('Instagram-Beitrag')
  })
  it('kürzt Unterkünfte', () => {
    expect(show('https://www.airbnb.ch/rooms/1', 'Apartment · Kerikeri · ★Neu · 1 Schlafzimmer')).toEqual({ label: 'Apartment · Kerikeri', service: 'Airbnb' })
  })
  it('zeigt bei unbekannten Seiten nie die ganze Adresse', () => {
    expect(show('https://www.example.com/sehr/langer?pfad=1')).toEqual({ label: 'example.com', service: null })
  })
  it('hält sich nicht an fremde Domains, die einen Dienst nur enthalten', () => {
    expect(show('https://instagram.com.boese.example/x').service).toBeNull()
  })
})
