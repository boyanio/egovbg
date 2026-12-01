import type { ChildTable, Layout } from "./pdfLayout";

/**
 * public/declaration-22v-2005-2026.pdf
 * (НАП, Образец 2005 – декларация по чл. 22в, ал. 8 от ЗДДФЛ, 2026 г.).
 */

const ID_CELLS = [363.7, 383.4, 403.1, 423.0, 442.7, 462.4, 482.8, 502.7, 522.8, 542.5, 563.2];
/** Table 3 and its continuation on page 2 are drawn on a slightly different grid. */
const ID_CELLS_TABLE_3 = [362.5, 382.4, 402.6, 422.5, 442.4, 462.4, 482.8, 502.7, 522.8, 542.5, 563.2];

const BIRTH_DATE_CELLS = [26.8, 41.4, 60.1, 79.1, 98.0, 116.8, 135.7, 154.4, 173.4];

/** Част II – Таблица 1, 2 и 3. All start on page 1; Table 3's other parent is on page 2. */
const CHILD_TABLES: readonly ChildTable[] = [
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

export const LAYOUT_22V: Layout = {
  template: "declaration-22v-2005-2026.pdf",
  employer: {
    name: { x: [122.3, 298.3], y: [116.0, 132.8] },
    eik: {
      cells: [122.3, 135.7, 149.2, 162.6, 176.0, 189.5, 202.9, 216.4, 229.8, 243.2, 256.7, 270.1, 283.3, 298.3],
      y: [132.8, 149.9],
    },
  },
  declarant: {
    id: {
      cells: [201.0, 222.6, 244.2, 265.8, 287.6, 309.2, 330.8, 352.7, 374.3, 395.9, 417.5],
      y: [200.0, 220.0],
    },
    idCode: { cells: [490.2, 563.2], y: [200.0, 220.0] },
    names: { cells: [38.8, 201.0, 363.7, 563.2], y: [246.5, 256.9] },
    residentOfBulgaria: [109.9, 267.4],
    residentOfOtherState: [471.8, 267.4],
    otherParentWontUse: [386.4, 287.5],
    noPublicDebts: [249.4, 343.0],
    willFileAnnualReturn: [547.0, 343.0],
  },
  submissionDate: {
    // Slightly wider than the dots, but leaving a gap to the words on either side.
    dayAndMonth: [138.8, 161.4],
    year: [171.4, 181.6],
    y: [334.0, 341.6],
    baseline: 340.3,
    size: 7.9,
  },
  // The signatures are on page 2.
  signingDate: {
    page: 1,
    cells: [62.6, 80.6, 98.6, 116.6, 134.6, 148.1, 161.8, 175.2, 188.6],
    y: [173.8, 190.0],
  },
  childTables: CHILD_TABLES,
};
