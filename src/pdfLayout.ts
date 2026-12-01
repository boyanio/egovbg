/**
 * Where each form value is printed on a НАП template.
 *
 * All coordinates are in PDF points measured from the TOP-LEFT corner of the
 * page, as read from the template's own table lines and checkbox outlines.
 * They must be re-measured whenever a template file is replaced.
 *
 * The values themselves live next to this file, one module per declaration:
 * layout22v.ts (чл. 22в, Образец 2005) and layout22g.ts (чл. 22г, Образец 2006).
 */

/** Top-left corner of a checkbox outline. */
export type Point = readonly [x: number, y: number];

/** Top and bottom edge of a row. */
export type Band = readonly [top: number, bottom: number];

/** A row of cells: the x position of every cell border, left to right. */
export type Columns = readonly number[];

/** Side length of the template's checkboxes. */
export const CHECKBOX_SIZE = 7;

/** The code printed in т. 2 for each identifier type in т. 1. */
export const ID_TYPE_CODES: Readonly<Record<string, string>> = {
  ЕГН: "1",
  ЛН: "2",
  ЛНЧ: "3",
  "Служебен номер": "4",
};

export interface PersonCells {
  /** Borders of the "Собствено име", "Презиме" and "Фамилно име" cells. */
  names: Columns;
  /** The 10 one-digit identifier cells. */
  id: Columns;
  /** The line the names and the identifier are written on. */
  y: Band;
}

export interface ChildTable {
  /** Checkboxes 1–6 of "Декларирам, че към 31.12.2026 г. съм", in the order of BASES. */
  basis: readonly Point[];
  /** т. 6.1–6.4 */
  child: PersonCells;
  /** т. 6.5 – eight one-digit cells: ддммгггг */
  birthDate: { cells: Columns; y: Band };
  /** т. 6.6 / 6.7 */
  residentOfBulgaria: Point;
  residentOfOtherState: Point;
  /** т. 6.8 */
  notInStateCare: Point;
  /** т. 7 – may be on a different page than the rest of the table. */
  otherParent: PersonCells & {
    page: number;
    /** "Отбележете, ако сте посочили данните за другия родител в т. 7 на Таблица …" */
    sameAsEarlierTable?: Point;
  };
}

/** Everything needed to print a declaration on its template. */
export interface Layout {
  /** File name of the template PDF in public/. */
  template: string;
  /** "Попълва се само ако декларацията се представя пред работодателя" (page 1, top left). */
  employer: {
    /** Наименование на работодателя */
    name: { x: Columns; y: Band };
    /** ЕИК/Служебен № от регистъра на НАП – 13 one-digit cells */
    eik: { cells: Columns; y: Band };
  };
  /** Част I – Данни за декларатора (page 1). */
  declarant: {
    /** т. 1 – 10 one-digit cells */
    id: { cells: Columns; y: Band };
    /** т. 2 – the single cell after the "Код по т. 1" label */
    idCode: { cells: Columns; y: Band };
    /** т. 3.1–3.3 – the free line under the cell labels */
    names: { cells: Columns; y: Band };
    /** т. 4.1 / 4.2 */
    residentOfBulgaria: Point;
    residentOfOtherState: Point;
    /** т. 5 – the other parent will not use the relief */
    otherParentWontUse: Point;
    /** т. 6.1 / 6.2 */
    noPublicDebts: Point;
    willFileAnnualReturn: Point;
  };
  /**
   * т. 6.1 – "Към …….. 20…. г.": the dotted placeholders for day and month, and
   * for the last two digits of the year. The dots are covered before writing.
   */
  submissionDate: {
    dayAndMonth: Band;
    year: Band;
    /** Vertical extent of the dots to cover. */
    y: Band;
    /** Baseline of the surrounding printed sentence. */
    baseline: number;
    /** Font size of the surrounding printed sentence. */
    size: number;
  };
  /** "Дата" next to the signatures – eight one-digit cells under "ден", "месец" and "година": ддммгггг. */
  signingDate: { page: number; cells: Columns; y: Band };
  /** Част III – the checkbox of "Копие на валидно решение на ТЕЛК/НЕЛК" (чл. 22г only). */
  telkDecision?: Point;
  /** Част II – one table per child, in the order they are filled in. */
  childTables: readonly ChildTable[];
}
