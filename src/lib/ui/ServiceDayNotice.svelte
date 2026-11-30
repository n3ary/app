<!-- Warning that the date runs a different timetable than the feed's ordinary week.
     Driven by `calendar_dates` exceptions — the standard GTFS signal — so it shows up
     exactly on the dates the operator published as special, and nowhere else.
     Renders nothing on an ordinary day. -->
<script lang="ts">
  import { CalendarClock } from '@lucide/svelte';
  import type { ServiceDay } from '#lib/data/gtfs/types.ts';
  import type { ServicePattern } from '#lib/domain/types.ts';
  import InfoCard from './InfoCard.svelte';

  type Props = {
    /** The feed's service day for the date the page is showing. Null while loading. */
    day: ServiceDay | null;
    /** How to name the date in the copy. */
    when?: 'today' | 'tomorrow';
  };

  let { day, when = 'today' }: Props = $props();

  const PATTERN_LABEL: Record<ServicePattern, string> = {
    weekday: 'the weekday (Mon–Fri) timetable',
    saturday: 'the Saturday timetable',
    sunday: 'the Sunday timetable',
  };

  // Only an exceptional date is worth a banner; an ordinary day renders nothing.
  const special = $derived(day != null && day.exceptional ? day : null);
  const title = $derived(`Special timetable ${when}`);
</script>

{#if special}
  <InfoCard variant="warning" {title}>
    {#snippet icon()}<CalendarClock size={16} />{/snippet}
    {#snippet body()}
      {#if special.pattern == null}
        No service runs on this date.
      {:else if special.pattern !== special.calendarPattern}
        {when === 'today' ? 'Today' : 'Tomorrow'} runs {PATTERN_LABEL[special.pattern]} instead of
        {PATTERN_LABEL[special.calendarPattern]}.
      {:else}
        The service on this date differs from the usual timetable.
      {/if}
    {/snippet}
  </InfoCard>
{/if}
