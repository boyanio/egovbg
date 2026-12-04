// Browsers show their validation bubble in the language of the browser itself,
// not of the page, so the messages are replaced with Bulgarian ones.

const messages = (field: HTMLInputElement | HTMLSelectElement): string => {
  const { validity } = field;
  if (validity.valueMissing) return field instanceof HTMLSelectElement ? "Моля, изберете стойност." : "Моля, попълнете това поле.";
  if (validity.patternMismatch) return field.title || "Стойността не е във валиден формат.";
  if (validity.tooShort) return "Стойността е твърде кратка.";
  if (validity.tooLong) return "Стойността е твърде дълга.";
  if (validity.typeMismatch) return "Въведете валидна стойност.";
  return "Въведете валидна стойност.";
};

export function localizeValidation() {
  const ours = new WeakSet<Element>();

  // `invalid` does not bubble, but it can be caught in the capture phase.
  document.addEventListener(
    "invalid",
    (event) => {
      const field = event.target as HTMLInputElement | HTMLSelectElement;
      // A message set by a component (e.g. a bad date) is already in Bulgarian.
      if (field.validity.customError && !ours.has(field)) return;
      field.setCustomValidity(messages(field));
      ours.add(field);
    },
    true,
  );

  // Clear our message once the user edits, so the field is validated afresh.
  const reset = (event: Event) => {
    const field = event.target as HTMLInputElement | HTMLSelectElement;
    if (ours.has(field)) {
      field.setCustomValidity("");
      ours.delete(field);
    }
  };
  document.addEventListener("input", reset, true);
  document.addEventListener("change", reset, true);
}
