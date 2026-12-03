<script lang="ts">
  import { EMPLOYER_ID_PATTERN, isEik, isEmployerId, lookupEmployerName } from "./employer";
  import type { Employer } from "./form";
  import TextField from "./TextField.svelte";

  type Props = {
    employer: Employer;
    /** True while the employer's name is being fetched. */
    pending?: boolean;
  };

  let { employer = $bindable(), pending = $bindable(false) }: Props = $props();

  /**
   * idle    – no complete ЕИК yet
   * loading – lookup in progress
   * found   – name filled in from the register
   * manual  – lookup found nothing or failed, so the user types the name
   * typed   – a НАП service number, which cannot be looked up; the user types the name
   */
  let status = $state<"idle" | "loading" | "found" | "manual" | "typed">("idle");
  const noteId = $props.id();
  let lookup: AbortController | undefined;
  const typesName = $derived(status === "manual" || status === "typed");

  $effect(() => {
    pending = status === "loading";
  });

  async function onEikInput(event: Event & { currentTarget: HTMLInputElement }) {
    const eik = event.currentTarget.value.trim();

    lookup?.abort();
    employer.name = "";
    if (!isEmployerId(eik)) {
      status = "idle";
      return;
    }
    if (!isEik(eik)) {
      status = "typed";
      return;
    }

    const current = (lookup = new AbortController());
    status = "loading";
    let name: string | null = null;
    try {
      name = await lookupEmployerName(eik, current.signal);
    } catch (cause) {
      if (current.signal.aborted) return;
      console.error(cause);
    }
    if (current.signal.aborted) return;

    employer.name = name ?? "";
    status = name ? "found" : "manual";
  }
</script>

<section class="section" role="group" aria-labelledby="{noteId}-title">
  <div class="section-head">
    <h2 id="{noteId}-title">Данни за работодателя</h2>
  </div>

  <TextField
    label="ЕИК / Служебен № от НАП"
    bind:value={employer.eik}
    oninput={onEikInput}
    inputmode="numeric"
    maxlength={13}
    pattern={EMPLOYER_ID_PATTERN}
    aria-describedby="{noteId}-note"
    title="ЕИК (9 или 13 цифри) или служебен номер от регистъра на НАП (10 цифри)"
    required
  />
  <TextField
    label="Име на работодателя"
    bind:value={employer.name}
    readonly={!typesName}
    required={typesName}
    aria-describedby="{noteId}-note"
  />

  <p id="{noteId}-note" class="field-note" class:warn={status === "manual"} aria-live="polite">
    {#if status === "loading"}
      Търсене в Търговския регистър…
    {:else if status === "manual"}
      Не открихме името автоматично. Моля, въведете го ръчно.
    {:else if status === "typed"}
      За служебен номер от НАП името се въвежда ръчно.
    {:else if status === "idle"}
      Въведете ЕИК (9 или 13 цифри) или служебен номер от НАП (10 цифри). За ЕИК името се попълва автоматично от
      Търговския регистър.
    {/if}
  </p>
</section>
