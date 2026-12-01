import { PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
// A Unicode font is embedded so non-Latin text (e.g. Cyrillic) can be printed;
// the built-in PDF fonts only cover Latin-1.
import fontUrl from "dejavu-fonts-ttf/ttf/DejaVuSans.ttf?url";
import { BASES, RESIDENCIES, childBirthDate, otherParentMode, type FormData, type PersonName } from "./lib/form";
import {
  CHECKBOX_SIZE,
  CHILD_TABLES,
  DECLARANT,
  EMPLOYER,
  ID_TYPE_CODES,
  SIGNING_DATE,
  SUBMISSION_DATE,
  type Band,
  type Columns,
  type Point,
} from "./pdfLayout";

/** The static PDF, served from public/. */
const TEMPLATE_URL = `${import.meta.env.BASE_URL}template-2005-2026.pdf`;

const INK = rgb(0, 0, 0);
const twoDigits = (value: number) => String(value).padStart(2, "0");
/** Height of a capital letter or digit relative to the font size (DejaVu Sans). */
const CAP_HEIGHT = 0.73;
/** Space kept between text and the cell border. */
const CELL_PADDING = 2.5;
const MIN_FONT_SIZE = 4;

async function fetchBytes(url: string): Promise<ArrayBuffer> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
  }
  return response.arrayBuffer();
}

/**
 * Draws on one page using the layout's coordinate system: points measured from
 * the top-left corner (PDF itself measures from the bottom-left).
 */
class Pen {
  constructor(
    private page: PDFPage,
    private font: PDFFont,
  ) {}

  private draw(value: string, x: number, [top, bottom]: Band, size: number): void {
    // Centre the capital letters vertically in the band.
    const baseline = this.page.getHeight() - bottom + (bottom - top - size * CAP_HEIGHT) / 2;
    this.page.drawText(value, { x, y: baseline, size, font: this.font, color: INK });
  }

  private width(value: string, size: number): number {
    return this.font.widthOfTextAtSize(value, size);
  }

  /** Marks the checkbox whose outline starts at `point` with a cross. */
  tick([x, top]: Point): void {
    const inset = 1.3;
    const left = x + inset;
    const right = x + CHECKBOX_SIZE - inset;
    const high = this.page.getHeight() - top - inset;
    const low = this.page.getHeight() - top - CHECKBOX_SIZE + inset;
    const stroke = { thickness: 1.1, color: INK };
    this.page.drawLine({ start: { x: left, y: high }, end: { x: right, y: low }, ...stroke });
    this.page.drawLine({ start: { x: left, y: low }, end: { x: right, y: high }, ...stroke });
  }

  /**
   * Replaces a printed placeholder (such as a row of dots) inside a sentence:
   * covers it with white and writes `value` centred in its place, on the
   * sentence's own baseline.
   */
  overwrite(
    value: string,
    [left, right]: readonly number[],
    [top, bottom]: Band,
    baseline: number,
    maxSize: number,
  ): void {
    const height = this.page.getHeight();
    this.page.drawRectangle({
      x: left,
      y: height - bottom,
      width: right - left,
      height: bottom - top,
      color: rgb(1, 1, 1),
    });
    let size = maxSize;
    while (size > MIN_FONT_SIZE && this.width(value, size) > right - left) size -= 0.1;
    this.page.drawText(value, {
      x: (left + right - this.width(value, size)) / 2,
      y: height - baseline,
      size,
      font: this.font,
      color: INK,
    });
  }

  /** Writes left-aligned text in a cell, shrinking the font until it fits on one line. */
  text(value: string, [left, right]: readonly number[], band: Band, maxSize: number): void {
    value = value.trim();
    if (!value) return;
    const available = right - left - 2 * CELL_PADDING;
    let size = maxSize;
    while (size > MIN_FONT_SIZE && this.width(value, size) > available) size -= 0.25;
    this.draw(value, left + CELL_PADDING, band, size);
  }

  /** Like `text`, but wraps onto as many lines as fit the cell before shrinking the font. */
  paragraph(
    value: string,
    [left, right]: readonly number[],
    [top, bottom]: Band,
    maxSize: number,
  ): void {
    value = value.trim();
    if (!value) return;
    const available = right - left - 2 * CELL_PADDING;
    const height = bottom - top;

    for (let size = maxSize; ; size -= 0.25) {
      const lineHeight = size * 1.12;
      const lines = this.wrap(value, size, available);
      const fits =
        lines.length * lineHeight <= height &&
        lines.every((line) => this.width(line, size) <= available);
      if (!fits && size > MIN_FONT_SIZE) continue;

      const blockTop = top + (height - lines.length * lineHeight) / 2;
      lines.forEach((line, index) => {
        const lineTop = blockTop + index * lineHeight;
        this.draw(line, left + CELL_PADDING, [lineTop, lineTop + lineHeight], size);
      });
      return;
    }
  }

  private wrap(value: string, size: number, available: number): string[] {
    const lines: string[] = [];
    for (const word of value.split(/\s+/)) {
      const candidate = lines.length ? `${lines.at(-1)} ${word}` : word;
      if (lines.length && this.width(candidate, size) <= available) {
        lines[lines.length - 1] = candidate;
      } else {
        lines.push(word);
      }
    }
    return lines;
  }

  /** Writes one character per cell, each centred in its cell. */
  characters(value: string, cells: Columns, band: Band, size: number): void {
    value = value.trim();
    const cellCount = cells.length - 1;
    if (value.length > cellCount) {
      // More characters than cells: write it as plain text across the whole row instead.
      this.text(value, [cells[0], cells[cellCount]], band, size);
      return;
    }
    [...value].forEach((character, index) => {
      const centre = (cells[index] + cells[index + 1]) / 2;
      this.draw(character, centre - this.width(character, size) / 2, band, size);
    });
  }

  /** Writes the three parts of a name into three adjacent cells. */
  names(person: PersonName, cells: Columns, band: Band, size: number): void {
    [person.firstName, person.middleName, person.lastName].forEach((part, index) => {
      this.text(part, [cells[index], cells[index + 1]], band, size);
    });
  }
}

/**
 * Downloads the template declaration, fills it in with `data` and returns the new PDF.
 * `today` is printed as the date of signing and of handing the declaration to the employer.
 */
export async function fillPdf(data: FormData, today = new Date()): Promise<Uint8Array> {
  const [templateBytes, fontBytes] = await Promise.all([
    fetchBytes(TEMPLATE_URL),
    fetchBytes(fontUrl),
  ]);

  const pdf = await PDFDocument.load(templateBytes);
  pdf.registerFontkit(fontkit);
  const font = await pdf.embedFont(fontBytes, { subset: true });
  const pens = pdf.getPages().map((page) => new Pen(page, font));
  const [page1] = pens;

  const { declarant, employer, children } = data;

  // Employer
  page1.paragraph(employer.name, EMPLOYER.name.x, EMPLOYER.name.y, 7);
  page1.characters(employer.eik, EMPLOYER.eik.cells, EMPLOYER.eik.y, 9);

  // Part I – declarant
  page1.characters(declarant.idNumber, DECLARANT.id.cells, DECLARANT.id.y, 11);
  page1.characters(
    ID_TYPE_CODES[declarant.idType] ?? "",
    DECLARANT.idCode.cells,
    DECLARANT.idCode.y,
    11,
  );
  page1.names(declarant, DECLARANT.names.cells, DECLARANT.names.y, 9);
  page1.tick(
    declarant.residency === RESIDENCIES[0]
      ? DECLARANT.residentOfBulgaria
      : DECLARANT.residentOfOtherState,
  );
  if (declarant.otherParentWontUse) page1.tick(DECLARANT.otherParentWontUse);
  if (declarant.noPublicDebts) {
    page1.tick(DECLARANT.noPublicDebts);
    // "Към …….. 20…. г." – the date the declaration is handed to the employer.
    const { dayAndMonth, year, y, baseline, size } = SUBMISSION_DATE;
    page1.overwrite(
      `${twoDigits(today.getDate())}.${twoDigits(today.getMonth() + 1)}.`,
      dayAndMonth,
      y,
      baseline,
      size,
    );
    page1.overwrite(twoDigits(today.getFullYear() % 100), year, y, baseline, size);
  }
  if (declarant.willFileAnnualReturn) page1.tick(DECLARANT.willFileAnnualReturn);

  // Part II – one table per child
  children.slice(0, CHILD_TABLES.length).forEach((child, index) => {
    const table = CHILD_TABLES[index];

    const basis = table.basis[BASES.indexOf(child.basis as (typeof BASES)[number])];
    if (basis) page1.tick(basis);

    page1.names(child, table.child.names, table.child.y, 8);
    page1.characters(child.idNumber, table.child.id, table.child.y, 8);
    // т. 6.5 is optional when 6.4 holds an ЕГН, but the date is known either way.
    const [year, month, day] = childBirthDate(child).split("-");
    if (day) page1.characters(day + month + year, table.birthDate.cells, table.birthDate.y, 8);
    page1.tick(
      child.residency === RESIDENCIES[0] ? table.residentOfBulgaria : table.residentOfOtherState,
    );
    if (child.notInStateCare) page1.tick(table.notInStateCare);

    // т. 7 stays empty when the child has only one parent.
    const mode = otherParentMode(children, index);
    if (mode === "single") return;
    const pen = pens[table.otherParent.page];
    if (mode === "sameAsFirst" && table.otherParent.sameAsEarlierTable) {
      // The form asks to tick this box instead of repeating the person from Таблица 1.
      pen.tick(table.otherParent.sameAsEarlierTable);
    } else {
      pen.names(child.otherParent, table.otherParent.names, table.otherParent.y, 8);
      pen.characters(child.otherParent.idNumber, table.otherParent.id, table.otherParent.y, 8);
    }
  });

  // Date next to the signature
  pens[SIGNING_DATE.page].characters(
    twoDigits(today.getDate()) + twoDigits(today.getMonth() + 1) + today.getFullYear(),
    SIGNING_DATE.cells,
    SIGNING_DATE.y,
    9,
  );

  return pdf.save();
}
