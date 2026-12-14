/**
 * When an event is over, and how its dates read. Shared by lists, cards, event pages,
 * link previews and (through `eventEndSql`) every database query, so an event can never
 * be hidden in one place and listed as current in another.
 */
import { addDays, dateKey, formatDayNumber, formatMonthShort, formatWeekday, relativeDay, saMidnight } from './time';

export interface EventTimes {
  starts_at: Date;
  ends_at: Date | null;
  all_day: boolean;
  time_tbc: boolean;
}

/** How long a timed event with no end time is assumed to run. */
export const DEFAULT_EVENT_HOURS = 6;
const HOUR_MS = 3_600_000;

/**
 * The moment an event is over.
 * - With an end time (after the start): that time.
 * - All-day or time-to-be-confirmed, with no end: the end of its day (midnight, South African time).
 * - Timed, with no end: six hours after it starts.
 */
export function effectiveEnd(e: EventTimes): Date {
  if (e.ends_at && e.ends_at.getTime() > e.starts_at.getTime()) return e.ends_at;
  if (e.all_day || e.time_tbc) return saMidnight(addDays(dateKey(e.starts_at), 1));
  return new Date(e.starts_at.getTime() + DEFAULT_EVENT_HOURS * HOUR_MS);
}

export const hasEnded = (e: EventTimes, now: Date = new Date()): boolean => effectiveEnd(e).getTime() <= now.getTime();

/**
 * SQL for the same moment, for an events table aliased `alias`. Keep it in step with `effectiveEnd`.
 * Returns plain SQL text (no user input), for `sql.raw`.
 */
export function eventEndSql(alias = 'e'): string {
  const a = alias ? `${alias}.` : '';
  return `(case
    when ${a}ends_at > ${a}starts_at then ${a}ends_at
    when ${a}all_day or ${a}time_tbc then ((((${a}starts_at at time zone 'Africa/Johannesburg')::date + 1)::timestamp) at time zone 'Africa/Johannesburg')
    else ${a}starts_at + interval '${DEFAULT_EVENT_HOURS} hours'
  end)`;
}

/** The South African calendar day an event last runs on ('YYYY-MM-DD'). An end at exactly midnight belongs to the day before. */
export function lastDayKey(e: EventTimes): string {
  if (!e.ends_at || e.ends_at.getTime() <= e.starts_at.getTime()) return dateKey(e.starts_at);
  return dateKey(new Date(e.ends_at.getTime() - 1));
}

/**
 * True when an event runs over more than one day (a festival, a show's season, a week-long market).
 * A night out that runs past midnight (say 20:00 to 04:00) is still one event night, not two days.
 */
export function isMultiDay(e: EventTimes): boolean {
  if (!e.ends_at) return false;
  if (lastDayKey(e) === dateKey(e.starts_at)) return false;
  return e.ends_at.getTime() - e.starts_at.getTime() > 18 * HOUR_MS;
}

/** The last day as a Date (noon, South African time) for formatting. */
export const lastDay = (e: EventTimes): Date => new Date(`${lastDayKey(e)}T12:00:00+02:00`);

/** 'Thu 3 Dec', built from parts so it reads the same on every server (some ICU builds give 'Thu, 03 Dec'). */
export function shortDay(d: Date): string {
  const m = formatMonthShort(d);
  return `${formatWeekday(d)} ${formatDayNumber(d)} ${m.charAt(0)}${m.slice(1).toLowerCase()}`;
}

/** 'Thu 3 Dec – Thu 24 Dec' for multi-day events, otherwise 'Fri 18 Dec'. */
export function dateRangeLabel(e: EventTimes): string {
  return isMultiDay(e) ? `${shortDay(e.starts_at)} – ${shortDay(lastDay(e))}` : shortDay(e.starts_at);
}

/** Parts for the coloured date block on cards: one day, or a start and end day. */
export function dateBlock(e: EventTimes): { multi: false; weekday: string; day: string; month: string } | { multi: true; from: { day: string; month: string }; to: { day: string; month: string } } {
  if (!isMultiDay(e)) return { multi: false, weekday: formatWeekday(e.starts_at), day: formatDayNumber(e.starts_at), month: formatMonthShort(e.starts_at) };
  const end = lastDay(e);
  return {
    multi: true,
    from: { day: formatDayNumber(e.starts_at), month: formatMonthShort(e.starts_at) },
    to: { day: formatDayNumber(end), month: formatMonthShort(end) },
  };
}

/** 'Today', 'Tomorrow' or 'Sat 21 Nov' for the last day. */
export const relativeLastDay = (e: EventTimes, now: Date = new Date()): string => relativeDay(lastDay(e), now);
