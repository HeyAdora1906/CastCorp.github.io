import { useState, useRef, useEffect, useCallback } from "react";

// ── Types ──────────────────────────────────────────────────────────────────

type CallState =
  | "idle"
  | "connecting"
  | "listening"
  | "processing"
  | "speaking"
  | "disconnected"
  | "error";

interface VoiceCallProps {
  lang: "en" | "es";
  onClose: () => void;
}

// Augment window types for SpeechRecognition (not in all TS lib targets)
interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
  resultIndex: number;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
  message: string;
}

interface SpeechRecognitionInstance extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
}

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  }
}

// ── Labels ─────────────────────────────────────────────────────────────────

const LABELS: Record<
  string,
  { en: string; es: string }
> = {
  startCall: { en: "Try Voice Demo", es: "Probar Demo de Voz" },
  connecting: { en: "Connecting...", es: "Conectando..." },
  listening: { en: "Listening...", es: "Escuchando..." },
  processing: { en: "Processing...", es: "Procesando..." },
  speaking: { en: "Marco is speaking...", es: "Marco está hablando..." },
  callEnded: { en: "Call ended", es: "Llamada finalizada" },
  endCall: { en: "End Call", es: "Finalizar" },
  mute: { en: "Mute", es: "Silenciar" },
  unmute: { en: "Unmute", es: "Activar sonido" },
  close: { en: "Close", es: "Cerrar" },
  retry: { en: "Try Again", es: "Reintentar" },
  micDenied: {
    en: "Microphone access denied. Please allow mic access to use voice features.",
    es: "Acceso al micrófono denegado. Permite el acceso para usar funciones de voz.",
  },
  notSupported: {
    en: "Voice demo is not supported in your browser. Try Chrome, Edge, or Safari.",
    es: "El demo de voz no es compatible con tu navegador. Prueba con Chrome, Edge o Safari.",
  },
  apiError: {
    en: "Having trouble connecting. Please try again.",
    es: "Problemas de conexión. Intente de nuevo.",
  },
};

// ── SVG Icons ──────────────────────────────────────────────────────────────

function MicIcon({ muted }: { muted: boolean }) {
  if (muted) {
    return (
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z" />
        <line x1="3" y1="3" x2="21" y2="21" strokeLinecap="round" strokeWidth={2} />
      </svg>
    );
  }
  return (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z" />
    </svg>
  );
}

function PhoneIcon() {
  return (
    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z" />
    </svg>
  );
}

// ── Helpers ────────────────────────────────────────────────────────────────

function formatDuration(s: number): string {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

function generateSessionId(): string {
  return `voice-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Strip markdown formatting from text so it reads naturally when spoken aloud.
 * Removes bold (**), italic (*), bullet markers, numbered lists, headings,
 * links, backticks, and blockquotes — keeping only the plain words.
 */
function cleanTextForSpeech(text: string): string {
  return text
    // Fix company name: "Cast.Corp" reads as "Cast dot Corp" — strip the dot
    .replace(/Cast\.Corp/gi, "Cast Corp")
    // Remove bold/italic markers: **text** → text, *text* → text
    .replace(/\*{1,2}([^*]+?)\*{1,2}/g, "$1")
    // Remove heading markers: # Heading → Heading
    .replace(/^#{1,6}\s+/gm, "")
    // Remove bullet list markers: - item or * item → item
    .replace(/^[\s]*[-*]\s+/gm, "")
    // Remove numbered list markers: 1. item → item
    .replace(/^[\s]*\d+\.\s+/gm, "")
    // Remove inline code: `code` → code
    .replace(/`([^`]+)`/g, "$1")
    // Remove links: [text](url) → text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    // Remove blockquote markers: > text → text
    .replace(/^>\s?/gm, "")
    // Remove horizontal rules: --- or ***
    .replace(/^[-*_]{3,}\s*$/gm, "")
    // Collapse multiple newlines into one
    .replace(/\n{3,}/g, "\n\n")
    // Remove stray asterisks that survived
    .replace(/\*{1,2}/g, "")
    .trim();
}

// ── Component ──────────────────────────────────────────────────────────────

export function VoiceCall({ lang, onClose }: VoiceCallProps) {
  const [callState, setCallState] = useState<CallState>("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const sessionIdRef = useRef<string>("");
  const speakingRef = useRef(false);
  const activeRef = useRef(false);
  const voicesLoadedRef = useRef(false);

  const speechLang = lang === "en" ? "en-US" : "es-CO";

  const l = useCallback(
    (key: string): string => {
      const entry = LABELS[key];
      return entry ? entry[lang] : key;
    },
    [lang],
  );

  // ── Check browser support ────────────────────────────────────────────────

  const isSupported = useCallback((): boolean => {
    const hasRecognition = !!(
      window.SpeechRecognition || window.webkitSpeechRecognition
    );
    const hasSynthesis = !!window.speechSynthesis;
    return hasRecognition && hasSynthesis;
  }, []);

  // ── Preload voices ───────────────────────────────────────────────────────

  useEffect(() => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;

    const loadVoices = () => {
      window.speechSynthesis.getVoices();
      voicesLoadedRef.current = true;
    };

    loadVoices();
    window.speechSynthesis.onvoiceschanged = () => {
      voicesLoadedRef.current = true;
    };
  }, []);

  // ── Speak text via TTS ───────────────────────────────────────────────────

  const speakText = useCallback(
    (text: string): Promise<void> => {
      return new Promise(async (resolve) => {
        window.speechSynthesis.cancel();
        // Small delay to let cancel complete on iOS
        await new Promise(r => setTimeout(r, 50));

        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = speechLang;
        utterance.rate = 0.92;
        utterance.pitch = 0.95;
        utterance.volume = 1.0;

        // Pick a male voice for the language. Priority order:
        // 1. Voice explicitly labeled "Male" in its name
        // 2. Known male voice names per language
        // 3. Any voice that doesn't have a known female name
        // 4. Any voice at all for this language
        const voices = window.speechSynthesis.getVoices();
        // On iOS, voices may not be loaded yet — wait if needed
        if (voices.length === 0 && !voicesLoadedRef.current) {
          await new Promise<void>((vResolve) => {
            const handler = () => {
              window.speechSynthesis.removeEventListener('voiceschanged', handler);
              vResolve();
            };
            window.speechSynthesis.addEventListener('voiceschanged', handler);
            // Timeout fallback after 1 second
            setTimeout(() => {
              window.speechSynthesis.removeEventListener('voiceschanged', handler);
              vResolve();
            }, 1000);
          });
        }
        const langPrefix = speechLang.substring(0, 2);
        const langVoices = voices.filter((v) => v.lang.startsWith(langPrefix));

        // Known male voice names (case-insensitive partial match)
        const maleNames = ["male", "david", "mark", "juan", "pablo", "diego",
          "carlos", "jorge", "matthew", "tom", "daniel", "alex", "james",
          "miguel", "andres", "pedro", "enrique", "ricardo", "marcos",
        ];
        const femaleNames = [
          "female", "samantha", "karen", "zira", "susan", "moira", "fiona",
          "veena", "helena", "mónica", "monica", "paulina", "catalina",
          "maria", "laura", "victoria", "ava", "allison", "eva", "salli",
        ];

        const hasMale = (v: SpeechSynthesisVoice) =>
          maleNames.some((n) => v.name.toLowerCase().includes(n));
        const hasFemale = (v: SpeechSynthesisVoice) =>
          femaleNames.some((n) => v.name.toLowerCase().includes(n));

        // 1. Explicitly male
        let bestVoice = langVoices.find(hasMale);
        // 2. Not explicitly female (prefer neutral over female)
        if (!bestVoice) bestVoice = langVoices.find((v) => !hasFemale(v));
        // 3. Any voice at all
        if (!bestVoice) bestVoice = langVoices[0];

        if (bestVoice) utterance.voice = bestVoice;

        utterance.onend = () => resolve();
        utterance.onerror = (event) => {
          console.warn('SpeechSynthesis error:', event);
          resolve();
        };

        window.speechSynthesis.speak(utterance);
      });
    },
    [speechLang],
  );

  // ── Create & configure speech recognition ────────────────────────────────

  const createRecognition = useCallback((): SpeechRecognitionInstance | null => {
    const SpeechRecognitionAPI =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognitionAPI) return null;

    const recognition = new SpeechRecognitionAPI();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = speechLang;

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      // Ignore results while Marco is speaking
      if (speakingRef.current) return;

      const lastResult = event.results[event.results.length - 1];
      if (!lastResult || !lastResult.isFinal) return;

      const text = lastResult[0].transcript.trim();
      if (!text) return;

      // Stop listening while we process
      try { recognition.stop(); } catch { /* ignore */ }

      if (!activeRef.current || speakingRef.current) return;

      // Process the user's speech
      setCallState("processing");

      const handleTurn = async () => {
        try {
          const res = await fetch("/api/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              sessionId: sessionIdRef.current,
              message: text,
              lang,
            }),
          });

          if (!res.ok) throw new Error("API error");

          const data = (await res.json()) as { reply: string; done: boolean };

          if (!activeRef.current) return;

          // Speak Marco's response
          setCallState("speaking");
          speakingRef.current = true;

          await speakText(cleanTextForSpeech(data.reply));

          speakingRef.current = false;

          if (!activeRef.current) return;

          // Resume listening for next turn
          setCallState("listening");
          try { recognition.start(); } catch { /* ignore */ }
        } catch {
          if (activeRef.current) {
            setCallState("error");
            setErrorMsg(l("apiError"));
          }
        }
      };

      void handleTurn();
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      console.warn("SpeechRecognition error:", event.error, event.message);

      if (event.error === "not-allowed") {
        setCallState("error");
        setErrorMsg(l("micDenied"));
        return;
      }

      // "no-speech", "aborted", "audio-capture", "network" — recoverable
      // Don't restart if we're speaking, processing, or not active
      if (!activeRef.current || speakingRef.current) return;

      // Small delay then try restarting
      setTimeout(() => {
        if (activeRef.current && !speakingRef.current) {
          try { recognition.start(); } catch { /* ignore */ }
        }
      }, 400);
    };

    recognition.onend = () => {
      // Auto-restart if we're still in listening mode
      // (but not if we manually stopped for processing/speaking)
      if (activeRef.current && !speakingRef.current) {
        // Small delay to avoid rapid restart loops
        setTimeout(() => {
          if (activeRef.current && !speakingRef.current) {
            try { recognition.start(); } catch { /* ignore */ }
          }
        }, 300);
      }
    };

    return recognition;
  }, [speechLang, lang, l, speakText]);

  // ── Start call ───────────────────────────────────────────────────────────

  const startCall = useCallback(async () => {
    setCallState("connecting");
    setErrorMsg("");
    setDuration(0);
    setIsMuted(false);

    // Check browser support first
    if (!isSupported()) {
      setCallState("error");
      setErrorMsg(l("notSupported"));
      return;
    }

    try {
      // Request microphone permission
      const micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = micStream;

      // Unlock speech synthesis on iOS — must be called during a user gesture
      const unlockUtterance = new SpeechSynthesisUtterance('');
      unlockUtterance.volume = 0;
      unlockUtterance.rate = 1.0;
      window.speechSynthesis.speak(unlockUtterance);

      // Generate a fresh session ID
      sessionIdRef.current = generateSessionId();

      // Create recognition and start listening
      const recognition = createRecognition();
      if (!recognition) {
        micStream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        setCallState("error");
        setErrorMsg(l("notSupported"));
        return;
      }

      recognitionRef.current = recognition;
      activeRef.current = true;
      speakingRef.current = false;

      recognition.start();
      setCallState("listening");

      // Start call timer
      timerRef.current = setInterval(() => {
        setDuration((d) => d + 1);
      }, 1000);
    } catch (err: unknown) {
      console.error("Voice call start error:", err);

      if (err instanceof DOMException && err.name === "NotAllowedError") {
        setCallState("error");
        setErrorMsg(l("micDenied"));
      } else if (err instanceof Error) {
        setCallState("error");
        setErrorMsg(err.message || l("apiError"));
      } else {
        setCallState("error");
        setErrorMsg(l("apiError"));
      }
    }
  }, [isSupported, createRecognition, l]);

  // ── End call ─────────────────────────────────────────────────────────────

  const endCall = useCallback(() => {
    activeRef.current = false;
    speakingRef.current = false;

    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    if (recognitionRef.current) {
      try { recognitionRef.current.abort(); } catch { /* ignore */ }
      recognitionRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }

    window.speechSynthesis.cancel();
    setCallState("disconnected");
  }, []);

  // ── Toggle mute ──────────────────────────────────────────────────────────

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const newMuted = !prev;

      // Mute/unmute the mic track
      if (streamRef.current) {
        streamRef.current.getAudioTracks().forEach((t) => {
          t.enabled = !newMuted;
        });
      }

      // Stop/restart recognition based on mute state
      if (newMuted && recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch { /* ignore */ }
      } else if (!newMuted && recognitionRef.current && activeRef.current && !speakingRef.current) {
        try { recognitionRef.current.start(); } catch { /* ignore */ }
      }

      return newMuted;
    });
  }, []);

  // ── Reset to idle ────────────────────────────────────────────────────────

  const resetToIdle = useCallback(() => {
    activeRef.current = false;
    speakingRef.current = false;

    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recognitionRef.current) {
      try { recognitionRef.current.abort(); } catch { /* ignore */ }
      recognitionRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    window.speechSynthesis.cancel();

    setCallState("idle");
    setDuration(0);
    setIsMuted(false);
    setErrorMsg("");
  }, []);

  // ── Cleanup on unmount ───────────────────────────────────────────────────

  useEffect(() => {
    return () => {
      activeRef.current = false;
      speakingRef.current = false;

      if (timerRef.current) clearInterval(timerRef.current);
      if (recognitionRef.current) {
        try { recognitionRef.current.abort(); } catch { /* ignore */ }
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      window.speechSynthesis.cancel();
    };
  }, []);

  // ── Render helpers ───────────────────────────────────────────────────────

  const statusLabel = (): string => {
    switch (callState) {
      case "connecting": return l("connecting");
      case "listening": return l("listening");
      case "processing": return l("processing");
      case "speaking": return l("speaking");
      case "disconnected": return l("callEnded");
      case "error":
        return errorMsg || (lang === "en" ? "Error" : "Error");
      default: return "";
    }
  };

  const isActive =
    callState === "listening" ||
    callState === "processing" ||
    callState === "speaking";

  const ringClasses = (() => {
    switch (callState) {
      case "speaking":
        return "animate-pulse ring-4 ring-brand-400/60";
      case "listening":
        return "ring-4 ring-cta-400/50";
      case "processing":
        return "ring-2 ring-amber-300/30";
      case "connecting":
        return "";
      case "error":
        return "ring-2 ring-red-300 dark:ring-red-700";
      default:
        return "";
    }
  })();

  // ── Idle: trigger button ─────────────────────────────────────────────────

  if (callState === "idle") {
    return (
      <>
        {/* Desktop: inline button */}
        <button
          onClick={() => void startCall()}
          className="hidden cursor-pointer items-center gap-2.5 rounded-full border-2 border-brand-500 px-6 py-3 text-sm font-semibold text-brand-600 transition-all duration-300 hover:bg-brand-500 hover:text-white hover:shadow-lg hover:shadow-brand-500/20 dark:border-brand-400 dark:text-brand-400 dark:hover:bg-brand-500 dark:hover:text-white sm:inline-flex"
          aria-label={l("startCall")}
        >
          <PhoneIcon />
          {l("startCall")}
        </button>

        {/* Mobile: full-width button */}
        <button
          onClick={() => void startCall()}
          className="inline-flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-full bg-brand-500 px-6 py-3.5 text-base font-semibold text-white shadow-lg shadow-brand-500/20 transition-all duration-300 hover:bg-brand-600 active:scale-[0.98] sm:hidden"
          aria-label={l("startCall")}
        >
          <PhoneIcon />
          {l("startCall")}
        </button>
      </>
    );
  }

  // ── Active / connecting / error / disconnected: full overlay ─────────────

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-surface-950/80 backdrop-blur-sm sm:items-center">
      {/* Card */}
      <div
        className={[
          "relative flex w-full flex-col items-center",
          "rounded-t-3xl sm:rounded-3xl sm:max-w-sm",
          "bg-white p-8 shadow-2xl",
          "dark:bg-surface-900",
          "animate-scale-in",
          "max-h-[90dvh] sm:max-h-[80vh]",
        ].join(" ")}
      >
        {/* Close button */}
        <button
          onClick={() => {
            if (isActive || callState === "connecting") endCall();
            else resetToIdle();
            onClose();
          }}
          className="absolute top-4 right-4 cursor-pointer rounded-full p-2 text-surface-400 transition-colors hover:bg-surface-100 hover:text-surface-600 dark:text-surface-500 dark:hover:bg-surface-800 dark:hover:text-surface-300"
          aria-label={l("close")}
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Avatar circle */}
        <div
          className={[
            "relative mb-6 flex h-24 w-24 items-center justify-center rounded-full transition-all duration-500",
            callState === "connecting"
              ? "bg-surface-100 dark:bg-surface-800"
              : callState === "error"
                ? "bg-red-50 dark:bg-red-950/40"
                : callState === "disconnected"
                  ? "bg-surface-100 dark:bg-surface-800"
                  : "bg-brand-50 dark:bg-brand-950/60",
            ringClasses,
          ].join(" ")}
        >
          {/* Spinner for connecting */}
          {callState === "connecting" && (
            <svg className="h-8 w-8 animate-spin text-brand-500" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          )}

          {/* Checkmark for disconnected */}
          {callState === "disconnected" && (
            <svg className="h-10 w-10 text-surface-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
            </svg>
          )}

          {/* Error icon */}
          {callState === "error" && (
            <svg className="h-10 w-10 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
          )}

          {/* Active mic icon */}
          {isActive && (
            <svg className="h-10 w-10 text-brand-600 dark:text-brand-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z" />
            </svg>
          )}
        </div>

        {/* Status text */}
        <p
          className={[
            "mb-1 text-lg font-semibold",
            callState === "error"
              ? "text-red-600 dark:text-red-400"
              : callState === "disconnected"
                ? "text-surface-500 dark:text-surface-400"
                : "text-surface-800 dark:text-surface-200",
          ].join(" ")}
        >
          {statusLabel()}
        </p>

        {/* Timer */}
        {isActive && (
          <p className="mb-6 font-mono text-3xl tracking-wider text-surface-700 dark:text-surface-300">
            {formatDuration(duration)}
          </p>
        )}

        {/* Error detail */}
        {callState === "error" && errorMsg && (
          <p className="mb-6 max-w-xs text-center text-sm text-surface-500 dark:text-surface-400">
            {errorMsg}
          </p>
        )}

        {/* Disconnected summary */}
        {callState === "disconnected" && (
          <p className="mb-6 max-w-xs text-center text-sm text-surface-500 dark:text-surface-400">
            {lang === "en"
              ? `Call lasted ${formatDuration(duration)}. Thanks for trying the Cast.Corp voice demo!`
              : `La llamada duró ${formatDuration(duration)}. ¡Gracias por probar el demo de voz de Cast.Corp!`}
          </p>
        )}

        {/* Connecting placeholder */}
        {callState === "connecting" && (
          <p className="mb-6 text-sm text-surface-400 dark:text-surface-500">
            {lang === "en"
              ? "Setting up your voice call..."
              : "Configurando tu llamada de voz..."}
          </p>
        )}

        {/* State indicator dots for active call */}
        {isActive && (
          <div className="mb-6 flex items-center gap-1.5">
            <span
              className={[
                "h-2 w-2 rounded-full transition-colors duration-300",
                callState === "listening"
                  ? "bg-cta-500 animate-pulse"
                  : callState === "processing"
                    ? "bg-amber-400 animate-pulse"
                    : callState === "speaking"
                      ? "bg-brand-500"
                      : "bg-surface-300 dark:bg-surface-600",
              ].join(" ")}
            />
            <span className="text-xs text-surface-400 dark:text-surface-500">
              {callState === "listening"
                ? (lang === "en" ? "Speak now" : "Habla ahora")
                : callState === "processing"
                  ? (lang === "en" ? "Thinking..." : "Pensando...")
                  : callState === "speaking"
                    ? (lang === "en" ? "Responding" : "Respondiendo")
                    : ""}
            </span>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex items-center gap-4">
          {/* Mute button */}
          {isActive && (
            <button
              onClick={toggleMute}
              className={[
                "cursor-pointer rounded-full p-3.5 transition-all duration-200",
                isMuted
                  ? "bg-red-100 text-red-600 hover:bg-red-200 dark:bg-red-950/60 dark:text-red-400"
                  : "bg-surface-100 text-surface-600 hover:bg-surface-200 dark:bg-surface-800 dark:text-surface-400",
              ].join(" ")}
              aria-label={isMuted ? l("unmute") : l("mute")}
            >
              <MicIcon muted={isMuted} />
            </button>
          )}

          {/* End call button */}
          {(isActive || callState === "connecting") && (
            <button
              onClick={endCall}
              className="cursor-pointer rounded-full bg-red-500 p-4 text-white shadow-lg shadow-red-500/20 transition-all duration-200 hover:bg-red-600 hover:shadow-red-500/30 active:scale-95"
              aria-label={l("endCall")}
            >
              <svg className="h-6 w-6 rotate-[135deg]" fill="currentColor" viewBox="0 0 24 24">
                <path d="M3.53 2.47a.75.75 0 00-1.06 1.06l18 18a.75.75 0 101.06-1.06l-18-18zm17.253 12.756a39.171 39.171 0 01-6.255 1.469.375.375 0 00-.278.204l-1.366 2.733a15.77 15.77 0 01-6.692-3.075.375.375 0 00-.327-.094l-3.128.586a.375.375 0 00-.286.453 18.038 18.038 0 004.865 8.961.375.375 0 00.548.027 15.704 15.704 0 015.643-3.696.375.375 0 00.22-.327l.468-3.5a.375.375 0 00-.185-.349 12.059 12.059 0 01-3.277-2.19.375.375 0 01-.018-.53l1.75-2.188a.375.375 0 01.478-.117l3.524 1.763a.375.375 0 00.407-.094 17.306 17.306 0 014.689-4.395.375.375 0 00.12-.498l-1.71-3.072z" />
              </svg>
            </button>
          )}

          {/* Retry button (error state) */}
          {callState === "error" && (
            <button
              onClick={() => void startCall()}
              className="cursor-pointer rounded-full bg-brand-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-brand-500/20 transition-all duration-200 hover:bg-brand-600 active:scale-95"
            >
              {l("retry")}
            </button>
          )}

          {/* Close button (disconnected) */}
          {callState === "disconnected" && (
            <button
              onClick={() => {
                resetToIdle();
                onClose();
              }}
              className="cursor-pointer rounded-full bg-brand-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-brand-500/20 transition-all duration-200 hover:bg-brand-600 active:scale-95"
            >
              {l("close")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
