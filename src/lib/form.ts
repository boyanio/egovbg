export const MAX_CHILDREN = 3;

export const ID_TYPES = ["ЕГН", "ЛН", "ЛНЧ", "Служебен номер"] as const;

export const RESIDENCIES = ["България", "Друга държава, членка на ЕС/ЕИП"] as const;

export const BASES = [
  "Родител, който не е лишен от родителски права",
  "Приемен родител",
  "Настойник или попечител",
  "Член на семейството - роднина или близко лице",
  "Родител, който не е получил упражняването на родителските права при развод",
  "Родител, който не е получил упражняването на родителските права, когато между родителите няма сключен брак",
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
 * - fill        – the user enters the other parent's data
 * - single      – the child has only one parent, so the part stays empty
 * - sameAsFirst – children 2 and 3 only: the other parent is the one entered for child 1
 */
export type OtherParentMode = "fill" | "single" | "sameAsFirst";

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

/** Whether the child at `index` can point to child 1's other parent instead of repeating it. */
export function canReuseFirstOtherParent(children: readonly Child[], index: number): boolean {
  return index > 0 && children[0].otherParentMode !== "single";
}

/** The child's other-parent choice, ignoring "sameAsFirst" where it is not available. */
export function otherParentMode(children: readonly Child[], index: number): OtherParentMode {
  const mode = children[index].otherParentMode;
  return mode === "sameAsFirst" && !canReuseFirstOtherParent(children, index) ? "fill" : mode;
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
