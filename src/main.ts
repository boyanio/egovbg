import { fillPdf } from "./pdf";

const form = document.querySelector<HTMLFormElement>("#form")!;
const idType = document.querySelector<HTMLSelectElement>("#idType")!;
const idNumber = document.querySelector<HTMLInputElement>("#idNumber")!;
const idNumberLabel = document.querySelector<HTMLSpanElement>("#idNumberLabel")!;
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

/** Temporary: lists the entered data as text until the fields are mapped onto the real form. */
function formToText(): string {
  const data = new FormData(form);
  const value = (name: string) => String(data.get(name) ?? "").trim();
  const yesNo = (name: string) => (data.has(name) ? "Да" : "Не");
  const fullName = [value("firstName"), value("middleName"), value("lastName")]
    .filter(Boolean)
    .join(" ");

  return [
    `${value("idType")}: ${value("idNumber")}`,
    `Име: ${fullName}`,
    `Местно лице на: ${value("residency")}`,
    `Нямам публични задължения, подлежащи на принудително изпълнение: ${yesNo("noPublicDebts")}`,
    `Другият родител / приемен родител / близък или роднина няма да ползва облекчението за съответната данъчна година: ${yesNo("otherParentWontUse")}`,
    `Ще подам годишна данъчна декларация по чл. 50 от ЗДДФЛ: ${yesNo("willFileAnnualReturn")}`,
  ].join("\n");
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
