<script lang="ts">
  type Props = {
    label: string;
    /** ISO date (yyyy-mm-dd), or "" when empty or not a complete, real date. */
    value: string;
    required?: boolean;
    readonly?: boolean;
    /** Latest allowed ISO date. */
    max?: string;
  };

  let { label, value = $bindable(), required = false, readonly = false, max }: Props = $props();
  const id = $props.id();

  // Browsers show a native date input in the format of their own locale, so the
  // date is typed and shown as plain text in the Bulgarian format instead. A
  // hidden native input is kept only for its calendar popup.
  const toText = (iso: string) => iso.split("-").reverse().join(".");

  function toIso(text: string): string {
    const match = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(text.trim());
    if (!match) return "";
    const [day, month, year] = match.slice(1).map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    const isRealDate = date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
    return isRealDate ? date.toISOString().slice(0, 10) : "";
  }

  let text = $state(toText(value));
  let input: HTMLInputElement;
  let picker = $state<HTMLInputElement>();

  // Follow changes made from outside (a derived date, or the calendar), but
  // leave the text alone while the user is still typing an incomplete date.
  $effect(() => {
    if (toIso(text) !== value) text = toText(value);
  });

  let touched = $state(false);
  const problem = $derived.by(() => {
    const iso = toIso(text);
    if (text.trim() && !iso) return "Въведете дата във формат дд.мм.гггг";
    if (iso && max && iso > max) return "Датата не може да е в бъдещето";
    return "";
  });
  const showProblem = $derived(touched && !!problem);

  $effect(() => {
    input.setCustomValidity(readonly ? "" : problem);
  });

  function onInput() {
    let typed = input.value;
    // While typing at the end, insert the dots automatically: 15032018 → 15.03.2018
    if (input.selectionStart === typed.length) {
      const digits = typed.replace(/\D/g, "").slice(0, 8);
      typed = [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join(".");
    }
    text = typed;
    value = toIso(typed);
  }

  function openCalendar() {
    if (!picker) return;
    picker.value = value;
    if (picker.showPicker) picker.showPicker();
    else picker.click();
  }
</script>

<div class="date-field">
  <div class="field">
    <label for={id}>
      {label}
      {#if required}<span class="req" aria-hidden="true">*</span>{/if}
    </label>
    <input
      bind:this={input}
      {id}
      type="text"
      placeholder=" "
      inputmode="numeric"
      autocomplete="off"
      maxlength={10}
      aria-describedby={readonly ? undefined : `${id}-hint`}
      aria-invalid={showProblem || undefined}
      value={text}
      oninput={onInput}
      onblur={() => (touched = true)}
      {required}
      {readonly}
    />
  </div>

  {#if !readonly}
    <p id="{id}-hint" class="field-note" class:warn={showProblem} aria-live="polite">
      {showProblem ? problem : "Формат: дд.мм.гггг"}
    </p>
    <button type="button" class="btn-calendar" onclick={openCalendar} aria-label={`Избери от календар: ${label}`}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M7 2h2v2h6V2h2v2h3a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h3V2Zm12 8H5v9h14v-9ZM5 8h14V6H5v2Z"
        />
      </svg>
    </button>
    <input
      bind:this={picker}
      class="calendar-anchor"
      type="date"
      tabindex="-1"
      aria-hidden="true"
      {max}
      onchange={() => (value = picker?.value ?? "")}
    />
  {/if}
</div>
