/**
 * Where each form value is printed on public/template-2005-2026.pdf
 * (НАП, Образец 2005 – декларация по чл. 22в, ал. 8 от ЗДДФЛ, 2026 г.).
 *
 * All coordinates are in PDF points measured from the TOP-LEFT corner of the
 * page, as read from the template's own table lines and checkbox outlines.
 * They must be re-measured whenever the template file is replaced.
 */

/** Top-left corner of a checkbox outline. */
export type Point = readonly [x: number, y: number];

/** Top and bottom edge of a row. */
export type Band = readonly [top: number, bottom: number];

/** A row of cells: the x position of every cell border, left to right. */
export type Columns = readonly number[];

/** Side length of the template's checkboxes. */
export const CHECKBOX_SIZE = 7;

/** "Попълва се само ако декларацията се представя пред работодателя" (page 1, top left). */
export const EMPLOYER = {
  /** Наименование на работодателя */
  name: { x: [122.3, 298.3], y: [116.0, 132.8] },
  /** ЕИК/Служебен № от регистъра на НАП – 13 one-digit cells */
  eik: {
    cells: [
      122.3, 135.7, 149.2, 162.6, 176.0, 189.5, 202.9, 216.4, 229.8, 243.2, 256.7, 270.1, 283.3,
      298.3,
    ],
    y: [132.8, 149.9],
  },
} as const;

/** Част I – Данни за декларатора (page 1). */
export const DECLARANT = {
  /** т. 1 – 10 one-digit cells */
  id: {
    cells: [201.0, 222.6, 244.2, 265.8, 287.6, 309.2, 330.8, 352.7, 374.3, 395.9, 417.5],
    y: [200.0, 220.0],
  },
  /** т. 2 – the single cell after the "Код по т. 1" label */
  idCode: { cells: [490.2, 563.2], y: [200.0, 220.0] },
  /** т. 3.1–3.3 – the free line under the cell labels */
  names: { cells: [38.8, 201.0, 363.7, 563.2], y: [246.5, 256.9] },
  /** т. 4.1 / 4.2 */
  residentOfBulgaria: [109.9, 267.4],
  residentOfOtherState: [471.8, 267.4],
  /** т. 5 – the other parent will not use the relief */
  otherParentWontUse: [386.4, 287.5],
  /** т. 6.1 / 6.2 */
  noPublicDebts: [249.4, 343.0],
  willFileAnnualReturn: [547.0, 343.0],
} as const satisfies Record<string, Point | { cells: Columns; y: Band }>;

/**
 * т. 6.1 – "Към …….. 20…. г.": the dotted placeholders for day and month, and
 * for the last two digits of the year. The dots are covered before writing.
 */
export const SUBMISSION_DATE = {
  // Includes the blank space on either side of the dots, so the date fits at full size.
  dayAndMonth: [137.2, 162.2],
  year: [171.4, 181.6],
  /** Vertical extent of the dots to cover. */
  y: [334.0, 341.6],
  /** Baseline of the surrounding printed sentence. */
  baseline: 340.3,
  /** Font size of the surrounding printed sentence. */
  size: 7.9,
} as const;

/**
 * "Дата" next to the signatures on page 2 – eight one-digit cells under the
 * "ден", "месец" and "година" headings: ддммгггг.
 */
export const SIGNING_DATE = {
  page: 1,
  cells: [62.6, 80.6, 98.6, 116.6, 134.6, 148.1, 161.8, 175.2, 188.6],
  y: [173.8, 190.0],
} as const;

/** The code printed in т. 2 for each identifier type in т. 1. */
export const ID_TYPE_CODES: Readonly<Record<string, string>> = {
  ЕГН: "1",
  ЛН: "2",
  ЛНЧ: "3",
  "Служебен номер": "4",
};

interface PersonCells {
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

const ID_CELLS = [363.7, 383.4, 403.1, 423.0, 442.7, 462.4, 482.8, 502.7, 522.8, 542.5, 563.2];
/** Table 3 and its continuation on page 2 are drawn on a slightly different grid. */
const ID_CELLS_TABLE_3 = [
  362.5, 382.4, 402.6, 422.5, 442.4, 462.4, 482.8, 502.7, 522.8, 542.5, 563.2,
];

const BIRTH_DATE_CELLS = [26.8, 41.4, 60.1, 79.1, 98.0, 116.8, 135.7, 154.4, 173.4];

/** Част II – Таблица 1, 2 и 3: one table per child. All start on page 1. */
export const CHILD_TABLES: readonly ChildTable[] = [
  {
    basis: [
      [188.4, 370.1],
      [464.2, 370.1],
      [188.4, 379.4],
      [314.6, 379.4],
      [189.4, 388.6],
      [221.8, 397.7],
    ],
    child: { names: [26.8, 172.9, 256.2, 363.7], id: ID_CELLS, y: [435.5, 445.6] },
    birthDate: { cells: BIRTH_DATE_CELLS, y: [455.6, 465.5] },
    residentOfBulgaria: [383.0, 446.9],
    residentOfOtherState: [470.2, 456.0],
    notInStateCare: [411.4, 476.2],
    otherParent: { page: 0, names: [26.8, 173.4, 256.2, 363.7], id: ID_CELLS, y: [504.6, 515.6] },
  },
  {
    basis: [
      [188.4, 523.7],
      [457.7, 523.7],
      [188.4, 533.0],
      [312.5, 533.0],
      [189.4, 542.2],
      [225.4, 551.3],
    ],
    child: { names: [26.8, 172.9, 256.2, 363.7], id: ID_CELLS, y: [589.1, 599.9] },
    birthDate: { cells: BIRTH_DATE_CELLS, y: [609.7, 619.8] },
    residentOfBulgaria: [383.0, 601.7],
    residentOfOtherState: [470.2, 610.8],
    notInStateCare: [411.4, 630.2],
    otherParent: {
      page: 0,
      sameAsEarlierTable: [342.5, 655.2],
      names: [26.8, 172.9, 256.2, 363.7],
      id: ID_CELLS,
      y: [677.6, 689.9],
    },
  },
  {
    basis: [
      [188.4, 698.4],
      [459.8, 698.4],
      [188.4, 707.8],
      [312.5, 707.8],
      [189.4, 716.9],
      [225.4, 726.0],
    ],
    child: { names: [26.8, 172.9, 257.9, 362.5], id: ID_CELLS_TABLE_3, y: [763.8, 775.6] },
    birthDate: { cells: BIRTH_DATE_CELLS, y: [785.6, 795.5] },
    residentOfBulgaria: [380.6, 777.4],
    residentOfOtherState: [470.2, 786.5],
    notInStateCare: [413.5, 806.2],
    otherParent: {
      page: 1,
      sameAsEarlierTable: [360.5, 36.7],
      names: [26.8, 135.2, 248.8, 362.5],
      id: ID_CELLS_TABLE_3,
      y: [59.2, 73.6],
    },
  },
];
