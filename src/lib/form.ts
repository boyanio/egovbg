export const MAX_CHILDREN = 3;

export const ID_TYPES = ["ЕГН", "ЛН", "ЛНЧ", "Служебен номер"] as const;

export const RESIDENCIES = ["България", "Друга държава, членка на ЕС/ЕИП"] as const;

/** The tax year the template declaration (Образец 2005) is issued for. */
export const TAX_YEAR = 2026;

/**
 * "Декларирам, че към 31.12 съм …" – in the order of checkboxes 1–6 of the
 * template, and worded like them.
 */
export const BASES = [
  "Родител, който не е лишен от родителски права (извън последните два случая)",
  "Приемен родител",
  "Настойник или попечител",
  "Член на семейство на роднини или близки",
  "Родител, на когото не е предоставено упражняването на родителските права в случаите на развод",
  "Родител, на когото не е предоставено упражняването на родителските права в случаите, в които не е налице сключен брак между родителите",
] as const;

/** Identifier types that are always exactly 10 digits. */
const TEN_DIGIT_ID_TYPES: ReadonlySet<string> = new Set(["ЕГН", "ЛНЧ"]);

/** Input attributes restricting a field to a 10-digit identifier such as ЕГН. */
function tenDigitAttrs(idType: string) {
  return {
    inputmode: "numeric",
    maxlength: 10,
    pattern: "\\d{10}",
    title: `${idType} трябва да съдържа точно 10 цифри`,
  } as const;
}

/** Input attributes for the identifier field of the given type. */
export function idNumberAttrs(idType: string) {
  return TEN_DIGIT_ID_TYPES.has(idType) ? tenDigitAttrs(idType) : {};
}

export interface PersonName {
  firstName: string;
  middleName: string;
  lastName: string;
}

/** An identifier: ЕГН, ЛН, ЛНЧ or a НАП service number (one of ID_TYPES). */
export interface Identifier {
  idType: string;
  idNumber: string;
}

export interface Declarant extends PersonName, Identifier {
  residency: string;
  noPublicDebts: boolean;
  otherParentWontUse: boolean;
  willFileAnnualReturn: boolean;
}

export interface Employer {
  eik: string;
  name: string;
}

export interface OtherParent extends PersonName, Identifier {}

/**
 * How the "other parent" part of a child's table is filled in:
 * - fill         – the user enters the other parent's data
 * - single       – the child has only one parent, so the part stays empty
 * - sameAsFirst  – children 2 and 3: the other parent is the one entered for child 1
 * - sameAsSecond – child 3: the other parent is the one entered for child 2
 */
export type OtherParentMode = "fill" | "single" | "sameAsFirst" | "sameAsSecond";

export interface Child extends PersonName, Identifier {
  /** Stable identity for list rendering; not part of the form data. */
  key: number;
  basis: string;
  /**
   * ISO date (yyyy-mm-dd) entered by the user. Only used when the identifier is
   * not an ЕГН – see `childBirthDate`.
   */
  birthDate: string;
  residency: string;
  notInStateCare: boolean;
  otherParentMode: OtherParentMode;
  otherParent: OtherParent;
}

export interface FormData {
  declarant: Declarant;
  employer: Employer;
  children: Child[];
  /**
   * ISO date (yyyy-mm-dd) the declaration is signed and handed to the employer:
   * printed in т. 6.1 and next to the signature.
   */
  submissionDate: string;
  /** The declarant confirmed awareness of the liability for declaring false data. */
  confirmed: boolean;
}

const emptyName = (): PersonName => ({ firstName: "", middleName: "", lastName: "" });

export function newDeclarant(): Declarant {
  return {
    ...emptyName(),
    idType: ID_TYPES[0],
    idNumber: "",
    residency: RESIDENCIES[0],
    noPublicDebts: false,
    otherParentWontUse: false,
    willFileAnnualReturn: false,
  };
}

let nextChildKey = 1;

export function newChild(): Child {
  return {
    ...emptyName(),
    key: nextChildKey++,
    basis: BASES[0],
    idType: ID_TYPES[0],
    idNumber: "",
    birthDate: "",
    residency: RESIDENCIES[0],
    notInStateCare: false,
    otherParentMode: "fill",
    otherParent: { ...emptyName(), idType: ID_TYPES[0], idNumber: "" },
  };
}

/** The mode that points to the other parent of child 1, child 2. */
const REUSE_MODES = ["sameAsFirst", "sameAsSecond"] as const;

export interface ReuseOption {
  mode: OtherParentMode;
  /** 1-based number of the child whose other parent would be reused. */
  childNumber: number;
}

/**
 * The earlier children whose other parent the child at `index` can point to
 * instead of repeating the data: those for which the data was actually entered.
 */
export function reuseOptions(children: readonly Child[], index: number): ReuseOption[] {
  return REUSE_MODES.slice(0, index).flatMap((mode, earlier) =>
    children[earlier].otherParentMode === "fill" ? [{ mode, childNumber: earlier + 1 }] : [],
  );
}

/** The child's other-parent choice, falling back to "fill" if it points to a parent that is not there. */
export function otherParentMode(children: readonly Child[], index: number): OtherParentMode {
  const mode = children[index].otherParentMode;
  if (mode === "fill" || mode === "single") return mode;
  return reuseOptions(children, index).some((option) => option.mode === mode) ? mode : "fill";
}

/**
 * The birth date encoded in an ЕГН, as an ISO date (yyyy-mm-dd), or "" when the
 * ЕГН is incomplete or does not hold a real date.
 *
 * The first six digits are YYMMDD; the month is offset by 20 for people born
 * in the 1800s and by 40 for those born from 2000 on.
 */
export function birthDateFromEgn(egn: string): string {
  const match = /^(\d{2})(\d{2})(\d{2})\d{4}$/.exec(egn.trim());
  if (!match) return "";
  const [yy, mm, day] = match.slice(1).map(Number);
  const century = mm > 40 ? 2000 : mm > 20 ? 1800 : 1900;
  const year = century + yy;
  const month = mm % 20;

  const date = new Date(Date.UTC(year, month - 1, day));
  const isRealDate =
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  return isRealDate ? date.toISOString().slice(0, 10) : "";
}

/** The child's birth date (ISO): taken from the ЕГН when there is one, otherwise as entered. */
export function childBirthDate(child: Child): string {
  return child.idType === "ЕГН" ? birthDateFromEgn(child.idNumber) : child.birthDate;
}
