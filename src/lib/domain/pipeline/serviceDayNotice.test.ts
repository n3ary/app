/*
 * The service-day notice.
 *
 * The banner has to answer two questions at once: "does the timetable
 * differ from the ordinary week?" and "which day is this?". The second one
 * is why a public holiday gets its own red calendar — "Today runs the
 * Sunday timetable" is puzzling on a Monday, "Today is Sfântul Andrei and
 * it runs the Sunday timetable" is not.
 */
import { describe, expect, it } from 'vitest';
import { serviceDayNotice } from './serviceDayNotice';

const HOLIDAY = { date: '20261130', kind: 'holiday' as const, name: 'Sfântul Apostol Andrei' };
const SPECIAL = { date: '20261128', kind: 'special' as const, name: null };

describe('serviceDayNotice', () => {
  it('says nothing about an ordinary day', () => {
    expect(
      serviceDayNotice({ pattern: 'weekday', calendarPattern: 'weekday', exceptional: false, holiday: null }),
    ).toBeNull();
  });

  it('says nothing while the day is still loading', () => {
    expect(serviceDayNotice(null)).toBeNull();
  });

  it('marks a public holiday with the holiday tone', () => {
    const notice = serviceDayNotice({
      pattern: 'sunday',
      calendarPattern: 'weekday',
      exceptional: true,
      holiday: HOLIDAY,
    });
    expect(notice?.tone).toBe('holiday');
    expect(notice?.title).toBe('Public holiday today');
    expect(notice?.holidayName).toBe('Sfântul Apostol Andrei');
  });

  it('names the holiday in the body', () => {
    const notice = serviceDayNotice({
      pattern: 'sunday',
      calendarPattern: 'weekday',
      exceptional: true,
      holiday: HOLIDAY,
    });
    expect(notice?.body).toContain('Sfântul Apostol Andrei');
    expect(notice?.body).toContain('Sunday timetable');
  });

  it('keeps a non-holiday special day on the warning tone', () => {
    const notice = serviceDayNotice({
      pattern: 'saturday',
      calendarPattern: 'weekday',
      exceptional: true,
      holiday: SPECIAL,
    });
    expect(notice?.tone).toBe('warning');
    expect(notice?.title).toBe('Special timetable today');
  });

  it('announces a holiday even when the timetable does not change', () => {
    // The operator happens to run the ordinary timetable for this holiday.
    // It is still a day off, so the rider should see that.
    const notice = serviceDayNotice({
      pattern: 'weekday',
      calendarPattern: 'weekday',
      exceptional: false,
      holiday: HOLIDAY,
    });
    expect(notice?.tone).toBe('holiday');
    expect(notice?.body).toContain('the usual weekday (Mon–Fri) timetable');
  });

  it('says nothing about an operator day that changes nothing', () => {
    // The operator marks the day, but its timetable is the ordinary one.
    // There is nothing to tell the rider about it.
    expect(
      serviceDayNotice({
        pattern: 'saturday',
        calendarPattern: 'saturday',
        exceptional: false,
        holiday: SPECIAL,
      }),
    ).toBeNull();
  });

  it('says when no service runs at all', () => {
    const notice = serviceDayNotice({
      pattern: null,
      calendarPattern: 'weekday',
      exceptional: true,
      holiday: null,
    });
    expect(notice?.body).toBe('No service runs on today.');
  });  it('names the date the way the caller asked', () => {
    const notice = serviceDayNotice(
      { pattern: 'sunday', calendarPattern: 'weekday', exceptional: true, holiday: null },
      'tomorrow',
    );
    expect(notice?.title).toBe('Special timetable tomorrow');
    expect(notice?.body).toContain('Tomorrow runs');
  });

  it('falls back to a generic title when the feed publishes no name', () => {
    const notice = serviceDayNotice({
      pattern: 'sunday',
      calendarPattern: 'weekday',
      exceptional: true,
      holiday: { date: '20261130', kind: 'holiday', name: null },
    });
    expect(notice?.tone).toBe('holiday');
    expect(notice?.holidayName).toBeNull();
    expect(notice?.body).not.toContain('—');
  });
});
