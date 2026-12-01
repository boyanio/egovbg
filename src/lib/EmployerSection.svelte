<script lang="ts">
  import { EIK_PATTERN, isCompleteEik, lookupEmployerName } from "./employer";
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
   */
  let status = $state<"idle" | "loading" | "found" | "manual">("idle");
  let lookup: AbortController | undefined;

  $effect(() => {
    pending = status === "loading";
  });

  async function onEikInput(event: Event & { currentTarget: HTMLInputElement }) {
    const eik = event.currentTarget.value.trim();

    lookup?.abort();
    employer.name = "";
    if (!isCompleteEik(eik)) {
      status = "idle";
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

<section class="section">
  <div class="section-head">
    <h2>Данни за работодателя</h2>
  </div>

  <div class="row row-id">
    <TextField
      label="ЕИК"
      bind:value={employer.eik}
      oninput={onEikInput}
      inputmode="numeric"
      maxlength={13}
      pattern={EIK_PATTERN}
      title="ЕИК трябва да съдържа 9 или 13 цифри"
      required
    />
    <TextField
      label="Име на работодателя"
      bind:value={employer.name}
      readonly={status !== "manual"}
      required={status === "manual"}
    />
  </div>

  <p class="field-note" class:warn={status === "manual"} aria-live="polite">
    {#if status === "loading"}
      Търсене в Търговския регистър…
    {:else if status === "manual"}
      Не открихме името автоматично. Моля, въведете го ръчно.
    {:else if status === "idle"}
      Името се попълва автоматично от Търговския регистър по въведения ЕИК.
    {/if}
  </p>
</section>
