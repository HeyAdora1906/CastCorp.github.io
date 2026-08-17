import { useEffect, useState } from "react";
import { useLanguage } from "~/lib/LanguageContext";

export function Navbar() {
  const { lang, setLang, t } = useLanguage();
  const [scrolled, setScrolled] = useState(false);
  const [dark, setDark] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("castcorp-dark");
    if (stored === "true") {
      document.documentElement.classList.add("dark");
      setDark(true);
    } else if (stored === "false") {
      document.documentElement.classList.remove("dark");
      setDark(false);
    } else {
      const prefers = window.matchMedia("(prefers-color-scheme: dark)").matches;
      setDark(prefers);
      if (prefers) document.documentElement.classList.add("dark");
    }
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const toggleDark = () => {
    const next = !dark;
    setDark(next);
    localStorage.setItem("castcorp-dark", String(next));
    document.documentElement.classList.toggle("dark", next);
  };

  const toggleLang = () => {
    setLang(lang === "en" ? "es" : "en");
  };

  const navLinks = [
    { href: "#services", label: t("navServices") },
    { href: "#why-us", label: t("navWhyUs") },
    { href: "#how-it-works", label: t("navHowItWorks") },
  ];

  const handleContact = (e: React.MouseEvent) => {
    e.preventDefault();
    window.dispatchEvent(new CustomEvent("castcorp:open-chat"));
  };

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        scrolled
          ? "border-b border-surface-200/60 bg-white/80 backdrop-blur-xl dark:border-surface-800/60 dark:bg-surface-950/80"
          : "border-b border-transparent bg-transparent"
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-12">
        <div className="flex h-[60px] sm:h-[72px] items-center justify-between">
          {/* Logo */}
          <a
            href="#"
            className="group flex items-center gap-1 text-lg sm:text-xl font-bold tracking-tight text-surface-900 dark:text-surface-100"
          >
            <span className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-lg bg-surface-900 text-xs sm:text-sm font-bold text-white transition-transform duration-300 group-hover:scale-105 dark:bg-surface-100 dark:text-surface-900">
              C
            </span>
            <span className="hidden sm:inline">
              ast<span className="text-brand-500">.</span>Corp
            </span>
          </a>

          {/* Desktop nav */}
          <div className="hidden md:flex md:items-center md:gap-1">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="rounded-lg px-4 py-2 text-sm font-medium text-surface-500 transition-colors hover:bg-surface-100 hover:text-surface-900 dark:text-surface-400 dark:hover:bg-surface-800 dark:hover:text-surface-100"
              >
                {link.label}
              </a>
            ))}
          </div>

          {/* Controls + CTA */}
          <div className="flex items-center gap-0.5 sm:gap-1.5">
            {/* Language toggle */}
            <button
              onClick={toggleLang}
              aria-label={t("langAria")}
              className="rounded-lg px-1.5 sm:px-2.5 py-1.5 text-[10px] sm:text-xs font-semibold tracking-wide text-surface-500 uppercase transition-colors hover:bg-surface-100 hover:text-surface-700 dark:text-surface-400 dark:hover:bg-surface-800 dark:hover:text-surface-200"
            >
              {t("langLabel")}
            </button>

            {/* Dark mode toggle */}
            <button
              onClick={toggleDark}
              aria-label={t("darkModeAria")}
              className="rounded-lg p-1.5 sm:p-2 text-surface-500 transition-colors hover:bg-surface-100 hover:text-surface-700 dark:text-surface-400 dark:hover:bg-surface-800 dark:hover:text-surface-200"
            >
              {dark ? (
                <svg className="h-3.5 w-3.5 sm:h-4 sm:w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              ) : (
                <svg className="h-3.5 w-3.5 sm:h-4 sm:w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                </svg>
              )}
            </button>

            {/* Contact CTA (desktop) */}
            <button
              onClick={handleContact}
              className="ml-2 hidden cursor-pointer rounded-full bg-surface-900 px-5 py-2 text-sm font-medium text-white transition-all hover:bg-surface-800 hover:shadow-lg hover:shadow-surface-900/10 dark:bg-surface-100 dark:text-surface-900 dark:hover:bg-white dark:hover:shadow-surface-100/10 md:inline-flex"
            >
              {t("navContact")}
            </button>

            {/* Mobile menu trigger */}
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="rounded-lg p-1.5 sm:p-2 text-surface-500 transition-colors hover:bg-surface-100 dark:text-surface-400 dark:hover:bg-surface-800 md:hidden"
              aria-label="Toggle menu"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                {menuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {menuOpen && (
          <div className="border-t border-surface-200/60 py-6 bg-white dark:bg-surface-900 dark:border-surface-800/60 md:hidden">
            <div className="flex flex-col gap-1">
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg px-4 py-3 text-base font-medium text-surface-600 transition-colors hover:bg-surface-100 hover:text-surface-900 dark:text-surface-400 dark:hover:bg-surface-800 dark:hover:text-surface-100"
                >
                  {link.label}
                </a>
              ))}
              <button
                onClick={(e) => {
                  handleContact(e);
                  setMenuOpen(false);
                }}
                className="mt-2 cursor-pointer rounded-full bg-surface-900 px-5 py-3 text-sm font-medium text-white transition-all hover:bg-surface-800 dark:bg-surface-100 dark:text-surface-900 dark:hover:bg-white"
              >
                {t("navContact")}
              </button>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
