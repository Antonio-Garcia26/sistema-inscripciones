import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, CalendarDays, Clock3, MapPin, Search, Trash2 } from 'lucide-react'
import { apiRequest } from '../../../api/client.js'
import { wouldExceedCreditLimit } from './schedule-utils.js'

const DAYS = [
  { label: 'Lunes', index: 1 },
  { label: 'Martes', index: 2 },
  { label: 'Miércoles', index: 3 },
  { label: 'Jueves', index: 4 },
  { label: 'Viernes', index: 5 },
  { label: 'Sábado', index: 6 },
]
const DEMO_STUDENT_NUMBER = '21281038'
const DEMO_CAREER = 'Ingeniería en Tecnologías de la Información y Comunicaciones'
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
  return new Intl.DateTimeFormat('es-MX', {
    dateStyle: 'long',
    timeStyle: 'short',
  }).format(new Date(value))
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
      teacher: group.docente,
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
  const [query, setQuery] = useState('')
  const [selectedGroups, setSelectedGroups] = useState([])
  const [period, setPeriod] = useState(null)
  const [offerings, setOfferings] = useState([])
  const [offerState, setOfferState] = useState({ status: 'loading', error: '' })
  const [appointmentState, setAppointmentState] = useState({ status: 'loading', data: null, error: '' })

  useEffect(() => {
    let isMounted = true

    async function loadAcademicData() {
      setOfferState({ status: 'loading', error: '' })
      setAppointmentState({ status: 'loading', data: null, error: '' })

      try {
        const activePeriod = await requestWithTimeout('/academico/periodos/activo')
        if (!activePeriod?.idPeriodo) {
          throw new Error('La respuesta del periodo activo no contiene un identificador.')
        }
        if (isMounted) setPeriod(activePeriod)

        const [careersResult, appointmentResult] = await Promise.allSettled([
          requestWithTimeout('/academico/carreras'),
          requestWithTimeout(`/academico/citas/alumno/${encodeURIComponent(DEMO_STUDENT_NUMBER)}?idPeriodo=${activePeriod.idPeriodo}`),
        ])

        if (isMounted) {
          if (appointmentResult.status === 'fulfilled') {
            setAppointmentState({ status: 'loaded', data: appointmentResult.value, error: '' })
          } else {
            setAppointmentState({
              status: 'error',
              data: null,
              error: getRequestError(appointmentResult.reason),
            })
          }
        }

        if (careersResult.status === 'rejected') {
          throw careersResult.reason
        }

        const career = careersResult.value.find((item) => normalize(item.nombre) === normalize(DEMO_CAREER))
        if (!career) {
          throw new Error(`No se encontró la carrera de demostración “${DEMO_CAREER}” en el catálogo.`)
        }

        const groups = await requestWithTimeout(
          `/academico/oferta?idPeriodo=${activePeriod.idPeriodo}&idCarrera=${career.idCarrera}`,
        )
        if (isMounted) {
          setOfferings(groupOfferings(groups))
          setOfferState({ status: 'loaded', error: '' })
        }
      } catch (error) {
        if (isMounted) {
          setOfferState({
            status: 'error',
            error: getRequestError(error),
          })
          setAppointmentState((current) => current.status === 'loading'
            ? {
                status: 'error',
                data: null,
                error: 'No se pudo determinar el periodo activo para consultar la cita.',
              }
            : current)
        }
      }
    }

    loadAcademicData()
    return () => {
      isMounted = false
    }
  }, [])

  const filteredOfferings = useMemo(() => {
    const searchTerm = normalize(query.trim())
    if (!searchTerm) return offerings
    return offerings.filter(({ subject, code }) => normalize(`${subject} ${code}`).includes(searchTerm))
  }, [offerings, query])

  const selectedCredits = selectedGroups.reduce((total, group) => total + group.credits, 0)
  const maxCredits = appointmentState.status === 'loaded'
    && Number.isFinite(appointmentState.data?.creditosMaximos)
    ? appointmentState.data.creditosMaximos
    : null
  const periodName = period?.nombre || period?.clavePeriodo || 'Periodo activo'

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

  return (
    <section aria-labelledby="schedule-title" className="space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-orange-600">Mi espacio académico</p>
          <h1 id="schedule-title" className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Oferta y armado de horario
          </h1>
          <p className="mt-2 text-sm text-slate-500">Consulta los grupos del periodo y prueba combinaciones para tu semana.</p>
        </div>
        <div className="flex w-fit items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-500">
          <CalendarDays size={15} className="text-[#003b71]" />
          <span>{periodName}</span>
        </div>
      </header>

      <div role="status" className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <AlertTriangle size={18} className="mt-0.5 shrink-0" />
        <p>La selección del horario es provisional; no aparta cupos ni registra materias.</p>
      </div>

      <section aria-labelledby="appointment-title" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-orange-600">Datos de reinscripción</p>
            <h2 id="appointment-title" className="mt-1 font-semibold text-slate-900">Cita del alumno de demostración</h2>
          </div>
          {appointmentState.status === 'loading' && <p role="status" className="text-sm text-slate-500">Consultando cita…</p>}
          {appointmentState.status === 'loaded' && appointmentState.data && (
            <dl className="grid gap-3 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-xs text-slate-500">Fecha y hora</dt>
                <dd className="mt-1 font-semibold text-slate-800">{formatDateTime(appointmentState.data.fechaHoraInicio)}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Ventana de reinscripción</dt>
                <dd className="mt-1 font-semibold text-slate-800">
                  {formatDateTime(appointmentState.data.fechaHoraInicio)} – {formatDateTime(appointmentState.data.fechaHoraFin)}
                </dd>
              </div>
              {Number.isFinite(appointmentState.data.creditosMinimos)
                && Number.isFinite(appointmentState.data.creditosMaximos) && (
                  <div>
                    <dt className="text-xs text-slate-500">Carga autorizada</dt>
                    <dd className="mt-1 font-semibold text-slate-800">
                      {appointmentState.data.creditosMinimos}–{appointmentState.data.creditosMaximos} créditos
                    </dd>
                  </div>
                )}
            </dl>
          )}
        </div>
        {appointmentState.status === 'error' && (
          <p role="status" className="mt-3 text-sm text-amber-800">
            No se pudo mostrar la cita: {appointmentState.error}
          </p>
        )}
        <p className="mt-3 text-xs text-slate-400">
          La consulta usa el número de control de demostración {DEMO_STUDENT_NUMBER}; queda pendiente conectarla con la sesión autenticada.
        </p>
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <section aria-labelledby="offer-title" className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 id="offer-title" className="font-semibold text-slate-900">Oferta académica</h2>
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

          {offerState.status === 'loading' && <p role="status" className="rounded-xl bg-white p-5 text-sm text-slate-500">Cargando la oferta académica…</p>}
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
                              Grupo {group.name} <span className="font-normal text-slate-500">· {group.teacher}</span>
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

        <section aria-labelledby="weekly-schedule-title" className="min-w-0 space-y-4">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <h2 id="weekly-schedule-title" className="font-semibold text-slate-900">Mi horario provisional</h2>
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
                <Trash2 size={14} /> Limpiar horario
              </button>
            )}
          </div>

          {maxCredits !== null && selectedCredits > maxCredits && (
            <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              Tu selección actual supera el máximo de {maxCredits} créditos. Quita grupos para ajustarla.
            </p>
          )}

          {selectedGroups.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
              Elige un grupo para comenzar a armar tu horario.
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

          {selectedGroups.length > 0 && (
            <ul aria-label="Grupos seleccionados" className="space-y-2">
              {selectedGroups.map((group) => (
                <li key={group.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm">
                  <span className="min-w-0 truncate text-slate-700">
                    <strong>{group.code} · {group.name}</strong> — {group.subject} ({group.credits} créditos)
                  </span>
                  <button
                    aria-label={`Quitar ${group.subject}, grupo ${group.name}`}
                    className="shrink-0 rounded-lg p-2 text-red-700 hover:bg-red-50"
                    onClick={() => removeGroup(group.id)}
                    type="button"
                  >
                    <Trash2 size={15} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <p className="flex items-center gap-2 text-xs text-slate-400">
        <Clock3 size={14} /> El horario provisional no se guarda ni aparta lugares.
      </p>
    </section>
  )
}
