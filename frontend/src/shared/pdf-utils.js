export function drawCenteredText(page, text, font, size, y, color) {
    const x = (page.getWidth() - font.widthOfTextAtSize(text, size)) / 2;
    page.drawText(text, { x, y, size, font, color });
}
export function drawWrappedText(page, text, font, size, x, y, width, color) {
    const lines = [];
    let line = '';
    for (const word of text.split(/\s+/)) {
        const candidate = line ? `${line} ${word}` : word;
        if (line && font.widthOfTextAtSize(candidate, size) > width) {
            lines.push(line);
            line = word;
        }
        else {
            line = candidate;
        }
    }
    if (line)
        lines.push(line);
    const lineHeight = size + 4;
    lines.forEach((value, index) => {
        page.drawText(value, { x, y: y - index * lineHeight, size, font, color });
    });
    return y - lines.length * lineHeight;
}
