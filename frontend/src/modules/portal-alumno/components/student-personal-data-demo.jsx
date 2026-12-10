'use client'

import { useState } from 'react'
import {
  BadgeCheck,
  Building2,
  CalendarDays,
  CheckCircle2,
  Hash,
  HeartPulse,
  Info,
  Mail,
  Map,
  MapPin,
  Phone,
  Save,
  Smartphone,
  UserRound,
} from 'lucide-react'

const initialData = {
  studentName: 'Estudiante de demostración',
  controlNumber: '00000000',
  semester: 'No especificado',
  career: 'Programa académico de demostración',
  birthDate: '2000-01-01',
  bloodType: 'No especificado',
  sex: 'Prefiero no decirlo',
  homePhone: '000 000 0000',
  mobilePhone: '000 000 0000',
  email: 'estudiante@example.invalid',
  originState: 'No especificado',
  schoolCode: 'DEMO-000',
  institutionName: 'Institución de demostración',
  addressState: 'No especificado',
  municipality: 'No especificado',
  street: 'No especificado',
  exteriorNumber: 'S/N',
  neighborhood: 'No especificado',
  postalCode: '00000',
  emergencyName: 'Contacto de emergencia de demostración',
  emergencyState: 'No especificado',
  emergencyMunicipality: 'No especificado',
  emergencyStreet: 'No especificado',
  emergencyNeighborhood: 'No especificado',
  emergencyExteriorNumber: 'S/N',
  emergencyPostalCode: '00000',
  emergencyHomePhone: '000 000 0000',
  emergencyMobilePhone: '000 000 0000',
  workplace: 'Centro de trabajo de demostración',
}

const states = [
  'No especificado',
  'Estado de México',
  'Ciudad de México',
  'Hidalgo',
  'Morelos',
  'Puebla',
  'Querétaro',
]

const inputClassName = 'w-full min-w-0 bg-transparent px-3 py-2.5 text-sm text-slate-800 outline-none placeholder:text-slate-400 read-only:bg-slate-50 read-only:text-slate-500'

function Field({ label, icon: Icon, children, className = '' }) {
  return (
    <label className={`block min-w-0 ${className}`}>
      <span className="mb-1.5 block text-xs font-medium text-slate-600">{label}</span>
      <span className="flex min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white transition focus-within:border-[#003b71] focus-within:ring-2 focus-within:ring-blue-100">
        <span aria-hidden="true" className="flex w-10 shrink-0 items-center justify-center border-r border-slate-200 bg-slate-50 text-slate-400">
          <Icon size={15} />
        </span>
        {children}
      </span>
    </label>
  )
}

function Section({ title, icon: Icon, children }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center gap-3 border-b border-slate-200 bg-slate-50 px-4 py-3.5 sm:px-5">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-100 text-[#003b71]">
          <Icon size={18} />
        </span>
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      </div>
      <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-3">{children}</div>
    </section>
  )
}

export default function StudentPersonalDataDemo() {
  const [form, setForm] = useState(initialData)
  const [saved, setSaved] = useState(false)

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
    setSaved(false)
  }

  function handleSubmit(event) {
    event.preventDefault()
    setSaved(true)
  }

  function textField(label, field, icon, options = {}) {
    return (
      <Field key={field} label={label} icon={icon} className={options.className}>
        <input
          className={inputClassName}
          onChange={(event) => updateField(field, event.target.value)}
          readOnly={options.readOnly}
          required={!options.readOnly}
          type={options.type ?? 'text'}
          value={form[field]}
        />
      </Field>
    )
  }

  function selectField(label, field, icon, options) {
    const fieldOptions = options.includes(form[field])
      ? options
      : [form[field], ...options]

    return (
      <Field key={field} label={label} icon={icon}>
        <select
          className={inputClassName}
          onChange={(event) => updateField(field, event.target.value)}
          value={form[field]}
        >
          {fieldOptions.map((option) => <option key={option} value={option}>{option}</option>)}
        </select>
      </Field>
    )
  }

  return (
    <section aria-labelledby="personal-data-title" className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-orange-600">Cuenta del estudiante</p>
          <h2 id="personal-data-title" className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">Datos personales</h2>
          <p className="mt-1 text-sm text-slate-500">Revisa y actualiza tu información de contacto y domicilio.</p>
        </div>
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-medium text-[#003b71]">
          <Info size={14} /> Datos genéricos de demostración
        </span>
      </div>

      <form className="space-y-5" onSubmit={handleSubmit}>
        <Section title="Información personal" icon={UserRound}>
          {textField('Nombre del estudiante', 'studentName', UserRound, { className: 'sm:col-span-2' })}
          {textField('Número de control', 'controlNumber', Hash, { readOnly: true })}
          {textField('Carrera', 'career', Building2, { readOnly: true, className: 'sm:col-span-2' })}
          {textField('Semestre actual', 'semester', CalendarDays, { readOnly: true })}
          {textField('Fecha de nacimiento', 'birthDate', CalendarDays, { type: 'date' })}
          {selectField('Tipo de sangre', 'bloodType', HeartPulse, ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'])}
          {selectField('Sexo', 'sex', UserRound, ['Femenino', 'Masculino', 'Prefiero no decirlo'])}
          {textField('Teléfono fijo', 'homePhone', Phone, { type: 'tel' })}
          {textField('Teléfono celular', 'mobilePhone', Smartphone, { type: 'tel' })}
          {textField('Correo electrónico', 'email', Mail, { type: 'email', className: 'sm:col-span-2' })}
          {selectField('Estado de procedencia', 'originState', MapPin, states)}
          {textField('Clave de la institución', 'schoolCode', BadgeCheck)}
          {textField('Institución de procedencia', 'institutionName', Building2, { className: 'sm:col-span-2 xl:col-span-1' })}
        </Section>

        <Section title="Datos domiciliarios" icon={Map}>
          {selectField('Estado', 'addressState', MapPin, states)}
          {textField('Municipio', 'municipality', Map)}
          {textField('Calle', 'street', MapPin)}
          {textField('Número exterior', 'exteriorNumber', Hash)}
          {textField('Colonia', 'neighborhood', MapPin)}
          {textField('Código postal', 'postalCode', Hash)}
        </Section>

        <Section title="Contacto de emergencia" icon={Phone}>
          {textField('Nombre completo', 'emergencyName', UserRound)}
          {selectField('Estado', 'emergencyState', MapPin, states)}
          {textField('Municipio', 'emergencyMunicipality', Map)}
          {textField('Calle', 'emergencyStreet', MapPin)}
          {textField('Colonia', 'emergencyNeighborhood', MapPin)}
          {textField('Número exterior', 'emergencyExteriorNumber', Hash)}
          {textField('Código postal', 'emergencyPostalCode', Hash)}
          {textField('Teléfono fijo', 'emergencyHomePhone', Phone, { type: 'tel' })}
          {textField('Teléfono celular', 'emergencyMobilePhone', Smartphone, { type: 'tel' })}
          {textField('Nombre del centro de trabajo', 'workplace', Building2, { className: 'sm:col-span-2 xl:col-span-1' })}
        </Section>

        <div className="flex flex-col-reverse items-start justify-between gap-3 sm:flex-row sm:items-center">
          <p aria-live="polite" className="text-sm text-emerald-700">
            {saved && (
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 size={16} /> Cambios guardados en esta sesión de demostración.
              </span>
            )}
          </p>
          <button
            className="inline-flex items-center gap-2 rounded-xl bg-[#003b71] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-500 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-100"
            type="submit"
          >
            <Save size={16} /> Guardar cambios
          </button>
        </div>
      </form>

      <p className="text-xs text-slate-400">
        Los valores son genéricos y los cambios solo se conservan mientras esta demostración está abierta.
      </p>
    </section>
  )
}
