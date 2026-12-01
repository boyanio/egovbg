<script lang="ts">
  import type { HTMLInputAttributes } from "svelte/elements";

  type Props = Omit<HTMLInputAttributes, "value" | "id" | "type" | "placeholder"> & {
    label: string;
    value: string;
  };

  let { label, value = $bindable(), required = false, autocomplete = "off", ...rest }: Props =
    $props();
  const id = $props.id();
</script>

<div class="field">
  <label for={id}>
    {label}
    {#if required}<span class="req" aria-hidden="true">*</span>{/if}
  </label>
  <!-- The blank placeholder lets CSS detect an empty field for the floating label. -->
  <input {id} type="text" placeholder=" " bind:value {required} {autocomplete} {...rest} />
</div>
