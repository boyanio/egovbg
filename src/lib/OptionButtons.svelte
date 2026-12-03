<script lang="ts" generics="Value extends string">
  type Props = {
    options: readonly { value: Value; label: string }[];
    value: Value;
  };

  let { options, value = $bindable() }: Props = $props();
  const name = $props.id();
</script>

<!-- A choice between a few options, shown as a row of buttons (radio buttons underneath).
     The group is named by the enclosing fieldset's legend. -->
<div class="options">
  {#each options as option (option.value)}
    <label class="option">
      <input type="radio" {name} value={option.value} bind:group={value} />
      <span>{option.label}</span>
    </label>
  {/each}
</div>
