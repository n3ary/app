// @vitest-environment jsdom
/*
 * The service-day banner.
 *
 * A rider on a public holiday needs to know two things: that the day is a
 * holiday, and which timetable runs. The banner has to say both, and it
 * has to look different from a plain timetable change -- the red calendar
 * is what marks the day as a holiday at a glance.
 */
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/svelte';
import ServiceDayNotice from './ServiceDayNotice.svelte';

const HOLIDAY = {
  date: '20261130',
  kind: 'holiday' as const,
  name: 'Sfântul Apostol Andrei',
};

describe('ServiceDayNotice', () => {
  it('renders nothing on an ordinary day', () => {
    const { container } = render(ServiceDayNotice, {
      props: { day: { pattern: 'weekday', calendarPattern: 'weekday', exceptional: false, holiday: null } },
    });
    expect(container.textContent?.trim()).toBe('');
  });

  it('names the holiday and the timetable that runs', () => {
    const { container } = render(ServiceDayNotice, {
      props: {
        day: {
          pattern: 'sunday',
          calendarPattern: 'weekday',
          exceptional: true,
          holiday: HOLIDAY,
        },
      },
    });
    const text = container.textContent ?? '';
    expect(text).toContain('Public holiday today');
    expect(text).toContain('Sfântul Apostol Andrei');
    expect(text).toContain('Sunday timetable');
  });

  it('keeps a non-holiday timetable change on the warning treatment', () => {
    const { container } = render(ServiceDayNotice, {
      props: {
        day: {
          pattern: 'sunday',
          calendarPattern: 'weekday',
          exceptional: true,
          holiday: null,
        },
      },
    });
    const text = container.textContent ?? '';
    expect(text).toContain('Special timetable today');
    expect(text).not.toContain('Public holiday');
  });

  it('says when no service runs', () => {
    const { container } = render(ServiceDayNotice, {
      props: {
        day: { pattern: null, calendarPattern: 'weekday', exceptional: true, holiday: null },
      },
    });
    expect(container.textContent).toContain('No service runs on today.');
  });
});
