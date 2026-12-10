import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { drawCenteredText, drawWrappedText } from './pdf-utils';
export const mockInsurancePolicyData = {
    student: {
        name: 'ESTUDIANTE DE PRUEBA',
        controlNumber: 'DEMO-000000',
        career: 'PROGRAMA ACADÉMICO DE DEMOSTRACIÓN',
        address: 'DOMICILIO FICTICIO, CALLE EJEMPLO 123, COLONIA DE PRUEBA, TOLUCA',
        birthDate: '01/01/2000',
        bloodType: 'O+',
        emergencyPhone: '000-000-0000',
        guardianWorkplace: 'EMPRESA DE PRUEBA',
    },
    policy: {
        company: 'ASEGURADORA DE DEMOSTRACIÓN',
        number: 'DEMO-POL-000000',
        validity: 'CICLO DE PRUEBA',
        coverage: 'Cobertura académica de demostración. Sin validez ni cobertura real.',
    },
    hospitals: [
        {
            name: 'HOSPITAL DE PRUEBA METEPEC',
            address: 'Av. Ejemplo 100, Col. Centro',
            city: 'METEPEC',
            level: '180',
        },
        {
            name: 'CLÍNICA ESCOLAR DEMO',
            address: 'Calle de Prueba 25, Col. Centro',
            city: 'TOLUCA',
            level: '90',
        },
    ],
};
export async function createMockInsurancePolicyPdf(logoUrl) {
    const logoResponse = await fetch(logoUrl);
    if (!logoResponse.ok) {
        throw new Error(`No se pudo cargar el logotipo institucional (${logoResponse.status}).`);
    }
    const document = await PDFDocument.create();
    document.setTitle('Póliza de seguro - Demostración');
    document.setSubject('Documento ficticio de demostración');
    const page = document.addPage([595.28, 841.89]);
    const regular = await document.embedFont(StandardFonts.Helvetica);
    const bold = await document.embedFont(StandardFonts.HelveticaBold);
    const logo = await document.embedPng(new Uint8Array(await logoResponse.arrayBuffer()));
    const logoSize = logo.scaleToFit(48, 48);
    const navy = rgb(0, 0.23, 0.44);
    const blue = rgb(0.13, 0.45, 0.71);
    const paleBlue = rgb(0.92, 0.96, 1);
    const paleOrange = rgb(1, 0.96, 0.91);
    const orange = rgb(0.96, 0.42, 0.12);
    const slate = rgb(0.2, 0.25, 0.31);
    const gray = rgb(0.45, 0.49, 0.54);
    const white = rgb(1, 1, 1);
    const pageWidth = page.getWidth();
    page.drawRectangle({ x: 0, y: 817, width: pageWidth, height: 25, color: navy });
    page.drawImage(logo, {
        x: pageWidth - 54 - logoSize.width,
        y: 770 + (48 - logoSize.height) / 2,
        width: logoSize.width,
        height: logoSize.height,
    });
    drawCenteredText(page, 'TECNOLÓGICO NACIONAL DE MÉXICO', bold, 12, 798, navy);
    drawCenteredText(page, 'INSTITUTO TECNOLÓGICO DE TOLUCA', bold, 10, 780, slate);
    drawCenteredText(page, 'PÓLIZA DE SEGURO · FORMATO DE DEMOSTRACIÓN', bold, 8, 763, orange);
    const studentRows = [
        ['Nombre:', mockInsurancePolicyData.student.name],
        ['Número de control:', mockInsurancePolicyData.student.controlNumber],
        ['Carrera:', mockInsurancePolicyData.student.career],
    ];
    studentRows.forEach(([label, value], index) => {
        const y = 735 - index * 18;
        page.drawText(label, { x: 48, y, size: 9, font: bold, color: slate });
        page.drawText(value, {
            x: 48 + bold.widthOfTextAtSize(label, 9) + 4,
            y,
            size: 9,
            font: regular,
            color: slate,
        });
    });
    const boxX = 48;
    const boxY = 438;
    const boxWidth = pageWidth - boxX * 2;
    const boxHeight = 220;
    const columnWidth = boxWidth / 2;
    const dividerX = boxX + columnWidth;
    page.drawRectangle({ x: boxX, y: boxY, width: boxWidth, height: boxHeight, borderColor: navy, borderWidth: 1 });
    page.drawRectangle({ x: boxX, y: 626, width: columnWidth, height: 32, color: paleBlue });
    page.drawRectangle({ x: dividerX, y: 626, width: columnWidth, height: 32, color: paleBlue });
    page.drawLine({ start: { x: dividerX, y: boxY }, end: { x: dividerX, y: boxY + boxHeight }, thickness: 1, color: navy });
    page.drawLine({ start: { x: boxX, y: 626 }, end: { x: boxX + boxWidth, y: 626 }, thickness: 0.7, color: navy });
    drawCenteredText(page, 'Instituto Tecnológico de Toluca', bold, 9, 638, navy);
    const policyHeadingWidth = bold.widthOfTextAtSize('Datos de Póliza de Seguro', 9);
    page.drawText('Datos de Póliza de Seguro', {
        x: dividerX + (columnWidth - policyHeadingWidth) / 2,
        y: 638,
        size: 9,
        font: bold,
        color: navy,
    });
    function drawInlineField(label, value, x, y) {
        page.drawText(label, { x, y, size: 8.5, font: bold, color: slate });
        page.drawText(value, {
            x: x + bold.widthOfTextAtSize(label, 8.5) + 4,
            y,
            size: 8.5,
            font: regular,
            color: slate,
        });
    }
    const leftX = boxX + 12;
    drawInlineField('Nombre:', mockInsurancePolicyData.student.name, leftX, 608);
    page.drawText('Domicilio:', { x: leftX, y: 587, size: 8.5, font: bold, color: slate });
    drawWrappedText(page, mockInsurancePolicyData.student.address, regular, 8, leftX, 575, columnWidth - 24, slate);
    drawInlineField('Fecha de nacimiento:', mockInsurancePolicyData.student.birthDate, leftX, 548);
    drawInlineField('Tipo de sangre:', mockInsurancePolicyData.student.bloodType, leftX, 527);
    drawInlineField('Teléfono de emergencia:', mockInsurancePolicyData.student.emergencyPhone, leftX, 506);
    drawInlineField('Centro de trabajo del tutor:', mockInsurancePolicyData.student.guardianWorkplace, leftX, 485);
    const rightX = dividerX + 12;
    drawInlineField('Compañía:', mockInsurancePolicyData.policy.company, rightX, 608);
    drawInlineField('Número de póliza:', mockInsurancePolicyData.policy.number, rightX, 578);
    drawInlineField('Vigencia:', mockInsurancePolicyData.policy.validity, rightX, 548);
    page.drawText('Cobertura:', { x: rightX, y: 518, size: 8.5, font: bold, color: slate });
    drawWrappedText(page, mockInsurancePolicyData.policy.coverage, regular, 8, rightX, 505, columnWidth - 24, slate);
    page.drawText('Red hospitalaria de demostración en la zona de Toluca', {
        x: 48,
        y: 410,
        size: 11,
        font: bold,
        color: navy,
    });
    const tableX = 48;
    const tableY = 322;
    const columnWidths = [142, 230, 82, 45];
    const headers = ['Hospital', 'Dirección', 'Ciudad', 'Nivel'];
    const headerHeight = 22;
    const rowHeight = 32;
    let columnX = tableX;
    page.drawRectangle({
        x: tableX,
        y: tableY + rowHeight * mockInsurancePolicyData.hospitals.length,
        width: columnWidths.reduce((sum, width) => sum + width, 0),
        height: headerHeight,
        color: blue,
    });
    headers.forEach((header, index) => {
        const width = columnWidths[index];
        const textWidth = bold.widthOfTextAtSize(header, 8);
        page.drawText(header, {
            x: columnX + (width - textWidth) / 2,
            y: tableY + rowHeight * mockInsurancePolicyData.hospitals.length + 7,
            size: 8,
            font: bold,
            color: white,
        });
        columnX += width;
    });
    mockInsurancePolicyData.hospitals.forEach((hospital, rowIndex) => {
        const y = tableY + rowHeight * (mockInsurancePolicyData.hospitals.length - rowIndex - 1);
        page.drawRectangle({
            x: tableX,
            y,
            width: columnWidths.reduce((sum, width) => sum + width, 0),
            height: rowHeight,
            color: rowIndex % 2 === 0 ? white : paleBlue,
        });
        const values = [hospital.name, hospital.address, hospital.city, hospital.level];
        let cellX = tableX;
        values.forEach((value, columnIndex) => {
            const width = columnWidths[columnIndex];
            if (columnIndex === 1) {
                drawWrappedText(page, value, regular, 7.5, cellX + 4, y + 18, width - 8, slate);
            }
            else {
                const textWidth = regular.widthOfTextAtSize(value, 7);
                const fontSize = textWidth > width - 8 ? 6.5 : 7;
                const adjustedWidth = regular.widthOfTextAtSize(value, fontSize);
                page.drawText(value, {
                    x: cellX + (width - adjustedWidth) / 2,
                    y: y + 12,
                    size: fontSize,
                    font: regular,
                    color: slate,
                });
            }
            cellX += width;
        });
    });
    const tableWidth = columnWidths.reduce((sum, width) => sum + width, 0);
    let lineX = tableX;
    page.drawRectangle({
        x: tableX,
        y: tableY,
        width: tableWidth,
        height: headerHeight + rowHeight * mockInsurancePolicyData.hospitals.length,
        borderColor: gray,
        borderWidth: 0.5,
    });
    columnWidths.slice(0, -1).forEach((width) => {
        lineX += width;
        page.drawLine({
            start: { x: lineX, y: tableY },
            end: { x: lineX, y: tableY + headerHeight + rowHeight * mockInsurancePolicyData.hospitals.length },
            thickness: 0.5,
            color: gray,
        });
    });
    page.drawLine({ start: { x: tableX, y: tableY + rowHeight }, end: { x: tableX + tableWidth, y: tableY + rowHeight }, thickness: 0.5, color: gray });
    page.drawLine({ start: { x: tableX, y: tableY + rowHeight * 2 }, end: { x: tableX + tableWidth, y: tableY + rowHeight * 2 }, thickness: 0.5, color: gray });
    page.drawText('Importante', { x: 48, y: 277, size: 10, font: bold, color: navy });
    drawWrappedText(page, 'Este documento es solo una muestra. Los datos, la compañía, la póliza y los hospitales son ficticios; no representa cobertura real y no es válido para atención médica ni reclamaciones. Consulta las condiciones oficiales con tu institución.', regular, 8.5, 48, 260, pageWidth - 96, slate);
    page.drawRectangle({ x: 48, y: 100, width: pageWidth - 96, height: 42, color: paleOrange });
    drawWrappedText(page, 'FORMATO DE DEMOSTRACIÓN · SIN VALIDEZ OFICIAL · NO USAR PARA TRÁMITES', bold, 8, 60, 117, pageWidth - 120, orange);
    drawCenteredText(page, 'Instituto Tecnológico de Toluca · Portal del Estudiante', regular, 7.5, 76, gray);
    return document.save();
}
