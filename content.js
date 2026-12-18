/* CodeMaster — esquema compartido entre el sitio público y el panel de administración. */
(function () {
  "use strict";

  const BLOCK_TYPES = [
    { value: "hero", label: "Portada / Hero" },
    { value: "banner", label: "Banner de confianza" },
    { value: "text", label: "Texto" },
    { value: "image", label: "Imagen destacada" },
    { value: "software", label: "Catálogo de software" },
    { value: "credentials", label: "Credenciales y certificados" },
    { value: "videos", label: "Videos" },
    { value: "stats", label: "Indicadores" },
    { value: "contact", label: "Contacto" }
  ];

  const FONTS = ["Sora", "Space Grotesk", "Outfit", "Manrope", "Poppins", "Inter", "DM Sans"];

  const SOCIALS = [
    { key: "facebook", label: "Facebook" },
    { key: "instagram", label: "Instagram" },
    { key: "youtube", label: "YouTube" },
    { key: "tiktok", label: "TikTok" },
    { key: "x", label: "X" }
  ];

  const DEFAULT_COLORS = {
    accent: "#13bfff",
    accent2: "#22d3ff",
    background: "#050b16",
    surface: "#0a1828",
    textColor: "#f4f8ff"
  };

  const str = (value, fallback = "") =>
    typeof value === "string" ? value : value == null ? fallback : String(value);

  const num = (value, fallback, min, max) => {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return fallback;
    return Math.min(max, Math.max(min, parsed));
  };

  const bool = (value, fallback = true) =>
    typeof value === "boolean" ? value : fallback;

  const color = (value, fallback) =>
    /^#[0-9a-f]{3,8}$/i.test(str(value)) ? str(value) : fallback;

  const list = value => (Array.isArray(value) ? value : []);

  const obj = value => (value && typeof value === "object" && !Array.isArray(value) ? value : {});

  function uid(prefix) {
    return (prefix || "sec") + "-" + Math.random().toString(36).slice(2, 8);
  }

  function extractYouTube(input) {
    const raw = str(input).trim();
    if (!raw) return "";
    const match = raw.match(
      /(?:youtu\.be\/|youtube\.com\/(?:watch\?[^#]*v=|embed\/|shorts\/|live\/))([A-Za-z0-9_-]{11})/
    );
    if (match) return match[1];
    return /^[A-Za-z0-9_-]{11}$/.test(raw) ? raw : "";
  }

  function featureList(value) {
    if (Array.isArray(value)) {
      return value.map(item => str(item).trim()).filter(Boolean);
    }
    return str(value)
      .split(/\r?\n/)
      .map(item => item.trim())
      .filter(Boolean);
  }

  function normalizeItem(item) {
    if (typeof item === "string") {
      const parts = item.split("|");
      return {
        value: str(parts[0]).trim(),
        label: str(parts.slice(1).join("|")).trim()
      };
    }
    const source = obj(item);
    return { value: str(source.value).trim(), label: str(source.label).trim() };
  }

  function normalizeNavItem(item) {
    const source = obj(item);
    return { label: str(source.label).trim(), href: str(source.href).trim() };
  }

  function normalizeBlock(block) {
    const source = obj(block);
    const type = BLOCK_TYPES.some(t => t.value === source.type) ? source.type : "text";
    const darkSection = type === "hero" || type === "image" || type === "videos" || type === "contact";
    const imagePosition = source.imagePosition === "right"
      ? "right"
      : source.imagePosition === "left"
        ? "left"
        : (type === "hero" ? "right" : "left");
    return {
      id: str(source.id).trim() || uid(type),
      type,
      visible: bool(source.visible, true),
      eyebrow: str(source.eyebrow),
      title: str(source.title),
      text: str(source.text),
      image: str(source.image),
      imageAlt: str(source.imageAlt),
      imagePosition,
      buttonText: str(source.buttonText),
      buttonLink: str(source.buttonLink),
      buttonText2: str(source.buttonText2),
      buttonLink2: str(source.buttonLink2),
      align: ["left", "center", "right"].includes(source.align) ? source.align : "left",
      width: num(source.width, 100, 30, 100),
      padding: num(source.padding, type === "hero" ? 96 : 72, 0, 200),
      fontSize: num(source.fontSize, type === "hero" ? 58 : 34, 14, 110),
      color: color(source.color, DEFAULT_COLORS.textColor),
      background: color(source.background, darkSection ? "#071426" : "#050b16"),
      items: list(source.items).map(normalizeItem).filter(item => item.value || item.label)
    };
  }

  function normalizeProduct(product) {
    const source = obj(product);
    const rawPrice = source.price;
    const price = rawPrice === "" || rawPrice == null
      ? null
      : (Number.isFinite(Number(rawPrice)) ? Math.max(0, Number(rawPrice)) : null);
    return {
      id: str(source.id).trim() || uid("product"),
      name: str(source.name).trim(),
      category: str(source.category).trim(),
      version: str(source.version).trim(),
      status: str(source.status).trim(),
      licenseType: str(source.licenseType).trim() || "Por definir",
      license: str(source.license).trim(),
      price,
      currency: str(source.currency).trim() === "USD" ? "USD" : "MXN",
      billing: str(source.billing).trim() || (price === 0 ? "Gratis" : (price != null ? "Pago único" : "")),
      delivery: str(source.delivery).trim(),
      includesHardware: bool(source.includesHardware, false),
      modules: featureList(source.modules),
      description: str(source.description).trim(),
      features: featureList(source.features),
      requirements: str(source.requirements).trim(),
      downloadUrl: str(source.downloadUrl).trim(),
      image: str(source.image).trim(),
      badge: str(source.badge).trim(),
      published: bool(source.published, true)
    };
  }

  function normalizeVideo(video) {
    const source = obj(video);
    return {
      id: str(source.id).trim() || uid("video"),
      title: str(source.title).trim(),
      youtubeId: extractYouTube(source.youtubeId || source.url),
      description: str(source.description).trim(),
      thumbnail: str(source.thumbnail).trim(),
      published: bool(source.published, true)
    };
  }

  function normalizeCredential(credential) {
    const source = obj(credential);
    return {
      id: str(source.id).trim() || uid("cred"),
      title: str(source.title).trim(),
      issuer: str(source.issuer).trim() || "CodeMaster",
      year: str(source.year).trim(),
      description: str(source.description).trim(),
      image: str(source.image).trim(),
      link: str(source.link).trim(),
      published: bool(source.published, true)
    };
  }

  function normalizeBrand(brand) {
    const source = obj(brand);
    const socialIn = obj(source.social);
    const social = {};
    SOCIALS.forEach(network => {
      social[network.key] = str(socialIn[network.key]).trim();
    });
    return {
      name: str(source.name, "CodeMaster").trim() || "CodeMaster",
      tagline: str(source.tagline),
      description: str(source.description),
      email: str(source.email).trim(),
      whatsapp: str(source.whatsapp).replace(/[^\d+]/g, ""),
      logo: str(source.logo).trim(),
      accent: color(source.accent, DEFAULT_COLORS.accent),
      accent2: color(source.accent2, DEFAULT_COLORS.accent2),
      background: color(source.background, DEFAULT_COLORS.background),
      surface: color(source.surface, DEFAULT_COLORS.surface),
      textColor: color(source.textColor, DEFAULT_COLORS.textColor),
      font: FONTS.includes(source.font) ? source.font : "Sora",
      radius: num(source.radius, 18, 0, 40),
      social
    };
  }

  function deriveNav(blocks) {
    const labels = {
      hero: "Inicio",
      software: "Software",
      credentials: "Credenciales",
      videos: "Videos",
      contact: "Contacto",
      stats: "Datos"
    };
    return blocks
      .filter(block => block.visible && labels[block.type])
      .map(block => ({ label: labels[block.type], href: "#" + block.id }));
  }

  const CONTENT_VERSION = 6;

  function demoCredentials() {
    return [
      {
        id: "cred-desarrollo-seguro",
        title: "Desarrollo seguro de software",
        issuer: "CodeMaster",
        year: "2026",
        description: "Revisión de código, control de versiones y pruebas en cada entrega para reducir riesgos.",
        image: "",
        link: "",
        published: true
      },
      {
        id: "cred-proteccion-datos",
        title: "Protección de datos y privacidad",
        issuer: "CodeMaster",
        year: "2026",
        description: "Buenas prácticas para resguardar la información de clientes y usuarios en todo el proceso.",
        image: "",
        link: "",
        published: true
      },
      {
        id: "cred-soporte-directo",
        title: "Soporte y acompañamiento directo",
        issuer: "CodeMaster",
        year: "2026",
        description: "Atención humana, tiempos de respuesta claros y actualizaciones continuas del producto.",
        image: "",
        link: "",
        published: true
      },
      {
        id: "cred-calidad-entrega",
        title: "Control de calidad en cada entrega",
        issuer: "CodeMaster",
        year: "2026",
        description: "Pruebas funcionales y revisión final antes de publicar cualquier proyecto o actualización.",
        image: "",
        link: "",
        published: true
      }
    ].map(normalizeCredential);
  }

  function uniqueBlockId(blocks, desired) {
    let id = desired;
    let counter = 2;
    while (blocks.some(block => block.id === id)) {
      id = desired + "-" + counter;
      counter += 1;
    }
    return id;
  }

  function migrateContent(blocks) {
    if (!blocks.some(block => block.type === "banner")) {
      const banner = blockDefaults("banner");
      banner.id = uniqueBlockId(blocks, banner.id);
      const heroIndex = blocks.findIndex(block => block.type === "hero");
      blocks.splice(heroIndex >= 0 ? heroIndex + 1 : 0, 0, banner);
    }

    if (!blocks.some(block => block.type === "credentials")) {
      const credentialsBlock = blockDefaults("credentials");
      credentialsBlock.id = uniqueBlockId(blocks, credentialsBlock.id);
      const anchorIndex = blocks.findIndex(block => block.type === "videos" || block.type === "contact");
      blocks.splice(anchorIndex >= 0 ? anchorIndex : blocks.length, 0, credentialsBlock);
    }
  }

  function normalizeContent(data) {
    const source = obj(data);
    const version = num(source.version, 0, 0, 9999);
    const brand = normalizeBrand(source.brand);

    const headerIn = obj(source.header);
    const header = {
      visible: bool(headerIn.visible, true),
      sticky: bool(headerIn.sticky, true),
      ctaText: str(headerIn.ctaText).trim(),
      ctaLink: str(headerIn.ctaLink).trim(),
      nav: list(headerIn.nav).map(normalizeNavItem).filter(item => item.label)
    };

    const footerIn = obj(source.footer);
    const footer = {
      visible: bool(footerIn.visible, true),
      text: str(footerIn.text),
      copyright: str(footerIn.copyright)
    };

    const rawBlocks = list(source.blocks);
    const blocks = rawBlocks
      .filter(block => block && typeof block === "object")
      .map(normalizeBlock);

    let credentials = list(source.credentials)
      .filter(credential => credential && typeof credential === "object")
      .map(normalizeCredential);

    if (version < CONTENT_VERSION) {
      migrateContent(blocks);

      const credentialsBlock = blocks.find(block => block.type === "credentials");
      if (credentialsBlock && header.nav.length && !header.nav.some(item => item.href === "#" + credentialsBlock.id)) {
        const videosBlock = blocks.find(block => block.type === "videos");
        const contactBlock = blocks.find(block => block.type === "contact");
        let insertAt = header.nav.findIndex(item => videosBlock && item.href === "#" + videosBlock.id);
        if (insertAt < 0) insertAt = header.nav.findIndex(item => contactBlock && item.href === "#" + contactBlock.id);
        if (insertAt < 0) insertAt = header.nav.length;
        header.nav.splice(insertAt, 0, { label: "Credenciales", href: "#" + credentialsBlock.id });
      }

      if (!credentials.length) credentials = demoCredentials();
    }

    blocks.forEach((block, index) => {
      const raw = obj(rawBlocks[index]);
      if (block.type === "hero" && raw.buttonText == null && raw.buttonLink == null) {
        const target = blocks.find(other => other.type === "software" && other.visible);
        block.buttonText = "Explorar software";
        block.buttonLink = target ? "#" + target.id : "#page";
      }
    });

    if (!header.nav.length) header.nav = deriveNav(blocks);

    return {
      version: Math.max(version, CONTENT_VERSION),
      brand,
      header,
      footer,
      blocks,
      products: list(source.products).filter(p => p && typeof p === "object").map(normalizeProduct),
      videos: list(source.videos).filter(v => v && typeof v === "object").map(normalizeVideo),
      credentials
    };
  }

  function blockDefaults(type) {
    const base = {
      id: uid(type),
      type,
      visible: true,
      eyebrow: "",
      title: "Nueva sección",
      text: "Escribe aquí el contenido de esta sección.",
      image: "",
      imageAlt: "",
      imagePosition: "left",
      buttonText: "",
      buttonLink: "",
      buttonText2: "",
      buttonLink2: "",
      align: "left",
      width: 100,
      padding: 72,
      fontSize: 34,
      color: DEFAULT_COLORS.textColor,
      background: "#071426",
      items: []
    };

    if (type === "hero") {
      return Object.assign(base, {
        id: "inicio",
        eyebrow: "Bienvenido",
        title: "Título principal de tu portada",
        text: "Explica en una frase qué hace tu empresa y por qué deberían elegirte.",
        buttonText: "Explorar software",
        buttonLink: "#software",
        padding: 96,
        fontSize: 58
      });
    }
    if (type === "banner") {
      return Object.assign(base, {
        id: "banner-confianza",
        eyebrow: "Confianza y respaldo",
        title: "Tecnología profesional con respaldo real",
        text: "Cada solución pasa por revisión de seguridad, pruebas de calidad y acompañamiento directo.",
        background: "#050b16",
        buttonText: "Ver credenciales",
        buttonLink: "#credenciales",
        buttonText2: "Hablemos",
        buttonLink2: "#contacto",
        padding: 72,
        fontSize: 40,
        items: [
          { value: "100%", label: "Código propio" },
          { value: "0", label: "Datos compartidos" },
          { value: "24/7", label: "Atención directa" },
          { value: "+5", label: "Proyectos activos" }
        ]
      });
    }
    if (type === "credentials") {
      return Object.assign(base, {
        id: "credenciales",
        eyebrow: "Credenciales y estándares",
        title: "Profesionales en los que puedes confiar",
        text: "Trabajamos con estándares de seguridad, calidad y soporte que respaldan cada proyecto.",
        padding: 88,
        fontSize: 40,
        background: "#071426"
      });
    }
    if (type === "software") {
      return Object.assign(base, {
        id: "software",
        title: "Nuestro software",
        text: "Herramientas y aplicaciones listas para tu día a día.",
        eyebrow: "Catálogo",
        padding: 80
      });
    }
    if (type === "videos") {
      return Object.assign(base, {
        id: "videos",
        title: "Videos y tutoriales",
        text: "Demostraciones, guías y novedades.",
        eyebrow: "Multimedia",
        padding: 80
      });
    }
    if (type === "contact") {
      return Object.assign(base, {
        id: "contacto",
        title: "Hablemos de tu próximo proyecto",
        text: "Escríbenos y te respondemos lo antes posible.",
        eyebrow: "Contacto",
        align: "center",
        padding: 88
      });
    }
    if (type === "stats") {
      return Object.assign(base, {
        id: "datos",
        title: "En cifras",
        text: "",
        eyebrow: "Resultados",
        align: "center",
        padding: 64,
        items: [
          { value: "24/7", label: "Atención directa" },
          { value: "100%", label: "Desarrollo propio" },
          { value: "v5.0", label: "Mejora continua" }
        ]
      });
    }
    if (type === "image") {
      return Object.assign(base, {
        title: "Imagen destacada",
        text: "Acompaña esta imagen con un texto breve.",
        padding: 80
      });
    }
    return base;
  }

  window.CM_CONTENT = {
    BLOCK_TYPES,
    FONTS,
    SOCIALS,
    DEFAULT_COLORS,
    CONTENT_VERSION,
    normalizeContent,
    normalizeBlock,
    normalizeProduct,
    normalizeVideo,
    normalizeCredential,
    blockDefaults,
    extractYouTube,
    uid,
    str,
    num,
    bool,
    color,
    featureList,
    normalizeItem
  };
})();
