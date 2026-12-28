// The feed's service day for a date: which recurring timetable runs, and
// whether the date is an exception to the feed's weekly pattern.
//
// One fetch per bound feed, shared by every surface that shows a timetable
// (schedule view, station board, home). The signal is `calendar_dates` — the
// standard GTFS way an operator publishes "today runs the weekend timetable"
// — so a rider is told about a special day without the app hard-coding any
// agency's holiday calendar.
//
// `dateKey` is a getter so the caller can follow a date that moves with the
// view (today vs tomorrow) without re-creating the composable.

import { getGtfsRepo } from '#lib/data/gtfs/repo.ts';
import type { ServiceDay } from '#lib/data/gtfs/types.ts';
import { serviceContextFor } from '#lib/domain/pipeline/serviceDay.ts';
import { feedsStore } from '#lib/stores/feedsStore.svelte.ts';
import { nowTicker } from '#lib/stores/nowTicker.svelte.ts';

export function useServiceDay(dateKey?: () => string): {
  /** The feed's service day, or null while it is still loading. */
  day: ServiceDay | null;
  /** The date the service day describes ('YYYYMMDD'). */
  dateKey: string;
} {
  let day = $state<ServiceDay | null>(null);

  const resolved = $derived(
    dateKey
      ? dateKey()
      : serviceContextFor(nowTicker.ms, feedsStore.activeTimezone).serviceDate,
  );

  $effect(() => {
    const fid = feedsStore.boundFeedId;
    const date = resolved;
    if (!fid) {
      day = null;
      return;
    }
    let cancelled = false;
    void getGtfsRepo()
      .getServiceDay(date)
      .then((result) => {
        if (!cancelled) day = result;
      })
      .catch(() => {
        if (!cancelled) day = null;
      });
    return () => {
      cancelled = true;
    };
  });

  return { day, dateKey: resolved };
}
