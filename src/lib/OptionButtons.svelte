<script lang="ts" generics="Value extends string">
  type Props = {
    /** Accessible name of the group. */
    label: string;
    options: readonly { value: Value; label: string }[];
    value: Value;
  };

  let { label, options, value = $bindable() }: Props = $props();
  const name = $props.id();
</script>

<!-- A choice between a few options, shown as a row of buttons (radio buttons underneath). -->
<div class="options" role="radiogroup" aria-label={label}>
  {#each options as option (option.value)}
    <label class="option">
      <input type="radio" {name} value={option.value} bind:group={value} />
      <span>{option.label}</span>
    </label>
  {/each}
</div>
