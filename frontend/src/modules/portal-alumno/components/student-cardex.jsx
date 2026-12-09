import { useEffect, useMemo, useState } from 'react'
import {
  ArrowDown,
  ArrowDownUp,
  ArrowUp,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  GraduationCap,
  Search,
} from 'lucide-react'
import StudentCardexDemo from './student-cardex-demo.jsx'
import { requestStudentData } from './student-api.js'
import {
  buildCardexCsv,
  getStudentDataError,
  normalizeCardexRecords,
  summarizeCardex,
} from './student-data.js'

const COLUMNS = [
  { key: 'subjectCode', label: 'Clave' },
  { key: 'credits', label: 'Créditos' },
  { key: 'subject', label: 'Materia' },
  { key: 'grade', label: 'Calificación' },
  { key: 'opportunity', label: 'Oportunidad' },
  { key: 'period', label: 'Periodo' },
  { key: 'year', label: 'Año' },
]

function normalize(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('es-MX')
}

function downloadCsv(records) {
  const csv = buildCardexCsv(records)
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'cardex-academico.csv'
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function Metric({ label, value, detail, icon: Icon }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <Icon size={16} className="text-[#003b71]" />
      </div>
      <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{detail}</p>
    </div>
  )
}

export default function StudentCardex() {
  const [state, setState] = useState({ status: 'loading', records: [], error: '' })
  const [query, setQuery] = useState('')
  const [pageSize, setPageSize] = useState(25)
  const [currentPage, setCurrentPage] = useState(1)
  const [sortKey, setSortKey] = useState('year')
  const [sortDirection, setSortDirection] = useState('desc')

  useEffect(() => {
    let isMounted = true

    requestStudentData('/alumnos/me/cardex')
      .then((response) => {
        const records = normalizeCardexRecords(response)
        if (isMounted) setState({ status: 'loaded', records, error: '' })
      })
      .catch((error) => {
        if (isMounted) {
          setState({ status: 'demo', records: [], error: getStudentDataError(error) })
        }
      })

    return () => {
      isMounted = false
    }
  }, [])

  const filteredRecords = useMemo(() => {
    const searchTerm = normalize(query.trim())
    return state.records
      .filter((record) => normalize(Object.values(record).join(' ')).includes(searchTerm))
      .sort((first, second) => {
        const firstValue = first[sortKey] ?? ''
        const secondValue = second[sortKey] ?? ''
        const comparison = typeof firstValue === 'number' && typeof secondValue === 'number'
          ? firstValue - secondValue
          : String(firstValue).localeCompare(String(secondValue), 'es', {
              numeric: true,
              sensitivity: 'base',
            })
        return sortDirection === 'asc' ? comparison : -comparison
      })
  }, [query, sortDirection, sortKey, state.records])

  if (state.status !== 'loaded') {
    return (
      <div className="space-y-4">
        <p role="status" className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <BookOpen size={17} className="mt-0.5 shrink-0" />
          {state.status === 'loading'
            ? 'Consultando tu kárdex; se muestran datos de demostración mientras carga.'
            : `No se pudo cargar el kárdex (${state.error}). Se muestran datos de demostración.`}
        </p>
        <StudentCardexDemo />
      </div>
    )
  }

  const summary = summarizeCardex(state.records)
  const pageCount = Math.max(1, Math.ceil(filteredRecords.length / pageSize))
  const safePage = Math.min(currentPage, pageCount)
  const startIndex = (safePage - 1) * pageSize
  const visibleRecords = filteredRecords.slice(startIndex, startIndex + pageSize)
  const firstResult = filteredRecords.length === 0 ? 0 : startIndex + 1
  const lastResult = Math.min(startIndex + pageSize, filteredRecords.length)

  function changeSort(key) {
    if (sortKey === key) {
      setSortDirection((direction) => (direction === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDirection('asc')
    }
    setCurrentPage(1)
  }

  return (
    <section aria-labelledby="student-cardex-title" className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-orange-600">Historial académico</p>
            <h2 id="student-cardex-title" className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">Cárdex académico</h2>
            <p className="mt-1 text-sm text-slate-500">Calificaciones y materias registradas en tu expediente.</p>
          </div>
          <button
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-600 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-100"
            disabled={filteredRecords.length === 0}
            onClick={() => downloadCsv(filteredRecords)}
            type="button"
          >
            <Download size={16} /> Descargar
          </button>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 sm:col-span-1">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-[#003b71]">
                <GraduationCap size={21} />
              </span>
              <div>
                <p className="font-semibold text-slate-900">Expediente autenticado</p>
                <p className="mt-0.5 text-xs text-slate-500">{state.records.length} registros</p>
              </div>
            </div>
          </div>
          <Metric
            detail="Promedio ponderado de los intentos más recientes por materia"
            icon={BookOpen}
            label="Promedio del kárdex"
            value={summary.average === null ? '—' : summary.average.toFixed(2)}
          />
          <Metric
            detail={`Materias únicas: ${summary.uniqueSubjects}`}
            icon={BookOpen}
            label="Créditos acreditados"
            value={summary.creditedCredits}
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <label className="flex items-center gap-2 text-sm text-slate-600">
            Mostrar
            <select
              aria-label="Filas por página"
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-700 outline-none focus:border-[#003b71] focus:ring-2 focus:ring-blue-100"
              onChange={(event) => {
                setPageSize(Number(event.target.value))
                setCurrentPage(1)
              }}
              value={pageSize}
            >
              {[10, 25, 50].map((size) => <option key={size} value={size}>{size}</option>)}
            </select>
            filas
          </label>
          <label className="relative block sm:w-72">
            <span className="sr-only">Buscar en el Cárdex</span>
            <Search aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-700 outline-none placeholder:text-slate-400 focus:border-[#003b71] focus:ring-2 focus:ring-blue-100"
              onChange={(event) => {
                setQuery(event.target.value)
                setCurrentPage(1)
              }}
              placeholder="Buscar materia, periodo..."
              type="search"
              value={query}
            />
          </label>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-[#eaf3fa] text-[11px] uppercase tracking-wide text-[#244763]">
              <tr>
                {COLUMNS.map((column) => (
                  <th
                    key={column.key}
                    aria-sort={sortKey === column.key
                      ? sortDirection === 'asc' ? 'ascending' : 'descending'
                      : 'none'}
                    className="whitespace-nowrap px-4 py-3 font-semibold"
                    scope="col"
                  >
                    <button
                      className="inline-flex items-center gap-1.5 text-left hover:text-orange-600 focus-visible:outline-none focus-visible:underline"
                      onClick={() => changeSort(column.key)}
                      type="button"
                    >
                      {column.label}
                      {sortKey !== column.key
                        ? <ArrowDownUp aria-hidden="true" className="text-slate-400" size={13} />
                        : sortDirection === 'asc'
                          ? <ArrowUp aria-hidden="true" size={13} />
                          : <ArrowDown aria-hidden="true" size={13} />}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleRecords.length === 0 ? (
                <tr>
                  <td className="px-4 py-12 text-center text-sm text-slate-500" colSpan={COLUMNS.length}>
                    {query ? `No se encontraron materias para “${query}”.` : 'Tu expediente no tiene registros de kárdex.'}
                  </td>
                </tr>
              ) : visibleRecords.map((record) => (
                <tr key={record.id} className="transition-colors hover:bg-blue-50/50">
                  <td className="whitespace-nowrap px-4 py-3 font-medium text-[#003b71]">{record.subjectCode}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">{record.credits}</td>
                  <td className="min-w-56 px-4 py-3 font-medium text-slate-800">{record.subject}</td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <span className={`inline-flex rounded-md px-2 py-1 text-xs font-semibold ${record.accredited ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                      {record.grade}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600">{record.opportunity}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">{record.period}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">{record.year}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p aria-live="polite" className="text-xs text-slate-500">
            Mostrando {firstResult}–{lastResult} de {filteredRecords.length} registros
          </p>
          <nav aria-label="Paginación del Cárdex" className="flex items-center gap-1">
            <button
              aria-label="Página anterior"
              className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:border-[#003b71] hover:text-[#003b71] disabled:cursor-not-allowed disabled:opacity-40"
              disabled={safePage === 1}
              onClick={() => setCurrentPage((page) => page - 1)}
              type="button"
            >
              <ChevronLeft size={16} />
            </button>
            {Array.from({ length: pageCount }, (_, index) => index + 1).map((page) => (
              <button
                key={page}
                aria-current={safePage === page ? 'page' : undefined}
                className={`min-w-9 rounded-lg px-2.5 py-2 text-sm font-medium transition ${safePage === page ? 'bg-[#003b71] text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                onClick={() => setCurrentPage(page)}
                type="button"
              >
                {page}
              </button>
            ))}
            <button
              aria-label="Página siguiente"
              className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:border-[#003b71] hover:text-[#003b71] disabled:cursor-not-allowed disabled:opacity-40"
              disabled={safePage === pageCount}
              onClick={() => setCurrentPage((page) => page + 1)}
              type="button"
            >
              <ChevronRight size={16} />
            </button>
          </nav>
        </div>
      </div>
      <p className="text-xs text-slate-400">
        El promedio del resumen se calcula con el intento más reciente de cada materia y se pondera por créditos.
      </p>
    </section>
  )
}
