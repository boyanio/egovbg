<script lang="ts">
  import { DECLARATION_LIST, type DeclarationKind } from "./declarations";

  type Props = {
    onselect: (kind: DeclarationKind) => void;
  };

  let { onselect }: Props = $props();
</script>

<!-- Step 1: which declaration to generate. -->
<section class="picker">
  <h2>Изберете вид декларация</h2>
  <div class="picker-options">
    {#each DECLARATION_LIST as declaration (declaration.kind)}
      <button type="button" class="picker-option" onclick={() => onselect(declaration.kind)}>
        <strong>{declaration.title}</strong>
        <span>{declaration.article}</span>
      </button>
    {/each}
  </div>
</section>
