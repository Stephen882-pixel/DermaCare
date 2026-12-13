import { MessageProcessor, STRICT_VALIDATION } from '@a2ui/web_core'
import { describe, expect, test } from 'vitest'
import { cardsToUseOnce, clinicCatalog, clinicComponents } from '../src/index.ts'

function showCard(card: object) {
  const processor = new MessageProcessor([clinicCatalog], undefined, {
    validationConfig: STRICT_VALIDATION,
  })
  processor.processMessages([
    {
      version: '1.0',
      createSurface: {
        surfaceId: 'card',
        catalogId: clinicCatalog.id,
        components: [{ id: 'root', ...card }],
      },
    },
  ] as Parameters<typeof processor.processMessages>[0])
  return processor.getSurfaces().get('card')?.componentsModel.get('root')
}

test('accepts a plan card that carries only the id', () => {
  const root = showCard({ component: 'ChangePlan', planId: 43 })

  expect(root?.type).toBe('ChangePlan')
  expect(root?.properties).toEqual({ planId: 43 })
})

test('keeps the two kinds of plans apart', () => {
  expect(showCard({ component: 'CoursePlan', coursePlanId: 9 })?.type).toBe('CoursePlan')
  expect(() => showCard({ component: 'CoursePlan', planId: 9 })).toThrow(/coursePlanId/)
})

test('accepts a card without properties, but not with one', () => {
  expect(showCard({ component: 'WaitingRoom' })?.type).toBe('WaitingRoom')
  expect(() => showCard({ component: 'WaitingRoom', date: '2026-12-13' })).toThrow(/date/)
})

test('knows every card that can be used once', () => {
  expect(Object.keys(clinicComponents)).toEqual(expect.arrayContaining(cardsToUseOnce))
})

describe('refuses', () => {
  test.each([
    ['an id that is text', { component: 'ChangePlan', planId: '43' }, /planId/],
    ['a form without a path', { component: 'PatientForm', patient: { name: 'Asha' } }, /patient/],
    ['a card without an id', { component: 'ChangePlan' }, /planId/],
    ['a component we do not have', { component: 'Image', url: 'https://x.example' }, /Image/],
    [
      'details that the model made up',
      { component: 'ChangePlan', planId: 43, patients: 9 },
      /patients/,
    ],
  ])('%s', (_, card, reason) => {
    expect(() => showCard(card)).toThrow(reason)
  })
})
