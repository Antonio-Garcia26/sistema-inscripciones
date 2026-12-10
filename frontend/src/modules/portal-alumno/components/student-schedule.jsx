import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertTriangle, CalendarDays, CheckCircle2, Clock3, Download, FileText, MapPin, Printer, Search, Trash2 } from 'lucide-react'
import { apiRequest, downloadPdf, printPdf } from '../../../api/client.js'
import { getStudentDataError } from './student-data.js'
import { wouldExceedCreditLimit } from './schedule-utils.js'

const DAYS = [
  { label: 'Lunes', index: 1 },
  { label: 'Martes', index: 2 },
  { label: 'Miércoles', index: 3 },
  { label: 'Jueves', index: 4 },
  { label: 'Viernes', index: 5 },
  { label: 'Sábado', index: 6 },
]
const FIRST_HOUR = 7
const LAST_HOUR = 21
const TOTAL_SLOTS = (LAST_HOUR - FIRST_HOUR) * 2

function normalize(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('es-MX')
}

function toMinutes(time) {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

function formatTime(time) {
  return new Intl.DateTimeFormat('es-MX', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(`2000-01-01T${time}:00`))
}

function formatDateTime(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Fecha no disponible'
  return new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

async function requestWithTimeout(path) {
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 8000)
  try {
    return await apiRequest(path, { signal: controller.signal })
  } finally {
    window.clearTimeout(timeout)
  }
}

function getRequestError(error) {
  return error?.name === 'AbortError'
    ? 'El servidor tardó demasiado en responder.'
    : error.message || 'Ocurrió un error al consultar el servidor.'
}

function groupOfferings(groups) {
  const offeringsBySubject = new Map()

  for (const group of groups) {
    const key = group.idMateria
    let offering = offeringsBySubject.get(key)
    if (!offering) {
      offering = {
        id: key,
        subject: group.nombreMateria,
        code: group.claveMateria,
        credits: group.creditos,
        groups: [],
      }
      offeringsBySubject.set(key, offering)
    }

    offering.groups.push({
      id: group.idGrupo,
      name: group.claveGrupo,
      hasTeacher: Boolean(group.docente),
      seats: group.cupoDisponible,
      meetings: (group.horarios ?? []).map((meeting) => ({
        day: meeting.diaSemana,
        start: meeting.horaInicio.slice(0, 5),
        end: meeting.horaFin.slice(0, 5),
        room: [meeting.edificio, meeting.salon].filter(Boolean).join(' · ') || 'Aula por asignar',
      })),
    })
  }

  return [...offeringsBySubject.values()].sort((first, second) =>
    first.subject.localeCompare(second.subject, 'es'),
  )
}

function hasConflict(candidate, selectedGroups) {
  return candidate.meetings.some((meeting) =>
    selectedGroups.some((selected) =>
      selected.meetings.some((scheduled) =>
        meeting.day === scheduled.day
        && toMinutes(meeting.start) < toMinutes(scheduled.end)
        && toMinutes(scheduled.start) < toMinutes(meeting.end),
      ),
    ),
  )
}

function ErrorMessage({ children }) {
  return (
    <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
      {children}
    </p>
  )
}

export default function StudentSchedule() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [selectedGroups, setSelectedGroups] = useState([])
  const [period, setPeriod] = useState(null)
  const [careers, setCareers] = useState([])
  const [selectedCareerId, setSelectedCareerId] = useState('')
  const [offerings, setOfferings] = useState([])
  const [offerState, setOfferState] = useState({ status: 'loading', error: '' })
  const [appointmentState, setAppointmentState] = useState({
    status: 'loading',
    appointment: null,
    error: '',
  })
  const [studentProfile, setStudentProfile] = useState(null)
  const [horarioOficial, setHorarioOficial] = useState(null)
  const [loadingHorario, setLoadingHorario] = useState(true)
  const [descargando, setDescargando] = useState(false)

  // 1. Cargar perfil del alumno y horario oficial asignado
  useEffect(() => {
    let isMounted = true

    async function loadStudentData() {
      try {
        const [perfil, horario] = await Promise.all([
          requestWithTimeout('/alumnos/me').catch(() => null),
          requestWithTimeout('/alumnos/me/horario').catch(() => null),
        ])
        if (isMounted) {
          if (perfil) setStudentProfile(perfil)
          if (horario) setHorarioOficial(horario)
          setLoadingHorario(false)
        }
      } catch {
        if (isMounted) setLoadingHorario(false)
      }
    }

    loadStudentData()
    return () => { isMounted = false }
  }, [])

  // 2. Cargar periodos y carreras, preseleccionando la carrera del alumno
  useEffect(() => {
    let isMounted = true

    async function loadAcademicData() {
      setOfferState({ status: 'loading', error: '' })

      try {
        const [activePeriod, availableCareers] = await Promise.all([
          requestWithTimeout('/academico/periodos/activo'),
          requestWithTimeout('/academico/carreras'),
        ])
        if (!activePeriod?.idPeriodo) {
          throw new Error('La respuesta del periodo activo no contiene un identificador.')
        }
        if (isMounted) {
          setPeriod(activePeriod)
          setCareers(availableCareers)

          // Preseleccionar automáticamente la carrera a la que pertenece el alumno
          let careerIdToSelect = ''
          if (studentProfile?.siglasCarrera) {
            const found = availableCareers.find(c => c.siglas === studentProfile.siglasCarrera)
            if (found) careerIdToSelect = String(found.idCarrera)
          }
          if (!careerIdToSelect && availableCareers.length > 0) {
            careerIdToSelect = String(availableCareers[0].idCarrera)
          }

          setSelectedCareerId(careerIdToSelect)
          if (availableCareers.length === 0) {
            setOfferings([])
            setOfferState({ status: 'loaded', error: '' })
          }
        }
      } catch (error) {
        if (isMounted) {
          setOfferState({
            status: 'error',
            error: getRequestError(error),
          })
        }
      }
    }

    loadAcademicData()
    return () => { isMounted = false }
  }, [studentProfile?.siglasCarrera])

  // 3. Cargar oferta cuando cambia carrera
  useEffect(() => {
    if (!period?.idPeriodo || !selectedCareerId) return undefined

    let isMounted = true

    async function loadOfferings() {
      setOfferState({ status: 'loading', error: '' })
      try {
        const groups = await requestWithTimeout(
          `/academico/oferta?idPeriodo=${period.idPeriodo}&idCarrera=${selectedCareerId}`,
        )
        if (isMounted) {
          setOfferings(groupOfferings(groups))
          setOfferState({ status: 'loaded', error: '' })
        }
      } catch (error) {
        if (isMounted) {
          setOfferState({ status: 'error', error: getRequestError(error) })
        }
      }
    }

    loadOfferings()
    return () => { isMounted = false }
  }, [period?.idPeriodo, selectedCareerId])

  // 4. Cargar cita de reinscripción
  useEffect(() => {
    let isMounted = true

    requestWithTimeout('/alumnos/me/cita')
      .then((appointment) => {
        if (
          !appointment
          || typeof appointment.clavePeriodo !== 'string'
          || !Number.isInteger(appointment.creditosMinimos)
          || !Number.isInteger(appointment.creditosMaximos)
          || !appointment.fechaHoraInicio
          || !appointment.fechaHoraFin
        ) {
          throw new TypeError('La respuesta de la cita está incompleta.')
        }
        if (isMounted) {
          setAppointmentState({ status: 'loaded', appointment, error: '' })
        }
      })
      .catch((error) => {
        if (isMounted) {
          const status = error?.message?.match(/API request failed \((\d{3})\)/)?.[1]
          setAppointmentState({
            status: 'error',
            appointment: null,
            error: status === '404'
              ? 'No se encontró una cita para el periodo activo.'
              : getStudentDataError(error),
          })
        }
      })

    return () => { isMounted = false }
  }, [])

  const filteredOfferings = useMemo(() => {
    const searchTerm = normalize(query.trim())
    if (!searchTerm) return offerings
    return offerings.filter(({ subject, code }) => normalize(`${subject} ${code}`).includes(searchTerm))
  }, [offerings, query])

  const selectedCredits = selectedGroups.reduce((total, group) => total + group.credits, 0)
  const maxCredits = appointmentState.appointment?.creditosMaximos ?? null
  const periodName = period?.nombre || period?.clavePeriodo || 'Periodo Escolar 2026-2'

  function addGroup(offering, group) {
    const nextGroup = { ...group, subject: offering.subject, code: offering.code, credits: offering.credits }
    setSelectedGroups((current) => [
      ...current.filter((selected) => selected.code !== offering.code),
      nextGroup,
    ])
  }

  function removeGroup(groupId) {
    setSelectedGroups((current) => current.filter((group) => group.id !== groupId))
  }

  async function handleDescargarPdf() {
    setDescargando(true)
    try {
      const nc = studentProfile?.numeroControl || 'alumno'
      await downloadPdf('/notificaciones/estudiante/horario.pdf', `horario-${nc}.pdf`)
    } catch {
      alert('No se pudo generar el horario PDF oficial.')
    } finally {
      setDescargando(false)
    }
  }

  async function handleImprimirHorario() {
    try {
      await printPdf('/notificaciones/estudiante/horario.pdf')
    } catch {
      await handleDescargarPdf()
    }
  }

  // Si el alumno ya concluyó su reinscripción y tiene materias confirmadas en su bloque:
  if (!loadingHorario && horarioOficial?.reinscrito && horarioOficial?.sesiones?.length > 0) {
    return (
      <section aria-labelledby="schedule-official-title" className="space-y-6">
        <header className="flex flex-col justify-between gap-4 rounded-3xl border border-emerald-200 bg-gradient-to-r from-emerald-50 via-teal-50 to-blue-50 p-6 shadow-sm print:border-none print:bg-transparent print:p-0 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2 print:hidden">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-bold text-emerald-800">
                <CheckCircle2 size={13} /> Reinscripción Oficial Completa
              </span>
              <span className="rounded-full bg-blue-100 px-3 py-0.5 text-xs font-bold text-blue-800">
                {periodName}
              </span>
            </div>
            <h1 id="schedule-official-title" className="mt-2 text-2xl font-bold tracking-tight text-slate-900 print:text-xl sm:text-3xl">
              Horario Oficial de Clases · ITT Toluca
            </h1>
            <p className="mt-1 text-sm font-medium text-slate-700 print:text-xs">
              {studentProfile?.nombre ? `${studentProfile.nombre} (${studentProfile?.numeroControl || ''}) · ` : ''}{studentProfile?.carrera || 'Ingeniería'} · Semestre {studentProfile?.semestreActual || 7} · {horarioOficial.bloqueNombre || horarioOficial.bloqueClave}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 print:hidden">
              Carga oficial confirmada: <strong>{horarioOficial.totalCreditos} créditos</strong> distribuidos en {horarioOficial.materias?.length || 0} materias.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <button
              onClick={handleDescargarPdf}
              disabled={descargando}
              className="inline-flex items-center gap-2 rounded-xl bg-[#003b71] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-orange-500 disabled:opacity-50"
            >
              <Download size={15} /> {descargando ? 'Generando PDF…' : 'Descargar Horario (PDF)'}
            </button>
            <button
              onClick={handleImprimirHorario}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              <Printer size={15} /> Imprimir
            </button>
          </div>
        </header>

        {/* Cuadrícula Semanal del Horario Oficial */}
        <section aria-labelledby="weekly-calendar-title" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 id="weekly-calendar-title" className="text-base font-bold text-slate-900">
              Calendario Semanal de Clases
            </h2>
            <span className="text-xs text-slate-500">Edificio y aula asignados por materia</span>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div
              className="grid min-w-[790px] gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200"
              style={{
                gridTemplateColumns: `70px repeat(5, minmax(130px, 1fr))`,
                gridTemplateRows: `44px repeat(14, minmax(40px, auto))`,
              }}
            >
              {/* Header Days */}
              <div className="sticky left-0 z-20 bg-slate-100 font-bold text-[11px] text-slate-500 flex items-center justify-center">
                Hora
              </div>
              {DAYS.slice(0, 5).map((day) => (
                <div key={day.label} className="flex items-center justify-center bg-slate-100 px-2 text-xs font-bold text-slate-700">
                  {day.label}
                </div>
              ))}

              {/* Hour Labels */}
              {Array.from({ length: 14 }, (_, i) => {
                const hour = FIRST_HOUR + i
                const label = `${String(hour).padStart(2, '0')}:00`
                return (
                  <div
                    key={`hour-row-${hour}`}
                    className="sticky left-0 z-10 flex items-start justify-center bg-slate-50 pt-2 text-[11px] font-semibold text-slate-500"
                    style={{ gridColumn: 1, gridRow: i + 2 }}
                  >
                    {label}
                  </div>
                )
              })}

              {/* Blank Grid Cells */}
              {Array.from({ length: 14 }, (_, rowIndex) =>
                DAYS.slice(0, 5).map((day, colIndex) => (
                  <div
                    key={`cell-${colIndex}-${rowIndex}`}
                    className="bg-white"
                    style={{ gridColumn: colIndex + 2, gridRow: rowIndex + 2 }}
                  />
                ))
              )}

              {/* Enrolled Sessions */}
              {horarioOficial.sesiones.map((sesion, idx) => {
                const startM = toMinutes(sesion.inicio)
                const endM = toMinutes(sesion.fin)
                const rowStart = Math.floor((startM - FIRST_HOUR * 60) / 60) + 2
                const rowSpan = Math.max(1, Math.round((endM - startM) / 60))

                return (
                  <article
                    key={`sesion-${idx}-${sesion.materia}`}
                    className="z-10 m-1 flex min-h-0 flex-col justify-between overflow-hidden rounded-lg border-l-4 border-[#003b71] bg-blue-50 p-2 text-[#003b71] shadow-xs"
                    style={{
                      gridColumn: sesion.dia + 1,
                      gridRow: `${rowStart} / span ${rowSpan}`,
                    }}
                    title={`${sesion.materia} · ${sesion.inicio} - ${sesion.fin} en Aula ${sesion.aula}`}
                  >
                    <div>
                      <p className="text-[11px] font-bold leading-snug line-clamp-2">{sesion.materia}</p>
                      <p className="mt-0.5 text-[10px] text-slate-500">{sesion.inicio} – {sesion.fin}</p>
                    </div>
                    <p className="mt-1 flex items-center gap-1 text-[10px] font-semibold text-orange-700">
                      <MapPin size={11} className="shrink-0" /> Aula {sesion.aula}
                    </p>
                  </article>
                )
              })}
            </div>
          </div>
        </section>

        {/* Tabla detallada de materias inscritas */}
        <section aria-labelledby="enrolled-subjects-title" className="space-y-3">
          <h2 id="enrolled-subjects-title" className="text-base font-bold text-slate-900">
            Materias Inscritas del Semestre ({horarioOficial.materias?.length || 0})
          </h2>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Materia</th>
                  <th className="px-4 py-3">Grupo</th>
                  <th className="px-4 py-3 text-center">Créditos</th>
                  <th className="px-4 py-3">Sesiones Semanales</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {horarioOficial.materias.map((mat, i) => {
                  const sesionesMat = horarioOficial.sesiones.filter(s => s.materia === mat.materia)
                  return (
                    <tr key={`mat-${i}`} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3 font-bold text-slate-900">{mat.materia}</td>
                      <td className="px-4 py-3 font-semibold text-slate-700">{mat.grupo}</td>
                      <td className="px-4 py-3 text-center font-bold text-orange-600">{mat.creditos}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          {sesionesMat.map((s, si) => (
                            <span key={`ses-${si}`} className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-700">
                              {s.diaNombre} {s.inicio}-{s.fin} ({s.aula})
                            </span>
                          ))}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>
      </section>
    )
  }

  // Si aún no está reinscrito: mostrar estado oficial de reinscripción por bloques y llamada a la acción
  return (
    <section aria-labelledby="schedule-title" className="space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-orange-600">
            {studentProfile?.carrera || 'Mi espacio académico'} · Semestre {studentProfile?.semestreActual || 1}
          </p>
          <h1 id="schedule-title" className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Horario y Oferta Académica
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Consulta los bloques ofertados para tu carrera y verifica la cita oficial de tu semestre.
          </p>
        </div>
        <div className="flex w-fit items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-500">
          <CalendarDays size={15} className="text-[#003b71]" />
          <span>{periodName}</span>
        </div>
      </header>

      {/* Banner de aviso: La reinscripción oficial se realiza por bloques */}
      <div role="status" className="flex flex-col justify-between gap-4 rounded-2xl border border-blue-200 bg-blue-50 p-5 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-sm font-bold text-[#003b71]">
            <AlertTriangle size={18} className="text-orange-500" />
            Reinscripción Institucional por Bloques
          </div>
          <p className="mt-1 text-xs text-slate-600">
            En el Instituto Tecnológico de Toluca la selección de horario se realiza por <strong>bloques completos de semestre</strong> (Matutino, Mixto o Vespertino) durante tu ventana de 20 minutos.
          </p>
        </div>
        <button
          onClick={() => navigate('/reinscripcion')}
          className="shrink-0 rounded-xl bg-[#003b71] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-orange-500"
        >
          Ir a Reinscripción para Elegir mi Bloque
        </button>
      </div>

      {/* Cita del Alumno */}
      <section aria-labelledby="appointment-title" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-orange-600">Datos de reinscripción</p>
            <h2 id="appointment-title" className="mt-1 font-semibold text-slate-900">Tu Cita Oficial Asignada</h2>
          </div>
        </div>
        {appointmentState.status === 'loading' && (
          <p role="status" className="mt-3 text-sm text-slate-600">Consultando la cita del periodo activo…</p>
        )}
        {appointmentState.status === 'error' && (
          <div role="status" className="mt-3 space-y-1 text-sm text-slate-600">
            <p>{appointmentState.error}</p>
          </div>
        )}
        {appointmentState.status === 'loaded' && appointmentState.appointment && (
          <dl className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <div>
              <dt className="text-xs font-medium text-slate-500">Periodo</dt>
              <dd className="mt-1 text-sm font-semibold text-slate-800">{appointmentState.appointment.clavePeriodo}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Cita Programada</dt>
              <dd className="mt-1 text-sm font-semibold text-slate-800">{formatDateTime(appointmentState.appointment.fechaHoraInicio)}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Ventana Oficial</dt>
              <dd className="mt-1 text-sm font-semibold text-slate-800">
                {formatDateTime(appointmentState.appointment.fechaHoraInicio)}
                {' – '}
                {formatDateTime(appointmentState.appointment.fechaHoraFin)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Créditos autorizados</dt>
              <dd className="mt-1 text-sm font-semibold text-slate-800">
                {appointmentState.appointment.creditosMinimos}–{appointmentState.appointment.creditosMaximos} créditos
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Estatus del Turno</dt>
              <dd className="mt-1 text-sm font-semibold text-slate-800">
                {appointmentState.appointment.estatus}
                {appointmentState.appointment.reprogramada ? ' · Reprogramada' : ''}
              </dd>
            </div>
          </dl>
        )}
      </section>

      {/* Consulta de Oferta filtrada por Carrera */}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <section aria-labelledby="offer-title" className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 id="offer-title" className="font-semibold text-slate-900">
              Oferta Académica de tu Carrera
            </h2>
            <div className="flex flex-col gap-2 sm:flex-row">
              <label>
                <span className="sr-only">Carrera</span>
                <select
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-[#003b71] focus:ring-2 focus:ring-blue-100 sm:max-w-64"
                  disabled={careers.length === 0}
                  onChange={(event) => {
                    setSelectedCareerId(event.target.value)
                    setSelectedGroups([])
                    setQuery('')
                  }}
                  value={selectedCareerId}
                >
                  {careers.length === 0 && <option value="">Cargando carreras…</option>}
                  {careers.map((career) => (
                    <option key={career.idCarrera} value={career.idCarrera}>
                      {career.siglas} — {career.nombre}
                    </option>
                  ))}
                </select>
              </label>
              <label className="relative block sm:w-64">
                <span className="sr-only">Buscar materias</span>
                <Search size={16} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-700 outline-none focus:border-[#003b71] focus:ring-2 focus:ring-blue-100"
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Buscar materia o clave"
                  type="search"
                  value={query}
                />
              </label>
            </div>
          </div>

          <p className="text-xs text-slate-500">
            Mostrando las asignaturas de <strong>{careers.find(c => String(c.idCarrera) === selectedCareerId)?.nombre || 'tu carrera'}</strong>.
          </p>

          {offerState.status === 'loading' && <p role="status" className="rounded-xl bg-white p-5 text-sm text-slate-500">Cargando oferta académica…</p>}
          {offerState.status === 'error' && (
            <ErrorMessage>
              No se pudo cargar la oferta académica: {offerState.error}
            </ErrorMessage>
          )}
          {offerState.status === 'loaded' && filteredOfferings.length === 0 && (
            <p className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-500">
              {query ? `No hay materias que coincidan con “${query}”.` : 'No hay grupos disponibles para este periodo y carrera.'}
            </p>
          )}
          {offerState.status === 'loaded' && filteredOfferings.length > 0 && (
            <div className="space-y-3">
              {filteredOfferings.map((offering) => (
                <article key={offering.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-slate-900">{offering.subject}</h3>
                      <p className="mt-1 text-xs text-slate-500">{offering.code} · {offering.credits} créditos</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-[#003b71]">
                      {selectedGroups.some((group) => group.code === offering.code) ? 'Grupo elegido' : `${offering.groups.length} grupos`}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {offering.groups.map((group) => {
                      const selected = selectedGroups.some((item) => item.id === group.id)
                      const otherSelectedGroups = selectedGroups.filter((item) => item.code !== offering.code)
                      const conflict = !selected && hasConflict(group, otherSelectedGroups)
                      const exceedsCreditLimit = !selected
                        && wouldExceedCreditLimit(selectedGroups, offering, maxCredits)
                      const unavailable = group.seats < 1
                      const missingSchedule = group.meetings.length === 0
                      return (
                        <div key={group.id} className="flex flex-col justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3 sm:flex-row sm:items-center">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-800">
                              Grupo {group.name}
                              <span className="font-normal text-slate-500">
                                {' · '}
                                {group.hasTeacher ? 'Docente asignado' : 'Docente por asignar'}
                              </span>
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              {group.meetings.length > 0
                                ? group.meetings.map((meeting) =>
                                  `${DAYS[meeting.day - 1]?.label ?? `Día ${meeting.day}`} ${formatTime(meeting.start)}–${formatTime(meeting.end)}`,
                                ).join(' · ')
                                : 'Horario pendiente de publicar'}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">{group.seats} lugares disponibles</p>
                            {conflict && <p className="mt-1 text-xs font-medium text-amber-700">Se empalma con un grupo elegido.</p>}
                            {exceedsCreditLimit && (
                              <p className="mt-1 text-xs font-medium text-amber-700">
                                Supera el máximo de {maxCredits} créditos autorizado en tu cita.
                              </p>
                            )}
                            {unavailable && <p className="mt-1 text-xs font-medium text-red-700">El grupo no tiene cupo disponible.</p>}
                          </div>
                          <button
                            className="shrink-0 rounded-lg bg-[#003b71] px-3 py-2 text-xs font-semibold text-white transition hover:bg-orange-500 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
                            disabled={unavailable || conflict || missingSchedule || exceedsCreditLimit}
                            onClick={() => addGroup(offering, group)}
                            type="button"
                          >
                            {selected ? 'Seleccionado' : 'Elegir grupo'}
                          </button>
                        </div>
                      )
                    })}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Previsualizador provisional */}
        <section aria-labelledby="weekly-schedule-title" className="min-w-0 space-y-4">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <h2 id="weekly-schedule-title" className="font-semibold text-slate-900">Previsualizador Provisional</h2>
              <p className="mt-1 text-xs text-slate-500">
                {selectedGroups.length} {selectedGroups.length === 1 ? 'grupo' : 'grupos'} · {selectedCredits} créditos
                {maxCredits !== null && ` / ${maxCredits} máximos`}
              </p>
            </div>
            {selectedGroups.length > 0 && (
              <button
                className="inline-flex items-center gap-1.5 self-start rounded-lg px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-50 sm:self-auto"
                onClick={() => setSelectedGroups([])}
                type="button"
              >
                <Trash2 size={14} /> Limpiar
              </button>
            )}
          </div>

          {selectedGroups.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
              Selecciona un grupo para previsualizarlo o acude a <strong>Reinscripción</strong> para seleccionar tu bloque oficial completo.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4">
              <div
                aria-label="Horario semanal provisional"
                className="grid min-w-[790px] gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-200"
                style={{
                  gridTemplateColumns: `66px repeat(${DAYS.length}, minmax(110px, 1fr))`,
                  gridTemplateRows: `48px repeat(${TOTAL_SLOTS}, minmax(32px, auto))`,
                }}
              >
                <div className="sticky left-0 z-20 bg-slate-50" />
                {DAYS.map((day) => (
                  <div key={day.label} className="flex items-center justify-center bg-slate-50 px-1 text-xs font-semibold text-slate-600">
                    {day.label}
                  </div>
                ))}
                {Array.from({ length: TOTAL_SLOTS }, (_, slot) => {
                  const minutes = FIRST_HOUR * 60 + slot * 30
                  const label = minutes % 60 === 0
                    ? formatTime(`${String(Math.floor(minutes / 60)).padStart(2, '0')}:00`)
                    : ''
                  return (
                    <div
                      key={`time-${slot}`}
                      className="sticky left-0 z-10 flex items-start justify-center bg-slate-50 pt-1 text-[10px] font-medium text-slate-500"
                      style={{ gridColumn: 1, gridRow: slot + 2 }}
                    >
                      {label}
                    </div>
                  )
                })}
                {Array.from({ length: TOTAL_SLOTS }, (_, slot) =>
                  DAYS.map((day, dayIndex) => (
                    <div
                      key={`${day.label}-${slot}`}
                      aria-hidden="true"
                      className="bg-white"
                      style={{ gridColumn: dayIndex + 2, gridRow: slot + 2 }}
                    />
                  )),
                )}
                {selectedGroups.flatMap((group) =>
                  group.meetings.map((meeting, index) => {
                    const start = toMinutes(meeting.start)
                    const end = toMinutes(meeting.end)
                    const rowStart = Math.floor((start - FIRST_HOUR * 60) / 30) + 2
                    const rowSpan = (end - start) / 30
                    return (
                      <article
                        key={`${group.id}-${index}`}
                        className="z-10 m-0.5 flex min-h-0 flex-col justify-between overflow-hidden rounded-md border-l-4 border-blue-500 bg-blue-50 p-1.5 text-[#003b71] sm:p-2"
                        style={{ gridColumn: meeting.day + 1, gridRow: `${rowStart} / span ${rowSpan}` }}
                        title={`${group.subject} · ${meeting.start}–${meeting.end}`}
                      >
                        <div>
                          <p className="text-[10px] font-bold leading-tight">{group.subject}</p>
                          <p className="mt-0.5 text-[9px] opacity-75">{group.code} · {group.name}</p>
                        </div>
                        <p className="mt-1 flex items-center gap-1 text-[9px] leading-tight">
                          <MapPin size={10} className="shrink-0" /> {meeting.room}
                        </p>
                      </article>
                    )
                  }),
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </section>
  )
}
