'use client';
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { AlertTriangle, Download, ExternalLink, HeartPulse, ShieldCheck } from 'lucide-react';
import { createMockImssSlipPdf, mockImssInsuranceData } from '../../../shared/imss-insurance';
const affiliationSteps = [
    _jsxs(_Fragment, { children: ["Consulta la ", _jsxs("a", { className: "font-semibold text-[#003b71] underline underline-offset-2", href: "https://www.gob.mx/afiliatealimss", rel: "noreferrer", target: "_blank", children: ["gu\u00EDa oficial de afiliaci\u00F3n del IMSS ", _jsx(ExternalLink, { className: "inline h-3 w-3" })] }), "."] }),
    _jsx(_Fragment, { children: "Sigue las instrucciones del portal oficial para obtener e imprimir tu constancia con el N\u00FAmero de Seguridad Social." }),
    _jsx(_Fragment, { children: "Presenta la constancia en el servicio m\u00E9dico de tu plantel para consultar la vigencia." }),
];
const requiredDocuments = [
    'Acta de nacimiento y copia.',
    'CURP (Clave Única de Registro de Población).',
    'Identificación oficial vigente o credencial escolar.',
    'Comprobante de domicilio reciente.',
    'Fotografía actual tamaño infantil.',
];
export default function StudentImssInsurance() {
    const [isDownloading, setIsDownloading] = useState(false);
    const [downloadError, setDownloadError] = useState('');
    async function handleDownload() {
        setIsDownloading(true);
        setDownloadError('');
        try {
            const pdfBytes = await createMockImssSlipPdf();
            const url = URL.createObjectURL(new Blob([pdfBytes], { type: 'application/pdf' }));
            const link = document.createElement('a');
            link.href = url;
            link.download = 'talon-seguro-facultativo-demo.pdf';
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        }
        catch (error) {
            console.error('No se pudo generar el talón de Seguro IMSS.', error);
            setDownloadError('No se pudo generar el PDF. Intenta nuevamente.');
        }
        finally {
            setIsDownloading(false);
        }
    }
    const insuranceDetails = [
        { label: 'Nombre', value: mockImssInsuranceData.studentName },
        { label: 'No. de Seguridad Social', value: mockImssInsuranceData.socialSecurityNumber },
        { label: 'Unidad Médica Familiar', value: mockImssInsuranceData.familyMedicalUnit },
        { label: 'Registro Patronal', value: mockImssInsuranceData.employerRegistration },
    ];
    return (_jsxs("section", { "aria-labelledby": "imss-title", className: "space-y-5", children: [_jsxs("div", { className: "flex flex-col justify-between gap-3 sm:flex-row sm:items-end", children: [_jsxs("div", { children: [_jsx("p", { className: "text-sm font-semibold uppercase tracking-[0.16em] text-orange-600", children: "Tr\u00E1mites y servicios" }), _jsx("h1", { id: "imss-title", className: "mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl", children: "Seguro IMSS" }), _jsx("p", { className: "mt-2 text-sm text-slate-500", children: "Informaci\u00F3n de referencia para el seguro facultativo estudiantil." })] }), _jsxs("span", { className: "inline-flex w-fit items-center gap-2 rounded-full bg-orange-50 px-3 py-2 text-xs font-semibold text-orange-800", children: [_jsx(ShieldCheck, { size: 15 }), "Datos ficticios de demostraci\u00F3n"] })] }), _jsxs("div", { className: "overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm", children: [_jsxs("div", { className: "flex items-center gap-2 bg-[#003b71] px-5 py-4 text-white", children: [_jsx(HeartPulse, { size: 18, className: "text-orange-300" }), _jsx("h2", { className: "font-semibold", children: "Datos de Seguro Facultativo" })] }), _jsxs("div", { className: "grid gap-5 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center", children: [_jsx("dl", { className: "grid gap-x-6 gap-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2 sm:p-5", children: insuranceDetails.map(({ label, value }) => (_jsxs("div", { className: "min-w-0", children: [_jsx("dt", { className: "text-xs font-medium text-slate-500", children: label }), _jsx("dd", { className: "mt-1 break-words text-sm font-semibold text-slate-800", children: value })] }, label))) }), _jsxs("div", { className: "flex flex-col items-start gap-3 lg:items-center", children: [_jsxs("button", { className: "inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-600 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-100 disabled:cursor-wait disabled:opacity-70", disabled: isDownloading, onClick: handleDownload, type: "button", children: [_jsx(Download, { size: 17 }), isDownloading ? 'Generando PDF...' : 'Descargar talón'] }), downloadError && _jsx("p", { "aria-live": "polite", className: "text-sm text-red-700", role: "alert", children: downloadError })] })] }), _jsxs("div", { className: "mx-4 mb-5 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900 sm:mx-6 sm:mb-6", children: [_jsx(AlertTriangle, { className: "mt-0.5 h-4 w-4 shrink-0" }), "Esta informaci\u00F3n es completamente ficticia. El tal\u00F3n descargado es una muestra y no es v\u00E1lido para tr\u00E1mites ni atenci\u00F3n m\u00E9dica."] })] }), _jsxs("div", { className: "overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm", children: [_jsx("h2", { className: "bg-[#003b71] px-5 py-4 text-center text-sm font-bold uppercase tracking-wide text-white", children: "\u00BFC\u00F3mo generar mi afiliaci\u00F3n?" }), _jsxs("ol", { className: "divide-y divide-slate-200", children: [affiliationSteps.map((step, index) => (_jsx("li", { className: "px-4 py-3 text-sm leading-6 text-slate-700 sm:px-5", children: step }, index))), _jsx("li", { className: "px-4 py-3 text-sm leading-6 text-slate-700 sm:px-5", children: "Si a\u00FAn no tienes N\u00FAmero de Seguridad Social, consulta al IMSS qu\u00E9 documentos vigentes necesitas presentar. Como referencia:" }), requiredDocuments.map((document, index) => (_jsxs("li", { className: "px-4 py-3 text-sm leading-6 text-slate-700 sm:px-5", children: [index + 1, ". ", document] }, document)))] }), _jsx("p", { className: "border-t border-slate-200 px-4 py-4 text-center text-xs font-medium leading-5 text-orange-700 sm:px-5", children: "El seguro facultativo puede no aplicar durante una baja temporal o definitiva. Confirma tu vigencia con el servicio m\u00E9dico de tu plantel." })] })] }));
}
