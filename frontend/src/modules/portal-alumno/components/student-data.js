export function getStudentDataError(error) {
  if (error?.name === 'AbortError') {
    return 'El servidor tardó demasiado en responder.'
  }

  const status = error?.message?.match(/API request failed \((\d{3})\)/)?.[1]
  return status
    ? `El servidor respondió con HTTP ${status}.`
    : error?.message || 'Ocurrió un error al consultar el servidor.'
}

export function normalizeCardexRecords(records) {
  if (!Array.isArray(records)) {
    throw new TypeError('La respuesta del kárdex debe ser una lista.')
  }

  return records.map((record) => {
    const credits = Number(record.creditos)
    const grade = Number(record.calificacion)
    if (!Number.isFinite(credits) || !Number.isFinite(grade)) {
      throw new TypeError('Un registro del kárdex contiene créditos o calificación inválidos.')
    }

    const periodStart = record.fechaInicioPeriodo || ''
    return {
      id: record.idCardex ?? `${record.clavePeriodo}-${record.claveMateria}`,
      subjectCode: record.claveMateria,
      credits,
      subject: record.nombreMateria,
      grade,
      opportunity: record.oportunidad,
      period: record.nombrePeriodo || record.clavePeriodo,
      periodStart,
      year: periodStart.slice(0, 4) || record.clavePeriodo?.slice(0, 4) || '',
      accredited: Boolean(record.acreditada),
    }
  })
}

export function summarizeCardex(records) {
  const latestAttemptBySubject = new Map()

  for (const record of records) {
    const current = latestAttemptBySubject.get(record.subjectCode)
    if (!current || record.periodStart >= current.periodStart) {
      latestAttemptBySubject.set(record.subjectCode, record)
    }
  }

  const latestAttempts = [...latestAttemptBySubject.values()]
  const totalCredits = latestAttempts.reduce((sum, record) => sum + record.credits, 0)
  const weightedGradeTotal = latestAttempts.reduce(
    (sum, record) => sum + record.grade * record.credits,
    0,
  )

  return {
    average: totalCredits === 0 ? null : weightedGradeTotal / totalCredits,
    creditedCredits: latestAttempts
      .filter((record) => record.accredited)
      .reduce((sum, record) => sum + record.credits, 0),
    uniqueSubjects: latestAttempts.length,
  }
}

export function buildCardexCsv(records) {
  const columns = [
    ['subjectCode', 'Clave'],
    ['credits', 'Créditos'],
    ['subject', 'Materia'],
    ['grade', 'Calificación'],
    ['opportunity', 'Oportunidad'],
    ['period', 'Periodo'],
    ['year', 'Año'],
  ]
  const rows = records.map((record) => columns.map(([key]) => record[key] ?? ''))
  return `\uFEFF${[columns.map(([, label]) => label), ...rows]
    .map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(';'))
    .join('\r\n')}`
}
