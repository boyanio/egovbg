<script lang="ts">
  type Props = {
    label: string;
    value: string;
    options: readonly string[];
    required?: boolean;
  };

  let { label, value = $bindable(), options, required = false }: Props = $props();
  const id = $props.id();
</script>

<div class="field">
  <label for={id}>
    {label}
    {#if required}<span class="req" aria-hidden="true">*</span>{/if}
  </label>
  <select {id} bind:value {required}>
    {#each options as option}
      <option>{option}</option>
    {/each}
  </select>
</div>
