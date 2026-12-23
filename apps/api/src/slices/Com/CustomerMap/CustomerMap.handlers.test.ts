/**
 * Unit tests for the Google Maps link coordinate parser.
 * Pure functions only — no database reads.
 */
import { describe, expect, it } from 'vitest'
import { extractCoords, parsePlaceTarget } from './CustomerMap.handlers.js'

describe('extractCoords', () => {
  it('parses !3d!4d place coordinates', () => {
    expect(
      extractCoords(
        'https://www.google.com/maps/place/Shop/@25.2,55.9,17z/data=!3m1!4b1!4m6!3m5!1s0x0:0x0!8m2!3d25.203232!4d55.945997',
      ),
    ).toEqual({ latitude: '25.203232', longitude: '55.945997' })
  })

  it('parses q= and @lat,lng links', () => {
    expect(extractCoords('https://maps.google.com/?q=25.203232,55.945997')).toEqual({
      latitude: '25.203232',
      longitude: '55.945997',
    })
    expect(extractCoords('https://www.google.com/maps/@25.2,55.9,17z')).toEqual({
      latitude: '25.2',
      longitude: '55.9',
    })
  })

  it('returns null when the text has no coordinates', () => {
    expect(extractCoords('https://maps.app.goo.gl/6njnLQBGCywxNi7p6')).toBeNull()
  })
})

describe('parsePlaceTarget', () => {
  it('reads the FTID and place name from an expanded place URL', () => {
    expect(
      parsePlaceTarget(
        'https://www.google.com/maps/place/Early+Warning+Fire+Systems+-+Industrial+Area+10+-+Industrial+Area+-+Sharjah/data=!4m2!3m1!1s0x3e5f59fe33ed97b7:0xe631807ef5d568ea!18m1!1e1?utm_source=mstt_1&entry=gps',
      ),
    ).toEqual({
      ftid: '0x3e5f59fe33ed97b7:0xe631807ef5d568ea',
      name: 'Early Warning Fire Systems - Industrial Area 10 - Industrial Area - Sharjah',
    })
  })

  it('returns null when the URL carries no FTID', () => {
    expect(parsePlaceTarget('https://www.google.com/maps/@25.2,55.9,17z')).toBeNull()
  })
})
