import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { drawCenteredText, drawWrappedText } from './pdf-utils';
export const mockImssInsuranceData = {
    studentName: 'ESTUDIANTE DE PRUEBA',
    socialSecurityNumber: 'DEMO-NSS-0000',
    familyMedicalUnit: '000',
    employerRegistration: 'DEMO-000000',
};
export async function createMockImssSlipPdf() {
    const document = await PDFDocument.create();
    document.setTitle('Talón de Seguro Facultativo - Demostración');
    document.setSubject('Documento ficticio de demostración');
    const page = document.addPage([595.28, 841.89]);
    const regular = await document.embedFont(StandardFonts.Helvetica);
    const bold = await document.embedFont(StandardFonts.HelveticaBold);
    const navy = rgb(0, 0.23, 0.44);
    const blue = rgb(0.2, 0.49, 0.73);
    const paleBlue = rgb(0.94, 0.97, 1);
    const orange = rgb(0.96, 0.42, 0.12);
    const slate = rgb(0.25, 0.31, 0.38);
    const pageWidth = page.getWidth();
    page.drawRectangle({ x: 0, y: 817, width: pageWidth, height: 25, color: navy });
    page.drawRectangle({ x: 48, y: 758, width: 48, height: 48, color: navy });
    page.drawText('ITT', { x: 57, y: 776, size: 15, font: bold, color: rgb(1, 1, 1) });
    page.drawRectangle({ x: 501, y: 758, width: 8, height: 36, color: orange });
    page.drawRectangle({ x: 487, y: 772, width: 36, height: 8, color: orange });
    drawCenteredText(page, 'INSTITUTO TECNOLÓGICO DE TOLUCA', bold, 12, 791, navy);
    drawCenteredText(page, 'ALTA DE ESTUDIANTES', bold, 11, 773, slate);
    drawCenteredText(page, 'SEGURO FACULTATIVO IMSS', bold, 11, 756, slate);
    page.drawLine({ start: { x: 48, y: 738 }, end: { x: pageWidth - 48, y: 738 }, thickness: 1.2, color: blue });
    drawCenteredText(page, 'FORMATO DE DEMOSTRACIÓN · DATOS FICTICIOS', bold, 9, 718, orange);
    const cardX = 48;
    const cardY = 548;
    const cardWidth = pageWidth - cardX * 2;
    page.drawRectangle({
        x: cardX,
        y: cardY,
        width: cardWidth,
        height: 148,
        borderColor: blue,
        borderWidth: 1,
    });
    page.drawRectangle({ x: cardX, y: 660, width: cardWidth, height: 36, color: blue });
    page.drawText('Datos del Seguro Facultativo', { x: cardX + 16, y: 672, size: 13, font: bold, color: rgb(1, 1, 1) });
    const details = [
        ['Nombre:', mockImssInsuranceData.studentName],
        ['No. de Seguridad Social:', mockImssInsuranceData.socialSecurityNumber],
        ['Unidad Médica Familiar:', mockImssInsuranceData.familyMedicalUnit],
        ['Registro Patronal:', mockImssInsuranceData.employerRegistration],
    ];
    details.forEach(([label, value], index) => {
        const y = 635 - index * 24;
        page.drawText(label, { x: cardX + 18, y, size: 10, font: bold, color: slate });
        page.drawText(value, {
            x: cardX + 18 + bold.widthOfTextAtSize(label, 10) + 5,
            y,
            size: 10,
            font: regular,
            color: slate,
        });
    });
    page.drawText('Guía general para solicitar la afiliación', { x: 48, y: 515, size: 14, font: bold, color: navy });
    let y = 489;
    const instructions = [
        '1. Consulta la guía oficial de afiliación en gob.mx/afiliatealimss.',
        '2. Sigue sus indicaciones para obtener e imprimir tu constancia con el Número de Seguridad Social.',
        '3. Presenta la constancia en el servicio médico correspondiente para solicitar la vigencia.',
        'Si aún no cuentas con NSS, consulta con el IMSS los requisitos vigentes. Como referencia, podrían solicitarte:',
    ];
    for (const instruction of instructions) {
        y = drawWrappedText(page, instruction, regular, 10, 52, y, pageWidth - 104, slate) - 7;
    }
    const documents = [
        'Acta de nacimiento y copia.',
        'CURP (Clave Única de Registro de Población).',
        'Identificación oficial vigente o credencial escolar.',
        'Comprobante de domicilio reciente.',
        'Fotografía actual tamaño infantil.',
    ];
    documents.forEach((item, index) => {
        y = drawWrappedText(page, `${index + 1}. ${item}`, regular, 9.5, 68, y, pageWidth - 120, slate) - 5;
    });
    page.drawRectangle({ x: 48, y: 100, width: pageWidth - 96, height: 66, color: paleBlue });
    drawWrappedText(page, 'Este talón es solo una muestra. Todos los datos son ficticios y no sirven para trámites, atención médica ni afiliación.', bold, 9, 62, 139, pageWidth - 124, navy);
    drawCenteredText(page, 'El seguro facultativo puede no aplicar durante una baja temporal o definitiva.', regular, 8, 76, slate);
    return document.save();
}
