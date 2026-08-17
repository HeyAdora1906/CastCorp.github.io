import { useEffect, useRef } from "react";
import { useLanguage } from "~/lib/LanguageContext";
import { ChatWidget } from "~/components/ChatWidget";
import { VoiceCall } from "~/components/VoiceCall";
import LineWaves from "~/components/LineWaves";

function openChat() {
  window.dispatchEvent(new CustomEvent("castcorp:open-chat"));
}

/* ── Scroll Reveal Hook ─────────────────────────────────────────────────── */
function useScrollReveal() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const children = entry.target.querySelectorAll(".reveal-on-scroll");
            children.forEach((child, i) => {
              setTimeout(() => {
                child.classList.add("revealed");
              }, i * 120);
            });
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.1, rootMargin: "0px 0px -40px 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return ref;
}

/* ── SVG Icons (refined) ────────────────────────────────────────────────── */
const ServiceIcon = ({ d, viewBox = "0 0 24 24" }: { d: string; viewBox?: string }) => (
  <svg className="h-7 w-7" fill="none" viewBox={viewBox} stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d={d} />
  </svg>
);

const serviceIcons = [
  "M10.34 15.84c-.688-.06-1.386-.09-2.09-.09H7.5a4.5 4.5 0 110-9h.75c.704 0 1.402-.03 2.09-.09m0 9.18c.253.962.584 1.892.985 2.783.247.55.06 1.21-.463 1.511l-.657.38a.551.551 0 01-.76-.24 11.99 11.99 0 00-2.241-3.978m2.083-7.273a11.974 11.974 0 013.6-.391c.323.002.645.022.964.06m-4.564 8.727c.876.453 1.83.753 2.834.88m-2.834-8.727A12.028 12.028 0 0012 3.75c.357 0 .706.036 1.046.099m2.075 7.273c.326.472.585.989.771 1.539m-2.846 5.905A12.04 12.04 0 0018 14.478m-3-5.555a12.03 12.03 0 013 .479",
  "M2.25 18L9 11.25l4.306 4.307a11.95 11.95 0 015.814-5.519l2.74-1.22m0 0l-5.94-2.28m5.94 2.28l-2.28 5.941",
  "M15.182 15.182a4.5 4.5 0 01-6.364 0M21 12a9 9 0 11-18 0 9 9 0 0118 0zM9.75 9.75c0 .414-.168.75-.375.75S9 10.164 9 9.75 9.168 9 9.375 9s.375.336.375.75zm-.375 0h.008v.015h-.008V9.75zm5.625 0c0 .414-.168.75-.375.75s-.375-.336-.375-.75.168-.75.375-.75.375.336.375.75zm-.375 0h.008v.015h-.008V9.75z",
  "M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z",
  "M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z",
  "M10.5 21l5.25-11.25L21 21m-9-3h7.5M3 5.621a48.474 48.474 0 016-.371m0 0c1.12 0 2.233.038 3.334.114M9 5.25V3m3.334 2.364C11.176 10.658 7.69 15.08 3 17.502m9.334-12.138c.896.061 1.785.147 2.666.257m-4.589 8.495a18.023 18.023 0 01-3.827-5.802",
];

/* ── Section: Hero ──────────────────────────────────────────────────────── */
function Hero() {
  const { t, lang } = useLanguage();
  const sectionRef = useScrollReveal();

  return (
    <section
      id="hero"
      className="relative flex min-h-dvh items-center overflow-hidden bg-surface-50 dark:bg-surface-950"
    >
      {/* LineWaves WebGL background */}
      <div className="absolute inset-0 z-0">
        <LineWaves
          speed={0.25}
          innerLineCount={28}
          outerLineCount={32}
          warpIntensity={0.8}
          rotation={-35}
          colorCycleSpeed={0.6}
          brightness={0.15}
          color1="#0d9488"
          color2="#14b8a6"
          color3="#f59e0b"
          enableMouseInteraction={true}
          mouseInfluence={1.5}
        />
      </div>

      {/* Gradient overlay for GPU fallback safety */}
      <div className="absolute inset-0 z-[1] bg-gradient-to-br from-brand-500/5 via-transparent to-cta-500/5 pointer-events-none" />

      {/* Ambient glow spots (complement the waves) */}
      <div className="pointer-events-none absolute -top-40 left-1/2 h-[600px] w-[800px] -translate-x-1/2 rounded-full bg-brand-400/8 blur-[120px] dark:bg-brand-600/10 z-[1]" />
      <div className="pointer-events-none absolute top-1/3 right-0 h-[400px] w-[500px] translate-x-1/2 rounded-full bg-cta-400/5 blur-[100px] dark:bg-cta-600/8 z-[1]" />

      {/* Decorative line top-left */}
      <div className="pointer-events-none absolute top-0 left-0 z-[2] h-px w-32 bg-gradient-to-r from-brand-500/40 to-transparent" />
      <div className="pointer-events-none absolute top-0 left-0 z-[2] h-32 w-px bg-gradient-to-b from-brand-500/40 to-transparent" />

      <div ref={sectionRef} className="relative z-10 mx-auto w-full max-w-7xl px-6 pt-20 pb-16 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-3xl">
          {/* Eyebrow */}
          <div className="reveal-on-scroll mb-6 sm:mb-8 flex items-center gap-3">
            <span className="h-px w-6 sm:w-8 bg-brand-400/60 dark:bg-brand-500/60" />
            <span className="text-xs sm:text-sm font-medium tracking-widest text-brand-600 uppercase dark:text-brand-400">
              Cast.Corp
            </span>
          </div>

          {/* Headline — responsive sizing */}
          <h1 className="reveal-on-scroll mb-6 sm:mb-8 text-4xl font-bold tracking-tight text-surface-900 sm:text-5xl md:text-6xl lg:text-7xl xl:text-8xl dark:text-surface-50">
            {t("heroHeadline")}
          </h1>

          {/* Subheadline — responsive sizing */}
          <p className="reveal-on-scroll mb-8 sm:mb-10 max-w-xl text-base leading-relaxed text-surface-500 sm:text-lg md:text-xl dark:text-surface-400">
            {t("heroSubheadline")}
          </p>

          {/* CTA — full-width on mobile */}
          <div className="reveal-on-scroll flex flex-col sm:flex-row gap-3 sm:gap-4">
            <button
              onClick={openChat}
              className="group inline-flex w-full sm:w-auto cursor-pointer items-center justify-center gap-3 rounded-full bg-surface-900 px-8 py-4 text-base font-semibold text-white shadow-lg shadow-surface-900/10 transition-all duration-300 hover:scale-[1.02] hover:bg-surface-800 hover:shadow-xl hover:shadow-surface-900/20 dark:bg-surface-50 dark:text-surface-900 dark:shadow-surface-50/10 dark:hover:bg-white dark:hover:shadow-surface-50/20"
            >
              {t("heroCTA")}
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-brand-500 text-white transition-transform duration-300 group-hover:translate-x-0.5">
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </span>
            </button>
            <VoiceCall lang={lang} onClose={() => {}} />
          </div>
        </div>
      </div>

      {/* Scroll indicator */}
      <div className="absolute bottom-6 sm:bottom-8 left-1/2 z-10 -translate-x-1/2 animate-pulse-soft">
        <svg className="h-5 w-5 sm:h-6 sm:w-6 text-surface-300 dark:text-surface-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 14l-7 7m0 0l-7-7m7 7V3" />
        </svg>
      </div>
    </section>
  );
}

/* ── Section: Services ──────────────────────────────────────────────────── */
function Services() {
  const { t } = useLanguage();
  const sectionRef = useScrollReveal();

  const serviceKeys = [
    { title: t("serviceMarketingTitle"), desc: t("serviceMarketingDesc") },
    { title: t("serviceSalesTitle"), desc: t("serviceSalesDesc") },
    { title: t("serviceSuccessTitle"), desc: t("serviceSuccessDesc") },
    { title: t("serviceWorkflowTitle"), desc: t("serviceWorkflowDesc") },
    { title: t("serviceAnalyticsTitle"), desc: t("serviceAnalyticsDesc") },
    { title: t("serviceBilingualTitle"), desc: t("serviceBilingualDesc") },
  ];

  return (
    <section id="services" className="relative py-16 sm:py-24 lg:py-36" ref={sectionRef}>
      {/* Subtle background */}
      <div className="pointer-events-none absolute inset-0 bg-surface-100/50 dark:bg-surface-900/30" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-12">
        {/* Section header */}
        <div className="mx-auto mb-12 sm:mb-16 lg:mb-20 max-w-2xl text-center">
          <p className="reveal-on-scroll mb-3 sm:mb-4 text-xs sm:text-sm font-medium tracking-widest text-brand-600 uppercase dark:text-brand-400">
            {t("servicesHeading")}
          </p>
          <h2 className="reveal-on-scroll text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-surface-900 dark:text-surface-50">
            {t("servicesHeading")}
          </h2>
          <p className="reveal-on-scroll mt-4 sm:mt-5 text-base sm:text-lg text-surface-500 dark:text-surface-400">
            {t("servicesSubheading")}
          </p>
        </div>

        {/* Cards grid — single column on mobile */}
        <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {serviceKeys.map((svc, i) => (
            <div
              key={i}
              className="reveal-on-scroll group relative overflow-hidden rounded-2xl border border-surface-200/60 bg-white p-6 sm:p-8 transition-all duration-400 hover:-translate-y-1 hover:border-brand-200/50 hover:shadow-lg hover:shadow-brand-500/5 dark:border-surface-700/40 dark:bg-surface-900/80 dark:hover:border-brand-700/30 dark:hover:shadow-brand-500/5"
            >
              {/* Subtle hover gradient */}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-brand-500/[0.03] to-transparent opacity-0 transition-opacity duration-400 group-hover:opacity-100 dark:from-brand-400/[0.05]" />

              <div className="relative">
                {/* Icon */}
                <div className="mb-4 sm:mb-6 inline-flex rounded-xl bg-brand-50 p-3 sm:p-3.5 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400">
                  <ServiceIcon d={serviceIcons[i]!} />
                </div>

                {/* Title */}
                <h3 className="mb-2 sm:mb-3 text-base sm:text-lg font-semibold text-surface-900 dark:text-surface-100">
                  {svc.title}
                </h3>

                {/* Description */}
                <p className="text-sm leading-relaxed text-surface-500 dark:text-surface-400">
                  {svc.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── Section: Why Us ────────────────────────────────────────────────────── */
function WhyUs() {
  const { t } = useLanguage();
  const sectionRef = useScrollReveal();

  const reasons = [
    {
      title: t("whyUsAiTitle"),
      desc: t("whyUsAiDesc"),
      number: "01",
    },
    {
      title: t("whyUsBilingualTitle"),
      desc: t("whyUsBilingualDesc"),
      number: "02",
    },
    {
      title: t("whyUsDataTitle"),
      desc: t("whyUsDataDesc"),
      number: "03",
    },
    {
      title: t("whyUsPartnerTitle"),
      desc: t("whyUsPartnerDesc"),
      number: "04",
    },
  ];

  return (
    <section id="why-us" className="relative py-16 sm:py-24 lg:py-36" ref={sectionRef}>
      {/* Decorative element */}
      <div className="pointer-events-none absolute top-0 right-0 h-[300px] w-[300px] sm:h-[500px] sm:w-[500px] translate-x-1/3 -translate-y-1/3 rounded-full bg-brand-500/3 blur-[100px] dark:bg-brand-600/5" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-12">
        {/* Section header */}
        <div className="mx-auto mb-12 sm:mb-16 lg:mb-20 max-w-2xl text-center">
          <p className="reveal-on-scroll mb-3 sm:mb-4 text-xs sm:text-sm font-medium tracking-widest text-brand-600 uppercase dark:text-brand-400">
            {t("whyUsHeading")}
          </p>
          <h2 className="reveal-on-scroll text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-surface-900 dark:text-surface-50">
            {t("whyUsHeading")}
          </h2>
          <p className="reveal-on-scroll mt-4 sm:mt-5 text-base sm:text-lg text-surface-500 dark:text-surface-400">
            {t("whyUsSubheading")}
          </p>
        </div>

        {/* Grid — single column on mobile, 2x2 on sm+ */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-px overflow-hidden rounded-3xl border border-surface-200/60 bg-surface-200/40 dark:border-surface-700/40 dark:bg-surface-700/30">
          {reasons.map((r, i) => (
            <div
              key={i}
              className="reveal-on-scroll group relative bg-white p-6 sm:p-8 lg:p-10 transition-colors duration-300 hover:bg-surface-50 dark:bg-surface-900 dark:hover:bg-surface-800/80"
            >
              {/* Number */}
              <span className="mb-4 sm:mb-6 block text-4xl sm:text-5xl lg:text-6xl font-bold text-surface-200 transition-colors duration-300 group-hover:text-brand-200 dark:text-surface-800 dark:group-hover:text-brand-900/60">
                {r.number}
              </span>

              <h3 className="mb-2 sm:mb-3 text-lg sm:text-xl font-semibold text-surface-900 dark:text-surface-100">
                {r.title}
              </h3>
              <p className="max-w-md text-sm sm:text-base leading-relaxed text-surface-500 dark:text-surface-400">
                {r.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── Section: How It Works ──────────────────────────────────────────────── */
function HowItWorks() {
  const { t } = useLanguage();
  const sectionRef = useScrollReveal();

  const steps = [
    { step: "01", title: t("step1Title"), desc: t("step1Desc") },
    { step: "02", title: t("step2Title"), desc: t("step2Desc") },
    { step: "03", title: t("step3Title"), desc: t("step3Desc") },
    { step: "04", title: t("step4Title"), desc: t("step4Desc") },
  ];

  return (
    <section
      id="how-it-works"
      className="relative py-16 sm:py-24 lg:py-36 bg-surface-50 dark:bg-surface-950"
      ref={sectionRef}
    >
      {/* Dot pattern */}
      <div className="pointer-events-none absolute inset-0 bg-dot-pattern" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-12">
        {/* Section header */}
        <div className="mx-auto mb-12 sm:mb-16 lg:mb-20 max-w-2xl text-center">
          <p className="reveal-on-scroll mb-3 sm:mb-4 text-xs sm:text-sm font-medium tracking-widest text-brand-600 uppercase dark:text-brand-400">
            {t("howItWorksHeading")}
          </p>
          <h2 className="reveal-on-scroll text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-surface-900 dark:text-surface-50">
            {t("howItWorksHeading")}
          </h2>
          <p className="reveal-on-scroll mt-4 sm:mt-5 text-base sm:text-lg text-surface-500 dark:text-surface-400">
            {t("howItWorksSubheading")}
          </p>
        </div>

        {/* Timeline steps — vertical on mobile, horizontal on lg */}
        <div className="relative mx-auto max-w-5xl">
          {/* Vertical connector line (mobile/tablet — visible below lg) */}
          <div className="absolute top-0 left-[27px] h-full w-px bg-surface-200 dark:bg-surface-700 lg:hidden" />
          {/* Horizontal connector line (desktop) */}
          <div className="absolute top-[38px] left-[38px] right-[38px] hidden h-px bg-surface-200 dark:bg-surface-700 lg:block" />

          <div className="grid gap-10 sm:gap-12 lg:grid-cols-4 lg:gap-6">
            {steps.map((s, i) => (
              <div
                key={i}
                className="reveal-on-scroll relative flex gap-6 sm:gap-8 lg:flex-col lg:gap-0 lg:text-center"
              >
                {/* Step number circle */}
                <div className="relative z-10 flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-full border-2 border-surface-200 bg-white text-lg font-bold text-surface-900 shadow-sm dark:border-surface-700 dark:bg-surface-900 dark:text-surface-100 lg:mx-auto lg:mb-6 lg:h-[64px] lg:w-[64px] lg:text-xl">
                  {s.step}
                </div>

                {/* Content */}
                <div className="flex-1 pt-2 lg:pt-0 lg:mt-0 lg:px-4">
                  <h3 className="mb-1 sm:mb-2 text-base sm:text-lg font-semibold text-surface-900 dark:text-surface-100">
                    {s.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-surface-500 dark:text-surface-400">
                    {s.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── Section: Footer ────────────────────────────────────────────────────── */
function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="relative border-t border-surface-200/60 bg-surface-50 py-12 sm:py-16 dark:border-surface-800 dark:bg-surface-950">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-12">
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-between sm:gap-8">
          {/* Logo + rights */}
          <div className="flex flex-col items-center gap-1 sm:gap-2 sm:items-start">
            <a
              href="#"
              className="text-lg sm:text-xl font-bold tracking-tight text-surface-900 dark:text-surface-100"
            >
              Cast<span className="text-brand-500">.</span>Corp
            </a>
            <p className="text-xs sm:text-sm text-surface-400 dark:text-surface-500">
              {t("footerRights")}
            </p>
          </div>

          {/* Links */}
          <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-8">
            <div className="flex items-center gap-6 sm:gap-8">
              <a
                href="#"
                className="text-sm text-surface-400 transition-colors hover:text-surface-700 dark:text-surface-500 dark:hover:text-surface-300"
              >
                {t("footerPrivacy")}
              </a>
              <a
                href="#"
                className="text-sm text-surface-400 transition-colors hover:text-surface-700 dark:text-surface-500 dark:hover:text-surface-300"
              >
                {t("footerTerms")}
              </a>
            </div>
            <button
              onClick={openChat}
              className="cursor-pointer rounded-full bg-brand-500 px-5 py-2.5 sm:py-2 text-sm font-medium text-white transition-all hover:bg-brand-600 hover:shadow-lg hover:shadow-brand-500/20"
            >
              {t("navContact")}
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}

/* ── Main Landing Page ──────────────────────────────────────────────────── */
export default function LandingPage() {
  return (
    <div>
      <Hero />
      <Services />
      <WhyUs />
      <HowItWorks />
      <Footer />
      <ChatWidget />
    </div>
  );
}
