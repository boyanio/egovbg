import { fillPdf } from "./pdf";

const MAX_CHILDREN = 3;

const form = document.querySelector<HTMLFormElement>("#form")!;
const idType = document.querySelector<HTMLSelectElement>("#idType")!;
const idNumber = document.querySelector<HTMLInputElement>("#idNumber")!;
const idNumberLabel = document.querySelector<HTMLSpanElement>("#idNumberLabel")!;
const children = document.querySelector<HTMLDivElement>("#children")!;
const childTemplate = document.querySelector<HTMLTemplateElement>("#childTemplate")!;
const addChildButton = document.querySelector<HTMLButtonElement>("#addChild")!;
const button = document.querySelector<HTMLButtonElement>("#submit")!;
const status = document.querySelector<HTMLParagraphElement>("#status")!;

/** Identifier types that are always exactly 10 digits. */
const TEN_DIGIT_ID_TYPES = new Set(["ЕГН", "ЛНЧ"]);

/** Keeps the identifier input's label and validation in sync with the selected type. */
function syncIdNumberField(): void {
  idNumberLabel.textContent = idType.value;
  if (TEN_DIGIT_ID_TYPES.has(idType.value)) {
    idNumber.pattern = "\\d{10}";
    idNumber.inputMode = "numeric";
    idNumber.maxLength = 10;
    idNumber.title = `${idType.value} трябва да съдържа точно 10 цифри`;
  } else {
    idNumber.removeAttribute("pattern");
    idNumber.removeAttribute("inputmode");
    idNumber.removeAttribute("maxlength");
    idNumber.removeAttribute("title");
  }
}

idType.addEventListener("change", syncIdNumberField);
syncIdNumberField();

// --- Children sections -------------------------------------------------------

let nextChildUid = 1;

/** Renumbers the section titles and hides the "add" button once the limit is reached. */
function syncChildren(): void {
  children.querySelectorAll<HTMLElement>(".child").forEach((section, index) => {
    section.querySelector(".child-no")!.textContent = String(index + 1);
  });
  addChildButton.hidden = children.childElementCount >= MAX_CHILDREN;
}

function addChild(): HTMLElement {
  const section = (childTemplate.content.cloneNode(true) as DocumentFragment)
    .firstElementChild as HTMLElement;

  // The template's ids repeat in every clone, so make them unique per section.
  const uid = nextChildUid++;
  section.querySelectorAll<HTMLElement>("[id]").forEach((el) => (el.id += `-${uid}`));
  section.querySelectorAll<HTMLLabelElement>("label[for]").forEach((label) => {
    label.htmlFor += `-${uid}`;
  });

  // "Only one parent" hides the other parent's fields; disabling the fieldset
  // also exempts them from validation.
  const singleParent = section.querySelector<HTMLInputElement>('[name="singleParent"]')!;
  const otherParent = section.querySelector<HTMLFieldSetElement>(".other-parent")!;
  singleParent.addEventListener("change", () => {
    otherParent.hidden = otherParent.disabled = singleParent.checked;
  });

  section.querySelector(".btn-remove")!.addEventListener("click", () => {
    section.remove();
    syncChildren();
    addChildButton.focus();
  });

  children.append(section);
  syncChildren();
  return section;
}

addChildButton.addEventListener("click", () => {
  const section = addChild();
  section.scrollIntoView({ behavior: "smooth", block: "start" });
  section.querySelector<HTMLElement>("select, input")?.focus({ preventScroll: true });
});

addChild();

// --- PDF ---------------------------------------------------------------------

type Field = HTMLInputElement | HTMLSelectElement;

/** Returns readers for the named fields inside `root`. */
function readers(root: ParentNode) {
  const field = (name: string) => root.querySelector<Field>(`[name="${name}"]`)!;
  return {
    value: (name: string) => field(name).value.trim(),
    checked: (name: string) => (field(name) as HTMLInputElement).checked,
    yesNo: (name: string) => ((field(name) as HTMLInputElement).checked ? "Да" : "Не"),
    fullName: (prefix: string) =>
      ["FirstName", "MiddleName", "LastName"]
        .map((part) => field(prefix + part).value.trim())
        .filter(Boolean)
        .join(" "),
  };
}

/** Temporary: lists the entered data as text until the fields are mapped onto the real form. */
function formToText(): string {
  const declarant = readers(form);
  const declarantName = [
    declarant.value("firstName"),
    declarant.value("middleName"),
    declarant.value("lastName"),
  ]
    .filter(Boolean)
    .join(" ");

  const lines = [
    "ДАННИ ЗА ДЕКЛАРАТОРА",
    `${declarant.value("idType")}: ${declarant.value("idNumber")}`,
    `Име: ${declarantName}`,
    `Местно лице на: ${declarant.value("residency")}`,
    `Нямам публични задължения, подлежащи на принудително изпълнение: ${declarant.yesNo("noPublicDebts")}`,
    `Другият родител / приемен родител / близък или роднина няма да ползва облекчението за съответната данъчна година: ${declarant.yesNo("otherParentWontUse")}`,
    `Ще подам годишна данъчна декларация по чл. 50 от ЗДДФЛ: ${declarant.yesNo("willFileAnnualReturn")}`,
  ];

  children.querySelectorAll<HTMLElement>(".child").forEach((section, index) => {
    const child = readers(section);
    lines.push(
      "",
      `ДАННИ ЗА ДЕТЕ ${index + 1}`,
      `Основание: ${child.value("basis")}`,
      `ЕГН: ${child.value("egn")}`,
      `Име: ${child.fullName("child")}`,
      `Местно лице на: ${child.value("childResidency")}`,
      `Детето не е настанено на пълна държавна издръжка: ${child.yesNo("notInStateCare")}`,
      child.checked("singleParent")
        ? "Детето има само един родител"
        : `Друг родител: ${child.fullName("other")}, ЕГН ${child.value("otherEgn")}`,
    );
  });

  return lines.join("\n");
}

function saveFile(bytes: Uint8Array, fileName: string): void {
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/pdf" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  status.textContent = "";
  button.disabled = true;
  try {
    saveFile(await fillPdf(formToText()), "filled.pdf");
  } catch (error) {
    console.error(error);
    status.textContent = "Възникна грешка при създаването на PDF файла. Моля, опитайте отново.";
  } finally {
    button.disabled = false;
  }
});
