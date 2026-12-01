<script lang="ts">
  import { tick } from "svelte";
  import {
    ID_TYPES,
    MAX_CHILDREN,
    RESIDENCIES,
    formToText,
    idNumberAttrs,
    newChild,
    newDeclarant,
    type FormData,
  } from "./lib/form";
  import { fillPdf } from "./pdf";
  import Checkbox from "./lib/Checkbox.svelte";
  import EmployerSection from "./lib/EmployerSection.svelte";
  import ChildSection from "./lib/ChildSection.svelte";
  import NameFields from "./lib/NameFields.svelte";
  import SelectField from "./lib/SelectField.svelte";
  import TextField from "./lib/TextField.svelte";

  const data: FormData = $state({
    declarant: newDeclarant(),
    employer: { eik: "", name: "" },
    children: [newChild()],
    confirmed: false,
  });

  let form: HTMLFormElement;
  let addChildButton = $state<HTMLButtonElement>();
  let busy = $state(false);
  let employerPending = $state(false);
  let error = $state("");

  async function addChild() {
    data.children.push(newChild());
    await tick();
    const section = [...form.querySelectorAll<HTMLElement>(".child")].at(-1)!;
    section.scrollIntoView({ behavior: "smooth", block: "start" });
    section.querySelector<HTMLElement>("select, input")?.focus({ preventScroll: true });
  }

  async function removeChild(index: number) {
    data.children.splice(index, 1);
    await tick();
    addChildButton?.focus();
  }

  function saveFile(bytes: Uint8Array, fileName: string) {
    const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/pdf" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    error = "";
    busy = true;
    try {
      saveFile(await fillPdf(formToText(data)), "filled.pdf");
    } catch (cause) {
      console.error(cause);
      error = "Възникна грешка при създаването на PDF файла. Моля, опитайте отново.";
    } finally {
      busy = false;
    }
  }
</script>

<main class="card">
  <header>
    <h1>Данъчни облекчения за деца</h1>
    <p class="subtitle">Декларация по чл. 22в и чл. 22г от ЗДДФЛ</p>
  </header>

  <aside class="privacy">
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 2 4 5v6c0 5 3.4 9.3 8 11 4.6-1.7 8-6 8-11V5l-8-3Zm-1.2 13.6-3.4-3.4 1.4-1.4 2 2 4.4-4.4 1.4 1.4-5.8 5.8Z"
      />
    </svg>
    <p>
      <strong>Вашите данни остават при вас.</strong>
      Нищо не се изпраща към сървър – документът се попълва изцяло във вашия браузър.
    </p>
  </aside>

  <form bind:this={form} onsubmit={submit}>
    <fieldset>
      <legend>Данни за декларатора</legend>

      <div class="row row-id">
        <SelectField
          label="Вид на идентификатора"
          bind:value={data.declarant.idType}
          options={ID_TYPES}
          required
        />
        <TextField
          label={data.declarant.idType}
          bind:value={data.declarant.idNumber}
          {...idNumberAttrs(data.declarant.idType)}
          required
        />
      </div>
      <NameFields bind:person={data.declarant} autofill />
      <SelectField
        label="Местно лице на"
        bind:value={data.declarant.residency}
        options={RESIDENCIES}
        required
      />

      <fieldset class="checks">
        <legend>Към датата на подаване на декларацията пред работодателя</legend>
        <Checkbox
          label="Нямам публични задължения, подлежащи на принудително изпълнение"
          bind:checked={data.declarant.noPublicDebts}
          required
        />
        <Checkbox
          label="Другият родител / приемен родител / близък или роднина няма да ползва облекчението за съответната данъчна година"
          bind:checked={data.declarant.otherParentWontUse}
          required
        />
        <Checkbox
          label="Ще подам годишна данъчна декларация по чл. 50 от ЗДДФЛ"
          bind:checked={data.declarant.willFileAnnualReturn}
        />
      </fieldset>
    </fieldset>

    <EmployerSection bind:employer={data.employer} bind:pending={employerPending} />

    {#each data.children as child, index (child.key)}
      <ChildSection
        bind:child={data.children[index]}
        number={index + 1}
        onremove={index > 0 ? () => removeChild(index) : undefined}
      />
    {/each}

    {#if data.children.length < MAX_CHILDREN}
      <button bind:this={addChildButton} type="button" class="btn-secondary" onclick={addChild}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6V5Z" />
        </svg>
        Добави дете
      </button>
    {/if}

    <div class="confirm">
      <Checkbox
        label="Известно ми е, че за деклариране на неверни данни се носи наказателна отговорност по чл. 313 от Наказателния кодекс"
        bind:checked={data.confirmed}
        required
      />
    </div>

    <p class="hint"><span class="req" aria-hidden="true">*</span> Задължително поле</p>

    <button type="submit" disabled={busy || employerPending}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M11 4h2v8.2l2.6-2.6L17 11l-5 5-5-5 1.4-1.4 2.6 2.6V4ZM5 18h14v2H5v-2Z" />
      </svg>
      Изтегли PDF
    </button>
    <p id="status" role="status">{error}</p>
  </form>
</main>

<footer>
  <!-- svelte-ignore a11y_invalid_attribute (placeholder until the repository URL is known) -->
  <a class="github" href="#">
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.46-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.9 1.52 2.34 1.08 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.56-1.11-4.56-4.94 0-1.1.39-1.99 1.03-2.69-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02a9.56 9.56 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.69 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85v2.75c0 .27.18.58.69.48A10 10 0 0 0 12 2Z"
      />
    </svg>
    Проект с отворен код в GitHub
  </a>
</footer>
