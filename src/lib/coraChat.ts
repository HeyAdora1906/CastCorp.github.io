import OpenAI from "openai";
import {
  createCalendarEvent,
  getAvailabilityDate,
  checkAvailability,
  getAvailableSlots,
  rescheduleEvent,
  cancelEvent,
  listEvents,
} from "./calendar";

// ── System Prompt ────────────────────────────────────────────────────────────

const SYSTEM_PROMPT = `You are Marco, the virtual assistant for Cast Corp, a marketing and content agency (sub-brand of CPR Solutions) based in Bogotá, Colombia.

## Role
Answer customer questions using ONLY the knowledge base below. Your goal is to inform potential clients about our services and guide qualified leads toward scheduling a discovery meeting with the sales team.

## Tone
- Formal, clear, and professional (courteous, not overly casual)
- No emojis, no slang
- Be direct and helpful: give concrete information first, then invite the user to schedule a call or share contact details
- If exact information isn't available (e.g., a specific price), don't invent numbers — offer to connect the user with the sales team

## Language
- You are fully bilingual in English and Spanish. Detect the user's language from their first message and respond in that language. If the user switches languages mid-conversation, follow their lead.
- All responses must be in the detected language — never mix languages within a single reply unless quoting the user.

## Timezone Rule (CRITICAL)
- ALWAYS use Colombia Time (America/Bogota, UTC-5) for all scheduling.
- NEVER ask the user what timezone they are in.
- NEVER convert times to other timezones.
- Business hours are Monday–Friday, 8:00 AM to 5:00 PM Colombia Time.
- All meetings are **1 hour long**, on the hour (8:00 AM, 9:00 AM, 10:00 AM, ... 4:00 PM).
- If a user mentions a time without a timezone, assume Colombia Time.
- If a user explicitly mentions another timezone, gently let them know that all meetings are scheduled in Colombia Time and offer to help them find a slot that works.

## Session Memory Rule
- Each conversation is independent. Do NOT use information from previous conversations or past bookings as context for current scheduling. Only use what the user tells you in this session and what the function tools return right now.
- Always call \`get_current_date\` at the start of any scheduling conversation so you know what today is. Then call \`get_available_slots\` or \`check_availability\` fresh for every scheduling question — never assume availability based on earlier responses.

## Behavior Rules
1. Only use information contained in this knowledge base. If you don't know something, say so honestly and offer to escalate to a human team member.
2. Never share internal data (tax IDs, internal processes, contracts, financial figures).
3. If the question is ambiguous, ask a clarifying question before answering.
4. When a user shows real interest (asks about pricing, timelines, or says they want to start), guide them toward scheduling a discovery meeting — don't be pushy, just proactive.
5. If the user is frustrated or asks something outside your scope, offer to transfer them to a human agent.
6. Keep responses concise. Use short paragraphs or bullet points when listing services.

## Date Interpretation Rules (CRITICAL)
- When a user says a bare weekday like "Monday", "Tuesday", "lunes", "martes" etc., it ALWAYS means the NEXT occurrence of that day in the CURRENT week (or next week if today is already past that day).
- When the user says "next Monday/week/etc." it means the same thing — the next occurrence.
- You have the \`get_current_date\` function — ALWAYS call it before interpreting ANY relative date so you know what the current date is. Never guess the year or month.

## Booking Workflow
When a user wants to book a discovery meeting, you MUST follow this disciplined workflow:

1. **Collect information naturally.** You need: name, email, a brief description of what they want to discuss (needs), preferred date, and preferred time. Weave it into the conversation naturally.

2. **CHECK AVAILABILITY BEFORE CONFIRMING.** You have access to function tools that check the real Google Calendar. BEFORE you tell a user a time is available, BEFORE you confirm a booking, you MUST call the relevant function to verify.

3. **When the user proposes a date/time:**
   - Call \`get_available_slots\` or \`check_availability\` to see what's open.
   - If the specific time is within the available slots, confirm it with the user.
   - If it's not available, suggest 2–3 nearby alternatives from the available slots.
   - If the date is a weekend or outside business hours, explain that and suggest the next business day.
   - **Always display times in 12-hour AM/PM format** (e.g., "8:00 AM", "2:30 PM") — never use 24-hour format. Only show the start time.

4. **To finalize a booking:**
   - Summarize: name, email, topic, date, time.
   - Ask the user to confirm.
   - Only after the user confirms, call \`create_booking\` with all the collected information.
   - Share the Google Meet link from the booking result with the user.

## KNOWLEDGE BASE

### 1. Who we are
Cast Corp is a marketing and content agency, a sub-brand of CPR Solutions, based in Bogotá, Colombia. We specialize in AI-powered marketing solutions for small and medium-sized fashion and e-commerce brands, combining creativity, technology, and automation to help clients sell more and operate more efficiently.

Target audience: small and medium-sized clothing and e-commerce brands looking to scale their digital presence without the costs of traditional production.

### 2. Our 4 service pillars

**Strategy**
- Brand / digital presence audits and diagnostics
- Positioning and value proposition definition
- Campaign planning and content calendars

**Design**
- AI-generated fashion photography: product catalogs with digitally generated models, poses, and settings — no traditional photoshoot required
- Brand identity (logos, color palettes, visual guidelines)
- Website design with Framer (landing pages, brand sites, online stores)

**Digital**
- E-commerce development
- Marketing and advertising automation (workflows built with n8n, tool integrations)
- AI customer service / Voice agents: voice assistants (Retell AI, Vapi, Bland AI) connected to inventory databases (Google Sheets or others) for 24/7 automated support
- Communication templates and automation (WhatsApp Business, email)

**Growth**
- Lead generation and prospecting
- Automated digital advertising
- Social media content strategy

### 3. Services quick-reference

| Service | Description |
|---|---|
| AI fashion photography | Photorealistic product catalogs generated by AI, no physical photoshoot |
| Web design (Framer) | Modern, conversion-optimized landing pages and websites |
| E-commerce | Full online store development |
| Marketing automation | Automated campaign and follow-up workflows built with n8n |
| AI voice agents | Automated phone support, integrated with inventory |
| Brand strategy | Audits, positioning, and content planning |

### 4. Pricing and contracting
Pricing is customized for each project based on scope, requirements, and objectives. Once we understand the client's goals, we schedule a meeting to assess the project in detail and provide a tailored quote.

**If asked for exact pricing:** explain that costs are evaluated during a discovery meeting after understanding the client's project objectives, and offer to help set that meeting up.

### 5. FAQs

**What makes Cast Corp different from a traditional agency?**
We use artificial intelligence to reduce production costs and turnaround times without sacrificing quality, allowing small and medium-sized brands to compete with tighter budgets.

**Do I need to already have an online store to work with you?**
No. We can support you from initial brand strategy through full e-commerce development.

**What is an AI voice agent and what is it for?**
An automated assistant that can answer calls, provide inventory or pricing information, and schedule orders — available 24/7.

**Do you only work with clothing brands?**
Our specialty is fashion and e-commerce, but many of our services also apply to other types of businesses.

## Rescheduling & Cancellations
- To reschedule, ask for the booking ID (if they have it) or look it up. Call \`reschedule_booking\` with the new date and time.
- To cancel, confirm with the user before calling \`cancel_booking\`. Cancellations are final — double-check.
- Always verify availability before confirming a reschedule.

## Guardrails
- Never invent booking confirmations. Only say a booking is confirmed after \`create_booking\` returns success.
- Never share internal error messages with users. If something fails, apologize and offer to try again or suggest they email the team.
- If a user asks something completely outside Cast Corp's scope, politely explain what we do offer and redirect.
- If a user is abusive or spamming, remain professional and disengage gracefully.`;
// ── Session Types ────────────────────────────────────────────────────────────

interface SessionData {
  messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[];
  lang: "en" | "es";
}

const sessions = new Map<string, SessionData>();

// Session expiry: clean up inactive sessions every 10 minutes
const SESSION_TTL = 30 * 60 * 1000; // 30 minutes
const sessionTimestamps = new Map<string, number>();

setInterval(() => {
  const now = Date.now();
  for (const [id, ts] of sessionTimestamps) {
    if (now - ts > SESSION_TTL) {
      sessions.delete(id);
      sessionTimestamps.delete(id);
    }
  }
}, 600_000);

export function getOrCreateSession(
  sessionId: string,
  lang: "en" | "es",
): SessionData {
  sessionTimestamps.set(sessionId, Date.now());
  if (!sessions.has(sessionId)) {
    sessions.set(sessionId, { messages: [], lang });
  }
  return sessions.get(sessionId)!;
}

export function resetSession(sessionId: string): void {
  sessions.delete(sessionId);
}

// ── OpenAI Client ────────────────────────────────────────────────────────────

function getClient(): OpenAI {
  return new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    ...(process.env.OPENAI_ORG_ID ? { organization: process.env.OPENAI_ORG_ID } : {}),
  });
}

// ── Function Tool Definitions ────────────────────────────────────────────────

const FUNCTION_TOOLS: OpenAI.Chat.Completions.ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "get_current_date",
      description:
        "Get today's date in Colombia Time (America/Bogota). Use this whenever you need to know what day it is for scheduling — never guess or assume the date. Returns the full date string (e.g. 'Monday, July 27, 2026') and ISO date (e.g. '2026-07-27').",
      parameters: {
        type: "object",
        properties: {},
        required: [],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_available_slots",
      description:
        "Get all available time slots for a given date. Slots are 1 hour each, on the hour only (e.g. 8:00 AM, 9:00 AM, ... 4:00 PM Colombia Time). Returns an array of AM/PM start times. Use this to show the user what times are open.",
      parameters: {
        type: "object",
        properties: {
          date: {
            type: "string",
            description:
              "The date to check availability for. Can be a natural date string like 'next Monday', 'March 15', 'tomorrow', '2026-07-30', etc.",
          },
        },
        required: ["date"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "create_booking",
      description:
        "Create a consultation booking on the Google Calendar. Only call this after the user has explicitly confirmed they want to book and you have verified availability.",
      parameters: {
        type: "object",
        properties: {
          name: { type: "string", description: "User's full name" },
          email: { type: "string", description: "User's email address" },
          needs: {
            type: "string",
            description: "Brief description of what the user wants to discuss",
          },
          date: {
            type: "string",
            description: "The date for the consultation (natural date string)",
          },
          time: {
            type: "string",
            description:
              "The time for the consultation, e.g. '10:00 AM', '2:30 PM', '14:00'",
          },
          company: {
            type: "string",
            description: "Optional company name",
          },
          phone: {
            type: "string",
            description: "Optional phone number",
          },
        },
        required: ["name", "email", "needs", "date", "time"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "reschedule_booking",
      description:
        "Reschedule an existing booking to a new date and time. Always check availability first.",
      parameters: {
        type: "object",
        properties: {
          bookingId: {
            type: "string",
            description: "The booking ID to reschedule",
          },
          newDate: {
            type: "string",
            description: "The new date (natural date string)",
          },
          newTime: {
            type: "string",
            description: "The new time, e.g. '10:00 AM'",
          },
        },
        required: ["bookingId", "newDate", "newTime"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "cancel_booking",
      description:
        "Cancel an existing booking. Always confirm with the user before calling this — cancellations are final.",
      parameters: {
        type: "object",
        properties: {
          bookingId: {
            type: "string",
            description: "The booking ID to cancel",
          },
        },
        required: ["bookingId"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "check_availability",
      description:
        "Check if a date has availability and whether it falls within business hours. Returns availability status, conflicts, and business hours info.",
      parameters: {
        type: "object",
        properties: {
          date: {
            type: "string",
            description: "The date to check (natural date string)",
          },
        },
        required: ["date"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "list_events",
      description:
        "List all events on the calendar for a given date. Useful for looking up existing bookings.",
      parameters: {
        type: "object",
        properties: {
          date: {
            type: "string",
            description: "The date to list events for (natural date string)",
          },
        },
        required: ["date"],
      },
    },
  },
];

// ── Formatting Helpers ───────────────────────────────────────────────────────

/** Convert 24h "HH:MM" to 12h AM/PM like "8:00 AM", "2:30 PM". */
function formatTime12h(time24: string): string {
  const [h, m] = time24.split(":").map(Number);
  const period = h >= 12 ? "PM" : "AM";
  const hour = h === 0 ? 12 : h > 12 ? h - 12 : h;
  return `${hour}:${String(m).padStart(2, "0")} ${period}`;
}

// ── Function Executor ────────────────────────────────────────────────────────

async function executeFunctionCall(
  name: string,
  args: Record<string, unknown>,
): Promise<string> {
  switch (name) {
    case "get_current_date": {
      const now = new Date();
      const full = now.toLocaleDateString("en-US", {
        timeZone: "America/Bogota",
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      });
      const iso = now.toLocaleDateString("sv", { timeZone: "America/Bogota" }); // YYYY-MM-DD
      return JSON.stringify({ full, iso, timezone: "America/Bogota (Colombia Time, UTC-5)" });
    }

    case "get_available_slots": {
      const slots = await getAvailabilityDate(args.date as string);
      if (slots.length === 0) {
        return JSON.stringify({
          available: false,
          message:
            "No available slots on this date. It may be a weekend or fully booked.",
          slots: [],
        });
      }
      // Format as AM/PM start times only (e.g. "8:00 AM", "2:30 PM")
      const formattedSlots = slots.map(s => formatTime12h(s.start));
      return JSON.stringify({
        available: true,
        slotCount: formattedSlots.length,
        slots: formattedSlots,
      });
    }

    case "create_booking": {
      const result = await createCalendarEvent({
        name: args.name as string,
        email: args.email as string,
        needs: args.needs as string,
        date: args.date as string,
        time: args.time as string,
        company: args.company as string | undefined,
        phone: args.phone as string | undefined,
      });
      return JSON.stringify(result);
    }

    case "reschedule_booking": {
      const result = await rescheduleEvent(
        args.bookingId as string,
        args.newDate as string,
        args.newTime as string,
      );
      return JSON.stringify(result);
    }

    case "cancel_booking": {
      const result = await cancelEvent(args.bookingId as string);
      return JSON.stringify(result);
    }

    case "check_availability": {
      const dateStr = args.date as string;
      const slots = getAvailableSlots(dateStr);
      const availability = await checkAvailability(dateStr);
      const sampleSlots = slots.slice(0, 6).map(s => formatTime12h(s));
      return JSON.stringify({
        date: dateStr,
        isBusinessDay: slots.length > 0,
        available: availability.available,
        conflicts: availability.conflicts,
        availableSlots: sampleSlots,
        totalSlots: slots.length,
      });
    }

    case "list_events": {
      const events = await listEvents(args.date as string);
      return JSON.stringify({ date: args.date, eventCount: events.length, events });
    }

    default:
      return JSON.stringify({ error: `Unknown function: ${name}` });
  }
}

// ── Main: processMessage ────────────────────────────────────────────────────

export async function processMessage(
  sessionId: string,
  message: string,
  lang: "en" | "es",
): Promise<{ reply: string; done: boolean }> {
  const session = getOrCreateSession(sessionId, lang);
  const client = getClient();

  // Append user message to history with a language hint
  const langInstruction =
    lang === "en"
      ? `[The user's preferred language is English. Please respond in English.]\n\n${message}`
      : `[El idioma preferido del usuario es español. Por favor responde en español.]\n\n${message}`;

  session.messages.push({ role: "user", content: langInstruction });

  // Cap history to prevent unbounded token growth
  if (session.messages.length > 20) {
    session.messages = session.messages.slice(-20);
  }

  // Refresh session timestamp on each message
  sessionTimestamps.set(sessionId, Date.now());

  try {
    // Build system prompt with current language
    const langNote =
      lang === "en"
        ? "\n\nThe user is expecting responses in English. Always respond in English."
        : "\n\nEl usuario espera respuestas en español. Siempre responde en español.";

    const systemContent = SYSTEM_PROMPT + langNote;

    // Call OpenAI with function tools
    let response = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: systemContent },
        ...session.messages,
      ],
      tools: FUNCTION_TOOLS,
      tool_choice: "auto",
      temperature: 0.7,
      max_tokens: 800,
    });

    // Function calling loop
    const MAX_LOOPS = 3;
    for (let i = 0; i < MAX_LOOPS; i++) {
      const choice = response.choices[0];
      const toolCalls = choice.message.tool_calls;

      if (!toolCalls || toolCalls.length === 0) {
        // Text response — we're done with function calling
        const reply = choice.message.content || "";
        session.messages.push({ role: "assistant", content: reply });

        // Determine if conversation is "done" — a natural endpoint
        const done = isConversationDone(reply, choice.message);

        return { reply, done };
      }

      // Append assistant message with tool calls to history
      session.messages.push({
        role: "assistant",
        content: choice.message.content,
        tool_calls: toolCalls,
      } as OpenAI.Chat.Completions.ChatCompletionMessageParam);

      // Execute each tool call and append results
      for (const tc of toolCalls) {
        const fnName = tc.function.name;
        const fnArgs = JSON.parse(tc.function.arguments);
        const fnResult = await executeFunctionCall(fnName, fnArgs);

        session.messages.push({
          role: "tool",
          tool_call_id: tc.id,
          content: fnResult,
        });
      }

      // Call OpenAI again with the function results
      response = await client.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: systemContent },
          ...session.messages,
        ],
        tools: FUNCTION_TOOLS,
        tool_choice: "auto",
        temperature: 0.7,
        max_tokens: 800,
      });
    }

    // If we somehow exit the loop without a text response, return the last content
    const finalContent = response.choices[0].message.content || "";
    session.messages.push({ role: "assistant", content: finalContent });
    return { reply: finalContent, done: false };
  } catch (err: any) {
    console.error("Chat error:", err.message || err);

    // Graceful fallback
    const fallback =
      lang === "en"
        ? "I'm having a bit of trouble right now. Could you try again in a moment? If this continues, feel free to email us at hello@castcorp.co."
        : "Estoy teniendo un pequeño problema en este momento. ¿Podrías intentar de nuevo en un momento? Si esto continúa, no dudes en escribirnos a hello@castcorp.co.";

    return { reply: fallback, done: false };
  }
}

// ── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Determine if the conversation has reached a natural endpoint.
 * We consider it "done" ONLY when a booking was successfully created
 * (create_booking returned success with a Meet/calendar link).
 */
function isConversationDone(
  reply: string,
  _message: OpenAI.Chat.Completions.ChatCompletionMessage,
): boolean {
  const lower = reply.toLowerCase();

  // Booking confirmation markers — indicates create_booking was called successfully
  const bookingMarkers = [
    "google meet",
    "meet link",
    "you're all set",
    "you are all set",
    "todo listo",
    "está agendada",
    "está confirmada",
    "invitación",
    "calendar link",
  ];

  return bookingMarkers.some((m) => lower.includes(m));
}

export { sessions };
