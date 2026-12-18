const page = document.getElementById("page");
const headerEl = document.getElementById("siteHeader");
const navEl = document.getElementById("siteNav");
const footerEl = document.getElementById("siteFooter");
const modal = document.getElementById("productModal");
const modalBody = document.getElementById("modalBody");
const cartDrawer = document.getElementById("cartDrawer");
const cartBody = document.getElementById("cartBody");
const cartCountText = document.getElementById("cartCountText");
const siteToast = document.getElementById("siteToast");
const toTop = document.getElementById("toTop");
const intro = document.getElementById("intro");
const introLogo = document.getElementById("introLogo");
const introSkip = document.getElementById("introSkip");
const introLabelTop = document.getElementById("introLabelTop");
const introLabelBottom = document.getElementById("introLabelBottom");

const SCHEMA = window.CM_CONTENT;
const normalizeContent = SCHEMA.normalizeContent;

let content = null;
let revealObserver = null;
let navObserver = null;
let toastTimer = 0;

const CART_STORAGE_KEY = "cm_quote_cart_v1";

function loadCart() {
    try {
        const raw = localStorage.getItem(CART_STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

let cart = loadCart();

function saveCart() {
    try {
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
        /* localStorage puede estar deshabilitado */
    }
    updateCartCount();
}

function updateCartCount() {
    if (!cartCountText) return;
    const totalQty = cart.reduce((sum, item) => sum + (Number(item.qty) || 1), 0);
    cartCountText.textContent = String(totalQty);
}

function showToast(message) {
    if (!siteToast) return;
    siteToast.textContent = message;
    siteToast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => siteToast.classList.remove("show"), 2600);
}

function formatMoney(price, currency) {
    if (price == null || price === "") return "Cotizar";
    const num = Number(price);
    if (!Number.isFinite(num)) return "Cotizar";
    if (num === 0) return "Gratis";
    return "$" + num.toLocaleString("es-MX") + " " + (currency || "MXN");
}

const $ = id => document.getElementById(id);

const esc = value =>
    String(value == null ? "" : value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[char]));

const ICON = {
    check: '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M20 6L9 17l-5-5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    download: '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M12 3v12m0 0l5-5m-5 5l-5-5M5 21h14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    cart: '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M6 7h12l1 13H5L6 7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 7a3 3 0 0 1 6 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    mail: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M4 7l8 6 8-6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
    whatsapp: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 3a9 9 0 0 0-7.7 13.6L3 21l4.6-1.2A9 9 0 1 0 12 3z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8.6 8.4c.3-.1.6 0 .8.3l.9 1.4c.1.2.1.5 0 .7l-.5.7c.5 1 1.3 1.8 2.3 2.3l.7-.5c.2-.1.5-.2.7 0l1.4.8c.3.2.4.5.3.8-.2 1-1.1 1.6-2.1 1.6-2.9 0-5.3-2.4-5.3-5.3 0-1 .6-1.9 1.6-2.1z" fill="currentColor"/></svg>',
    play: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>',
    shield: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 3l7 3v5.4c0 4.4-3 7.8-7 9.6-4-1.8-7-5.2-7-9.6V6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M8.6 12l2.3 2.3 4.5-4.6" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>'
};

const SOCIAL_ICONS = {
    facebook: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M13.6 21v-7.7h2.6l.4-3h-3V8.4c0-.9.3-1.5 1.6-1.5h1.5V4.2c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1v2.1H7.7v3h2.6V21z" fill="currentColor"/></svg>',
    instagram: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="17.2" cy="6.8" r="1.2" fill="currentColor"/></svg>',
    youtube: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="2.5" y="6" width="19" height="12" rx="4" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M10.5 9.4l5 2.6-5 2.6z" fill="currentColor"/></svg>',
    tiktok: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M14 3h2.5c.2 1.7 1.4 3 3.5 3.2v2.6c-1.3 0-2.5-.4-3.5-1.1v6a5.6 5.6 0 1 1-5.6-5.6c.3 0 .7 0 1 .1v2.7a3 3 0 1 0 2.1 2.9z" fill="currentColor"/></svg>',
    x: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M17.6 3h3l-6.5 7.5L21.7 21h-5.9l-4.6-6-5.3 6h-3l7-7.9L2.6 3h6l4.1 5.5z" fill="currentColor"/></svg>'
};

const SOCIAL_NAMES = {
    facebook: "Facebook",
    instagram: "Instagram",
    youtube: "YouTube",
    tiktok: "TikTok",
    x: "X"
};

function expandHex(hex) {
    let value = String(hex || "").replace("#", "");
    if (value.length === 3) value = value.split("").map(c => c + c).join("");
    if (!/^[0-9a-f]{6}$/i.test(value)) value = "13bfff";
    return value;
}

function rgba(hex, alpha) {
    const value = expandHex(hex);
    const r = parseInt(value.slice(0, 2), 16);
    const g = parseInt(value.slice(2, 4), 16);
    const b = parseInt(value.slice(4, 6), 16);
    return "rgba(" + r + ", " + g + ", " + b + ", " + alpha + ")";
}

function luminance(hex) {
    const value = expandHex(hex);
    const r = parseInt(value.slice(0, 2), 16) / 255;
    const g = parseInt(value.slice(2, 4), 16) / 255;
    const b = parseInt(value.slice(4, 6), 16) / 255;
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function setMeta(id, text) {
    const el = $(id);
    if (el) el.setAttribute("content", text);
}

function applyTheme(brand) {
    const root = document.documentElement.style;
    root.setProperty("--accent", brand.accent);
    root.setProperty("--accent2", brand.accent2);
    root.setProperty("--bg", brand.background);
    root.setProperty("--surface", brand.surface);
    root.setProperty("--text", brand.textColor);
    root.setProperty("--radius", brand.radius + "px");
    root.setProperty("--muted", rgba(brand.textColor, 0.66));
    root.setProperty("--line", rgba(brand.textColor, 0.13));
    root.setProperty("--accent-soft", rgba(brand.accent, 0.16));
    root.setProperty("--header-bg", rgba(brand.background, 0.84));
    root.setProperty("--on-accent", luminance(brand.accent) > 0.6 ? "#04121f" : "#ffffff");

    document.body.style.background = brand.background;
    document.body.style.color = brand.textColor;

    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) themeMeta.setAttribute("content", brand.background);

    const family = brand.font === "Inter" ? "Inter" : brand.font;
    const fontLink = $("fontLink");
    if (fontLink) {
        const href =
            "https://fonts.googleapis.com/css2?family=" +
            encodeURIComponent(family).replace(/%20/g, "+") +
            ":wght@600;700;800&family=Inter:wght@400;500;600;700&display=swap";
        if (fontLink.href !== href) fontLink.href = href;
    }
    root.setProperty("--font-head", "'" + family + "', 'Inter', system-ui, sans-serif");
}

function isExternal(href) {
    return /^https?:\/\//i.test(href || "");
}

function linkAttrs(href) {
    return isExternal(href) ? ' target="_blank" rel="noopener"' : "";
}

function renderNav() {
    const links = content.header.nav;
    navEl.innerHTML = links
        .map(link => {
            const href = link.href || "#page";
            return '<a href="' + esc(href) + '"' + linkAttrs(href) + ">" + esc(link.label) + "</a>";
        })
        .join("");
}

const INTRO_LOGO_FALLBACK = "assets/logo-codemaster.jpg";

function syncIntroBrand(brand) {
    if (introLogo) {
        const src = brand.logo || INTRO_LOGO_FALLBACK;
        introLogo.onerror = () => {
            introLogo.onerror = null;
            introLogo.src = INTRO_LOGO_FALLBACK;
        };
        if (introLogo.getAttribute("src") !== src) introLogo.src = src;
        introLogo.alt = brand.name;
    }
    if (introLabelTop) introLabelTop.textContent = brand.name + " // Sistema en línea";
    if (introLabelBottom && brand.tagline) introLabelBottom.textContent = brand.tagline;
}

function renderHeader() {
    const brand = content.brand;
    const header = content.header;

    headerEl.hidden = !header.visible;
    headerEl.classList.toggle("is-sticky", header.sticky);

    const logo = $("brandLogo");
    const name = $("brandName");
    const brandLink = $("brandLink");

    if (brand.logo) {
        logo.src = brand.logo;
        logo.alt = brand.name;
        logo.hidden = false;
        name.hidden = true;
        logo.onerror = () => {
            logo.hidden = true;
            name.hidden = false;
        };
    } else {
        logo.hidden = true;
        logo.removeAttribute("src");
        name.hidden = false;
        name.textContent = brand.name;
    }

    brandLink.setAttribute("aria-label", brand.name + " — inicio");
    brandLink.href = (content.header.nav[0] && content.header.nav[0].href) || "#page";

    renderNav();

    const cta = $("headerCta");
    if (header.ctaText) {
        cta.hidden = false;
        cta.textContent = header.ctaText;
        cta.href = header.ctaLink || "#page";
        if (isExternal(header.ctaLink)) {
            cta.setAttribute("target", "_blank");
            cta.setAttribute("rel", "noopener");
        } else {
            cta.removeAttribute("target");
            cta.removeAttribute("rel");
        }
    } else {
        cta.hidden = true;
    }
}

function renderFooter() {
    const brand = content.brand;
    const footer = content.footer;

    footerEl.hidden = !footer.visible;
    if (!footer.visible) return;

    const navLinks = content.header.nav
        .map(link => '<a href="' + esc(link.href || "#page") + '"' + linkAttrs(link.href) + ">" + esc(link.label) + "</a>")
        .join("");

    const socialLinks = SCHEMA.SOCIALS
        .filter(network => brand.social && brand.social[network.key])
        .map(network => {
            const href = brand.social[network.key];
            return (
                '<a class="social-btn" href="' + esc(href) + '"' + linkAttrs(href) +
                ' aria-label="' + esc(SOCIAL_NAMES[network.key]) + '">' +
                SOCIAL_ICONS[network.key] + "</a>"
            );
        })
        .join("");

    const description = footer.text || brand.description || brand.tagline;
    const year = new Date().getFullYear();
    const copyright = footer.copyright
        ? esc(footer.copyright)
        : "&copy; " + year + " " + esc(brand.name) + ". Todos los derechos reservados.";

    footerEl.innerHTML =
        '<div class="wrap">' +
            '<div class="footer-main">' +
                '<div class="footer-brand">' +
                    (brand.logo
                        ? '<img src="' + esc(brand.logo) + '" alt="' + esc(brand.name) + '" onerror="this.style.display=\'none\'">'
                        : '<div class="footer-title">' + esc(brand.name) + "</div>") +
                    (description ? "<p>" + esc(description) + "</p>" : "") +
                "</div>" +
                '<div class="footer-col">' +
                    "<h4>Navegación</h4>" +
                    '<div class="footer-links">' + (navLinks || '<a href="#page">Inicio</a>') + '<a href="admin.html">Administrar sitio</a></div>' +
                "</div>" +
                '<div class="footer-col">' +
                    "<h4>Redes</h4>" +
                    (socialLinks
                        ? '<div class="footer-socials">' + socialLinks + "</div>"
                        : '<p style="font-size:13px;color:var(--muted);margin:0">Agrega tus redes desde el panel.</p>') +
                "</div>" +
            "</div>" +
            '<div class="footer-bottom">' +
                "<span>" + copyright + "</span>" +
                '<span>Hecho por <b>' + esc(brand.name) + "</b></span>" +
            "</div>" +
        "</div>";
}

function sectionStyle(block) {
    const maxWidth = Math.round(1280 * (block.width / 100));
    return (
        "--sec-bg:" + esc(block.background) +
        ";--sec-fg:" + esc(block.color) +
        ";--sec-pad:" + block.padding +
        "px;--maxw:" + Math.max(320, maxWidth) + "px"
    );
}

function headAlignment(block) {
    return block.align === "center" ? " is-center" : block.align === "right" ? " is-right" : "";
}

function renderHead(block, tag) {
    const level = tag || "h2";
    return (
        '<div class="sec-head' + headAlignment(block) + '">' +
            (block.eyebrow ? '<span class="eyebrow">' + esc(block.eyebrow) + "</span>" : "") +
            (block.title
                ? "<" + level + ' style="font-size:clamp(26px,4vw,' + block.fontSize + 'px)">' + esc(block.title) + "</" + level + ">"
                : "") +
            (block.text ? '<p class="lead">' + esc(block.text) + "</p>" : "") +
        "</div>"
    );
}

function renderActions(block, options) {
    const opts = options || {};
    const actions = [];
    const align = block.align === "center" ? "center" : block.align === "right" ? "flex-end" : "flex-start";

    if (block.buttonText) {
        actions.push({
            text: block.buttonText,
            href: block.buttonLink || "#page",
            primary: true
        });
    }
    if (block.buttonText2) {
        actions.push({
            text: block.buttonText2,
            href: block.buttonLink2 || "#page",
            primary: false
        });
    }
    (opts.extra || []).forEach(item => actions.push(item));

    if (!actions.length) return "";

    return (
        '<div class="actions" style="justify-content:' + align + '">' +
            actions.map(item => {
                const href = item.href || "#page";
                return (
                    '<a class="btn ' + (item.primary ? "btn-primary" : "btn-ghost") + '" href="' + esc(href) + '"' + linkAttrs(href) + ">" +
                        (item.icon || "") + esc(item.text) +
                        (item.primary ? ICON.arrow : "") +
                    "</a>"
                );
            }).join("") +
        "</div>"
    );
}

function renderHero(block) {
    const brand = content.brand;
    const items = block.items.length
        ? '<div class="hero-stats">' +
            block.items.map(item =>
                '<div class="hero-stat"><b>' + esc(item.value || "—") + "</b><span>" + esc(item.label) + "</span></div>"
            ).join("") +
          "</div>"
        : "";

    const media = block.image
        ? '<div class="hero-media reveal"><img src="' + esc(block.image) + '" alt="' + esc(block.imageAlt || block.title) + '" fetchpriority="high"></div>'
        : '<div class="hero-media reveal"><div class="hero-mark">' +
            (brand.logo ? '<img src="' + esc(brand.logo) + '" alt="' + esc(brand.name) + '">' : "") +
            (brand.logo ? "" : "<strong>" + esc(brand.name) + "</strong>") +
            (brand.tagline ? "<small>" + esc(brand.tagline) + "</small>" : "") +
          "</div></div>";

    return (
        '<section id="' + esc(block.id) + '" class="sec sec-hero" style="' + sectionStyle(block) + ';--hero-size:' + block.fontSize + 'px">' +
            '<div class="wrap">' +
                '<div class="hero ' + (block.imagePosition === "right" ? "media-right" : "media-left") + '">' +
                    '<div class="hero-copy reveal">' +
                        (block.eyebrow ? '<span class="eyebrow">' + esc(block.eyebrow) + "</span>" : "") +
                        "<h1>" + esc(block.title) + "</h1>" +
                        (block.text ? '<p class="lead">' + esc(block.text) + "</p>" : "") +
                        renderActions(block) +
                        items +
                    "</div>" +
                    media +
                "</div>" +
            "</div>" +
        "</section>"
    );
}

function renderSplit(block) {
    if (!block.image) {
        return (
            '<section id="' + esc(block.id) + '" class="sec sec-' + block.type + '" style="' + sectionStyle(block) + '">' +
                '<div class="wrap">' +
                    renderHead(block) +
                    renderActions(block) +
                "</div>" +
            "</section>"
        );
    }

    return (
        '<section id="' + esc(block.id) + '" class="sec sec-' + block.type + '" style="' + sectionStyle(block) + '">' +
            '<div class="wrap">' +
                '<div class="split ' + (block.imagePosition === "right" ? "media-right" : "") + '">' +
                    '<div class="split-media reveal"><img loading="lazy" src="' + esc(block.image) + '" alt="' + esc(block.imageAlt || block.title) + '"></div>' +
                    '<div class="split-copy">' +
                        renderHead(block) +
                        renderActions(block) +
                    "</div>" +
                "</div>" +
            "</div>" +
        "</section>"
    );
}

function productCover(product) {
    if (product.image) return product.image;
    if (/^[a-z0-9-]+$/i.test(product.id)) return "assets/covers/" + product.id + ".webp";
    return "";
}

function renderProductCard(product) {
    const cover = productCover(product);
    const initial = (product.name || "?").trim().charAt(0).toUpperCase();
    const features = product.features.slice(0, 3);
    const license = product.badge || product.licenseType;
    const priceLabel = formatMoney(product.price, product.currency);
    const billingLabel = product.billing || product.licenseType || "Licencia";

    return (
        '<article class="p-card reveal" data-category="' + esc(product.category) + '">' +
            '<div class="p-media' + (cover ? "" : " is-empty") + '" data-mono="' + esc(initial) + '">' +
                (license ? '<span class="p-badge">' + esc(license) + "</span>" : "") +
                (cover
                    ? '<img loading="lazy" src="' + esc(cover) + '" alt="' + esc(product.name) + '" onerror="this.closest(\'.p-media\').classList.add(\'is-empty\');this.remove()">'
                    : "") +
            "</div>" +
            '<div class="p-body">' +
                (product.category ? '<span class="p-cat">' + esc(product.category) + "</span>" : "") +
                "<h3>" + esc(product.name) + "</h3>" +
                (product.description ? '<p class="p-desc">' + esc(product.description) + "</p>" : "") +
                (features.length
                    ? '<ul class="p-features">' + features.map(f => "<li>" + ICON.check + "<span>" + esc(f) + "</span></li>").join("") + "</ul>"
                    : "") +
                '<div class="p-price-row">' +
                    '<span class="p-price">' + esc(priceLabel) + "</span>" +
                    '<span class="p-billing">' + esc(billingLabel) + "</span>" +
                "</div>" +
                (product.includesHardware ? '<p class="p-hw-note">Opción de kit físico / hardware compatible</p>' : "") +
                '<dl class="p-meta">' +
                    '<div><dt>Versión</dt><dd>' + esc(product.version || "—") + "</dd></div>" +
                    '<div><dt>Estado</dt><dd>' + esc(product.status || "—") + "</dd></div>" +
                "</dl>" +
                '<div class="p-actions">' +
                    '<button class="btn btn-primary btn-sm" type="button" data-add-cart="' + esc(product.id) + '">' + ICON.cart + "Agregar al pedido</button>" +
                    (product.downloadUrl
                        ? '<a class="btn btn-ghost btn-sm" href="' + esc(product.downloadUrl) + '"' + linkAttrs(product.downloadUrl) + ">" + ICON.download + "Descargar</a>"
                        : "") +
                    '<button class="btn btn-ghost btn-sm" type="button" data-product-id="' + esc(product.id) + '">Detalles' + ICON.arrow + "</button>" +
                "</div>" +
            "</div>" +
        "</article>"
    );
}

function renderSoftware(block) {
    const products = content.products.filter(product => product.published && product.name);
    const categories = [];
    products.forEach(product => {
        if (product.category && !categories.includes(product.category)) categories.push(product.category);
    });

    const filters = categories.length > 1
        ? '<div class="filters" role="group" aria-label="Filtrar por categoría">' +
            '<button class="filter-btn is-active" type="button" data-filter="*">Todos</button>' +
            categories.map(cat => '<button class="filter-btn" type="button" data-filter="' + esc(cat) + '">' + esc(cat) + "</button>").join("") +
          "</div>"
        : "";

    const cards = products.length
        ? products.map(renderProductCard).join("")
        : '<div class="empty-state">Muy pronto publicaremos nuestro catálogo de software.</div>';

    return (
        '<section id="' + esc(block.id) + '" class="sec sec-software" style="' + sectionStyle(block) + '">' +
            '<div class="wrap">' +
                renderHead(block) +
                filters +
                '<div class="cards">' + cards + "</div>" +
            "</div>" +
        "</section>"
    );
}

function videoThumb(video) {
    if (video.thumbnail) return video.thumbnail;
    return "https://i.ytimg.com/vi/" + encodeURIComponent(video.youtubeId) + "/hqdefault.jpg";
}

function renderVideos(block) {
    const videos = content.videos.filter(video => video.published && video.youtubeId);
    const cards = videos.length
        ? videos.map(video =>
            '<article class="v-card reveal">' +
                '<button class="v-thumb" type="button" data-yt="' + esc(video.youtubeId) + '" aria-label="Reproducir ' + esc(video.title) + '">' +
                    '<img loading="lazy" src="' + esc(videoThumb(video)) + '" alt="' + esc(video.title) + '">' +
                    '<span class="v-play"><span>' + ICON.play + "</span></span>" +
                "</button>" +
                '<div class="v-body">' +
                    "<h3>" + esc(video.title) + "</h3>" +
                    (video.description ? "<p>" + esc(video.description) + "</p>" : "") +
                "</div>" +
            "</article>"
        ).join("")
        : '<div class="empty-state">Próximamente publicaremos nuestros videos y tutoriales.</div>';

    return (
        '<section id="' + esc(block.id) + '" class="sec sec-videos" style="' + sectionStyle(block) + '">' +
            '<div class="wrap">' +
                renderHead(block) +
                '<div class="video-grid">' + cards + "</div>" +
            "</div>" +
        "</section>"
    );
}

function renderStats(block) {
    const items = block.items.length
        ? block.items.map(item =>
            '<div class="stat reveal"><b>' + esc(item.value || "—") + "</b><span>" + esc(item.label) + "</span></div>"
        ).join("")
        : '<div class="empty-state">Agrega indicadores desde el panel.</div>';

    return (
        '<section id="' + esc(block.id) + '" class="sec sec-stats" style="' + sectionStyle(block) + '">' +
            '<div class="wrap">' +
                renderHead(block) +
                '<div class="stat-grid">' + items + "</div>" +
            "</div>" +
        "</section>"
    );
}

function renderContact(block) {
    const brand = content.brand;
    const extras = [];

    if (brand.email) {
        extras.push({
            text: "Correo",
            href: "mailto:" + brand.email + "?subject=" + encodeURIComponent("Hola " + brand.name),
            primary: true,
            icon: ICON.mail
        });
    }
    if (brand.whatsapp) {
        extras.push({
            text: "WhatsApp",
            href: "https://wa.me/" + brand.whatsapp,
            primary: brand.email ? false : true,
            icon: ICON.whatsapp
        });
    }

    const socialLinks = SCHEMA.SOCIALS
        .filter(network => brand.social && brand.social[network.key])
        .map(network => {
            const href = brand.social[network.key];
            return (
                '<a class="social-btn" href="' + esc(href) + '"' + linkAttrs(href) +
                ' aria-label="' + esc(SOCIAL_NAMES[network.key]) + '">' + SOCIAL_ICONS[network.key] + "</a>"
            );
        }).join("");

    return (
        '<section id="' + esc(block.id) + '" class="sec sec-contact" style="' + sectionStyle(block) + '">' +
            '<div class="wrap">' +
                '<div class="contact-card reveal">' +
                    renderHead(block) +
                    renderActions(block, { extra: extras }) +
                    (socialLinks ? '<div class="socials">' + socialLinks + "</div>" : "") +
                "</div>" +
            "</div>" +
        "</section>"
    );
}

function renderBanner(block) {
    const brand = content.brand;

    const stats = block.items.length
        ? '<div class="trust-stats">' +
            block.items.map(item =>
                '<div class="trust-stat"><b>' + esc(item.value || "—") + "</b><span>" + esc(item.label) + "</span></div>"
            ).join("") +
          "</div>"
        : "";

    return (
        '<section id="' + esc(block.id) + '" class="sec sec-banner" style="' + sectionStyle(block) + '">' +
            '<div class="wrap">' +
                '<div class="trust-banner reveal">' +
                    '<div class="trust-copy">' +
                        (block.eyebrow ? '<span class="eyebrow">' + esc(block.eyebrow) + "</span>" : "") +
                        (block.title
                            ? '<h2 style="font-size:clamp(26px,3.4vw,' + block.fontSize + 'px)">' + esc(block.title) + "</h2>"
                            : "") +
                        (block.text ? '<p class="lead">' + esc(block.text) + "</p>" : "") +
                        renderActions(block) +
                    "</div>" +
                    '<div class="trust-side">' +
                        '<div class="trust-seal">' +
                            '<span class="trust-seal-mark"><span>' + ICON.shield + "</span></span>" +
                            "<div><b>" + esc(brand.name) + "</b><small>Compromiso de calidad y seguridad</small></div>" +
                        "</div>" +
                        stats +
                    "</div>" +
                "</div>" +
            "</div>" +
        "</section>"
    );
}

function renderCredentials(block) {
    const credentials = content.credentials.filter(credential => credential.published && credential.title);

    const cards = credentials.length
        ? credentials.map(credential =>
            '<article class="cred-card reveal">' +
                '<div class="cred-top">' +
                    '<span class="cred-seal">' +
                        (credential.image
                            ? '<img loading="lazy" src="' + esc(credential.image) + '" alt="' + esc(credential.title) + '" onerror="this.remove()">'
                            : ICON.shield) +
                    "</span>" +
                    (credential.year ? '<span class="cred-year">' + esc(credential.year) + "</span>" : "") +
                "</div>" +
                '<span class="cred-issuer">' + esc(credential.issuer) + "</span>" +
                "<h3>" + esc(credential.title) + "</h3>" +
                (credential.description ? '<p class="cred-desc">' + esc(credential.description) + "</p>" : "") +
                '<div class="cred-foot">' +
                    '<span class="cred-check">' + ICON.check + "Vigente</span>" +
                    (credential.link
                        ? '<a class="cred-link" href="' + esc(credential.link) + '"' + linkAttrs(credential.link) + ">Ver certificado" + ICON.arrow + "</a>"
                        : "") +
                "</div>" +
            "</article>"
        ).join("")
        : '<div class="empty-state">Muy pronto publicaremos nuestras credenciales y certificaciones.</div>';

    return (
        '<section id="' + esc(block.id) + '" class="sec sec-credentials" style="' + sectionStyle(block) + '">' +
            '<div class="wrap">' +
                renderHead(block) +
                '<div class="cred-grid">' + cards + "</div>" +
                renderActions(block) +
            "</div>" +
        "</section>"
    );
}

function renderBlock(block) {
    if (block.visible === false) return "";

    if (block.type === "hero") return renderHero(block);
    if (block.type === "banner") return renderBanner(block);
    if (block.type === "software") return renderSoftware(block);
    if (block.type === "credentials") return renderCredentials(block);
    if (block.type === "videos") return renderVideos(block);
    if (block.type === "stats") return renderStats(block);
    if (block.type === "contact") return renderContact(block);
    return renderSplit(block);
}

function renderAll(nextContent) {
    content = normalizeContent(nextContent);

    const brand = content.brand;

    applyTheme(brand);
    syncIntroBrand(brand);

    document.title = brand.tagline ? brand.name + " · " + brand.tagline : brand.name;
    setMeta("metaDescription", brand.description || brand.tagline || "Software, herramientas y proyectos tecnológicos.");
    setMeta("ogTitle", brand.name);
    setMeta("ogDescription", brand.description || brand.tagline || "");

    const ogImage = $("ogImage");
    if (ogImage) ogImage.setAttribute("content", brand.logo || "assets/hero.webp");
    const favicon = $("favicon");
    if (favicon) favicon.href = brand.logo || "assets/logo-codemaster.svg";

    renderHeader();
    renderFooter();

    page.innerHTML = content.blocks.map(renderBlock).join("") ||
        '<div class="sec"><div class="wrap"><div class="empty-state">Esta página todavía no tiene secciones. Agrégalas desde el panel.</div></div></div>';

    if (modal && !modal.hidden) closeModal();

    initReveal();
    initNavSpy();
}

function initReveal() {
    if (revealObserver) revealObserver.disconnect();

    const targets = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        targets.forEach(el => el.classList.add("in"));
        return;
    }

    revealObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add("in");
                revealObserver.unobserve(entry.target);
            }
        });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });

    targets.forEach(el => revealObserver.observe(el));
}

function initNavSpy() {
    if (navObserver) navObserver.disconnect();
    if (!("IntersectionObserver" in window)) return;

    const sections = Array.from(document.querySelectorAll("main section[id]"));
    if (!sections.length) return;

    const links = Array.from(navEl.querySelectorAll("a"));

    const setActive = id => {
        links.forEach(link => {
            link.classList.toggle("is-active", link.getAttribute("href") === "#" + id);
        });
    };

    navObserver = new IntersectionObserver(entries => {
        const visible = entries
            .filter(entry => entry.isIntersecting)
            .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setActive(visible.target.id);
    }, { rootMargin: "-45% 0px -50% 0px", threshold: [0, 0.2, 0.6] });

    sections.forEach(section => navObserver.observe(section));

    if (sections[0]) setActive(sections[0].id);
}

function openProduct(productId) {
    if (!content) return;
    const product = content.products.find(item => item.id === productId);
    if (!product) return;

    const cover = productCover(product);
    const initial = (product.name || "?").trim().charAt(0).toUpperCase();
    const license = product.badge || product.licenseType;
    const priceLabel = formatMoney(product.price, product.currency);
    const billingLabel = product.billing || product.licenseType || "Licencia";

    modalBody.innerHTML =
        '<div class="modal-media' + (cover ? "" : " p-media is-empty") + '" data-mono="' + esc(initial) + '">' +
            (cover ? '<img src="' + esc(cover) + '" alt="' + esc(product.name) + '" onerror="this.parentElement.classList.add(\'is-empty\');this.remove()">' : "") +
        "</div>" +
        '<div class="modal-content">' +
            (product.category ? '<span class="p-cat">' + esc(product.category) + "</span>" : "") +
            "<h3 id=\"modalTitle\">" + esc(product.name) + "</h3>" +
            '<div class="modal-price-box">' +
                "<div><strong>" + esc(priceLabel) + "</strong><span>" + esc(billingLabel) + "</span></div>" +
                "<div><span>" + esc(product.delivery || (product.includesHardware ? "Compatible con hardware POS" : "Entrega digital")) + "</span></div>" +
            "</div>" +
            (product.description ? '<p class="p-desc">' + esc(product.description) + "</p>" : "") +
            (product.features.length
                ? '<ul class="p-features">' + product.features.map(f => "<li>" + ICON.check + "<span>" + esc(f) + "</span></li>").join("") + "</ul>"
                : "") +
            (product.modules && product.modules.length
                ? '<div class="modal-modules"><h4>Módulos incluidos</h4><ul>' + product.modules.map(m => "<li>" + ICON.check + "<span>" + esc(m) + "</span></li>").join("") + "</ul></div>"
                : "") +
            '<dl class="modal-meta">' +
                "<div><dt>Versión</dt><dd>" + esc(product.version || "—") + "</dd></div>" +
                "<div><dt>Estado</dt><dd>" + esc(product.status || "—") + "</dd></div>" +
                "<div><dt>Licencia</dt><dd>" + esc(product.license || license) + "</dd></div>" +
                "<div><dt>Modalidad</dt><dd>" + esc(product.includesHardware ? "Software + opción hardware" : "Software / digital") + "</dd></div>" +
            "</dl>" +
            (product.requirements ? '<p class="modal-requirements"><b>Requisitos:</b><br>' + esc(product.requirements) + "</p>" : "") +
            '<div class="modal-actions">' +
                '<button class="btn btn-primary" type="button" data-add-cart="' + esc(product.id) + '" data-open-after="1">' + ICON.cart + "Agregar al pedido</button>" +
                (product.downloadUrl
                    ? '<a class="btn btn-ghost" href="' + esc(product.downloadUrl) + '"' + linkAttrs(product.downloadUrl) + ">" + ICON.download + "Descargar</a>"
                    : "") +
                (content.brand.email
                    ? '<a class="btn btn-ghost" href="mailto:' + esc(content.brand.email) + "?subject=" + encodeURIComponent("Información sobre " + product.name) + '">' + ICON.mail + "Solicitar información</a>"
                    : "") +
            "</div>" +
        "</div>";

    modal.hidden = false;
    document.body.style.overflow = "hidden";
    const closeButton = modal.querySelector(".modal-close");
    if (closeButton) closeButton.focus();
}

function closeModal() {
    modal.hidden = true;
    if (!cartDrawer || cartDrawer.hidden) document.body.style.overflow = "";
    modalBody.innerHTML = "";
}

function addToCart(productId, openAfter) {
    if (!content) return;
    const product = content.products.find(item => item.id === productId);
    if (!product) return;

    const existing = cart.find(item => item.id === product.id);
    if (existing) {
        existing.qty = (Number(existing.qty) || 1) + 1;
        existing.price = product.price;
        existing.currency = product.currency;
        existing.billing = product.billing || product.licenseType;
        existing.name = product.name;
    } else {
        cart.push({
            id: product.id,
            name: product.name,
            category: product.category || "",
            price: product.price,
            currency: product.currency || "MXN",
            billing: product.billing || product.licenseType || "",
            includesHardware: Boolean(product.includesHardware),
            qty: 1
        });
    }

    saveCart();
    showToast("Agregado al pedido: " + product.name);
    if (openAfter) {
        if (modal && !modal.hidden) closeModal();
        openCartDrawer();
    } else if (cartDrawer && !cartDrawer.hidden) {
        renderCartDrawer();
    }
}

function calcCartSummary() {
    const totals = {};
    let hasQuote = false;
    cart.forEach(item => {
        const qty = Number(item.qty) || 1;
        if (item.price == null || item.price === "") {
            hasQuote = true;
            return;
        }
        const curr = item.currency || "MXN";
        totals[curr] = (totals[curr] || 0) + Number(item.price) * qty;
    });
    const currencies = Object.keys(totals);
    const primaryCurrency = currencies[0] || "MXN";
    const primaryTotal = totals[primaryCurrency] || 0;
    const summaryText = currencies.length
        ? currencies.map(c => "$" + totals[c].toLocaleString("es-MX") + " " + c).join(" + ") + (hasQuote ? " + por cotizar" : "")
        : "Por cotizar";
    return { primaryCurrency, primaryTotal, summaryText };
}

function renderCartDrawer(ticketOrder) {
    if (!cartBody) return;

    if (ticketOrder) {
        const whatsapp = content && content.brand && content.brand.whatsapp
            ? content.brand.whatsapp.replace(/[^\d]/g, "")
            : "";
        const waMessage =
            "Hola, acabo de registrar el pedido " + ticketOrder.orderId + " (" +
            ticketOrder.items.map(i => i.qty + "x " + i.name).join(", ") +
            "). Cliente: " + ticketOrder.customer.name +
            (ticketOrder.customer.business ? " · " + ticketOrder.customer.business : "");

        cartBody.innerHTML =
            '<div class="order-ticket">' +
                '<span class="p-cat">Pedido registrado</span>' +
                "<h3>Folio " + esc(ticketOrder.orderId) + "</h3>" +
                "<p>Recibimos tu solicitud. Te contactaremos pronto para confirmar la activación, entrega o implementación.</p>" +
                "<ul>" +
                    ticketOrder.items.map(item =>
                        "<li><b>" + esc(item.qty) + "× " + esc(item.name) + "</b> — " + esc(formatMoney(item.price, item.currency)) + "</li>"
                    ).join("") +
                "</ul>" +
                '<div class="cart-summary"><span>Total estimado</span><strong>' + esc(ticketOrder.summaryText || formatMoney(ticketOrder.total, ticketOrder.currency)) + "</strong></div>" +
                (whatsapp
                    ? '<a class="btn btn-primary" href="https://wa.me/' + esc(whatsapp) + "?text=" + encodeURIComponent(waMessage) + '" target="_blank" rel="noopener">' + ICON.whatsapp + "Enviar folio por WhatsApp</a>"
                    : "") +
                '<button class="btn btn-ghost" type="button" data-close-cart>Seguir viendo el catálogo</button>' +
            "</div>";
        return;
    }

    if (!cart.length) {
        cartBody.innerHTML =
            '<div class="cart-empty">' +
                "<p>Tu pedido está vacío. Agrega cualquier sistema o programa del catálogo para solicitar compra, licencia o cotización.</p>" +
                '<a class="btn btn-primary btn-sm" href="#software" data-close-cart>Ver catálogo</a>' +
            "</div>";
        return;
    }

    const summary = calcCartSummary();

    cartBody.innerHTML =
        '<div class="cart-items">' +
            cart.map((item, idx) =>
                '<div class="cart-item">' +
                    '<div class="cart-item-info">' +
                        "<b>" + esc(item.name) + "</b>" +
                        "<small>" + esc(formatMoney(item.price, item.currency)) + (item.billing ? " · " + esc(item.billing) : "") + "</small>" +
                    "</div>" +
                    '<div class="qty-box">' +
                        '<button class="qty-btn" type="button" data-cart-qty="' + idx + '" data-delta="-1" aria-label="Disminuir">−</button>' +
                        '<span class="qty-val">' + esc(item.qty) + "</span>" +
                        '<button class="qty-btn" type="button" data-cart-qty="' + idx + '" data-delta="1" aria-label="Aumentar">+</button>' +
                        '<button class="cart-remove" type="button" data-cart-remove="' + idx + '" aria-label="Quitar">×</button>' +
                    "</div>" +
                "</div>"
            ).join("") +
        "</div>" +
        '<div class="cart-summary">' +
            "<span>Total estimado</span>" +
            "<strong>" + esc(summary.summaryText) + "</strong>" +
        "</div>" +
        '<form id="cartOrderForm" class="drawer-form">' +
            "<h3>Datos para tu pedido</h3>" +
            '<div class="drawer-form-grid">' +
                '<label class="full">Nombre completo *<input name="name" required placeholder="Tu nombre"></label>' +
                '<label>WhatsApp / Teléfono *<input name="phone" placeholder="55 1234 5678"></label>' +
                '<label>Correo electrónico<input name="email" type="email" placeholder="correo@negocio.com"></label>' +
                '<label class="full">Negocio o empresa<input name="business" placeholder="Nombre de tu negocio (opcional)"></label>' +
                '<label class="full">Modalidad deseada<select name="modality">' +
                    '<option value="Software + Instalación y capacitación">Software + Instalación y capacitación</option>' +
                    '<option value="Solo licencia digital">Solo licencia digital</option>' +
                    '<option value="Software + Kit hardware (POS)">Software + Kit hardware (POS)</option>' +
                    '<option value="Cotización personalizada">Cotización personalizada</option>' +
                "</select></label>" +
                '<label class="full">Notas adicionales<textarea name="notes" rows="2" placeholder="Sucursales, dudas o requerimientos"></textarea></label>' +
            "</div>" +
            '<p id="cartFormError" class="drawer-error" hidden></p>' +
            '<button id="cartSubmitBtn" class="btn btn-primary" type="submit">Confirmar pedido web' + ICON.arrow + "</button>" +
        "</form>";
}

function openCartDrawer() {
    if (!cartDrawer) return;
    renderCartDrawer();
    cartDrawer.hidden = false;
    document.body.style.overflow = "hidden";
}

function closeCartDrawer() {
    if (!cartDrawer) return;
    cartDrawer.hidden = true;
    if (!modal || modal.hidden) document.body.style.overflow = "";
}

async function loadSupabaseContent() {
    const url = window.CM_SUPABASE_URL;
    const key = window.CM_SUPABASE_ANON_KEY;
    if (!url || !key || String(url).includes("PEGA_AQUI")) return null;

    let createClient;
    try {
        ({ createClient } = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm"));
    } catch (error) {
        console.warn("CodeMaster: no se pudo cargar Supabase.", error);
        return null;
    }

    const supa = createClient(url, key);
    const { data, error } = await supa
        .from("cm_site")
        .select("content")
        .eq("id", 1)
        .single();

    if (error) throw error;

    supa.channel("cm-site-live")
        .on("postgres_changes", {
            event: "*",
            schema: "public",
            table: "cm_site",
            filter: "id=eq.1"
        }, payload => {
            if (payload.new && payload.new.content) renderAll(payload.new.content);
        })
        .subscribe();

    return data && data.content ? data.content : null;
}

async function loadLocalContent() {
    const response = await fetch("initial-content.json", { cache: "no-store" });
    if (!response.ok) throw new Error("No se encontró initial-content.json");
    return response.json();
}

const CLOUD_TIMEOUT = Symbol("cloud-timeout");

function timeoutAfter(ms) {
    return new Promise(resolve => setTimeout(() => resolve(CLOUD_TIMEOUT), ms));
}

async function start() {
    let data = null;
    let cloudError = null;

    try {
        const pending = loadSupabaseContent();
        pending.catch(() => {});
        const result = await Promise.race([pending, timeoutAfter(7000)]);
        if (result === CLOUD_TIMEOUT) {
            console.warn("CodeMaster: Supabase tardó demasiado, usando contenido local.");
        } else {
            data = result;
        }
    } catch (error) {
        cloudError = error;
        console.warn("CodeMaster: Supabase no respondió, usando contenido local.", error);
    }

    if (!data) {
        try {
            data = await loadLocalContent();
        } catch (error) {
            throw cloudError || error;
        }
    }

    renderAll(data);
}

document.addEventListener("click", event => {
    const filter = event.target.closest("[data-filter]");
    if (filter) {
        const value = filter.dataset.filter;
        document.querySelectorAll("[data-filter]").forEach(button => button.classList.remove("is-active"));
        filter.classList.add("is-active");
        document.querySelectorAll(".p-card").forEach(card => {
            card.hidden = value !== "*" && card.dataset.category !== value;
        });
        return;
    }

    const addBtn = event.target.closest("[data-add-cart]");
    if (addBtn) {
        addToCart(addBtn.dataset.addCart, addBtn.dataset.openAfter === "1");
        return;
    }

    if (event.target.closest("[data-open-cart]")) {
        openCartDrawer();
        return;
    }

    if (event.target.closest("[data-close-cart]")) {
        closeCartDrawer();
        return;
    }

    const qtyBtn = event.target.closest("[data-cart-qty]");
    if (qtyBtn) {
        const idx = Number(qtyBtn.dataset.cartQty);
        const delta = Number(qtyBtn.dataset.delta);
        if (cart[idx]) {
            cart[idx].qty += delta;
            if (cart[idx].qty <= 0) cart.splice(idx, 1);
            saveCart();
            renderCartDrawer();
        }
        return;
    }

    const remBtn = event.target.closest("[data-cart-remove]");
    if (remBtn) {
        cart.splice(Number(remBtn.dataset.cartRemove), 1);
        saveCart();
        renderCartDrawer();
        return;
    }

    const details = event.target.closest("[data-product-id]");
    if (details) {
        openProduct(details.dataset.productId);
        return;
    }

    const thumb = event.target.closest("[data-yt]");
    if (thumb) {
        const id = thumb.dataset.yt;
        const frame = document.createElement("iframe");
        frame.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(id) + "?autoplay=1&rel=0";
        frame.title = thumb.getAttribute("aria-label") || "Video";
        frame.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
        frame.allowFullscreen = true;
        frame.loading = "lazy";
        thumb.replaceWith(frame);
        return;
    }

    if (event.target.closest("[data-close]")) {
        closeModal();
        return;
    }

    const navLink = event.target.closest(".site-nav a");
    if (navLink) {
        navEl.classList.remove("is-open");
        const menu = $("menuBtn");
        if (menu) {
            menu.setAttribute("aria-expanded", "false");
            menu.setAttribute("aria-label", "Abrir menú");
        }
    }
});

document.addEventListener("submit", async event => {
    const form = event.target.closest("#cartOrderForm");
    if (!form) return;
    event.preventDefault();

    const errEl = $("cartFormError");
    const btn = $("cartSubmitBtn");
    const fd = new FormData(form);
    const customer = {
        name: String(fd.get("name") || "").trim(),
        phone: String(fd.get("phone") || "").trim(),
        email: String(fd.get("email") || "").trim(),
        business: String(fd.get("business") || "").trim(),
        modality: String(fd.get("modality") || "").trim(),
        notes: String(fd.get("notes") || "").trim()
    };

    if (!customer.name || (!customer.phone && !customer.email)) {
        if (errEl) {
            errEl.textContent = "Ingresa tu nombre y un teléfono o correo para contactarte.";
            errEl.hidden = false;
        }
        return;
    }

    if (errEl) errEl.hidden = true;
    if (btn) {
        btn.disabled = true;
        btn.textContent = "Enviando pedido…";
    }

    const summary = calcCartSummary();

    try {
        const response = await fetch("/api/orders", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                customer,
                items: cart.map(item => ({
                    id: item.id,
                    name: item.name,
                    qty: item.qty,
                    price: item.price,
                    currency: item.currency,
                    billing: item.billing
                })),
                total: summary.primaryTotal,
                currency: summary.primaryCurrency
            })
        });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "No se pudo registrar el pedido.");

        const orderTicket = Object.assign({}, payload.order, { summaryText: summary.summaryText });
        cart = [];
        saveCart();
        renderCartDrawer(orderTicket);
        showToast("Pedido registrado: " + orderTicket.orderId);
    } catch (error) {
        if (errEl) {
            errEl.textContent = error.message || "Error al enviar el pedido.";
            errEl.hidden = false;
        }
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = "Confirmar pedido web" + ICON.arrow;
        }
    }
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        if (cartDrawer && !cartDrawer.hidden) closeCartDrawer();
        else if (modal && !modal.hidden) closeModal();
    }
});

updateCartCount();

const menuBtn = $("menuBtn");
if (menuBtn) {
    menuBtn.addEventListener("click", () => {
        const open = navEl.classList.toggle("is-open");
        menuBtn.setAttribute("aria-expanded", String(open));
        menuBtn.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
    });
}

toTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

window.addEventListener("scroll", () => {
    const y = window.scrollY;
    headerEl.classList.toggle("is-scrolled", y > 12);
    toTop.hidden = y < 500;
}, { passive: true });

const INTRO_SEEN_KEY = "cm-intro-seen";
const INTRO_DURATION = 6200;
let introTimer = 0;

function closeIntro() {
    if (!intro || intro.hidden || intro.classList.contains("is-leaving")) return;

    clearTimeout(introTimer);
    intro.classList.add("is-leaving");
    document.body.classList.remove("intro-open");

    try {
        sessionStorage.setItem(INTRO_SEEN_KEY, "1");
    } catch (error) {
        /* sessionStorage puede estar bloqueado */
    }

    setTimeout(() => {
        intro.hidden = true;
        intro.classList.remove("is-leaving");
    }, 700);
}

function startIntro() {
    if (!intro) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const params = new URLSearchParams(location.search);
    if (params.get("intro") === "0") return;

    if (params.get("intro") !== "1") {
        try {
            if (sessionStorage.getItem(INTRO_SEEN_KEY) === "1") return;
        } catch (error) {
            /* sin sessionStorage se muestra igualmente */
        }
    }

    intro.hidden = false;
    document.body.classList.add("intro-open");

    if (introSkip) introSkip.addEventListener("click", closeIntro);

    introTimer = setTimeout(closeIntro, INTRO_DURATION);
}

startIntro();

start().catch(error => {
    console.error("CodeMaster:", error);
    page.innerHTML =
        '<div class="sec sec-error"><div class="wrap">' +
            "<h2>No pudimos cargar el contenido</h2>" +
            "<p>" + esc(error.message || "Error desconocido") + "</p>" +
            "<p>Revisa la configuración de Supabase o publica el archivo initial-content.json junto al sitio.</p>" +
        "</div></div>";
    const loading = $("loadingText");
    if (loading) loading.textContent = "Error de conexión";
});
