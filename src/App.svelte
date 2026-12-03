<script lang="ts">
  import { tick } from "svelte";
  import { trackPdfGenerated } from "./lib/analytics";
  import { DECLARATIONS, type DeclarationKind } from "./lib/declarations";
  import { RESIDENCIES, newChild, newDeclarant, reuseOptions, type FormData } from "./lib/form";
  import { fillPdf } from "./pdf";
  import Checkbox from "./lib/Checkbox.svelte";
  import DateField from "./lib/DateField.svelte";
  import DeclarationPicker from "./lib/DeclarationPicker.svelte";
  import EmployerSection from "./lib/EmployerSection.svelte";
  import IdFields from "./lib/IdFields.svelte";
  import ChildSection from "./lib/ChildSection.svelte";
  import NameFields from "./lib/NameFields.svelte";
  import SelectField from "./lib/SelectField.svelte";

  const blankForm = (): FormData => ({
    declarant: newDeclarant(),
    employer: { eik: "", name: "" },
    children: [newChild()],
    submissionDate: new Date().toLocaleDateString("sv"), // today, as yyyy-mm-dd in local time
    telkDecisionAttached: false,
    confirmed: false,
  });

  const data: FormData = $state(blankForm());

  /** The declaration chosen in step 1; null while the choice is still to be made. */
  let kind = $state<DeclarationKind | null>(null);
  const declaration = $derived(kind && DECLARATIONS[kind]);

  let form = $state<HTMLFormElement>();
  let addChildButton = $state<HTMLButtonElement>();
  let stepHeading = $state<HTMLElement>();
  let busy = $state(false);
  let employerPending = $state(false);
  let error = $state("");

  /** The declaration the form was last filled in for; going back and choosing it again keeps the data. */
  let lastKind: DeclarationKind | null = null;

  const scrollBehavior = (): ScrollBehavior =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";

  /** Switching step replaces the focused button, so move focus to the new step's heading. */
  async function goTo(next: DeclarationKind | null) {
    kind = next;
    window.scrollTo({ top: 0 });
    await tick();
    stepHeading?.focus({ preventScroll: true });
  }

  function select(chosen: DeclarationKind) {
    // A different declaration is a different form, so start over.
    if (lastKind && lastKind !== chosen) {
      Object.assign(data, blankForm());
      error = "";
    }
    lastKind = chosen;
    goTo(chosen);
  }

  async function addChild() {
    data.children.push(newChild());
    await tick();
    const section = [...form!.querySelectorAll<HTMLElement>(".child")].at(-1)!;
    section.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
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
    if (busy || employerPending) return;
    error = "";
    busy = true;
    try {
      saveFile(await fillPdf(declaration!.kind, $state.snapshot(data)), declaration!.fileName);
      trackPdfGenerated(declaration!.kind);
    } catch (cause) {
      console.error(cause);
      error = "Възникна грешка при създаването на PDF файла. Моля, опитайте отново.";
    } finally {
      busy = false;
    }
  }

  const status = $derived(
    error || (employerPending ? "Изчаква се името на работодателя…" : busy ? "Създаване на PDF файла…" : ""),
  );
</script>

<main class="card">
  <header>
    <h1>Данъчни облекчения за деца</h1>
    <p class="subtitle" tabindex="-1" bind:this={stepHeading}>
      {declaration ? `Декларация по ${declaration.articleShort}` : "Декларации по чл. 22в и чл. 22г от ЗДДФЛ"}
    </p>
    {#if declaration}
      <button type="button" class="btn-back" onclick={() => goTo(null)}>← Друг вид декларация</button>
    {/if}
  </header>

  <p class="intro">
    Този формуляр ще ви помогне да попълните {declaration
      ? `декларацията по ${declaration.articleShort}`
      : "декларациите по чл. 22в и чл. 22г от ЗДДФЛ"} за данъчни облекчения за деца. След като попълните всички полета, ще
    можете да създадете финалния PDF документ - това е официалната бланка от НАП, върху която ще се принтират вашите данни.
    Финалният документ трябва да подпишете и да представите пред вашия работодател. Преди това проверете внимателно всички
    въведени данни.
  </p>

  {#if declaration?.info}
    <div class="info" role="note">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M11 7h2v2h-2V7Zm0 4h2v6h-2v-6Zm1-9a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 18a8 8 0 1 1 0-16 8 8 0 0 1 0 16Z"
        />
      </svg>
      <p>{declaration.info}</p>
    </div>
  {/if}

  <div class="privacy" role="note">
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 2 4 5v6c0 5 3.4 9.3 8 11 4.6-1.7 8-6 8-11V5l-8-3Zm-1.2 13.6-3.4-3.4 1.4-1.4 2 2 4.4-4.4 1.4 1.4-5.8 5.8Z"
      />
    </svg>
    <p>
      <strong>Вашите лични данни остават при вас!</strong>
      Нищо не се изпраща към сървър – документът се създава изцяло във вашия браузър.
    </p>
  </div>

  {#if !declaration}
    <DeclarationPicker onselect={select} />
  {:else}
    <form bind:this={form} onsubmit={submit}>
      <fieldset>
        <legend>Данни за декларатора</legend>

        <IdFields bind:idType={data.declarant.idType} bind:idNumber={data.declarant.idNumber} />
        <NameFields bind:person={data.declarant} autofill />
        <SelectField label="Местно лице на" bind:value={data.declarant.residency} options={RESIDENCIES} required />
      </fieldset>

      <EmployerSection bind:employer={data.employer} bind:pending={employerPending} />

      {#each data.children as child, index (child.key)}
        <ChildSection
          bind:child={data.children[index]}
          number={index + 1}
          reuse={reuseOptions(data.children, index)}
          disabled={declaration.forDisabledChildren}
          onremove={index > 0 ? () => removeChild(index) : undefined}
        />
      {/each}

      {#if data.children.length < declaration.maxChildren}
        <button bind:this={addChildButton} type="button" class="btn-secondary" onclick={addChild}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6V5Z" />
          </svg>
          Добави дете
        </button>
      {/if}

      {#if declaration.forDisabledChildren}
        <fieldset class="checks">
          <legend>Приложени документи</legend>
          <Checkbox
            label="Копие на валидно решение на ТЕЛК/НЕЛК (документът се прилага само когато декларацията се представя пред работодателя по основното трудово правоотношение)"
            bind:checked={data.telkDecisionAttached}
          />
        </fieldset>
      {/if}

      <fieldset class="checks declarations">
        <legend>Декларации</legend>
        <Checkbox label={declaration.otherParentStatement} bind:checked={data.declarant.otherParentWontUse} required />

        <hr class="separator" />
        <DateField label="Дата на представяне пред работодателя" bind:value={data.submissionDate} required />
        <fieldset class="either">
          <legend>Отбележете поне едно от двете <span class="req" aria-hidden="true">*</span></legend>
          <Checkbox
            label="Към тази дата нямам подлежащи на принудително изпълнение публични задължения"
            bind:checked={data.declarant.noPublicDebts}
            required={!data.declarant.willFileAnnualReturn}
            asterisk={false}
          />
          <Checkbox
            label="Ще подавам годишна данъчна декларация по чл. 50 от ЗДДФЛ"
            bind:checked={data.declarant.willFileAnnualReturn}
            required={!data.declarant.noPublicDebts}
            asterisk={false}
          />
        </fieldset>

        <hr class="separator" />
        <Checkbox
          label="Известно ми е, че за деклариране на неверни данни се носи наказателна отговорност по Наказателния кодекс"
          bind:checked={data.confirmed}
          required
        />
      </fieldset>

      <p class="hint"><span class="req" aria-hidden="true">*</span> Задължително поле</p>

      <button type="submit" aria-disabled={busy || employerPending} aria-describedby="status">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M11 4h2v8.2l2.6-2.6L17 11l-5 5-5-5 1.4-1.4 2.6 2.6V4ZM5 18h14v2H5v-2Z" />
        </svg>
        Изтегли PDF
      </button>
      <p id="status" role="status" class:error={!!error}>{status}</p>
    </form>
  {/if}
</main>

<footer>
  <a class="github" href="https://github.com/boyanio/egovbg">
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.46-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.9 1.52 2.34 1.08 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.56-1.11-4.56-4.94 0-1.1.39-1.99 1.03-2.69-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02a9.56 9.56 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.69 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85v2.75c0 .27.18.58.69.48A10 10 0 0 0 12 2Z"
      />
    </svg>
    Проект с отворен код в GitHub
  </a>
</footer>
