<script lang="ts">
  import { BASES, RESIDENCIES, tenDigitAttrs, type Child } from "./form";
  import Checkbox from "./Checkbox.svelte";
  import NameFields from "./NameFields.svelte";
  import SelectField from "./SelectField.svelte";
  import TextField from "./TextField.svelte";

  type Props = {
    child: Child;
    /** 1-based position shown in the section title. */
    number: number;
    /** When set, the section shows a "remove" button that calls it. */
    onremove?: () => void;
  };

  let { child = $bindable(), number, onremove }: Props = $props();
</script>

<section class="child">
  <div class="section-head">
    <h2>Данни за дете {number}</h2>
    {#if onremove}
      <button type="button" class="btn-remove" onclick={onremove}>Премахни</button>
    {/if}
  </div>

  <SelectField
    label="Основание за ползване на облекчението"
    bind:value={child.basis}
    options={BASES}
    required
  />
  <TextField label="ЕГН" bind:value={child.egn} {...tenDigitAttrs("ЕГН")} required />
  <NameFields bind:person={child} />
  <SelectField label="Местно лице на" bind:value={child.residency} options={RESIDENCIES} required />
  <Checkbox
    label="Детето не е настанено за отглеждане на пълна държавна издръжка в детски дом или в дом за медико-социални грижи за деца"
    bind:checked={child.notInStateCare}
    required
  />

  <fieldset class="sub">
    <legend>Данни за другия родител / приемен родител / настойник или попечител</legend>
    <Checkbox label="Детето има само един родител" bind:checked={child.singleParent} />
    {#if !child.singleParent}
      <TextField
        label="ЕГН"
        bind:value={child.otherParent.egn}
        {...tenDigitAttrs("ЕГН")}
        required
      />
      <NameFields bind:person={child.otherParent} />
    {/if}
  </fieldset>
</section>
