<script lang="ts">
  import { ID_TYPES, idNumberAttrs } from "./form";
  import SelectField from "./SelectField.svelte";
  import TextField from "./TextField.svelte";

  type Props = {
    idType: string;
    idNumber: string;
  };

  let { idType = $bindable(), idNumber = $bindable() }: Props = $props();
</script>

<!-- An identifier: its type, and the number itself labelled with the chosen type. -->
<div class="row row-id">
  <SelectField label="Вид на идентификатора" bind:value={idType} options={ID_TYPES} required />
  <TextField label={idType} bind:value={idNumber} {...idNumberAttrs(idType)} required />
</div>
