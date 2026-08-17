export type Lang = "en" | "es";

export type TranslationKey = keyof typeof translations.en;

export const translations = {
  en: {
    // Nav
    navServices: "Services",
    navWhyUs: "Why Cast.Corp",
    navHowItWorks: "How It Works",
    navContact: "Contact",

    // Hero
    heroHeadline: "Intelligent Automation, Real Growth",
    heroSubheadline:
      "Cast.Corp is an AI-first agency that transforms how you market, sell, and grow — through intelligent automation that works in English and Spanish.",
    heroCTA: "Get Started",

    // Services
    servicesHeading: "What We Do",
    servicesSubheading:
      "End-to-end AI-powered services designed to accelerate your business.",
    serviceMarketingTitle: "Marketing Automation",
    serviceMarketingDesc:
      "Smart campaigns that nurture leads and drive conversions on autopilot.",
    serviceSalesTitle: "AI-Powered Sales",
    serviceSalesDesc:
      "Intelligent pipelines that qualify, engage, and close — 24/7.",
    serviceSuccessTitle: "Customer Success",
    serviceSuccessDesc:
      "Proactive support and engagement that keeps your customers coming back.",
    serviceWorkflowTitle: "Workflow Automation",
    serviceWorkflowDesc:
      "Streamline operations by connecting your tools and eliminating manual work.",
    serviceAnalyticsTitle: "Analytics & Insights",
    serviceAnalyticsDesc:
      "Real-time dashboards and reports that turn data into decisions.",
    serviceBilingualTitle: "Bilingual Communication",
    serviceBilingualDesc:
      "Seamless EN/ES communication across all channels and audiences.",

    // Why Us
    whyUsHeading: "Why Cast.Corp",
    whyUsSubheading: "What sets us apart from traditional agencies.",
    whyUsAiTitle: "AI-First, Not AI-Only",
    whyUsAiDesc:
      "We combine cutting-edge AI with human strategy — so you get efficiency without losing your voice.",
    whyUsBilingualTitle: "Bilingual by Design",
    whyUsBilingualDesc:
      "Built from the ground up to serve both English and Spanish markets natively.",
    whyUsDataTitle: "Data-Driven Results",
    whyUsDataDesc:
      "Every decision is backed by real data. We measure, learn, and optimize continuously.",
    whyUsPartnerTitle: "End-to-End Partnership",
    whyUsPartnerDesc:
      "From strategy to execution to optimization, we're with you at every step.",

    // How It Works
    howItWorksHeading: "How It Works",
    howItWorksSubheading: "A simple process that delivers real results.",
    step1Title: "Discover",
    step1Desc: "We learn your business, goals, and challenges.",
    step2Title: "Design",
    step2Desc: "We craft a tailored automation strategy.",
    step3Title: "Deploy",
    step3Desc: "We launch, integrate, and train — fast.",
    step4Title: "Optimize",
    step4Desc: "We measure, refine, and scale what works.",

    // Contact
    contactHeading: "Ready to Grow?",
    contactSubheading:
      "Tell us about your project and we'll get back to you within 24 hours.",
    contactName: "Name",
    contactNamePlaceholder: "Your full name",
    contactEmail: "Email",
    contactEmailPlaceholder: "you@company.com",
    contactCompany: "Company",
    contactCompanyPlaceholder: "Your company (optional)",
    contactService: "Service Interest",
    contactServicePlaceholder: "Select a service...",
    contactMessage: "Message",
    contactMessagePlaceholder: "Tell us about your needs (optional)",
    contactSubmit: "Send Message",
    contactSending: "Sending...",
    contactSuccessTitle: "Thanks for reaching out!",
    contactSuccessMessage: "We'll be in touch soon.",
    contactError: "Something went wrong. Please try again.",

    // Footer
    footerRights: "© 2025 Cast.Corp. All rights reserved.",
    footerPrivacy: "Privacy Policy",
    footerTerms: "Terms of Service",

    // Language toggle
    langLabel: "ES",
    langAria: "Switch to Spanish",

    // Dark mode toggle
    darkModeAria: "Toggle dark mode",

    // Chat
    chatButtonAria: "Open chat",
    chatTitle: "Chat with us",
    chatOnlineStatus: "Our AI assistant is ready to help",
    chatPlaceholder: "Type your message...",
    chatSendAria: "Send message",

    chatGreeting:
      "Hi! I'm Marco, Cast Corp's AI assistant. I can help you schedule a free consultation with our team. Ready to find a time that works for you?",
    chatAskName: "What's your name?",
    chatAskEmail: "Great, {name}! What email should we use to send the invitation?",
    chatAskNeeds:
      "What would you like to discuss in the consultation? (e.g., marketing automation, sales AI, workflow automation...)",
    chatAskDate:
      "What date works best for you? (e.g., next Monday, March 15...)",
    chatAskTime:
      "And what time? (e.g., 10:00 AM, 3:30 PM) Please include your timezone if you know it.",
    chatConfirm:
      "Here's what I have:\n\n👤 {name}\n📧 {email}\n📋 {needs}\n📅 {date} at {time}\n\nShall I book this consultation?",
    chatConfirmYes: "Yes, book it!",
    chatConfirmNo: "No, let me change something",
    chatBookingSuccess:
      "You're all set, {name}! We'll send a Google Meet invitation to {email} for {date} at {time}. Our team is looking forward to speaking with you! 🎉",
    chatInvalidEmail:
      "Hmm, that doesn't look like a valid email address. Can you try again?",
    chatFallback:
      "I didn't quite catch that. Could you try again?",
  },

  es: {
    // Nav
    navServices: "Servicios",
    navWhyUs: "Por Qué Cast.Corp",
    navHowItWorks: "Cómo Funciona",
    navContact: "Contacto",

    // Hero
    heroHeadline: "Automatización Inteligente, Crecimiento Real",
    heroSubheadline:
      "Cast.Corp es una agencia impulsada por IA que transforma la manera en que comercializas, vendes y creces — mediante automatización inteligente en inglés y español.",
    heroCTA: "Comienza Ahora",

    // Services
    servicesHeading: "Lo Que Hacemos",
    servicesSubheading:
      "Servicios integrales impulsados por IA diseñados para acelerar tu negocio.",
    serviceMarketingTitle: "Automatización de Marketing",
    serviceMarketingDesc:
      "Campañas inteligentes que nutren leads y generan conversiones en piloto automático.",
    serviceSalesTitle: "Ventas con IA",
    serviceSalesDesc:
      "Pipelines inteligentes que califican, involucran y cierran — 24/7.",
    serviceSuccessTitle: "Éxito del Cliente",
    serviceSuccessDesc:
      "Soporte proactivo y engagement que fideliza a tus clientes.",
    serviceWorkflowTitle: "Automatización de Flujos de Trabajo",
    serviceWorkflowDesc:
      "Optimiza tus operaciones conectando herramientas y eliminando tareas manuales.",
    serviceAnalyticsTitle: "Analítica e Insights",
    serviceAnalyticsDesc:
      "Dashboards e informes en tiempo real que convierten datos en decisiones.",
    serviceBilingualTitle: "Comunicación Bilingüe",
    serviceBilingualDesc:
      "Comunicación fluida en inglés y español en todos los canales y audiencias.",

    // Why Us
    whyUsHeading: "Por Qué Cast.Corp",
    whyUsSubheading: "Lo que nos diferencia de las agencias tradicionales.",
    whyUsAiTitle: "IA Primero, No Solo IA",
    whyUsAiDesc:
      "Combinamos IA de vanguardia con estrategia humana — para que obtengas eficiencia sin perder tu voz.",
    whyUsBilingualTitle: "Bilingüe por Diseño",
    whyUsBilingualDesc:
      "Construido desde cero para servir a los mercados de habla inglesa e hispana de forma nativa.",
    whyUsDataTitle: "Resultados Basados en Datos",
    whyUsDataDesc:
      "Cada decisión está respaldada por datos reales. Medimos, aprendemos y optimizamos continuamente.",
    whyUsPartnerTitle: "Partnership Integral",
    whyUsPartnerDesc:
      "De la estrategia a la ejecución y optimización, estamos contigo en cada paso.",

    // How It Works
    howItWorksHeading: "Cómo Funciona",
    howItWorksSubheading: "Un proceso simple que entrega resultados reales.",
    step1Title: "Descubrir",
    step1Desc: "Conocemos tu negocio, objetivos y desafíos.",
    step2Title: "Diseñar",
    step2Desc: "Creamos una estrategia de automatización a tu medida.",
    step3Title: "Implementar",
    step3Desc: "Lanzamos, integramos y capacitamos — rápido.",
    step4Title: "Optimizar",
    step4Desc: "Medimos, refinamos y escalamos lo que funciona.",

    // Contact
    contactHeading: "¿Listo para Crecer?",
    contactSubheading:
      "Cuéntanos sobre tu proyecto y te responderemos en menos de 24 horas.",
    contactName: "Nombre",
    contactNamePlaceholder: "Tu nombre completo",
    contactEmail: "Correo Electrónico",
    contactEmailPlaceholder: "tu@empresa.com",
    contactCompany: "Empresa",
    contactCompanyPlaceholder: "Tu empresa (opcional)",
    contactService: "Servicio de Interés",
    contactServicePlaceholder: "Selecciona un servicio...",
    contactMessage: "Mensaje",
    contactMessagePlaceholder: "Cuéntanos sobre tus necesidades (opcional)",
    contactSubmit: "Enviar Mensaje",
    contactSending: "Enviando...",
    contactSuccessTitle: "¡Gracias por contactarnos!",
    contactSuccessMessage: "Te responderemos pronto.",
    contactError: "Algo salió mal. Inténtalo de nuevo.",

    // Footer
    footerRights: "© 2025 Cast.Corp. Todos los derechos reservados.",
    footerPrivacy: "Política de Privacidad",
    footerTerms: "Términos de Servicio",

    // Language toggle
    langLabel: "EN",
    langAria: "Cambiar a Inglés",

    // Dark mode toggle
    darkModeAria: "Alternar modo oscuro",

    // Chat
    chatButtonAria: "Abrir chat",
    chatTitle: "Chatea con nosotros",
    chatOnlineStatus: "Nuestra asistente de IA está lista para ayudarte",
    chatPlaceholder: "Escribe tu mensaje...",
    chatSendAria: "Enviar mensaje",

    chatGreeting:
      "¡Hola! Soy Marco, el asistente de IA de Cast Corp. Puedo ayudarte a agendar una consultoría gratuita con nuestro equipo. ¿Listo para encontrar un horario?",
    chatAskName: "¿Cuál es tu nombre?",
    chatAskEmail:
      "¡Perfecto, {name}! ¿A qué correo enviamos la invitación?",
    chatAskNeeds:
      "¿Qué te gustaría tratar en la consultoría? (ej: automatización de marketing, ventas con IA, flujos de trabajo...)",
    chatAskDate:
      "¿Qué fecha te funciona mejor? (ej: el próximo lunes, 15 de marzo...)",
    chatAskTime:
      "¿Y a qué hora? (ej: 10:00 AM, 3:30 PM). Incluye tu zona horaria si la conoces.",
    chatConfirm:
      "Esto es lo que tengo:\n\n👤 {name}\n📧 {email}\n📋 {needs}\n📅 {date} a las {time}\n\n¿Agendo esta consultoría?",
    chatConfirmYes: "¡Sí, agéndala!",
    chatConfirmNo: "No, quiero cambiar algo",
    chatBookingSuccess:
      "¡Todo listo, {name}! Enviaremos una invitación de Google Meet a {email} para el {date} a las {time}. ¡Nuestro equipo está ansioso por hablar contigo! 🎉",
    chatInvalidEmail:
      "Hmm, eso no parece un correo electrónico válido. ¿Puedes intentar de nuevo?",
    chatFallback:
      "No entendí bien eso. ¿Podrías intentar de nuevo?",
  },
} as const;
