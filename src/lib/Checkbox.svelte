<script lang="ts">
  type Props = {
    label: string;
    checked: boolean;
    required?: boolean;
  };

  let { label, checked = $bindable(), required = false }: Props = $props();
</script>

<label class="check">
  <input type="checkbox" bind:checked {required} />
  <span>
    {label}
    {#if required}<span class="req" aria-hidden="true">*</span>{/if}
  </span>
</label>
