import { useState, useRef, useEffect, useCallback, type FormEvent, type KeyboardEvent } from "react";
import { useLanguage } from "~/lib/LanguageContext";

interface Message {
  id: string;
  text: string;
  sender: "user" | "agent";
  done?: boolean;
}

function generateSessionId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

export function ChatWidget() {
  const { lang, t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const initializedRef = useRef(false);

  // Listen for the "open chat" custom event from navbar/hero
  // Note: castcorp:open-chat event is trusted because it's only dispatched
  // by our own navbar/hero components. No third-party scripts are loaded.
  useEffect(() => {
    const handler = () => {
      setIsOpen(true);
      if (!initializedRef.current) {
        initializeChat();
      }
    };
    window.addEventListener("castcorp:open-chat", handler);
    return () => window.removeEventListener("castcorp:open-chat", handler);
  }, []);

  // Initialize chat when first opened
  const initializeChat = useCallback(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    const sid = generateSessionId();
    setSessionId(sid);

    const greeting =
      lang === "en"
        ? "Hi! I'm Marco, Cast Corp's AI assistant. I can help you schedule a free consultation with our team. Ready to find a time that works for you?"
        : "¡Hola! Soy Marco, el asistente de IA de Cast Corp. Puedo ayudarte a agendar una consultoría gratuita con nuestro equipo. ¿Listo para encontrar un horario?";
    
    setMessages([
      { id: "greeting", text: greeting, sender: "agent" },
    ]);
  }, [lang]);

  useEffect(() => {
    if (isOpen && !initializedRef.current) {
      initializeChat();
    }
  }, [isOpen, initializeChat]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  const sendMessage = async (text: string) => {
    if (!text.trim() || !sessionId || isTyping || isDone) return;

    const userMessage: Message = {
      id: crypto.randomUUID?.() ?? Date.now().toString(36),
      text: text.trim(),
      sender: "user",
    };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsTyping(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          message: text.trim(),
          lang,
        }),
      });

      if (!response.ok) throw new Error("API error");

      const data = (await response.json()) as { reply: string; done: boolean };

      const agentMessage: Message = {
        id: crypto.randomUUID?.() ?? Date.now().toString(36),
        text: data.reply,
        sender: "agent",
        done: data.done,
      };
      setMessages((prev) => [...prev, agentMessage]);

      if (data.done) {
        setIsDone(true);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID?.() ?? Date.now().toString(36),
          text:
            lang === "en"
              ? "Sorry, I'm having trouble connecting. Please try again or contact us directly."
              : "Lo siento, tengo problemas para conectar. Inténtalo de nuevo o contáctanos directamente.",
          sender: "agent",
        },
      ]);
    } finally {
      setIsTyping(false);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const handleOpen = () => {
    setIsOpen(true);
    if (!initializedRef.current) {
      initializeChat();
    }
  };

  const handleClose = () => {
    setIsOpen(false);
  };

  const handleNewChat = () => {
    const sid = generateSessionId();
    setSessionId(sid);
    setIsDone(false);
    setIsTyping(false);
    setInput("");
    const greeting =
      lang === "en"
        ? "Hi! I'm Marco, Cast Corp's AI assistant. I can help you schedule a free consultation with our team. Ready to find a time that works for you?"
        : "¡Hola! Soy Marco, el asistente de IA de Cast Corp. Puedo ayudarte a agendar una consultoría gratuita con nuestro equipo. ¿Listo para encontrar un horario?";
    setMessages([{ id: "greeting", text: greeting, sender: "agent" }]);
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  const title = lang === "en" ? "Chat with us" : "Chatea con nosotros";
  const placeholder = lang === "en" ? "Type your message..." : "Escribe tu mensaje...";
  const onlineStatus = lang === "en" ? "Online — replies instantly" : "En línea — responde al instante";
  const sendAria = lang === "en" ? "Send message" : "Enviar mensaje";

  return (
    <>
      {/* Floating chat button */}
      <button
        onClick={handleOpen}
        aria-label={lang === "en" ? "Open chat" : "Abrir chat"}
        className={`fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-surface-900 text-white shadow-lg shadow-surface-900/20 transition-all duration-300 hover:scale-105 hover:bg-surface-800 hover:shadow-xl dark:bg-surface-100 dark:text-surface-900 dark:shadow-surface-100/10 dark:hover:bg-white ${
          isOpen ? "scale-0 opacity-0" : "scale-100 opacity-100"
        }`}
      >
        <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
          />
        </svg>
      </button>

      {/* Chat panel */}
      <div
        className={`chat-panel-fullscreen fixed bottom-6 right-6 z-50 flex w-[400px] max-w-[calc(100vw-3rem)] flex-col overflow-hidden rounded-2xl border border-surface-200/60 bg-white shadow-2xl shadow-surface-900/10 transition-all duration-400 ease-out dark:border-surface-700/40 dark:bg-surface-900 dark:shadow-surface-950/40 ${
          isOpen
            ? "h-[540px] max-h-[calc(100dvh-3rem)] translate-y-0 scale-100 opacity-100"
            : "h-0 translate-y-4 scale-95 opacity-0 pointer-events-none"
        }`}
      >
        {/* Full-screen on mobile */}
        <style>{`
          @media (max-width: 480px) {
            .chat-panel-fullscreen {
              position: fixed !important;
              bottom: 0 !important;
              right: 0 !important;
              left: 0 !important;
              top: 0 !important;
              width: 100% !important;
              max-width: 100% !important;
              height: 100dvh !important;
              max-height: 100dvh !important;
              border-radius: 0 !important;
              margin: 0 !important;
            }
          }
        `}</style>

        {/* Header */}
        <div className="flex items-center justify-between border-b border-surface-200/60 bg-surface-50 px-5 py-4 dark:border-surface-700/40 dark:bg-surface-900">
          <div className="flex items-center gap-3">
            {/* Avatar */}
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-500 text-sm font-bold text-white">
              M
            </div>
            <div>
              <h3 className="text-sm font-semibold text-surface-900 dark:text-surface-100">
                {title}
              </h3>
              <p className="flex items-center gap-1.5 text-xs text-surface-400 dark:text-surface-500">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-brand-400" />
                {onlineStatus}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-0.5">
            <button
              onClick={handleNewChat}
              aria-label={lang === "en" ? "New chat" : "Nuevo chat"}
              className="rounded-lg p-2 text-surface-400 transition-colors hover:bg-surface-200/60 hover:text-surface-600 dark:text-surface-500 dark:hover:bg-surface-800 dark:hover:text-surface-300"
              title={lang === "en" ? "New chat" : "Nuevo chat"}
            >
              <svg className="h-4.5 w-4.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
              </svg>
            </button>
            <button
              onClick={handleClose}
              aria-label="Close chat"
              className="rounded-lg p-2 text-surface-400 transition-colors hover:bg-surface-200/60 hover:text-surface-600 dark:text-surface-500 dark:hover:bg-surface-800 dark:hover:text-surface-300"
            >
              <svg className="h-4.5 w-4.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Messages area */}
        <div className="flex-1 overflow-y-auto bg-surface-50/50 px-4 py-5 dark:bg-surface-950">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`mb-4 flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[82%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  msg.sender === "user"
                    ? "bg-surface-900 text-white rounded-br-md dark:bg-surface-100 dark:text-surface-900"
                    : "bg-white text-surface-700 rounded-bl-md border border-surface-200/40 shadow-sm dark:border-surface-700/40 dark:bg-surface-800 dark:text-surface-200"
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))}

          {/* Typing indicator */}
          {isTyping && (
            <div className="mb-4 flex justify-start">
              <div className="flex items-center gap-1 rounded-2xl rounded-bl-md border border-surface-200/40 bg-white px-4 py-3 shadow-sm dark:border-surface-700/40 dark:bg-surface-800">
                <span className="h-2 w-2 animate-bounce rounded-full bg-surface-300 [animation-delay:0ms] dark:bg-surface-600" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-surface-300 [animation-delay:150ms] dark:bg-surface-600" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-surface-300 [animation-delay:300ms] dark:bg-surface-600" />
              </div>
            </div>
          )}

          {/* Conversation ended */}
          {isDone && (
            <div className="my-5 text-center">
              <span className="mb-3 inline-block rounded-full border border-surface-200/60 bg-surface-100 px-4 py-1.5 text-xs font-medium text-surface-500 dark:border-surface-700/40 dark:bg-surface-800 dark:text-surface-400">
                {lang === "en" ? "Conversation ended" : "Conversación finalizada"}
              </span>
              <br />
              <button
                onClick={handleNewChat}
                className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-surface-900 px-5 py-2.5 text-sm font-medium text-white transition-all hover:bg-surface-800 hover:shadow-md dark:bg-surface-100 dark:text-surface-900 dark:hover:bg-white"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                </svg>
                {lang === "en" ? "New chat" : "Nuevo chat"}
              </button>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input area */}
        <form
          onSubmit={handleSubmit}
          className="flex items-end gap-2.5 border-t border-surface-200/60 bg-white px-4 py-3.5 dark:border-surface-700/40 dark:bg-surface-900"
        >
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isDone ? (lang === "en" ? "Chat ended" : "Chat finalizado") : placeholder}
            disabled={isDone || isTyping}
            rows={1}
            className="max-h-28 min-h-[44px] flex-1 resize-none rounded-xl border border-surface-200 bg-surface-50 px-4 py-2.5 text-sm text-surface-900 placeholder-surface-400 transition-all focus:border-brand-400 focus:bg-white focus:ring-2 focus:ring-brand-500/15 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 dark:border-surface-700 dark:bg-surface-800 dark:text-surface-100 dark:placeholder-surface-500 dark:focus:border-brand-500 dark:focus:bg-surface-800 dark:focus:ring-brand-500/20"
          />
          <button
            type="submit"
            disabled={isDone || isTyping || !input.trim()}
            aria-label={sendAria}
            className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full bg-surface-900 text-white transition-all hover:bg-surface-800 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-40 dark:bg-surface-100 dark:text-surface-900 dark:hover:bg-white"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5"
              />
            </svg>
          </button>
        </form>
      </div>
    </>
  );
}
