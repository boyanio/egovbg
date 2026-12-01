import type { ChildTable, Layout } from "./pdfLayout";

/**
 * public/declaration-22g-2006-2026.pdf
 * (НАП, Образец 2006 – декларация по чл. 22г, ал. 7 от ЗДДФЛ, 2026 г.).
 *
 * Same fields as Образец 2005, but only two child tables, and the whole form
 * including the signatures fits on page 1 (page 2 holds the instructions).
 */

/** The identifier cells run to the table's right edge in every row. */
const ID_CELLS = [368.3, 388.2, 407.9, 427.6, 447.2, 467.2, 487.3, 507.2, 527.4, 547.3, 567.5];
const NAME_CELLS = [26.8, 149.4, 261.0, 368.3];
const BIRTH_DATE_CELLS = [26.8, 43.6, 60.1, 76.9, 94.0, 111.0, 128.0, 145.1, 162.4];

/** Част II – Таблица 1 и 2. All on page 1. */
const CHILD_TABLES: readonly ChildTable[] = [
  {
    basis: [
      [164.6, 370.8],
      [438.2, 370.8],
      [164.6, 379.9],
      [290.9, 379.9],
      [164.6, 389.3],
      [164.9, 398.4],
    ],
    child: { names: NAME_CELLS, id: ID_CELLS, y: [436.3, 446.1] },
    birthDate: { cells: BIRTH_DATE_CELLS, y: [456.1, 466.2] },
    residentOfBulgaria: [233.5, 456.7],
    residentOfOtherState: [537.8, 456.7],
    notInStateCare: [413.5, 476.6],
    otherParent: { page: 0, names: [26.8, 160.2, 261.0, 368.3], id: ID_CELLS, y: [505.0, 516.1] },
  },
  {
    basis: [
      [164.6, 522.7],
      [442.8, 522.7],
      [164.6, 532.1],
      [288.7, 532.1],
      [164.6, 541.2],
      [164.6, 550.3],
    ],
    child: { names: NAME_CELLS, id: ID_CELLS, y: [588.2, 599.0] },
    birthDate: { cells: BIRTH_DATE_CELLS, y: [609.0, 618.9] },
    residentOfBulgaria: [233.5, 609.8],
    residentOfOtherState: [537.8, 609.8],
    notInStateCare: [411.4, 629.5],
    otherParent: {
      page: 0,
      sameAsEarlierTable: [342.5, 652.3],
      names: NAME_CELLS,
      id: ID_CELLS,
      y: [674.7, 687.3],
    },
  },
];

export const LAYOUT_22G: Layout = {
  template: "declaration-22g-2006-2026.pdf",
  employer: {
    name: { x: [122.3, 298.3], y: [118.2, 134.9] },
    eik: {
      cells: [122.3, 135.7, 149.2, 162.6, 176.0, 189.5, 202.9, 216.4, 229.8, 243.2, 256.7, 270.1, 283.3, 298.3],
      y: [135.0, 151.7],
    },
  },
  declarant: {
    id: {
      cells: [205.6, 227.4, 249.0, 270.6, 292.2, 314.0, 335.6, 357.2, 378.8, 400.7, 422.3],
      y: [199.3, 219.3],
    },
    idCode: { cells: [495.0, 567.5], y: [199.3, 219.3] },
    names: { cells: [38.8, 205.6, 368.3, 567.5], y: [248.2, 258.6] },
    residentOfBulgaria: [109.9, 269.3],
    residentOfOtherState: [471.8, 269.3],
    otherParentWontUse: [365.8, 288.7],
    noPublicDebts: [253.9, 342.5],
    willFileAnnualReturn: [551.8, 342.5],
  },
  submissionDate: {
    dayAndMonth: [142.2, 164.8],
    year: [174.9, 185.1],
    y: [333.3, 340.9],
    baseline: 339.6,
    size: 7.9,
  },
  signingDate: {
    page: 0,
    cells: [62.6, 80.6, 98.6, 116.6, 134.6, 148.1, 161.8, 175.2, 188.6],
    y: [793.5, 809.7],
  },
  telkDecision: [482.4, 722.2],
  childTables: CHILD_TABLES,
};
