<!-- What the feed says about the date the page shows.
     Driven by the feed's own calendar — `calendar_dates` exceptions say the
     date runs a different timetable, and the optional holiday marker says
     WHICH holiday it is. A public holiday gets its own red calendar icon;
     a day that is only a timetable change keeps the amber one.
     Renders nothing on an ordinary day. -->
<script lang="ts">
  import { CalendarClock, CalendarX2 } from '@lucide/svelte';
  import type { ServiceDay } from '#lib/data/gtfs/types.ts';
  import { serviceDayNotice } from '#lib/domain/pipeline/serviceDayNotice.ts';
  import InfoCard from './InfoCard.svelte';

  type Props = {
    /** The feed's service day for the date the page is showing. Null while loading. */
    day: ServiceDay | null;
    /** How to name the date in the copy. */
    when?: 'today' | 'tomorrow';
  };

  let { day, when = 'today' }: Props = $props();

  // Only an exceptional day or a marked holiday is worth a banner; an
  // ordinary day renders nothing.
  const notice = $derived(serviceDayNotice(day, when));
</script>

{#if notice}
  <InfoCard variant={notice.tone === 'holiday' ? 'danger' : 'warning'} title={notice.title}>
    {#snippet icon()}
      {#if notice.tone === 'holiday'}
        <CalendarX2 size={16} />
      {:else}
        <CalendarClock size={16} />
      {/if}
    {/snippet}
    {#snippet body()}
      {notice.body}
    {/snippet}
  </InfoCard>
{/if}
