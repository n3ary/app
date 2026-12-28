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
 *
 * The holiday MARKER is the one thing GTFS cannot carry: no standard field
 * says "this date is a public holiday called X". Feeds that know publish it
 * as a producer extension, which lands in the `_holidays` table. It is
 * optional — a feed without it still resolves the timetable, it just cannot
 * name the holiday.
 */

import type { Database } from '@sqlite.org/sqlite-wasm';
import type { ServiceDay } from '#lib/data/gtfs/types.ts';
import type { Holiday } from '#lib/domain/types.ts';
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
  const holiday = getHoliday(db, localDate);

  if (active.length === 0) {
    return { pattern: null, exceptional, calendarPattern, holiday };
  }

  const placeholders = active.map(() => '?').join(',');
  const rows = selectAll<CalendarDayBits>(
    db,
    `SELECT monday, tuesday, wednesday, thursday, friday, saturday, sunday
     FROM calendar WHERE service_id IN (${placeholders});`,
    active,
  );

  return {
    pattern: patternFromCalendarRows(rows, localDate),
    exceptional,
    calendarPattern,
    holiday,
  };
}

/**
 * The holiday the feed marks for this date, if any.
 *
 * The `_holidays` table is a producer extension, so it may not be there at
 * all — a feed published before it existed, or one that does not publish it.
 * Its absence is not an error.
 */
export function getHoliday(db: Database, localDate: string): Holiday | null {
  const present = selectAll<{ present: number }>(
    db,
    `SELECT COUNT(*) AS present FROM sqlite_master WHERE type = 'table' AND name = '_holidays';`,
  );
  if ((present[0]?.present ?? 0) === 0) return null;

  const rows = selectAll<{ date: string; kind: string; name: string | null }>(
    db,
    'SELECT date, kind, name FROM _holidays WHERE date = ?;',
    [localDate],
  );
  const row = rows[0];
  if (!row) return null;
  return {
    date: row.date,
    kind: row.kind === 'special' ? 'special' : 'holiday',
    name: row.name && row.name.length > 0 ? row.name : null,
  };
}
