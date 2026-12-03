<script lang="ts">
  import { TAX_YEAR } from "./declarations";
  import { BASES, RESIDENCIES, birthDateFromEgn, type Child, type OtherParentMode, type ReuseOption } from "./form";
  import Checkbox from "./Checkbox.svelte";
  import DateField from "./DateField.svelte";
  import IdFields from "./IdFields.svelte";
  import OptionButtons from "./OptionButtons.svelte";
  import NameFields from "./NameFields.svelte";
  import SelectField from "./SelectField.svelte";

  type Props = {
    child: Child;
    /** 1-based position shown in the section title. */
    number: number;
    /** When set, the section shows a "remove" button that calls it. */
    onremove?: () => void;
    /** Earlier children whose other parent can be reused instead of entering one. */
    reuse?: ReuseOption[];
    /** The child must have a disability of 50% or more (чл. 22г). */
    disabled?: boolean;
  };

  let { child = $bindable(), number, onremove, reuse = [], disabled = false }: Props = $props();

  const id = $props.id();
  const today = new Date().toLocaleDateString("sv"); // yyyy-mm-dd in local time

  const otherParentOptions = $derived<{ value: OtherParentMode; label: string }[]>([
    { value: "fill", label: "Попълни" },
    { value: "single", label: "Детето има само един родител" },
    ...reuse.map(({ mode, childNumber }) => ({
      value: mode,
      label: `Използвай информацията за родител от дете ${childNumber}`,
    })),
  ]);

  // An earlier child's parent can stop being reusable after this child has chosen it.
  $effect(() => {
    if (!otherParentOptions.some((option) => option.value === child.otherParentMode)) {
      child.otherParentMode = "fill";
    }
  });
</script>

<section class="child" role="group" aria-labelledby="{id}-title">
  <div class="section-head">
    <h2 id="{id}-title">Данни за дете {number}</h2>
    {#if onremove}
      <button type="button" class="btn-remove" aria-label={`Премахни дете ${number}`} onclick={onremove}>
        Премахни
      </button>
    {/if}
  </div>

  {#if disabled}
    <p class="child-note">Дете с 50 и над 50 на сто вид и степен на увреждане</p>
  {/if}
  <SelectField label={`Към 31.12.${TAX_YEAR} г. съм`} bind:value={child.basis} options={BASES} required />
  <IdFields bind:idType={child.idType} bind:idNumber={child.idNumber} />
  <NameFields bind:person={child} />
  <div class="row row-id">
    {#if child.idType === "ЕГН"}
      <!-- An ЕГН already contains the birth date, so it is shown but not asked for. -->
      <DateField label="Дата на раждане" value={birthDateFromEgn(child.idNumber)} readonly />
    {:else}
      <DateField label="Дата на раждане" bind:value={child.birthDate} max={today} required />
    {/if}
    <SelectField label="Местно лице на" bind:value={child.residency} options={RESIDENCIES} required />
  </div>
  <Checkbox
    label={`Към 31.12.${TAX_YEAR} г. детето не е настанено на пълна държавна издръжка в социална или интегрирана здравно-социална услуга за резидентна грижа, в дом за деца, лишени от родителска грижа, или в дом за медико-социални грижи за деца`}
    bind:checked={child.notInStateCare}
    required
  />

  <fieldset class="sub">
    <legend>Данни за другия родител (приемен родител, близък или роднина)</legend>
    <OptionButtons options={otherParentOptions} bind:value={child.otherParentMode} />
    {#if child.otherParentMode === "fill"}
      <IdFields bind:idType={child.otherParent.idType} bind:idNumber={child.otherParent.idNumber} />
      <NameFields bind:person={child.otherParent} />
    {/if}
  </fieldset>
</section>
