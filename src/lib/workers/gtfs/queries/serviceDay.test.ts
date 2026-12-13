/*
 * The feed's service day on a public holiday.
 *
 * The scenario is the Cluj-Napoca feed: three services (LV = Mon–Fri,
 * S = Saturday, D = Sunday) and a `calendar_dates` exception that swaps the
 * weekday service for the Sunday one on a holiday. Reading only
 * `calendar.txt` the holiday looks like an ordinary Monday; with the
 * exception it resolves to the Sunday timetable, which is what the operator
 * actually runs.
 */
import { describe, expect, it } from 'vitest';
import sqlite3InitModule, { type Database } from '@sqlite.org/sqlite-wasm';
import { getServiceDay } from './serviceDay';

const DDL = `
  CREATE TABLE calendar (
    service_id TEXT NOT NULL,
    monday INTEGER NOT NULL, tuesday INTEGER NOT NULL, wednesday INTEGER NOT NULL,
    thursday INTEGER NOT NULL, friday INTEGER NOT NULL, saturday INTEGER NOT NULL,
    sunday INTEGER NOT NULL,
    start_date TEXT NOT NULL, end_date TEXT NOT NULL
  );
  CREATE TABLE calendar_dates (
    service_id TEXT NOT NULL, date TEXT NOT NULL, exception_type INTEGER NOT NULL
  );
`;

/**
 * The holiday marker table — a producer extension, so it is absent from
 * feeds that do not publish it.
 */
const HOLIDAY_DDL = `
  CREATE TABLE _holidays (
    date TEXT NOT NULL, kind TEXT NOT NULL, name TEXT
  );
`;

/** The Cluj-Napoca week: LV weekdays, S Saturday, D Sunday. */
const SERVICES = [
  ['LV', 1, 1, 1, 1, 1, 0, 0],
  ['S', 0, 0, 0, 0, 0, 1, 0],
  ['D', 0, 0, 0, 0, 0, 0, 1],
] as const;

const START = '20261130';
const END = '20270529';

async function makeDb(
  exceptions: Array<[string, string, number]> = [],
  holidays: Array<[string, string, string | null]> = [],
): Promise<Database> {
  const sqlite3 = await sqlite3InitModule();
  const db = new sqlite3.oo1.DB(':memory:');
  db.exec(DDL);
  for (const [id, mon, tue, wed, thu, fri, sat, sun] of SERVICES) {
    db.exec({
      sql: 'INSERT INTO calendar VALUES (?,?,?,?,?,?,?,?,?,?);',
      bind: [id, mon, tue, wed, thu, fri, sat, sun, START, END],
    });
  }
  for (const [id, date, type] of exceptions) {
    db.exec({
      sql: 'INSERT INTO calendar_dates VALUES (?,?,?);',
      bind: [id, date, type],
    });
  }
  // The marker table is optional — only create it when the feed has rows.
  if (holidays.length > 0) {
    db.exec(HOLIDAY_DDL);
    for (const [date, kind, name] of holidays) {
      db.exec({
        sql: 'INSERT INTO _holidays VALUES (?,?,?);',
        bind: [date, kind, name],
      });
    }
  }
  return db as unknown as Database;
}

describe('getServiceDay', () => {
  it('resolves a public holiday to the Sunday timetable', async () => {
    // Mon 30 Nov 2026 — the operator swaps the weekday service for the
    // Sunday one: remove LV, add D.
    const db = await makeDb([['LV', '20261130', 2], ['D', '20261130', 1]]);
    const day = getServiceDay(db, '20261130');
    expect(day.pattern).toBe('sunday');
    expect(day.calendarPattern).toBe('weekday');
    expect(day.exceptional).toBe(true);
    db.close();
  });

  it('resolves the day after a public holiday the same way', async () => {
    // Tue 1 Dec 2026 — National Day, same swap.
    const db = await makeDb([['LV', '20261201', 2], ['D', '20261201', 1]]);
    expect(getServiceDay(db, '20261201').pattern).toBe('sunday');
    db.close();
  });

  it('leaves an ordinary weekday alone', async () => {
    // Wed 2 Dec 2026, the day after the holiday.
    const db = await makeDb([['LV', '20261130', 2], ['D', '20261130', 1]]);
    const day = getServiceDay(db, '20261202');
    expect(day.pattern).toBe('weekday');
    expect(day.calendarPattern).toBe('weekday');
    expect(day.exceptional).toBe(false);
    db.close();
  });

  it('leaves an ordinary weekend alone', async () => {
    const db = await makeDb([['LV', '20261130', 2], ['D', '20261130', 1]]);
    expect(getServiceDay(db, '20261205').pattern).toBe('saturday');
    expect(getServiceDay(db, '20261205').exceptional).toBe(false);
    expect(getServiceDay(db, '20261206').pattern).toBe('sunday');
    // A Sunday that runs the Sunday timetable is not a special day.
    expect(getServiceDay(db, '20261206').exceptional).toBe(false);
    db.close();
  });

  it('reports no service on a date the feed does not cover', async () => {
    const db = await makeDb();
    const day = getServiceDay(db, '20270530');
    expect(day.pattern).toBeNull();
    expect(day.exceptional).toBe(false);
    db.close();
  });

  it('reports a suspended day as special with no timetable', async () => {
    // The operator cancels the whole day: remove LV and add nothing.
    const db = await makeDb([['LV', '20261130', 2]]);
    const day = getServiceDay(db, '20261130');
    expect(day.pattern).toBeNull();
    expect(day.exceptional).toBe(true);
    db.close();
  });
});

describe('the holiday marker', () => {
  it('reads the holiday the feed marks for the date', async () => {
    const db = await makeDb(
      [['LV', '20261130', 2], ['D', '20261130', 1]],
      [['20261130', 'holiday', 'Sfântul Apostol Andrei']],
    );
    const day = getServiceDay(db, '20261130');
    expect(day.holiday).toEqual({
      date: '20261130',
      kind: 'holiday',
      name: 'Sfântul Apostol Andrei',
    });
    db.close();
  });

  it('reads a nameless holiday', async () => {
    const db = await makeDb([], [['20261130', 'holiday', '']]);
    expect(getServiceDay(db, '20261130').holiday?.name).toBeNull();
    db.close();
  });

  it('separates an operator day from a public holiday', async () => {
    const db = await makeDb([], [['20261128', 'special', null]]);
    expect(getServiceDay(db, '20261128').holiday?.kind).toBe('special');
    db.close();
  });

  it('leaves an unmarked date without a holiday', async () => {
    const db = await makeDb([], [['20261130', 'holiday', 'X']]);
    expect(getServiceDay(db, '20261202').holiday).toBeNull();
    db.close();
  });

  it('works on a feed that does not publish the marker at all', async () => {
    // The table is a producer extension — its absence is not an error.
    const db = await makeDb([['LV', '20261130', 2], ['D', '20261130', 1]]);
    const day = getServiceDay(db, '20261130');
    expect(day.pattern).toBe('sunday');
    expect(day.holiday).toBeNull();
    db.close();
  });
});
