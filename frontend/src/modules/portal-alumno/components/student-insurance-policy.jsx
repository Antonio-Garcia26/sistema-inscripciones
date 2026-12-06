'use client';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { AlertTriangle, Download, ShieldCheck } from 'lucide-react';
import { createMockInsurancePolicyPdf, mockInsurancePolicyData } from '../../../shared/insurance-policy';
export default function StudentInsurancePolicy({ logoUrl }) {
    const [isDownloading, setIsDownloading] = useState(false);
    const [downloadError, setDownloadError] = useState('');
    const studentSummary = [
        { label: 'Nombre', value: mockInsurancePolicyData.student.name },
        { label: 'Número de control', value: mockInsurancePolicyData.student.controlNumber },
        { label: 'Carrera', value: mockInsurancePolicyData.student.career },
    ];
    const studentDetails = [
        { label: 'Nombre', value: mockInsurancePolicyData.student.name },
        { label: 'Domicilio', value: mockInsurancePolicyData.student.address },
        { label: 'Fecha de nacimiento', value: mockInsurancePolicyData.student.birthDate },
        { label: 'Tipo de sangre', value: mockInsurancePolicyData.student.bloodType },
        { label: 'Teléfono de emergencia', value: mockInsurancePolicyData.student.emergencyPhone },
        { label: 'Centro de trabajo del tutor', value: mockInsurancePolicyData.student.guardianWorkplace },
    ];
    const policyDetails = [
        { label: 'Compañía', value: mockInsurancePolicyData.policy.company },
        { label: 'Número de póliza', value: mockInsurancePolicyData.policy.number },
        { label: 'Vigencia', value: mockInsurancePolicyData.policy.validity },
        { label: 'Cobertura', value: mockInsurancePolicyData.policy.coverage },
    ];
    async function handleDownload() {
        setIsDownloading(true);
        setDownloadError('');
        try {
            const pdfBytes = await createMockInsurancePolicyPdf(logoUrl);
            const url = URL.createObjectURL(new Blob([pdfBytes], { type: 'application/pdf' }));
            const link = document.createElement('a');
            link.href = url;
            link.download = 'poliza-de-seguro-demo.pdf';
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        }
        catch (error) {
            console.error('No se pudo generar la póliza de demostración.', error);
            setDownloadError('No se pudo generar el PDF. Intenta nuevamente.');
        }
        finally {
            setIsDownloading(false);
        }
    }
    return (_jsxs("section", { "aria-labelledby": "insurance-policy-title", className: "space-y-5", children: [_jsxs("div", { className: "flex flex-col justify-between gap-4 sm:flex-row sm:items-center", children: [_jsxs("div", { children: [_jsx("p", { className: "text-sm font-semibold uppercase tracking-[0.16em] text-orange-600", children: "Tr\u00E1mites y servicios" }), _jsx("h1", { id: "insurance-policy-title", className: "mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl", children: "P\u00F3liza de seguro" }), _jsx("p", { className: "mt-2 text-sm text-slate-500", children: "Consulta los datos de la p\u00F3liza escolar de demostraci\u00F3n." })] }), _jsxs("div", { className: "flex flex-wrap items-center gap-3", children: [_jsxs("span", { className: "inline-flex items-center gap-2 rounded-full bg-orange-50 px-3 py-2 text-xs font-semibold text-orange-800", children: [_jsx(ShieldCheck, { size: 15 }), "Datos ficticios"] }), _jsxs("button", { className: "inline-flex items-center justify-center gap-2 rounded-xl bg-[#003b71] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-500 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-100 disabled:cursor-wait disabled:opacity-70", disabled: isDownloading, onClick: handleDownload, type: "button", children: [_jsx(Download, { size: 16 }), isDownloading ? 'Generando PDF...' : 'Descargar póliza (PDF)'] })] })] }), downloadError && _jsx("p", { "aria-live": "polite", className: "rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700", role: "alert", children: downloadError }), _jsxs("div", { className: "overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm", children: [_jsxs("div", { className: "flex flex-col justify-between gap-5 border-b border-slate-100 bg-slate-50 p-4 sm:flex-row sm:items-center sm:p-5", children: [_jsx("dl", { className: "grid min-w-0 flex-1 gap-4 sm:grid-cols-2 xl:grid-cols-3", children: studentSummary.map(({ label, value }) => (_jsxs("div", { className: "min-w-0", children: [_jsxs("dt", { className: "text-xs font-semibold text-slate-500", children: [label, ":"] }), _jsx("dd", { className: "mt-1 break-words text-sm text-slate-800", children: value })] }, label))) }), _jsx("img", { alt: "Logotipo del Instituto Tecnol\u00F3gico de Toluca", className: "h-16 w-16 shrink-0 self-end object-contain sm:self-center", src: logoUrl })] }), _jsxs("div", { className: "grid lg:grid-cols-2", children: [_jsxs("section", { className: "border-b border-slate-200 p-4 sm:p-6 lg:border-b-0 lg:border-r", children: [_jsx("h2", { className: "mb-4 text-base font-bold text-[#003b71]", children: "Instituto Tecnol\u00F3gico de Toluca" }), _jsx("dl", { className: "space-y-3", children: studentDetails.map(({ label, value }) => (_jsxs("div", { className: "grid gap-1 sm:grid-cols-[minmax(150px,0.8fr)_minmax(0,1.2fr)] sm:gap-3", children: [_jsxs("dt", { className: "text-sm font-semibold text-slate-700", children: [label, ":"] }), _jsx("dd", { className: "break-words text-sm text-slate-600", children: value })] }, label))) })] }), _jsxs("section", { className: "p-4 sm:p-6", children: [_jsx("h2", { className: "mb-4 text-base font-bold text-[#003b71]", children: "Datos de P\u00F3liza de Seguro" }), _jsx("dl", { className: "space-y-4", children: policyDetails.map(({ label, value }) => (_jsxs("div", { className: "grid gap-1 sm:grid-cols-[minmax(110px,0.65fr)_minmax(0,1.35fr)] sm:gap-3", children: [_jsxs("dt", { className: "text-sm font-semibold text-slate-700", children: [label, ":"] }), _jsx("dd", { className: "break-words text-sm text-slate-600", children: value })] }, label))) })] })] })] }), _jsxs("section", { "aria-labelledby": "hospital-network-title", className: "overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm", children: [_jsx("div", { className: "border-b border-slate-100 px-4 py-4 sm:px-5", children: _jsx("h2", { id: "hospital-network-title", className: "font-semibold text-slate-900", children: "Red hospitalaria de demostraci\u00F3n en la zona de Toluca" }) }), _jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full min-w-[680px] text-left text-sm", children: [_jsx("thead", { className: "bg-[#0877ba] text-white", children: _jsxs("tr", { children: [_jsx("th", { className: "px-4 py-3 text-xs font-semibold", children: "Hospital" }), _jsx("th", { className: "px-4 py-3 text-xs font-semibold", children: "Direcci\u00F3n ficticia" }), _jsx("th", { className: "px-4 py-3 text-xs font-semibold", children: "Ciudad" }), _jsx("th", { className: "px-4 py-3 text-xs font-semibold", children: "Nivel" })] }) }), _jsx("tbody", { className: "divide-y divide-slate-200", children: mockInsurancePolicyData.hospitals.map((hospital, index) => (_jsxs("tr", { className: index % 2 === 0 ? 'bg-white' : 'bg-blue-50', children: [_jsx("td", { className: "px-4 py-3 font-medium text-slate-800", children: hospital.name }), _jsx("td", { className: "px-4 py-3 text-slate-600", children: hospital.address }), _jsx("td", { className: "px-4 py-3 text-slate-600", children: hospital.city }), _jsx("td", { className: "px-4 py-3 text-slate-600", children: hospital.level })] }, hospital.name))) })] }) })] }), _jsxs("aside", { className: "flex items-start gap-3 rounded-2xl border border-orange-200 bg-orange-50 p-4 sm:p-5", children: [_jsx(AlertTriangle, { className: "mt-0.5 h-5 w-5 shrink-0 text-orange-600" }), _jsxs("div", { children: [_jsx("h2", { className: "text-sm font-bold text-orange-900", children: "Importante" }), _jsx("p", { className: "mt-1 text-sm leading-6 text-orange-900", children: "Esta p\u00F3liza y la red hospitalaria son ficticias, no ofrecen cobertura real y no son v\u00E1lidas para atenci\u00F3n m\u00E9dica ni reclamaciones. Confirma los t\u00E9rminos oficiales con tu instituci\u00F3n." })] })] })] }));
}
