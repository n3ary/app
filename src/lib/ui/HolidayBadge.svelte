<!-- The holiday marker: a red calendar icon that says "this date is a public
     holiday". Compact enough for a table header — the holiday's name lives in
     the tooltip and in the service-day banner, so the icon only has to mark
     the column. -->
<script lang="ts">
  import { CalendarX2 } from '@lucide/svelte';
  import type { Holiday } from '#lib/domain/types.ts';
  import { cn } from './cn';
  import Tooltip from './Tooltip.svelte';

  type Props = {
    /** The holiday the feed marks for the date. */
    holiday: Holiday;
    /** Overrides the tooltip text. */
    label?: string;
    class?: string;
  };

  let { holiday, label, class: className }: Props = $props();

  const fallback = $derived(holiday.kind === 'holiday' ? 'Public holiday' : 'Special day');
  const text = $derived(label ?? holiday.name ?? fallback);
</script>

<Tooltip title={text}>
  <span
    class={cn('inline-flex items-center text-[color:var(--color-danger)]', className)}
    role="img"
    aria-label={text}
  >
    <CalendarX2 size={13} />
  </span>
</Tooltip>
