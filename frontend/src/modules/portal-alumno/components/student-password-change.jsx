'use client';
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { KeyRound, LockKeyhole, ShieldCheck } from 'lucide-react';
function PasswordField({ label, value, onChange, icon: Icon, autoComplete }) {
    return (_jsxs("label", { className: "block text-sm font-semibold text-slate-800", children: [label, _jsxs("span", { className: "mt-2 flex overflow-hidden rounded-xl border border-slate-200 bg-white transition focus-within:border-[#003b71] focus-within:ring-2 focus-within:ring-blue-100", children: [_jsx("span", { "aria-hidden": "true", className: "flex w-12 shrink-0 items-center justify-center border-r border-slate-200 bg-slate-50 text-slate-500", children: _jsx(Icon, { size: 17 }) }), _jsx("input", { autoComplete: autoComplete, className: "h-12 min-w-0 flex-1 px-3 text-sm font-normal text-slate-800 outline-none", onChange: (event) => onChange(event.target.value), required: true, type: "password", value: value })] })] }));
}
export default function StudentPasswordChange() {
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [feedback, setFeedback] = useState(null);
    const requirements = [
        { label: 'Tener entre 8 y 16 caracteres.', valid: newPassword.length >= 8 && newPassword.length <= 16 },
        { label: 'Iniciar con una letra.', valid: /^\p{L}/u.test(newPassword) },
        { label: 'Incluir al menos un número.', valid: /\d/.test(newPassword) },
        { label: 'Usar solo letras, números y los símbolos _, $ o #.', valid: /^[\p{L}\d_$#]*$/u.test(newPassword) },
    ];
    function handleSubmit(event) {
        event.preventDefault();
        if (newPassword !== confirmPassword) {
            setFeedback({ kind: 'error', text: 'La nueva contraseña y su confirmación no coinciden.' });
            return;
        }
        const unmetRequirement = requirements.find((requirement) => !requirement.valid);
        if (unmetRequirement) {
            setFeedback({ kind: 'error', text: `La nueva contraseña debe cumplir esta regla: ${unmetRequirement.label}` });
            return;
        }
        if (currentPassword === newPassword) {
            setFeedback({ kind: 'error', text: 'La nueva contraseña debe ser diferente a la contraseña actual.' });
            return;
        }
        setFeedback({
            kind: 'info',
            text: 'El formulario es una demostración: no está conectado al servicio de cuentas y no cambia una contraseña real.',
        });
    }
    function updatePassword(setter, value) {
        setter(value);
        setFeedback(null);
    }
    return (_jsxs("section", { "aria-labelledby": "password-change-title", className: "space-y-5", children: [_jsxs("div", { children: [_jsx("p", { className: "text-xs font-semibold uppercase tracking-[0.16em] text-orange-600", children: "Seguridad de la cuenta" }), _jsx("h1", { id: "password-change-title", className: "mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl", children: "Cambio de contrase\u00F1a" }), _jsx("p", { className: "mt-2 text-sm text-slate-500", children: "Actualiza tu contrase\u00F1a de acceso al portal." })] }), _jsxs("div", { className: "overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm", children: [_jsx("div", { className: "bg-[#003b71] px-5 py-4 text-white sm:px-7", children: _jsx("h2", { className: "text-lg font-bold", children: "Cambiar contrase\u00F1a" }) }), _jsxs("div", { className: "grid gap-8 p-5 sm:p-7 lg:grid-cols-2 lg:gap-12", children: [_jsxs("form", { className: "space-y-5", onSubmit: handleSubmit, children: [_jsx(PasswordField, { autoComplete: "current-password", icon: KeyRound, label: "Contrase\u00F1a actual", onChange: (value) => updatePassword(setCurrentPassword, value), value: currentPassword }), _jsx(PasswordField, { autoComplete: "new-password", icon: LockKeyhole, label: "Nueva contrase\u00F1a", onChange: (value) => updatePassword(setNewPassword, value), value: newPassword }), _jsx(PasswordField, { autoComplete: "new-password", icon: ShieldCheck, label: "Confirmar contrase\u00F1a", onChange: (value) => updatePassword(setConfirmPassword, value), value: confirmPassword }), feedback && (_jsx("p", { "aria-live": "polite", className: `rounded-xl px-4 py-3 text-sm ${feedback.kind === 'error' ? 'bg-red-50 text-red-700' : 'bg-blue-50 text-[#003b71]'}`, role: feedback.kind === 'error' ? 'alert' : 'status', children: feedback.text })), _jsx("button", { className: "inline-flex w-full items-center justify-center rounded-xl bg-[#003b71] px-5 py-3 text-sm font-semibold text-white transition hover:bg-orange-500 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-100 sm:w-auto", type: "submit", children: "Cambiar contrase\u00F1a" })] }), _jsxs("aside", { className: "rounded-2xl bg-slate-50 p-5 sm:p-6", children: [_jsx("h3", { className: "font-semibold text-slate-900", children: "Consideraciones para la contrase\u00F1a" }), _jsxs("ol", { className: "mt-4 list-decimal space-y-3 pl-5 text-sm leading-6 text-slate-600", children: [_jsx("li", { children: "Tener entre 8 y 16 caracteres." }), _jsx("li", { children: "Iniciar con una letra." }), _jsx("li", { children: "Tener al menos un n\u00FAmero." }), _jsx("li", { children: "Los s\u00EDmbolos _, $ y # est\u00E1n permitidos." }), _jsx("li", { children: "Usar solamente letras, n\u00FAmeros y los s\u00EDmbolos permitidos." }), _jsx("li", { children: "No incluir otros s\u00EDmbolos ni espacios." })] })] })] })] })] }));
}
