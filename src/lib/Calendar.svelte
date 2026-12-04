<script lang="ts">
  import { onMount, tick } from "svelte";

  type Props = {
    label: string;
    /** Selected ISO date (yyyy-mm-dd), or "". */
    value: string;
    /** Latest selectable ISO date. */
    max?: string;
    onselect: (iso: string) => void;
    /** Called when the user dismisses the calendar with Escape. */
    onclose: () => void;
  };

  let { label, value, max, onselect, onclose }: Props = $props();

  const MONTHS = [
    "януари",
    "февруари",
    "март",
    "април",
    "май",
    "юни",
    "юли",
    "август",
    "септември",
    "октомври",
    "ноември",
    "декември",
  ];
  const WEEKDAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"];

  const today = new Date().toLocaleDateString("sv");

  const pad = (n: number) => String(n).padStart(2, "0");
  const toIso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;
  const parse = (iso: string) => {
    const [y, m, d] = iso.split("-").map(Number);
    return { y, m: m - 1, d };
  };
  const daysIn = (y: number, m: number) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const addDays = (iso: string, days: number) => {
    const { y, m, d } = parse(iso);
    return new Date(Date.UTC(y, m, d + days)).toISOString().slice(0, 10);
  };
  /** The same day (or the last day, if that month is shorter) in another month. */
  const addMonths = (iso: string, months: number) => {
    const { y, m, d } = parse(iso);
    const target = new Date(Date.UTC(y, m + months, 1));
    const year = target.getUTCFullYear();
    const month = target.getUTCMonth();
    return toIso(year, month, Math.min(d, daysIn(year, month)));
  };
  const clamp = (iso: string) => (max && iso > max ? max : iso);

  /** The day the keyboard is on; its month is the one shown. */
  // svelte-ignore state_referenced_locally (only the opening value matters; the calendar is remounted each time it opens)
  let focused = $state(clamp(value || today));
  let grid: HTMLElement;

  const view = $derived(parse(focused));
  const years = $derived.by(() => {
    const thisYear = parse(today).y;
    const last = Math.max(max ? parse(max).y : thisYear + 1, view.y);
    const first = Math.min(thisYear - 40, view.y);
    return Array.from({ length: last - first + 1 }, (_, index) => last - index);
  });
  const weeks = $derived.by(() => {
    const { y, m } = view;
    const offset = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7; // Monday first
    const cells: (string | null)[] = [
      ...Array<null>(offset).fill(null),
      ...Array.from({ length: daysIn(y, m) }, (_, index) => toIso(y, m, index + 1)),
    ];
    while (cells.length % 7) cells.push(null);
    return Array.from({ length: cells.length / 7 }, (_, week) => cells.slice(week * 7, week * 7 + 7));
  });
  const canGoNext = $derived(!max || addMonths(focused, 1).slice(0, 7) <= max.slice(0, 7));

  onMount(() => focusDay());

  async function focusDay() {
    await tick();
    grid.querySelector<HTMLElement>('button[tabindex="0"]')?.focus();
  }

  function move(next: string) {
    focused = clamp(next);
    focusDay();
  }

  function setMonth(month: number) {
    focused = clamp(toIso(view.y, month, Math.min(view.d, daysIn(view.y, month))));
  }

  function setYear(year: number) {
    focused = clamp(toIso(year, view.m, Math.min(view.d, daysIn(year, view.m))));
  }

  function onGridKeydown(event: KeyboardEvent) {
    const weekday = (new Date(`${focused}T00:00:00Z`).getUTCDay() + 6) % 7;
    const keys: Record<string, string> = {
      ArrowLeft: addDays(focused, -1),
      ArrowRight: addDays(focused, 1),
      ArrowUp: addDays(focused, -7),
      ArrowDown: addDays(focused, 7),
      Home: addDays(focused, -weekday),
      End: addDays(focused, 6 - weekday),
      PageUp: addMonths(focused, event.shiftKey ? -12 : -1),
      PageDown: addMonths(focused, event.shiftKey ? 12 : 1),
    };
    if (event.key in keys) {
      event.preventDefault();
      move(keys[event.key]);
    }
  }

  function onRootKeydown(event: KeyboardEvent) {
    if (event.key === "Escape") {
      event.stopPropagation();
      onclose();
    }
  }
</script>

<!-- A non-modal calendar popup, opened from the calendar button of a date field. -->
<div class="calendar" role="dialog" aria-label={`Календар: ${label}`} tabindex="-1" onkeydown={onRootKeydown}>
  <div class="head">
    <button type="button" class="nav" aria-label="Предишен месец" onclick={() => (focused = addMonths(focused, -1))}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 6-6 6 6 6 1.4-1.4L11.3 12l4.6-4.6L14.5 6Z" /></svg>
    </button>
    <select aria-label="Месец" value={view.m} onchange={(event) => setMonth(+event.currentTarget.value)}>
      {#each MONTHS as month, index (month)}
        <option value={index} disabled={!!max && toIso(view.y, index, 1) > max}>{month}</option>
      {/each}
    </select>
    <select aria-label="Година" value={view.y} onchange={(event) => setYear(+event.currentTarget.value)}>
      {#each years as year (year)}
        <option value={year}>{year}</option>
      {/each}
    </select>
    <button
      type="button"
      class="nav"
      aria-label="Следващ месец"
      disabled={!canGoNext}
      onclick={() => (focused = clamp(addMonths(focused, 1)))}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 6-1.4 1.4 4.6 4.6-4.6 4.6L9.5 18l6-6-6-6Z" /></svg>
    </button>
  </div>

  <table role="grid" bind:this={grid} aria-label={`${MONTHS[view.m]} ${view.y}`} onkeydown={onGridKeydown}>
    <thead>
      <tr>
        {#each WEEKDAYS as weekday (weekday)}
          <th scope="col">{weekday}</th>
        {/each}
      </tr>
    </thead>
    <tbody>
      {#each weeks as week, index (index)}
        <tr>
          {#each week as day, column (column)}
            <td aria-selected={day ? day === value : undefined}>
              {#if day}
                {@const dayOfMonth = parse(day).d}
                <button
                  type="button"
                  class="day"
                  class:today={day === today}
                  class:selected={day === value}
                  tabindex={day === focused ? 0 : -1}
                  disabled={!!max && day > max}
                  aria-current={day === today ? "date" : undefined}
                  aria-label={`${dayOfMonth} ${MONTHS[view.m]} ${view.y}`}
                  onclick={() => onselect(day)}
                >
                  {dayOfMonth}
                </button>
              {/if}
            </td>
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>

  {#if !max || today <= max}
    <div class="foot">
      <button type="button" class="today-button" onclick={() => onselect(today)}>Днес</button>
    </div>
  {/if}
</div>

<style>
  .calendar {
    position: absolute;
    top: 3.6rem;
    left: 0;
    z-index: 10;
    width: min(19rem, calc(100vw - 2rem));
    padding: 0.75rem;
    background: var(--surface);
    border: 1px solid var(--control-border);
    border-radius: 14px;
    box-shadow: 0 12px 32px rgb(16 24 40 / 0.18);
  }

  .head {
    display: grid;
    grid-template-columns: 2.25rem 1fr 5.5rem 2.25rem;
    align-items: center;
    gap: 0.35rem;
    margin-bottom: 0.5rem;
  }

  .head select {
    height: 2.25rem;
    min-width: 0;
    padding: 0 0.4rem;
    font: inherit;
    font-size: 0.95rem;
    color: inherit;
    background: var(--field-bg);
    border: 1px solid var(--control-border);
    border-radius: 8px;
    cursor: pointer;
  }

  .head select:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 1px;
  }

  /* The global button style is a large filled button; these are small and quiet. */
  .calendar button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    margin: 0;
    padding: 0;
    font: inherit;
    font-weight: 500;
    color: var(--text);
    background: transparent;
    border: 0;
    border-radius: 8px;
  }

  .calendar button:hover:not(:disabled) {
    background: color-mix(in srgb, var(--accent) 12%, transparent);
  }

  .calendar button:disabled {
    opacity: 0.35;
    cursor: not-allowed;
  }

  .nav {
    width: 2.25rem;
    height: 2.25rem;
  }

  @media (pointer: coarse) {
    .nav {
      width: 2.75rem;
      height: 2.75rem;
    }

    .head {
      grid-template-columns: 2.75rem 1fr 5.5rem 2.75rem;
    }

    .head select {
      height: 2.75rem;
      font-size: 1rem;
    }
  }

  table {
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
  }

  th {
    padding: 0.25rem 0;
    font-size: 0.8rem;
    font-weight: 600;
    color: var(--muted);
  }

  td {
    padding: 1px;
    text-align: center;
  }

  .day {
    width: 100%;
    aspect-ratio: 1;
    font-size: 0.95rem;
    font-variant-numeric: tabular-nums;
  }

  .day.today {
    box-shadow: inset 0 0 0 1px var(--accent);
  }

  .calendar .day.selected {
    color: var(--accent-text);
    background: var(--accent);
    font-weight: 700;
  }

  .calendar .day.selected:hover:not(:disabled) {
    background: var(--accent-hover);
  }

  .foot {
    display: flex;
    justify-content: flex-end;
    margin-top: 0.4rem;
    padding-top: 0.4rem;
    border-top: 1px solid var(--border);
  }

  .calendar .today-button {
    padding: 0.35rem 0.75rem;
    font-size: 0.9rem;
    color: var(--accent);
  }
</style>
