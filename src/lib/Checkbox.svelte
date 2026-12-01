<script lang="ts">
  type Props = {
    label: string;
    checked: boolean;
    required?: boolean;
    /** Show the "required" asterisk. Defaults to `required`. */
    asterisk?: boolean;
  };

  let { label, checked = $bindable(), required = false, asterisk = required }: Props = $props();
</script>

<label class="check">
  <input type="checkbox" bind:checked {required} />
  <span>
    {label}
    {#if asterisk}<span class="req" aria-hidden="true">*</span>{/if}
  </span>
</label>
