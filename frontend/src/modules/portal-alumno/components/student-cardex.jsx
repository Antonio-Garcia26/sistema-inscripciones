'use client';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo, useState } from 'react';
import { ArrowDown, ArrowDownUp, ArrowUp, BookOpen, ChevronLeft, ChevronRight, Download, GraduationCap, Search, } from 'lucide-react';
const records = [
    { semester: 1, subjectCode: '2052', credits: 5, subject: 'Fundamentos de Programación', grade: 92, opportunity: 'Curso ordinario · 1a oportunidad', period: 'AGO-DIC', year: 2021 },
    { semester: 1, subjectCode: '2056', credits: 4, subject: 'Fundamentos de Investigación', grade: 100, opportunity: 'Curso ordinario · 1a oportunidad', period: 'AGO-DIC', year: 2021 },
    { semester: 1, subjectCode: '2054', credits: 3, subject: 'Introducción a las TICs', grade: 80, opportunity: 'Curso ordinario · 1a oportunidad', period: 'AGO-DIC', year: 2021 },
    { semester: 1, subjectCode: '2055', credits: 5, subject: 'Taller de Ética', grade: 88, opportunity: 'Curso ordinario · 1a oportunidad', period: 'AGO-DIC', year: 2021 },
    { semester: 1, subjectCode: '2017', credits: 1, subject: 'Tutorías', grade: 'NOTABLE', opportunity: 'Curso normal', period: 'AGO-DIC', year: 2021 },
    { semester: 2, subjectCode: '2051', credits: 5, subject: 'Cálculo Diferencial', grade: 84, opportunity: 'Curso de repetición · 2a oportunidad', period: 'ENE-JUN', year: 2022 },
    { semester: 2, subjectCode: '2151', credits: 5, subject: 'Contabilidad y Costos', grade: 75, opportunity: 'Curso ordinario · 2a oportunidad', period: 'ENE-JUN', year: 2022 },
    { semester: 2, subjectCode: '2053', credits: 5, subject: 'Matemáticas Discretas', grade: 72, opportunity: 'Curso de repetición · 2a oportunidad', period: 'ENE-JUN', year: 2022 },
    { semester: 3, subjectCode: '2171', credits: 5, subject: 'Álgebra Lineal', grade: 87, opportunity: 'Curso de repetición · 2a oportunidad', period: 'AGO-DIC', year: 2022 },
    { semester: 3, subjectCode: '2147', credits: 4, subject: 'Cálculo Integral', grade: 77, opportunity: 'Curso ordinario · 2a oportunidad', period: 'AGO-DIC', year: 2022 },
    { semester: 3, subjectCode: '2169', credits: 5, subject: 'Fundamentos de Base de Datos', grade: 77, opportunity: 'Curso ordinario · 1a oportunidad', period: 'AGO-DIC', year: 2022 },
    { semester: 3, subjectCode: '2149', credits: 5, subject: 'Matemáticas para la Computación', grade: 82, opportunity: 'Curso ordinario · 1a oportunidad', period: 'AGO-DIC', year: 2022 },
    { semester: 4, subjectCode: '2168', credits: 4, subject: 'Administración Gerencial', grade: 85, opportunity: 'Curso ordinario · 2a oportunidad', period: 'ENE-JUN', year: 2023 },
    { semester: 4, subjectCode: '2016', credits: 2, subject: 'Complementaria General', grade: 'EXCELENTE', opportunity: 'Curso normal', period: 'ENE-JUN', year: 2023 },
    { semester: 4, subjectCode: '2192', credits: 5, subject: 'Desarrollo Sustentable', grade: 75, opportunity: 'Curso ordinario · 2a oportunidad', period: 'ENE-JUN', year: 2023 },
    { semester: 4, subjectCode: '2236', credits: 1, subject: 'Eventos Académicos', grade: 'NOTABLE', opportunity: 'Curso normal', period: 'ENE-JUN', year: 2023 },
    { semester: 4, subjectCode: '2177', credits: 4, subject: 'Ingeniería de Software', grade: 80, opportunity: 'Curso ordinario · 1a oportunidad', period: 'ENE-JUN', year: 2023 },
    { semester: 4, subjectCode: '2174', credits: 5, subject: 'Matemáticas para Toma de Decisiones', grade: 87, opportunity: 'Curso ordinario · 2a oportunidad', period: 'ENE-JUN', year: 2023 },
    { semester: 4, subjectCode: '2235', credits: 1, subject: 'Participación en Eventos Institucionales', grade: 'NOTABLE', opportunity: 'Curso normal', period: 'ENE-JUN', year: 2023 },
    { semester: 5, subjectCode: '2182', credits: 4, subject: 'Arquitectura de Computadoras', grade: 84, opportunity: 'Curso ordinario · 1a oportunidad', period: 'AGO-DIC', year: 2023 },
    { semester: 5, subjectCode: '2150', credits: 5, subject: 'Probabilidad y Estadística', grade: 83, opportunity: 'Curso de repetición · 2a oportunidad', period: 'AGO-DIC', year: 2023 },
    { semester: 5, subjectCode: '2183', credits: 4, subject: 'Taller de Ingeniería de Software', grade: 80, opportunity: 'Curso ordinario · 2a oportunidad', period: 'AGO-DIC', year: 2023 },
    { semester: 6, subjectCode: '2170', credits: 5, subject: 'Electricidad y Magnetismo', grade: 89, opportunity: 'Curso especial', period: 'ENE-JUN', year: 2024 },
    { semester: 6, subjectCode: '2148', credits: 5, subject: 'Programación Orientada a Objetos', grade: 82, opportunity: 'Curso especial', period: 'ENE-JUN', year: 2024 },
    { semester: 6, subjectCode: '2185', credits: 5, subject: 'Programación Web', grade: 81, opportunity: 'Curso ordinario · 2a oportunidad', period: 'ENE-JUN', year: 2024 },
    { semester: 7, subjectCode: '2241', credits: 5, subject: 'Desarrollo de Aplicaciones Móviles', grade: 90, opportunity: 'Curso ordinario · 1a oportunidad', period: 'AGO-DIC', year: 2024 },
];
const columns = [
    { key: 'semester', label: 'Semestre' },
    { key: 'subjectCode', label: 'Materia' },
    { key: 'credits', label: 'Créditos' },
    { key: 'subject', label: 'Nombre' },
    { key: 'grade', label: 'Calificación' },
    { key: 'opportunity', label: 'Oportunidad' },
    { key: 'period', label: 'Periodo' },
    { key: 'year', label: 'Año' },
];
const normalize = (value) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase();
export default function StudentCardex() {
    const [query, setQuery] = useState('');
    const [pageSize, setPageSize] = useState(25);
    const [currentPage, setCurrentPage] = useState(1);
    const [sortKey, setSortKey] = useState('semester');
    const [sortDirection, setSortDirection] = useState('asc');
    const filteredRecords = useMemo(() => {
        const searchTerm = normalize(query.trim());
        const filtered = records.filter((record) => normalize(Object.values(record).join(' ')).includes(searchTerm));
        return filtered.sort((first, second) => {
            const firstValue = first[sortKey];
            const secondValue = second[sortKey];
            const comparison = typeof firstValue === 'number' && typeof secondValue === 'number'
                ? firstValue - secondValue
                : String(firstValue).localeCompare(String(secondValue), 'es', {
                    numeric: true,
                    sensitivity: 'base',
                });
            return sortDirection === 'asc' ? comparison : -comparison;
        });
    }, [query, sortDirection, sortKey]);
    const pageCount = Math.max(1, Math.ceil(filteredRecords.length / pageSize));
    const startIndex = (currentPage - 1) * pageSize;
    const visibleRecords = filteredRecords.slice(startIndex, startIndex + pageSize);
    const firstResult = filteredRecords.length === 0 ? 0 : startIndex + 1;
    const lastResult = Math.min(startIndex + pageSize, filteredRecords.length);
    function changeSort(key) {
        if (sortKey === key) {
            setSortDirection((direction) => (direction === 'asc' ? 'desc' : 'asc'));
        }
        else {
            setSortKey(key);
            setSortDirection('asc');
        }
        setCurrentPage(1);
    }
    function downloadCsv() {
        const header = columns.map((column) => column.label);
        const rows = filteredRecords.map((record) => [
            record.semester,
            record.subjectCode,
            record.credits,
            record.subject,
            record.grade,
            record.opportunity,
            record.period,
            record.year,
        ]);
        const csv = `\uFEFF${[header, ...rows]
            .map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(';'))
            .join('\r\n')}`;
        const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = 'cardex-21281038.csv';
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
    return (_jsxs("section", { "aria-labelledby": "student-cardex-title", className: "space-y-5", children: [_jsxs("div", { className: "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6", children: [_jsxs("div", { className: "flex flex-col justify-between gap-4 sm:flex-row sm:items-start", children: [_jsxs("div", { children: [_jsx("p", { className: "text-xs font-semibold uppercase tracking-[0.16em] text-orange-600", children: "Historial acad\u00E9mico" }), _jsx("h2", { id: "student-cardex-title", className: "mt-1 text-xl font-bold text-slate-900 sm:text-2xl", children: "C\u00E1rdex acad\u00E9mico" }), _jsx("p", { className: "mt-1 text-sm text-slate-500", children: "Consulta tu trayectoria escolar y calificaciones." })] }), _jsxs("button", { type: "button", onClick: downloadCsv, className: "inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-600 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-100", children: [_jsx(Download, { size: 16 }), "Descargar"] })] }), _jsxs("div", { className: "mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4", children: [_jsx("div", { className: "rounded-xl border border-slate-200 bg-slate-50 p-4 sm:col-span-2", children: _jsxs("div", { className: "flex items-start gap-3", children: [_jsx("span", { className: "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-[#003b71]", children: _jsx(GraduationCap, { size: 21 }) }), _jsxs("div", { className: "min-w-0", children: [_jsx("p", { className: "font-semibold text-slate-900", children: "Erick Flores Guadarrama" }), _jsx("p", { className: "mt-0.5 text-xs text-slate-500", children: "N\u00FAmero de control: 21281038" }), _jsx("p", { className: "mt-2 text-xs leading-5 text-slate-600", children: "Ingenier\u00EDa en Tecnolog\u00EDas de la Informaci\u00F3n y Comunicaciones" })] })] }) }), _jsxs("div", { className: "rounded-xl border border-slate-200 p-4", children: [_jsx("p", { className: "text-xs font-medium text-slate-500", children: "Promedio general" }), _jsx("p", { className: "mt-1 text-2xl font-bold tracking-tight text-slate-900", children: "83.34" }), _jsx("p", { className: "mt-1 text-xs text-emerald-700", children: "Trayectoria acad\u00E9mica" })] }), _jsxs("div", { className: "rounded-xl border border-slate-200 p-4", children: [_jsxs("div", { className: "flex items-center justify-between gap-2", children: [_jsx("p", { className: "text-xs font-medium text-slate-500", children: "Cr\u00E9ditos acumulados" }), _jsx(BookOpen, { size: 16, className: "text-[#003b71]" })] }), _jsxs("p", { className: "mt-1 text-2xl font-bold tracking-tight text-slate-900", children: ["216 ", _jsx("span", { className: "text-sm font-medium text-slate-400", children: "/ 260" })] }), _jsx("div", { "aria-label": "83 por ciento de cr\u00E9ditos completados", "aria-valuemax": 100, "aria-valuemin": 0, "aria-valuenow": 83, className: "mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100", role: "progressbar", children: _jsx("div", { className: "h-full w-[83%] rounded-full bg-[#003b71]" }) })] })] })] }), _jsxs("div", { className: "overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm", children: [_jsxs("div", { className: "flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between", children: [_jsxs("label", { className: "flex items-center gap-2 text-sm text-slate-600", children: ["Mostrar", _jsxs("select", { "aria-label": "Filas por p\u00E1gina", className: "rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-700 outline-none focus:border-[#003b71] focus:ring-2 focus:ring-blue-100", onChange: (event) => {
                                            setPageSize(Number(event.target.value));
                                            setCurrentPage(1);
                                        }, value: pageSize, children: [_jsx("option", { value: 10, children: "10" }), _jsx("option", { value: 25, children: "25" }), _jsx("option", { value: 50, children: "50" })] }), "filas"] }), _jsxs("label", { className: "relative block sm:w-72", children: [_jsx("span", { className: "sr-only", children: "Buscar en el C\u00E1rdex" }), _jsx(Search, { "aria-hidden": "true", className: "absolute left-3 top-1/2 -translate-y-1/2 text-slate-400", size: 16 }), _jsx("input", { className: "w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-700 outline-none placeholder:text-slate-400 focus:border-[#003b71] focus:ring-2 focus:ring-blue-100", onChange: (event) => {
                                            setQuery(event.target.value);
                                            setCurrentPage(1);
                                        }, placeholder: "Buscar materia, periodo...", type: "search", value: query })] })] }), _jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full min-w-[980px] text-left text-sm", children: [_jsx("thead", { className: "bg-[#eaf3fa] text-[11px] uppercase tracking-wide text-[#244763]", children: _jsx("tr", { children: columns.map((column) => (_jsx("th", { "aria-sort": sortKey === column.key
                                                ? sortDirection === 'asc'
                                                    ? 'ascending'
                                                    : 'descending'
                                                : 'none', className: "whitespace-nowrap px-4 py-3 font-semibold", scope: "col", children: _jsxs("button", { className: "inline-flex items-center gap-1.5 text-left hover:text-orange-600 focus-visible:outline-none focus-visible:underline", onClick: () => changeSort(column.key), type: "button", children: [column.label, sortKey !== column.key ? (_jsx(ArrowDownUp, { "aria-hidden": "true", size: 13, className: "text-slate-400" })) : sortDirection === 'asc' ? (_jsx(ArrowUp, { "aria-hidden": "true", size: 13 })) : (_jsx(ArrowDown, { "aria-hidden": "true", size: 13 }))] }) }, column.key))) }) }), _jsx("tbody", { className: "divide-y divide-slate-100", children: visibleRecords.length === 0 ? (_jsx("tr", { children: _jsxs("td", { className: "px-4 py-12 text-center text-sm text-slate-500", colSpan: columns.length, children: ["No se encontraron materias para \u201C", query, "\u201D."] }) })) : (visibleRecords.map((record) => (_jsxs("tr", { className: "transition-colors hover:bg-blue-50/50", children: [_jsx("td", { className: "whitespace-nowrap px-4 py-3 text-slate-600", children: record.semester }), _jsx("td", { className: "whitespace-nowrap px-4 py-3 font-medium text-[#003b71]", children: record.subjectCode }), _jsx("td", { className: "whitespace-nowrap px-4 py-3 text-slate-600", children: record.credits }), _jsx("td", { className: "min-w-56 px-4 py-3 font-medium text-slate-800", children: record.subject }), _jsx("td", { className: "whitespace-nowrap px-4 py-3", children: _jsx("span", { className: `inline-flex rounded-md px-2 py-1 text-xs font-semibold ${typeof record.grade === 'number'
                                                        ? 'bg-emerald-50 text-emerald-700'
                                                        : 'bg-blue-50 text-[#003b71]'}`, children: record.grade }) }), _jsx("td", { className: "whitespace-nowrap px-4 py-3 text-xs text-slate-600", children: record.opportunity }), _jsx("td", { className: "whitespace-nowrap px-4 py-3 text-slate-600", children: record.period }), _jsx("td", { className: "whitespace-nowrap px-4 py-3 text-slate-600", children: record.year })] }, `${record.semester}-${record.subjectCode}-${record.year}`)))) })] }) }), _jsxs("div", { className: "flex flex-col gap-3 border-t border-slate-100 px-4 py-3 sm:flex-row sm:items-center sm:justify-between", children: [_jsxs("p", { "aria-live": "polite", className: "text-xs text-slate-500", children: ["Mostrando ", firstResult, "\u2013", lastResult, " de ", filteredRecords.length, " registros"] }), _jsxs("nav", { "aria-label": "Paginaci\u00F3n del C\u00E1rdex", className: "flex items-center gap-1", children: [_jsx("button", { "aria-label": "P\u00E1gina anterior", className: "rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:border-[#003b71] hover:text-[#003b71] disabled:cursor-not-allowed disabled:opacity-40", disabled: currentPage === 1, onClick: () => setCurrentPage((page) => page - 1), type: "button", children: _jsx(ChevronLeft, { size: 16 }) }), Array.from({ length: pageCount }, (_, index) => index + 1).map((page) => (_jsx("button", { "aria-current": currentPage === page ? 'page' : undefined, className: `min-w-9 rounded-lg px-2.5 py-2 text-sm font-medium transition ${currentPage === page
                                            ? 'bg-[#003b71] text-white'
                                            : 'text-slate-600 hover:bg-slate-100'}`, onClick: () => setCurrentPage(page), type: "button", children: page }, page))), _jsx("button", { "aria-label": "P\u00E1gina siguiente", className: "rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:border-[#003b71] hover:text-[#003b71] disabled:cursor-not-allowed disabled:opacity-40", disabled: currentPage === pageCount, onClick: () => setCurrentPage((page) => page + 1), type: "button", children: _jsx(ChevronRight, { size: 16 }) })] })] })] }), _jsx("p", { className: "text-xs text-slate-400", children: "Datos acad\u00E9micos de demostraci\u00F3n. Confirma tus calificaciones en los sistemas oficiales del TecNM." })] }));
}
