<script lang="ts">
  import type { PersonName } from "./form";
  import TextField from "./TextField.svelte";

  type Props = {
    person: PersonName;
    /** Let the browser offer the user's own name; only makes sense for the declarant. */
    autofill?: boolean;
  };

  let { person = $bindable(), autofill = false }: Props = $props();
</script>

<div class="row row-names">
  <TextField
    label="Собствено име"
    bind:value={person.firstName}
    autocomplete={autofill ? "given-name" : "off"}
    required
  />
  <TextField
    label="Презиме"
    bind:value={person.middleName}
    autocomplete={autofill ? "additional-name" : "off"}
  />
  <TextField
    label="Фамилно име"
    bind:value={person.lastName}
    autocomplete={autofill ? "family-name" : "off"}
    required
  />
</div>
