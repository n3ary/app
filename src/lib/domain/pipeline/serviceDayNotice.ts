/*
 * The service-day notice: what the app tells the rider about a date that is
 * not an ordinary day.
 *
 * Two facts about a date reach the UI:
 *
 *   - the feed publishes a different timetable for it (a `calendar_dates`
 *     exception), and
 *   - the feed MARKS it as a public holiday.
 *
 * The second is what makes the first readable. "Today runs the Sunday
 * timetable" is confusing on a Monday; "Today runs the Sunday timetable —
 * it is Sfântul Andrei" is not. GTFS has no holiday field, so the marker
 * travels as a producer extension; a feed that does not publish one still
 * gets the timetable notice, just without the name.
 */

import type { Holiday, ServicePattern } from '../types';

/** The facts a notice is built from. `ServiceDay` satisfies this shape. */
export interface ServiceDayFacts {
  /** The recurring timetable that runs on the date. Null when no service runs. */
  pattern: ServicePattern | null;
  /** The timetable the calendar weekday alone would give. */
  calendarPattern: ServicePattern;
  /** True when the date is an exception to the feed's weekly pattern. */
  exceptional: boolean;
  /** The holiday the feed marks for the date, when it publishes one. */
  holiday: Holiday | null;
}

/** How a notice is presented. */
export type ServiceDayTone =
  /** A public holiday — red calendar, so it reads as a day off. */
  | 'holiday'
  /** A day with a different timetable that is not a public holiday. */
  | 'warning';

export interface ServiceDayNotice {
  /** The headline. */
  title: string;
  /** The body copy. */
  body: string;
  /** The accent the notice is presented with. */
  tone: ServiceDayTone;
  /** The holiday's official name, when the feed publishes one. */
  holidayName: string | null;
}

const PATTERN_LABEL: Record<ServicePattern, string> = {
  weekday: 'weekday (Mon–Fri) timetable',
  saturday: 'Saturday timetable',
  sunday: 'Sunday timetable',
};

/**
 * The notice for a date, or null when the date is an ordinary day.
 *
 * A date needs a notice when the feed runs a different timetable for it OR
 * when it is a public holiday: a holiday the operator happens to run the
 * ordinary timetable for is still a day off, and the rider should see that.
 *
 * An operator day that is NOT a holiday and does not change the timetable
 * needs nothing — there is nothing to tell the rider about it.
 *
 * @param when how to name the date in the copy ('today' / 'tomorrow')
 */
export function serviceDayNotice(
  day: ServiceDayFacts | null,
  when: 'today' | 'tomorrow' = 'today',
): ServiceDayNotice | null {
  if (!day) return null;

  const holiday = day.holiday;
  const isHoliday = holiday?.kind === 'holiday';
  const changedTimetable =
    day.pattern == null || day.pattern !== day.calendarPattern;
  if (!changedTimetable && !isHoliday) return null;

  const subject = when === 'today' ? 'Today' : 'Tomorrow';
  let body: string;
  if (day.pattern == null) {
    body = `No service runs on ${when}.`;
  } else if (day.pattern !== day.calendarPattern) {
    body = `${subject} runs the ${PATTERN_LABEL[day.pattern]} instead of the ${PATTERN_LABEL[day.calendarPattern]}.`;
  } else {
    // A public holiday on the weekday it falls on: the timetable is the
    // ordinary one, but the day is still a day off.
    body = `${subject} runs the usual ${PATTERN_LABEL[day.calendarPattern]}.`;
  }
  return {
    title: isHoliday ? `Public holiday ${when}` : `Special timetable ${when}`,
    body: holiday?.name ? `${holiday.name} — ${body}` : body,
    tone: isHoliday ? 'holiday' : 'warning',
    holidayName: holiday?.name ?? null,
  };
}
