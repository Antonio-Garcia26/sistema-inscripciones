import { useEffect, useState } from 'react'
import { BookOpen, GraduationCap, Info, Mail, UserRound } from 'lucide-react'
import StudentPersonalDataDemo from './student-personal-data-demo.jsx'
import { requestStudentData } from './student-api.js'
import { getStudentDataError } from './student-data.js'

function ProfileField({ label, value }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <dt className="text-xs font-medium text-slate-500">{label}</dt>
      <dd className="mt-1 break-words text-sm font-semibold text-slate-800">
        {value ?? 'No registrado'}
      </dd>
    </div>
  )
}

export default function StudentPersonalData() {
  const [state, setState] = useState({ status: 'loading', profile: null, error: '' })

  useEffect(() => {
    let isMounted = true

    requestStudentData('/alumnos/me')
      .then((profile) => {
        if (!profile || !profile.numeroControl) {
          throw new Error('La respuesta del perfil no contiene número de control.')
        }
        if (isMounted) setState({ status: 'loaded', profile, error: '' })
      })
      .catch((error) => {
        if (isMounted) {
          setState({ status: 'demo', profile: null, error: getStudentDataError(error) })
        }
      })

    return () => {
      isMounted = false
    }
  }, [])

  if (state.status !== 'loaded') {
    return (
      <div className="space-y-4">
        <p role="status" className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <Info size={17} className="mt-0.5 shrink-0" />
          {state.status === 'loading'
            ? 'Consultando el perfil; se muestra la información de demostración mientras carga.'
            : `No se pudo cargar el perfil (${state.error}). Se muestra información de demostración.`}
        </p>
        <StudentPersonalDataDemo />
      </div>
    )
  }

  const profile = state.profile
  const fullName = [
    profile.nombre,
    profile.apellidoPaterno,
    profile.apellidoMaterno,
  ].filter(Boolean).join(' ')

  return (
    <section aria-labelledby="personal-data-title" className="space-y-5">
      <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-orange-600">Cuenta del estudiante</p>
          <h2 id="personal-data-title" className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">Datos personales</h2>
          <p className="mt-1 text-sm text-slate-500">Información registrada en tu expediente académico.</p>
        </div>
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800">
          <UserRound size={14} /> Datos de tu cuenta
        </span>
      </header>

      <section aria-label="Perfil académico" className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center gap-3 border-b border-slate-200 bg-slate-50 p-4 sm:p-5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-[#003b71]">
            <GraduationCap size={21} />
          </span>
          <div className="min-w-0">
            <h3 className="truncate font-semibold text-slate-900">{fullName}</h3>
            <p className="mt-0.5 text-xs text-slate-500">Número de control: {profile.numeroControl}</p>
          </div>
        </div>
        <dl className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-3">
          <ProfileField label="Carrera" value={profile.nombreCarrera} />
          <ProfileField label="Clave de carrera" value={profile.siglasCarrera} />
          <ProfileField label="Semestre actual" value={profile.semestreActual} />
          <ProfileField label="Correo institucional" value={profile.correoInstitucional} />
          <ProfileField label="Promedio general" value={profile.promedioGeneral} />
          <ProfileField label="Promedio del periodo anterior" value={profile.promedioPeriodoAnterior} />
          <ProfileField label="Créditos acumulados" value={profile.creditosAcumulados} />
          <ProfileField label="Materias reprobadas pendientes" value={profile.materiasReprobadasPendientes} />
          <ProfileField label="Estatus académico" value={profile.estatusAcademico} />
          <ProfileField
            label="Curso especial"
            value={profile.enCursoEspecial == null ? null : profile.enCursoEspecial ? 'Sí' : 'No'}
          />
        </dl>
      </section>

      <p className="flex items-start gap-2 text-xs text-slate-500">
        <BookOpen size={14} className="mt-0.5 shrink-0" />
        <span>
          Este perfil muestra los campos disponibles en el expediente. Los datos de domicilio y contacto no están disponibles en el esquema actual.
        </span>
      </p>
      <p className="flex items-center gap-2 text-xs text-slate-500">
        <Mail size={14} /> Para actualizar datos académicos, contacta a servicios escolares.
      </p>
    </section>
  )
}
