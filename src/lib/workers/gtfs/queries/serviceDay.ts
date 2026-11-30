/*
 * What the feed says about one calendar date.
 *
 * `calendar.txt` gives the ordinary week, `calendar_dates.txt` gives the
 * exceptions to it. An operator that runs a different timetable on a public
 * holiday publishes that as an exception, so a consumer reading only
 * `calendar.txt` shows the weekday timetable on a holiday — the rider waits
 * for a bus that is not running.
 *
 * Both facts are standard GTFS, so the pattern is derived from the feed's own
 * calendar rows rather than from the calendar date: it stays correct for feeds
 * whose week does not line up with Mon–Fri / Sat / Sun.
 */

import type { Database } from '@sqlite.org/sqlite-wasm';
import type { ServiceDay } from '#lib/data/gtfs/types.ts';
import {
  hasServiceException,
  patternFromCalendarRows,
  weekdayPattern,
  type CalendarDayBits,
} from '#lib/domain/pipeline/serviceDay.ts';
import { activeServicesOn, baseServicesOn } from '../activeServices';
import { selectAll } from '../sqlHelpers';

export function getServiceDay(db: Database, localDate: string): ServiceDay {
  const base = baseServicesOn(db, localDate);
  const active = activeServicesOn(db, localDate);
  const exceptional = hasServiceException(base, active);
  const calendarPattern = weekdayPattern(localDate);

  if (active.length === 0) {
    return { pattern: null, exceptional, calendarPattern };
  }

  const placeholders = active.map(() => '?').join(',');
  const rows = selectAll<CalendarDayBits>(
    db,
    `SELECT monday, tuesday, wednesday, thursday, friday, saturday, sunday
     FROM calendar WHERE service_id IN (${placeholders});`,
    active,
  );

  return { pattern: patternFromCalendarRows(rows, localDate), exceptional, calendarPattern };
}
