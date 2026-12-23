import { describe, expect, it } from 'vitest'
import {
  extractCoordsFromMapsText,
  extractPlacePreviewCoords,
  parsePlaceTarget,
  parseShareText,
} from './ShareLocation.utils'

describe('parseShareText', () => {
  it('parses a Google Maps share link with !3d!4d place coordinates', () => {
    const result = parseShareText(
      'https://www.google.com/maps/place/Shop/@25.2,55.9,17z/data=!3m1!4b1!4m6!3m5!1s0x0:0x0!8m2!3d25.203232!4d55.945997',
    )
    expect(result.needsResolve).toBe(false)
    expect(result.coords).toEqual({ latitude: '25.203232', longitude: '55.945997' })
  })

  it('parses q= and @lat,lng links', () => {
    expect(extractCoordsFromMapsText('https://maps.google.com/?q=25.203232,55.945997')).toEqual({
      latitude: '25.203232',
      longitude: '55.945997',
    })
    expect(extractCoordsFromMapsText('https://www.google.com/maps/@25.2,55.9,17z')).toEqual({
      latitude: '25.2',
      longitude: '55.9',
    })
  })

  it('flags maps.app.goo.gl short links for server resolution', () => {
    const result = parseShareText('Check this: https://maps.app.goo.gl/XX9UU21uKVG5rvt99')
    expect(result.url).toBe('https://maps.app.goo.gl/XX9UU21uKVG5rvt99')
    expect(result.coords).toBeNull()
    expect(result.needsResolve).toBe(true)
  })

  it('reads place targets and preview JSON coordinates', () => {
    const target = parsePlaceTarget(
      'https://www.google.com/maps/place/Early+Warning+Fire+Systems+-+Industrial+Area+10+-+Industrial+Area+-+Sharjah/data=!4m2!3m1!1s0x3e5f59fe33ed97b7:0xe631807ef5d568ea!18m1!1e1?entry=gps',
    )
    expect(target).toEqual({
      ftid: '0x3e5f59fe33ed97b7:0xe631807ef5d568ea',
      name: 'Early Warning Fire Systems - Industrial Area 10 - Industrial Area - Sharjah',
    })
    expect(
      extractPlacePreviewCoords('…[null,null,25.3017848,55.426546099999996],"0x3e5f59fe33ed97b7:0xe631807ef5d568ea"…'),
    ).toEqual({ latitude: '25.3017848', longitude: '55.4265461' })
  })

  it('parses plain coordinate text', () => {
    const result = parseShareText('Location: 25.203232, 55.945997')
    expect(result.url).toBeNull()
    expect(result.coords).toEqual({ latitude: '25.203232', longitude: '55.945997' })
  })

  it('rejects out-of-range coordinates', () => {
    const result = parseShareText('999.1, 999.2')
    expect(result.coords).toBeNull()
  })
})
