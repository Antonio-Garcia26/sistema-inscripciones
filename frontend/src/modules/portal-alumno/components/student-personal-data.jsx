'use client';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { BadgeCheck, Building2, CalendarDays, CheckCircle2, Hash, HeartPulse, Info, Mail, Map, MapPin, Phone, Save, Smartphone, UserRound, } from 'lucide-react';
const initialData = {
    studentName: 'Erick Flores Guadarrama',
    controlNumber: '21281038',
    semester: '7',
    career: 'Ingeniería en Tecnologías de la Información y Comunicaciones',
    birthDate: '2003-03-03',
    bloodType: 'O+',
    sex: 'Masculino',
    homePhone: '722 000 0100',
    mobilePhone: '722 000 0101',
    email: 'erick.flores@example.com',
    originState: 'Estado de México',
    schoolCode: 'CCT-DEMO-001',
    institutionName: 'Preparatoria Tecnológica de Toluca (Demo)',
    addressState: 'Estado de México',
    municipality: 'Toluca',
    street: 'Avenida Tecnológica',
    exteriorNumber: '123',
    neighborhood: 'Centro',
    postalCode: '50000',
    emergencyName: 'María Flores (Demo)',
    emergencyState: 'Estado de México',
    emergencyMunicipality: 'Toluca',
    emergencyStreet: 'Avenida Tecnológica',
    emergencyNeighborhood: 'Centro',
    emergencyExteriorNumber: '123',
    emergencyPostalCode: '50000',
    emergencyHomePhone: '722 000 0102',
    emergencyMobilePhone: '722 000 0103',
    workplace: 'Empresa de ejemplo',
};
const states = [
    'Estado de México',
    'Ciudad de México',
    'Hidalgo',
    'Morelos',
    'Puebla',
    'Querétaro',
];
const inputClassName = 'w-full min-w-0 bg-transparent px-3 py-2.5 text-sm text-slate-800 outline-none placeholder:text-slate-400 read-only:bg-slate-50 read-only:text-slate-500';
function Field({ label, icon: Icon, children, className = '', }) {
    return (_jsxs("label", { className: `block min-w-0 ${className}`, children: [_jsx("span", { className: "mb-1.5 block text-xs font-medium text-slate-600", children: label }), _jsxs("span", { className: "flex min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white transition focus-within:border-[#003b71] focus-within:ring-2 focus-within:ring-blue-100", children: [_jsx("span", { "aria-hidden": "true", className: "flex w-10 shrink-0 items-center justify-center border-r border-slate-200 bg-slate-50 text-slate-400", children: _jsx(Icon, { size: 15 }) }), children] })] }));
}
function Section({ title, icon: Icon, children, }) {
    return (_jsxs("section", { className: "overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm", children: [_jsxs("div", { className: "flex items-center gap-3 border-b border-slate-200 bg-slate-50 px-4 py-3.5 sm:px-5", children: [_jsx("span", { className: "flex h-9 w-9 items-center justify-center rounded-lg bg-blue-100 text-[#003b71]", children: _jsx(Icon, { size: 18 }) }), _jsx("h3", { className: "text-sm font-semibold text-slate-900", children: title })] }), _jsx("div", { className: "grid gap-4 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-3", children: children })] }));
}
export default function StudentPersonalData() {
    const [form, setForm] = useState(initialData);
    const [saved, setSaved] = useState(false);
    function updateField(field, value) {
        setForm((current) => ({ ...current, [field]: value }));
        setSaved(false);
    }
    function handleSubmit(event) {
        event.preventDefault();
        setSaved(true);
    }
    function textField(label, field, icon, options = {}) {
        return (_jsx(Field, { label: label, icon: icon, className: options.className, children: _jsx("input", { className: inputClassName, onChange: (event) => updateField(field, event.target.value), readOnly: options.readOnly, required: !options.readOnly, type: options.type ?? 'text', value: form[field] }) }, field));
    }
    function selectField(label, field, icon, options) {
        return (_jsx(Field, { label: label, icon: icon, children: _jsx("select", { className: inputClassName, onChange: (event) => updateField(field, event.target.value), value: form[field], children: options.map((option) => (_jsx("option", { value: option, children: option }, option))) }) }, field));
    }
    return (_jsxs("section", { "aria-labelledby": "personal-data-title", className: "space-y-5", children: [_jsxs("div", { className: "flex flex-col justify-between gap-3 sm:flex-row sm:items-end", children: [_jsxs("div", { children: [_jsx("p", { className: "text-xs font-semibold uppercase tracking-[0.16em] text-orange-600", children: "Cuenta del estudiante" }), _jsx("h2", { id: "personal-data-title", className: "mt-1 text-xl font-bold text-slate-900 sm:text-2xl", children: "Datos personales" }), _jsx("p", { className: "mt-1 text-sm text-slate-500", children: "Revisa y actualiza tu informaci\u00F3n de contacto y domicilio." })] }), _jsxs("span", { className: "inline-flex w-fit items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-medium text-[#003b71]", children: [_jsx(Info, { size: 14 }), "Datos de demostraci\u00F3n"] })] }), _jsxs("form", { className: "space-y-5", onSubmit: handleSubmit, children: [_jsxs(Section, { title: "Informaci\u00F3n personal", icon: UserRound, children: [textField('Nombre del estudiante', 'studentName', UserRound, { className: 'sm:col-span-2' }), textField('Número de control', 'controlNumber', Hash, { readOnly: true }), textField('Carrera', 'career', Building2, { readOnly: true, className: 'sm:col-span-2' }), textField('Semestre actual', 'semester', CalendarDays, { readOnly: true }), textField('Fecha de nacimiento', 'birthDate', CalendarDays, { type: 'date' }), selectField('Tipo de sangre', 'bloodType', HeartPulse, ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']), selectField('Sexo', 'sex', UserRound, ['Femenino', 'Masculino', 'Prefiero no decirlo']), textField('Teléfono fijo', 'homePhone', Phone, { type: 'tel' }), textField('Teléfono celular', 'mobilePhone', Smartphone, { type: 'tel' }), textField('Correo electrónico', 'email', Mail, { type: 'email', className: 'sm:col-span-2' }), selectField('Estado de procedencia', 'originState', MapPin, states), textField('Clave de la institución', 'schoolCode', BadgeCheck), textField('Institución de procedencia', 'institutionName', Building2, { className: 'sm:col-span-2 xl:col-span-1' })] }), _jsxs(Section, { title: "Datos domiciliarios", icon: Map, children: [selectField('Estado', 'addressState', MapPin, states), textField('Municipio', 'municipality', Map), textField('Calle', 'street', MapPin), textField('Número exterior', 'exteriorNumber', Hash), textField('Colonia', 'neighborhood', MapPin), textField('Código postal', 'postalCode', Hash)] }), _jsxs(Section, { title: "Contacto de emergencia", icon: Phone, children: [textField('Nombre completo', 'emergencyName', UserRound), selectField('Estado', 'emergencyState', MapPin, states), textField('Municipio', 'emergencyMunicipality', Map), textField('Calle', 'emergencyStreet', MapPin), textField('Colonia', 'emergencyNeighborhood', MapPin), textField('Número exterior', 'emergencyExteriorNumber', Hash), textField('Código postal', 'emergencyPostalCode', Hash), textField('Teléfono fijo', 'emergencyHomePhone', Phone, { type: 'tel' }), textField('Teléfono celular', 'emergencyMobilePhone', Smartphone, { type: 'tel' }), textField('Nombre del centro de trabajo', 'workplace', Building2, { className: 'sm:col-span-2 xl:col-span-1' })] }), _jsxs("div", { className: "flex flex-col-reverse items-start justify-between gap-3 sm:flex-row sm:items-center", children: [_jsx("p", { "aria-live": "polite", className: "text-sm text-emerald-700", children: saved && (_jsxs("span", { className: "inline-flex items-center gap-2", children: [_jsx(CheckCircle2, { size: 16 }), "Cambios guardados en esta sesi\u00F3n de demostraci\u00F3n."] })) }), _jsxs("button", { className: "inline-flex items-center gap-2 rounded-xl bg-[#003b71] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-500 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-100", type: "submit", children: [_jsx(Save, { size: 16 }), "Guardar cambios"] })] })] }), _jsx("p", { className: "text-xs text-slate-400", children: "La informaci\u00F3n es ficticia y los cambios solo se conservan mientras esta demostraci\u00F3n est\u00E1 abierta." })] }));
}
