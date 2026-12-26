import { describe, expect, it } from 'vitest'
import { buildReadingJourney } from './readingJourney'

const TODAY = '2026-12-26'
const texts = (journey) => journey.steps.map((s) => s.text)
const states = (journey) => journey.steps.map((s) => s.state)

describe('buildReadingJourney', () => {
  it('has no journey for a wishlist book', () => {
    expect(buildReadingJourney({ status: 'wishlist' }, TODAY)).toBeNull()
  })

  it('counts the days a book has been in the pile', () => {
    const journey = buildReadingJourney(
      { status: 'to-read', purchase_date: '2026-12-16', price: 9.9 },
      TODAY,
    )
    expect(journey.summary).toBe('dans la pile depuis 10 jours')
    expect(states(journey)).toEqual(['done', 'pending', 'pending'])
    expect(texts(journey)).toEqual(['16/12/2026, 9.90 €', 'à venir', 'à venir'])
  })

  it('counts the days of the current reading', () => {
    const journey = buildReadingJourney(
      { status: 'reading', date_started: '2026-11-02' },
      TODAY,
    )
    expect(journey.summary).toBe('en cours depuis 54 jours')
    expect(states(journey)).toEqual(['missing', 'done', 'pending'])
    expect(texts(journey)).toEqual(['non renseigné', '02/11/2026', 'à venir'])
  })

  it('gives the reading time, one day when started and finished the same day', () => {
    const journey = buildReadingJourney(
      { status: 'read', date_started: '2026-03-04', date_finished: '2026-03-04' },
      TODAY,
    )
    expect(journey.summary).toBe('lu en 1 jour')
    expect(states(journey)).toEqual(['missing', 'done', 'done'])
  })

  it('gives no duration without both dates or with inconsistent ones', () => {
    const missing = buildReadingJourney({ status: 'read', date_finished: '2026-03-04' }, TODAY)
    expect(missing.summary).toBeNull()
    expect(states(missing)).toEqual(['missing', 'missing', 'done'])

    const reversed = buildReadingJourney(
      { status: 'read', date_started: '2026-03-05', date_finished: '2026-03-04' },
      TODAY,
    )
    expect(reversed.summary).toBeNull()
  })

  it('keeps the price when the purchase date is unknown', () => {
    const journey = buildReadingJourney({ status: 'to-read', price: 0 }, TODAY)
    expect(journey.steps[0]).toMatchObject({ state: 'missing', text: '0.00 €' })
  })
})
