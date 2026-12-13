import { describe, expect, it } from 'vitest'
import { errorMessages } from '../api/errors'
import {
  LOSS_REASON_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  ROLE_LABELS,
  UNIT_LABELS,
} from './enums'

/**
 * `FR-UI-07`: Spanish copy in sentence case. Shared labels are single
 * capitalized words; shared error messages are full sentences. Anything
 * shouting in capitals is a copy bug.
 */
const SHOUTING = /\b[A-ZÁÉÍÓÚÑ]{4,}\b/
const SINGLE_WORD_SENTENCE_CASE = /^[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+$/

const LABELS = {
  ...ROLE_LABELS,
  ...UNIT_LABELS,
  ...PAYMENT_METHOD_LABELS,
  ...PAYMENT_STATUS_LABELS,
  ...LOSS_REASON_LABELS,
}

describe('copy conventions', () => {
  it('FR-UI-07: los mensajes de error son oraciones en español', () => {
    for (const [key, message] of Object.entries(errorMessages)) {
      expect(message, key).toMatch(/^[A-ZÁÉÍÓÚÑ¿¡]/)
      expect(message, key).toMatch(/\.$/)
      expect(message, key).not.toMatch(SHOUTING)
    }
  })

  it('FR-UI-07: las etiquetas compartidas son sentence case de una palabra', () => {
    for (const [key, label] of Object.entries(LABELS)) {
      expect(label, key).toMatch(SINGLE_WORD_SENTENCE_CASE)
    }
  })

  it('FR-UI-07: las etiquetas no repiten el valor técnico del enum', () => {
    for (const [value, label] of Object.entries(LABELS)) {
      expect(label, value).not.toBe(value)
    }
  })
})
