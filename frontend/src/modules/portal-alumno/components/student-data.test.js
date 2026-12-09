import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buildCardexCsv,
  getStudentDataError,
  normalizeCardexRecords,
  summarizeCardex,
} from './student-data.js'

test('turns request failures into concise feedback for the demo fallback', () => {
  assert.equal(
    getStudentDataError(new Error('API request failed (403): {"error":"Forbidden"}')),
    'El servidor respondió con HTTP 403.',
  )
  assert.equal(
    getStudentDataError(Object.assign(new Error('aborted'), { name: 'AbortError' })),
    'El servidor tardó demasiado en responder.',
  )
})

test('normalizes the backend cardex DTO without inventing fields', () => {
  const [record] = normalizeCardexRecords([{
    idCardex: 12,
    claveMateria: 'ACF-0901',
    nombreMateria: 'Cálculo Diferencial',
    creditos: 5,
    clavePeriodo: '2026-1',
    nombrePeriodo: 'Enero - Junio 2026',
    fechaInicioPeriodo: '2026-01-26',
    fechaFinPeriodo: '2026-06-12',
    calificacion: 95,
    oportunidad: 'ORDINARIO',
    acreditada: true,
  }])

  assert.equal(record.id, 12)
  assert.equal(record.subjectCode, 'ACF-0901')
  assert.equal(record.year, '2026')
  assert.equal(record.semester, undefined)
})

test('summarizes the latest attempt for each subject and weights the average by credits', () => {
  const records = normalizeCardexRecords([
    {
      idCardex: 1,
      claveMateria: 'MAT-1',
      nombreMateria: 'Matemáticas',
      creditos: 5,
      clavePeriodo: '2025-1',
      nombrePeriodo: '2025-1',
      fechaInicioPeriodo: '2025-01-01',
      calificacion: 50,
      oportunidad: 'ORDINARIO',
      acreditada: false,
    },
    {
      idCardex: 2,
      claveMateria: 'MAT-1',
      nombreMateria: 'Matemáticas',
      creditos: 5,
      clavePeriodo: '2025-2',
      nombrePeriodo: '2025-2',
      fechaInicioPeriodo: '2025-08-01',
      calificacion: 80,
      oportunidad: 'REPETICION',
      acreditada: true,
    },
    {
      idCardex: 3,
      claveMateria: 'PROG-1',
      nombreMateria: 'Programación',
      creditos: 3,
      clavePeriodo: '2025-2',
      nombrePeriodo: '2025-2',
      fechaInicioPeriodo: '2025-08-01',
      calificacion: 90,
      oportunidad: 'ORDINARIO',
      acreditada: true,
    },
  ])

  assert.deepEqual(summarizeCardex(records), {
    average: 83.75,
    creditedCredits: 8,
    uniqueSubjects: 2,
  })
})

test('creates a semicolon-delimited CSV with quoted values and escaped quotes', () => {
  const csv = buildCardexCsv([{
    subjectCode: 'MAT-1',
    credits: 5,
    subject: 'Cálculo "I"',
    grade: 90,
    opportunity: 'ORDINARIO',
    period: '2025-1',
    year: '2025',
  }])

  assert.match(csv, /"Clave";"Créditos";"Materia"/)
  assert.match(csv, /"Cálculo ""I"""/)
})

test('rejects a malformed backend response instead of reporting an empty history', () => {
  assert.throws(() => normalizeCardexRecords({ records: [] }), TypeError)
  assert.throws(() => normalizeCardexRecords([{ creditos: 'invalid' }]), TypeError)
})
