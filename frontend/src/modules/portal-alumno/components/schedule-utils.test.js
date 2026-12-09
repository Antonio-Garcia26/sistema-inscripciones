import assert from 'node:assert/strict'
import test from 'node:test'
import { wouldExceedCreditLimit } from './schedule-utils.js'

test('allows a selection that reaches the authorized credit maximum', () => {
  const offering = { code: 'MAT-101', credits: 5 }

  assert.equal(wouldExceedCreditLimit([{ code: 'PROG-101', credits: 4 }], offering, 9), false)
})

test('rejects a selection above the authorized credit maximum', () => {
  const offering = { code: 'MAT-101', credits: 5 }

  assert.equal(wouldExceedCreditLimit([{ code: 'PROG-101', credits: 5 }], offering, 9), true)
})

test('replacing a group for the same offering does not double-count its credits', () => {
  const selectedGroups = [
    { code: 'MAT-101', credits: 5 },
    { code: 'PROG-101', credits: 4 },
  ]
  const replacementOffering = { code: 'MAT-101', credits: 5 }

  assert.equal(wouldExceedCreditLimit(selectedGroups, replacementOffering, 9), false)
})

test('does not enforce a limit when the appointment has no valid maximum', () => {
  const offering = { code: 'MAT-101', credits: 5 }

  assert.equal(wouldExceedCreditLimit([], offering, null), false)
})
