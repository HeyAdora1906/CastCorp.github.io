import { OAuth2Client } from "google-auth-library";
import { readFile, writeFile, mkdir, chmod } from "node:fs/promises";

const BOOKINGS_FILE = "/tmp/castcorp-bookings.json";

// ── Type Definitions ──────────────────────────────────────────────────────────

export interface BookingParams {
  name: string;
  email: string;
  needs: string;
  date: string;
  time: string;
  company?: string;
  phone?: string;
}

export interface BookingResult {
  success: boolean;
  calendarLink: string;
  bookingId: string;
  eventId?: string;
  error?: string;
}

export interface AvailableSlot {
  start: string;
  end: string;
}

export interface CalendarEvent {
  id: string;
  summary: string;
  start: string;
  end: string;
  attendees?: string[];
  meetLink?: string;
}

interface StoredBooking {
  bookingId: string;
  eventId?: string;
  name: string;
  email: string;
  needs: string;
  date: string;
  time: string;
  company?: string;
  phone?: string;
  calendarLink: string;
  created_at: string;
  cancelled?: boolean;
}

// ── Time parsing ────────────────────────────────────────────────────────────

/**
 * Convert free-text time like "10:00 AM", "2:30 PM", "14:00" into 24h "HH:MM".
 * @param offsetMinutes optional padding added to the parsed minutes (used for end time).
 */
function convertTimeTo24h(timeStr: string, offsetMinutes = 0): string {
  const t = timeStr.trim();

  // Already 24h: "14:00" or "14:00:00"
  const hh24 = t.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (hh24) {
    let h = parseInt(hh24[1], 10);
    let m = parseInt(hh24[2], 10) + offsetMinutes;
    if (h >= 24) h = 23;
    while (m >= 60) { h++; m -= 60; }
    if (h >= 24) h = 23;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  }

  // 12h with AM/PM: "10:00 AM", "2:30 PM", "10am", "2pm"
  const hh12 = t.match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM|am|pm|a\.m\.|p\.m\.)/i);
  if (hh12) {
    let h = parseInt(hh12[1], 10);
    const m = (hh12[2] ? parseInt(hh12[2], 10) : 0) + offsetMinutes;
    const meridian = hh12[3].toLowerCase().replace(/\./g, "");
    const isPM = meridian === "pm" || meridian === "p";

    if (isPM && h !== 12) h += 12;
    if (!isPM && h === 12) h = 0;

    let finalM = m;
    while (finalM >= 60) { h++; finalM -= 60; }
    if (h >= 24) h = 23;
    return `${String(h).padStart(2, "0")}:${String(finalM).padStart(2, "0")}`;
  }

  // Bare hour: "10", "14"
  const bare = t.match(/^(\d{1,2})$/);
  if (bare) {
    let h = parseInt(bare[1], 10);
    if (h >= 24) h = 23;
    let m = offsetMinutes;
    while (m >= 60) { h++; m -= 60; }
    if (h >= 24) h = 23;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  }

  // Fallback
  return "10:00";
}

// ── Date parsing ────────────────────────────────────────────────────────────

const DAYS_EN = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const DAYS_ES: Record<string, number> = {
  domingo: 0, lunes: 1, martes: 2, "miércoles": 3, miercoles: 3,
  jueves: 4, viernes: 5, "sábado": 6, sabado: 6,
};
const MONTHS_EN: Record<string, number> = {
  january: 0, february: 1, march: 2, april: 3, may: 4, june: 5,
  july: 6, august: 7, september: 8, october: 9, november: 10, december: 11,
  jan: 0, feb: 1, mar: 2, apr: 3, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
};
const MONTHS_ES: Record<string, number> = {
  enero: 0, febrero: 1, marzo: 2, abril: 3, mayo: 4, junio: 5,
  julio: 6, agosto: 7, septiembre: 8, octubre: 9, noviembre: 10, diciembre: 11,
  ene: 0, feb: 1, mar: 2, abr: 3, may: 4, jun: 5, jul: 6, ago: 7, sep: 8, oct: 9, nov: 10, dic: 11,
};

function isWeekend(d: Date): boolean {
  const day = d.getDay();
  return day === 0 || day === 6;
}

function nextBusinessDay(from: Date): Date {
  const d = new Date(from);
  d.setDate(d.getDate() + 1);
  while (isWeekend(d)) d.setDate(d.getDate() + 1);
  return d;
}

function addBusinessDays(from: Date, n: number): Date {
  let d = new Date(from);
  for (let i = 0; i < n; i++) d = nextBusinessDay(d);
  return d;
}

/** Return the current date in America/Bogota (Colombia Time, UTC-5), at midnight. */
function bogotaToday(): Date {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Bogota",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const parts = fmt.formatToParts(new Date());
  const month = parts.find(p => p.type === "month")!.value;
  const day = parts.find(p => p.type === "day")!.value;
  const year = parts.find(p => p.type === "year")!.value;
  return new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
}

/**
 * Parse free-text date strings and return YYYY-MM-DD.
 * Handles: "next Monday", "tomorrow", "today", "March 15", "15 de marzo", etc.
 * All relative dates are interpreted in America/Bogota timezone.
 * Falls back to 2 business days from now.
 */
function parseDate(dateStr: string): string {
  const s = dateStr.trim().toLowerCase().replace(/[.,]/g, "");

  const today = bogotaToday();

  // "today" / "hoy"
  if (s === "today" || s === "hoy") {
    return fmtDate(today);
  }

  // "tomorrow" / "mañana" / "manana"
  if (s === "tomorrow" || s === "mañana" || s === "manana") {
    return fmtDate(addDays(today, 1));
  }

  // "next Monday" / "next monday" / "próximo lunes" / "proximo lunes"
  const nextMatch = s.match(/^(?:next|pr[oó]ximo?)\s+(\w+)$/i);
  if (nextMatch) {
    const dayName = nextMatch[1].toLowerCase();
    return fmtDate(nextWeekday(today, dayName));
  }

  // Bare weekday: "Monday" / "lunes" (assume this week's or next)
  const dayNumEn = DAYS_EN.indexOf(s);
  if (dayNumEn >= 0) {
    return fmtDate(nextWeekday(today, s));
  }
  const dayNumEs = DAYS_ES[s];
  if (dayNumEs !== undefined) {
    return fmtDate(nextWeekdayByNum(today, dayNumEs));
  }

  // "March 15" / "Mar 15" / "15 de marzo" / "15 marzo"
  // English: "month day"
  const enMonthDay = s.match(/^(\w+)\s+(\d{1,2})(?:st|nd|rd|th)?$/);
  if (enMonthDay) {
    const m = MONTHS_EN[enMonthDay[1]];
    if (m !== undefined) {
      const d = parseInt(enMonthDay[2], 10);
      return fmtDate(new Date(today.getFullYear(), m, d));
    }
  }
  // Spanish: "day de month" or "day month"
  const esDayMonth = s.match(/^(\d{1,2})\s*(?:de\s+)?(\w+)$/);
  if (esDayMonth) {
    const m = MONTHS_ES[esDayMonth[2]];
    if (m !== undefined) {
      const d = parseInt(esDayMonth[1], 10);
      return fmtDate(new Date(today.getFullYear(), m, d));
    }
  }
  // "month day, year" or "month day year"
  const fullDate = s.match(/^(\w+)\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})$/);
  if (fullDate) {
    const m = MONTHS_EN[fullDate[1]] ?? MONTHS_ES[fullDate[1]];
    if (m !== undefined) {
      return fmtDate(new Date(parseInt(fullDate[3], 10), m, parseInt(fullDate[2], 10)));
    }
  }

  // ISO-ish: "2025-03-15" or "2025/03/15" or "03/15/2025" or "15/03/2025"
  const iso = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (iso) {
    return fmtDate(new Date(parseInt(iso[1], 10), parseInt(iso[2], 10) - 1, parseInt(iso[3], 10)));
  }
  const us = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (us) {
    return fmtDate(new Date(parseInt(us[3], 10), parseInt(us[1], 10) - 1, parseInt(us[2], 10)));
  }

  // Fallback: 2 business days from now
  return fmtDate(addBusinessDays(today, 2));
}

function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

function fmtDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function nextWeekday(from: Date, dayName: string): Date {
  const target = DAYS_EN.indexOf(dayName);
  if (target < 0) return addBusinessDays(from, 2);
  return nextWeekdayByNum(from, target);
}

function nextWeekdayByNum(from: Date, target: number): Date {
  const current = from.getDay();
  let diff = target - current;
  if (diff <= 0) diff += 7;
  return addDays(from, diff);
}

// ── Business Hours ──────────────────────────────────────────────────────────

const BUSINESS_HOURS_START = 8;  // 8:00 AM Colombia Time
const BUSINESS_HOURS_END = 17;   // 5:00 PM Colombia Time
const SLOT_DURATION_MINUTES = 60; // 1-hour consultations

/**
 * Validate whether a given date+time falls within business hours (M-F, 8AM-5PM Colombia Time).
 */
export function isWithinBusinessHours(dateStr: string, timeStr: string): boolean {
  const resolvedDate = parseDate(dateStr);
  const time24h = convertTimeTo24h(timeStr);
  const [hour, minute] = time24h.split(":").map(Number);

  // Check weekend
  const [y, m, d] = resolvedDate.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  if (isWeekend(date)) return false;

  // Check business hour range
  const totalMinutes = hour * 60 + minute;
  const startMinutes = BUSINESS_HOURS_START * 60;
  const endMinutes = BUSINESS_HOURS_END * 60;

  // Meeting must start at or after 8:00 and end by 17:00 (1 hour meeting)
  const meetingEnd = totalMinutes + SLOT_DURATION_MINUTES;
  return totalMinutes >= startMinutes && meetingEnd <= endMinutes;
}

/**
 * Return all valid time-slot start times (HH:MM) within business hours for a given date.
 * Returns empty array for weekends. Slots are 1 hour each: 8:00, 9:00, ..., 16:00.
 */
export function getAvailableSlots(dateStr: string): string[] {
  const resolvedDate = parseDate(dateStr);
  const [y, m, d] = resolvedDate.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  if (isWeekend(date)) return [];

  const slots: string[] = [];
  for (let hour = BUSINESS_HOURS_START; hour < BUSINESS_HOURS_END; hour++) {
    // 1-hour slots: only on the hour
    if (hour * 60 + SLOT_DURATION_MINUTES <= BUSINESS_HOURS_END * 60) {
      slots.push(`${String(hour).padStart(2, "0")}:00`);
    }
  }
  return slots;
}

// ── OAuth helper ────────────────────────────────────────────────────────────

function getOAuthClient(): OAuth2Client {
  const auth = new OAuth2Client(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
  );
  auth.setCredentials({
    refresh_token: process.env.GOOGLE_REFRESH_TOKEN,
  });
  return auth;
}

function getCalendarId(): string {
  return process.env.GOOGLE_CALENDAR_ID || "primary";
}

async function getAccessToken(): Promise<string> {
  const auth = getOAuthClient();
  const tokenRes = await auth.getAccessToken();
  const token = tokenRes.token;
  if (!token) throw new Error("No access token returned — missing refresh token");
  return token;
}

// ── Calendar Availability ───────────────────────────────────────────────────

/**
 * Check real calendar availability for a given date using the Google Calendar free/busy API.
 * Returns whether the date is fully free and lists any conflicting busy periods.
 */
export async function checkAvailability(
  dateStr: string,
): Promise<{ available: boolean; conflicts: Array<{ start: string; end: string }> }> {
  try {
    const resolvedDate = parseDate(dateStr);
    const calendarId = getCalendarId();

    // Full day in Colombia Time (UTC-5)
    const timeMin = `${resolvedDate}T00:00:00-05:00`;
    const timeMax = `${resolvedDate}T23:59:59-05:00`;

    const auth = getOAuthClient();
    const response = await auth.request({
      method: "POST",
      url: `https://www.googleapis.com/calendar/v3/freeBusy`,
      data: {
        timeMin,
        timeMax,
        items: [{ id: calendarId }],
      },
    });

    const data = response.data as any;
    const busyPeriods: Array<{ start: string; end: string }> =
      data?.calendars?.[calendarId]?.busy ?? [];

    return {
      available: busyPeriods.length === 0,
      conflicts: busyPeriods,
    };
  } catch (err: any) {
    // Graceful fallback: if the freeBusy API is unavailable (scope, network, etc.),
    // treat the date as available and let the event creation handle conflicts
    console.warn("Calendar availability check failed (non-blocking):", err.message || err);
    return { available: true, conflicts: [] };
  }
}

/**
 * Return real available time slots for a date by combining business hours with
 * Google Calendar free/busy data. Returns AvailableSlot[] with start/end times.
 */
export async function getAvailabilityDate(dateStr: string): Promise<AvailableSlot[]> {
  const businessSlots = getAvailableSlots(dateStr);
  if (businessSlots.length === 0) return [];

  try {
    const resolvedDate = parseDate(dateStr);
    const calendarId = getCalendarId();

    const timeMin = `${resolvedDate}T00:00:00-05:00`;
    const timeMax = `${resolvedDate}T23:59:59-05:00`;

    const auth = getOAuthClient();
    const response = await auth.request({
      method: "POST",
      url: `https://www.googleapis.com/calendar/v3/freeBusy`,
      data: {
        timeMin,
        timeMax,
        items: [{ id: calendarId }],
      },
    });

    const gdata = response.data as any;
    const busyPeriods: Array<{ start: string; end: string }> =
      gdata?.calendars?.[calendarId]?.busy ?? [];

    // Convert busy periods to Bogota-time minutes-of-day for overlap checking
    const busyRanges = busyPeriods.map(bp => {
      const startLocal = toBogotaMinutes(bp.start);
      const endLocal = toBogotaMinutes(bp.end);
      return { start: startLocal, end: endLocal };
    });

    // Filter business-hour slots that don't overlap with any busy period
    const available: AvailableSlot[] = [];
    for (const slotStart of businessSlots) {
      const [sh, sm] = slotStart.split(":").map(Number);
      const slotStartMin = sh * 60 + sm;
      const slotEndMin = slotStartMin + SLOT_DURATION_MINUTES;

      const hasConflict = busyRanges.some(
        br => slotStartMin < br.end && slotEndMin > br.start,
      );

      if (!hasConflict) {
        const endH = Math.floor(slotEndMin / 60);
        const endM = slotEndMin % 60;
        available.push({
          start: slotStart,
          end: `${String(endH).padStart(2, "0")}:${String(endM).padStart(2, "0")}`,
        });
      }
    }

    return available;
  } catch (err: any) {
    // Graceful fallback: if the freeBusy API fails, return all business-hour slots
    console.warn("Calendar availability check failed (non-blocking):", err.message || err);
    return businessSlots.map(slotStart => {
      const [sh, sm] = slotStart.split(":").map(Number);
      const endMin = sh * 60 + sm + SLOT_DURATION_MINUTES;
      const endH = Math.floor(endMin / 60);
      const endM = endMin % 60;
      return {
        start: slotStart,
        end: `${String(endH).padStart(2, "0")}:${String(endM).padStart(2, "0")}`,
      };
    });
  }
}

/** Parse an ISO datetime string and return the local Bogota minute-of-day. */
function toBogotaMinutes(isoStr: string): number {
  const d = new Date(isoStr);
  // Convert UTC to Bogota time (UTC-5)
  const bogotaOffset = -5 * 60;
  const localMinutes = d.getUTCHours() * 60 + d.getUTCMinutes() + bogotaOffset;
  // Normalize to 0-1440 range
  return ((localMinutes % 1440) + 1440) % 1440;
}

// ── List Events ─────────────────────────────────────────────────────────────

/**
 * List all events on the calendar for a given date.
 */
export async function listEvents(dateStr: string): Promise<CalendarEvent[]> {
  const resolvedDate = parseDate(dateStr);
  const calendarId = getCalendarId();
  const auth = getOAuthClient();

  const timeMin = `${resolvedDate}T00:00:00-05:00`;
  const timeMax = `${resolvedDate}T23:59:59-05:00`;

  const response = await auth.request({
    method: "GET",
    url: `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events`,
    params: {
      timeMin,
      timeMax,
      singleEvents: "true",
      orderBy: "startTime",
    },
  });

  const data = response.data as any;
  const items: unknown[] = data?.items ?? [];

  return items.map((item: any) => ({
    id: item.id ?? "",
    summary: item.summary ?? "",
    start: item.start?.dateTime ?? item.start?.date ?? "",
    end: item.end?.dateTime ?? item.end?.date ?? "",
    attendees: item.attendees?.map((a: any) => a.email) ?? [],
    meetLink:
      item.conferenceData?.entryPoints?.find(
        (ep: any) => ep.entryPointType === "video",
      )?.uri ?? undefined,
  }));
}

// ── Booking persistence ─────────────────────────────────────────────────────

async function loadBookings(): Promise<StoredBooking[]> {
  try {
    const raw = await readFile(BOOKINGS_FILE, "utf8");
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

async function saveBookings(bookings: StoredBooking[]): Promise<void> {
  await mkdir("/tmp", { recursive: true });
  await writeFile(BOOKINGS_FILE, JSON.stringify(bookings, null, 2), "utf8");
  // Set restrictive permissions to avoid world-readable PII
  try { await chmod(BOOKINGS_FILE, 0o600); } catch { /* ignore */ }
}

async function getBooking(bookingId: string): Promise<StoredBooking | undefined> {
  const bookings = await loadBookings();
  return bookings.find(b => b.bookingId === bookingId && !b.cancelled);
}

async function saveBooking(
  params: BookingParams,
  meetLink: string,
  bookingId: string,
  eventId?: string,
): Promise<void> {
  const bookings = await loadBookings();
  bookings.push({
    ...params,
    bookingId,
    eventId,
    calendarLink: meetLink,
    created_at: new Date().toISOString(),
  });
  await saveBookings(bookings);
}

// ── Main: create real Google Calendar event ─────────────────────────────────

/**
 * Create a Google Calendar event for a consultation booking.
 * Validates business hours and checks real availability before creating.
 */
export async function createCalendarEvent(
  params: BookingParams,
): Promise<BookingResult> {
  const bookingId = crypto.randomUUID();

  // Validate email format server-side
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (params.email && !emailRegex.test(params.email)) {
    return { success: false, bookingId: "", calendarLink: "", error: "Invalid email address format." };
  }

  try {
    // Resolve free-text date/time into concrete values
    const resolvedDate = parseDate(params.date);
    const startTime = convertTimeTo24h(params.time);
    const endTime = convertTimeTo24h(params.time, SLOT_DURATION_MINUTES);

    // ── Business hours validation ──
    if (!isWithinBusinessHours(params.date, params.time)) {
      return {
        success: false,
        calendarLink: "",
        bookingId,
        error:
          "The requested time is outside business hours (Monday–Friday, 8:00 AM – 5:00 PM Colombia Time). Please choose another time.",
      };
    }

    // ── Real availability check ──
    const availability = await checkAvailability(params.date);
    if (!availability.available) {
      // Check if our specific slot is free among the conflicts
      const [sh, sm] = startTime.split(":").map(Number);
      const slotStartMin = sh * 60 + sm;
      const slotEndMin = slotStartMin + SLOT_DURATION_MINUTES;

      const hasConflict = availability.conflicts.some(conflict => {
        const cStart = toBogotaMinutes(conflict.start);
        const cEnd = toBogotaMinutes(conflict.end);
        return slotStartMin < cEnd && slotEndMin > cStart;
      });

      if (hasConflict) {
        return {
          success: false,
          calendarLink: "",
          bookingId,
          error:
            "The requested time slot is not available. There is a conflicting event on the calendar. Please choose another time.",
        };
      }
    }

    // Create OAuth2 client using env credentials
    const auth = getOAuthClient();
    await auth.getAccessToken(); // ensure token is fresh

    const calendarId = getCalendarId();

    const event = {
      summary: `Cast.Corp Consultation — ${params.name}`,
      description:
        `Consultation with Cast.Corp\n\n` +
        `Name: ${params.name}\n` +
        `Email: ${params.email}\n` +
        `Topic: ${params.needs}\n` +
        (params.company ? `Company: ${params.company}\n` : "") +
        (params.phone ? `Phone: ${params.phone}\n` : "") +
        `Date: ${params.date} (resolved: ${resolvedDate})\n` +
        `Time: ${params.time}`,
      start: {
        dateTime: `${resolvedDate}T${startTime}:00`,
        timeZone: "America/Bogota",
      },
      end: {
        dateTime: `${resolvedDate}T${endTime}:00`,
        timeZone: "America/Bogota",
      },
      attendees: [{ email: params.email, displayName: params.name }],
      conferenceData: {
        createRequest: {
          requestId: bookingId,
          conferenceSolutionKey: { type: "hangoutsMeet" },
        },
      },
    };

    const response = await auth.request({
      method: "POST",
      url: `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events`,
      params: { conferenceDataVersion: "1", sendUpdates: "all" },
      data: event,
    });

    const eventData = response.data as any;
    const eventId = eventData?.id as string | undefined;

    const meetLink =
      eventData?.conferenceData?.entryPoints?.find(
        (ep: any) => ep.entryPointType === "video",
      )?.uri || "";

    await saveBooking(params, meetLink, bookingId, eventId);

    return { success: true, calendarLink: meetLink, bookingId, eventId };
  } catch (err) {
    // Graceful fallback: save booking without Meet link
    console.error("Calendar booking failed:", err);
    await saveBooking(params, "", bookingId);
    return {
      success: false,
      calendarLink: "",
      bookingId,
      error: "Unable to create booking. Please try again or contact us directly.",
    };
  }
}

// ── Reschedule & Cancel ────────────────────────────────────────────────────

/**
 * Reschedule an existing booking to a new date and time.
 * Updates the Google Calendar event and the local booking record.
 */
export async function rescheduleEvent(
  bookingId: string,
  newDate: string,
  newTime: string,
): Promise<BookingResult> {
  try {
    const booking = await getBooking(bookingId);
    if (!booking) {
      return {
        success: false,
        calendarLink: "",
        bookingId,
        error: "Booking not found.",
      };
    }

    if (!booking.eventId) {
      return {
        success: false,
        calendarLink: "",
        bookingId,
        error: "Booking has no associated calendar event — cannot reschedule.",
      };
    }

    // Validate new time
    if (!isWithinBusinessHours(newDate, newTime)) {
      return {
        success: false,
        calendarLink: "",
        bookingId,
        error:
          "The requested time is outside business hours (Monday–Friday, 8:00 AM – 5:00 PM Colombia Time). Please choose another time.",
      };
    }

    // Check availability for new slot
    const availability = await checkAvailability(newDate);
    const resolvedDate = parseDate(newDate);
    const startTime = convertTimeTo24h(newTime);
    const endTime = convertTimeTo24h(newTime, SLOT_DURATION_MINUTES);

    const [sh, sm] = startTime.split(":").map(Number);
    const slotStartMin = sh * 60 + sm;
    const slotEndMin = slotStartMin + SLOT_DURATION_MINUTES;

    const hasConflict = availability.conflicts.some(conflict => {
      const cStart = toBogotaMinutes(conflict.start);
      const cEnd = toBogotaMinutes(conflict.end);
      return slotStartMin < cEnd && slotEndMin > cStart;
    });

    if (hasConflict) {
      return {
        success: false,
        calendarLink: "",
        bookingId,
        error:
          "The requested time slot is not available. There is a conflicting event on the calendar. Please choose another time.",
      };
    }

    const auth = getOAuthClient();
    const calendarId = getCalendarId();

    const patchData = {
      start: {
        dateTime: `${resolvedDate}T${startTime}:00`,
        timeZone: "America/Bogota",
      },
      end: {
        dateTime: `${resolvedDate}T${endTime}:00`,
        timeZone: "America/Bogota",
      },
    };

    const response = await auth.request({
      method: "PATCH",
      url: `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(booking.eventId)}`,
      params: { sendUpdates: "all" },
      data: patchData,
    });

    const resData = response.data as any;
    const meetLink =
      resData?.conferenceData?.entryPoints?.find(
        (ep: any) => ep.entryPointType === "video",
      )?.uri || booking.calendarLink;

    // Update booking record
    const bookings = await loadBookings();
    const idx = bookings.findIndex(b => b.bookingId === bookingId);
    if (idx >= 0) {
      bookings[idx].date = newDate;
      bookings[idx].time = newTime;
      bookings[idx].calendarLink = meetLink;
    }
    await saveBookings(bookings);

    return { success: true, calendarLink: meetLink, bookingId, eventId: booking.eventId };
  } catch (err) {
    console.error("Calendar reschedule failed:", err);
    return {
      success: false,
      calendarLink: "",
      bookingId,
      error: "Unable to reschedule. Please try again or contact us directly.",
    };
  }
}

/**
 * Cancel an existing booking by deleting the Google Calendar event
 * and marking the local booking as cancelled.
 */
export async function cancelEvent(
  bookingId: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    const booking = await getBooking(bookingId);
    if (!booking) {
      return { success: false, error: "Booking not found." };
    }

    if (booking.eventId) {
      const auth = getOAuthClient();
      const calendarId = getCalendarId();

      await auth.request({
        method: "DELETE",
        url: `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(booking.eventId)}`,
        params: { sendUpdates: "all" },
      });
    }

    // Mark booking as cancelled
    const bookings = await loadBookings();
    const idx = bookings.findIndex(b => b.bookingId === bookingId);
    if (idx >= 0) {
      bookings[idx].cancelled = true;
    }
    await saveBookings(bookings);

    return { success: true };
  } catch (err) {
    console.error("Calendar cancel failed:", err);
    return { success: false, error: "Unable to cancel booking. Please try again or contact us directly." };
  }
}
