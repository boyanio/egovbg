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
export function tenDigitAttrs(idType: string) {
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

export interface Declarant extends PersonName {
  idType: string;
  idNumber: string;
  residency: string;
  noPublicDebts: boolean;
  otherParentWontUse: boolean;
  willFileAnnualReturn: boolean;
}

export interface Employer {
  eik: string;
  name: string;
}

export interface OtherParent extends PersonName {
  egn: string;
}

export interface Child extends PersonName {
  /** Stable identity for list rendering; not part of the form data. */
  key: number;
  basis: string;
  egn: string;
  residency: string;
  notInStateCare: boolean;
  singleParent: boolean;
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
    egn: "",
    residency: RESIDENCIES[0],
    notInStateCare: false,
    singleParent: false,
    otherParent: { ...emptyName(), egn: "" },
  };
}

const fullName = (person: PersonName) =>
  [person.firstName, person.middleName, person.lastName]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(" ");

const yesNo = (value: boolean) => (value ? "Да" : "Не");

/** Temporary: lists the entered data as text until the fields are mapped onto the real form. */
export function formToText({ declarant, employer, children }: FormData): string {
  const lines = [
    "ДАННИ ЗА ДЕКЛАРАТОРА",
    `${declarant.idType}: ${declarant.idNumber.trim()}`,
    `Име: ${fullName(declarant)}`,
    `Местно лице на: ${declarant.residency}`,
    `Нямам публични задължения, подлежащи на принудително изпълнение: ${yesNo(declarant.noPublicDebts)}`,
    `Другият родител / приемен родител / близък или роднина няма да ползва облекчението за съответната данъчна година: ${yesNo(declarant.otherParentWontUse)}`,
    `Ще подам годишна данъчна декларация по чл. 50 от ЗДДФЛ: ${yesNo(declarant.willFileAnnualReturn)}`,
    "",
    "ДАННИ ЗА РАБОТОДАТЕЛЯ",
    `ЕИК: ${employer.eik.trim()}`,
    `Име: ${employer.name.trim()}`,
  ];

  children.forEach((child, index) => {
    lines.push(
      "",
      `ДАННИ ЗА ДЕТЕ ${index + 1}`,
      `Основание: ${child.basis}`,
      `ЕГН: ${child.egn.trim()}`,
      `Име: ${fullName(child)}`,
      `Местно лице на: ${child.residency}`,
      `Детето не е настанено на пълна държавна издръжка: ${yesNo(child.notInStateCare)}`,
      child.singleParent
        ? "Детето има само един родител"
        : `Друг родител: ${fullName(child.otherParent)}, ЕГН ${child.otherParent.egn.trim()}`,
    );
  });

  return lines.join("\n");
}
