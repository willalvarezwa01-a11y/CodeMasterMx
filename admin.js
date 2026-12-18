const SCHEMA = window.CM_CONTENT;
const { normalizeContent, blockDefaults, BLOCK_TYPES, FONTS, SOCIALS, extractYouTube } = SCHEMA;

const $ = id => document.getElementById(id);

const esc = value =>
    String(value == null ? "" : value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[char]));

const TYPE_LABEL = {};
BLOCK_TYPES.forEach(type => { TYPE_LABEL[type.value] = type.label; });

const PRESETS = {
    ocean: { accent: "#13bfff", accent2: "#22d3ff", background: "#050b16", surface: "#0a1828", textColor: "#f4f8ff" },
    emerald: { accent: "#10d98c", accent2: "#38f5c0", background: "#04120d", surface: "#081f17", textColor: "#effff9" },
    sunset: { accent: "#ff7a45", accent2: "#ffb547", background: "#140a07", surface: "#22120c", textColor: "#fff4ed" },
    violet: { accent: "#8b5cf6", accent2: "#d946ef", background: "#0a0714", surface: "#141028", textColor: "#f6f1ff" },
    light: { accent: "#0b63f6", accent2: "#22a3ff", background: "#f2f6fb", surface: "#ffffff", textColor: "#0b1524" }
};

const configured =
    window.CM_SUPABASE_URL &&
    window.CM_SUPABASE_ANON_KEY &&
    !window.CM_SUPABASE_URL.includes("PEGA_AQUI") &&
    !window.CM_SUPABASE_ANON_KEY.includes("PEGA_AQUI");

let createClient = null;
if (configured) {
    try {
        const pending = import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm");
        pending.catch(() => {});
        const loaded = await Promise.race([
            pending,
            new Promise(resolve => setTimeout(() => resolve(null), 8000))
        ]);
        if (loaded) ({ createClient } = loaded);
        else console.warn("CodeMaster Admin: Supabase tardó demasiado en cargar.");
    } catch (error) {
        console.warn("CodeMaster Admin: no se pudo cargar Supabase.", error);
    }
}

const supa = configured && createClient
    ? createClient(window.CM_SUPABASE_URL, window.CM_SUPABASE_ANON_KEY)
    : null;

let content = null;
let selectedBlock = null;
let editingProduct = null;
let editingVideo = null;
let editingCredential = null;
let productDraftImage = "";
let videoDraftThumb = "";
let credentialDraftImage = "";
let saveTimer = null;
let toastTimer = null;

const LINE_SPLIT = /\r?\n/;

function toast(message, isError) {
    const el = $("toast");
    el.textContent = message;
    el.classList.toggle("error", Boolean(isError));
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 3200);
}

function setUploading(active) {
    const overlay = $("uploadOverlay");
    overlay.classList.toggle("hidden", !active);
    overlay.setAttribute("aria-hidden", String(!active));
}

function randomId() {
    try {
        return crypto.randomUUID();
    } catch (error) {
        return "id-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8);
    }
}

function sanitizeId(value) {
    return String(value || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 50);
}

function uniqueId(base) {
    const seed = sanitizeId(base) || "seccion";
    let id = seed;
    let counter = 2;
    while (content.blocks.some(block => block.id === id)) {
        id = seed + "-" + counter;
        counter += 1;
    }
    return id;
}

function currentBlock() {
    return content.blocks.find(block => block.id === selectedBlock) || null;
}

function splitLines(value) {
    return String(value || "").split(LINE_SPLIT).map(line => line.trim()).filter(Boolean);
}

function parseItems(value) {
    return String(value || "")
        .split(LINE_SPLIT)
        .map(line => {
            const index = line.indexOf("|");
            if (index < 0) return { value: line.trim(), label: "" };
            return { value: line.slice(0, index).trim(), label: line.slice(index + 1).trim() };
        })
        .filter(item => item.value || item.label);
}

async function uploadFile(file, folder) {
    if (!file) return null;
    if (!supa) throw new Error("Sin conexión a Supabase.");
    if (file.size > 8 * 1024 * 1024) throw new Error("La imagen supera el límite de 8 MB.");

    setUploading(true);

    try {
        const prepared = await optimizeImage(file);
        const extension = (prepared.name.split(".").pop() || "bin").replace(/[^a-z0-9]/gi, "") || "bin";
        const path = folder + "/" + randomId() + "." + extension;

        const { error } = await supa.storage
            .from("cm-assets")
            .upload(path, prepared, {
                upsert: false,
                contentType: prepared.type || "application/octet-stream"
            });

        if (error) throw error;

        const { data } = supa.storage.from("cm-assets").getPublicUrl(path);
        return data.publicUrl;
    } finally {
        setUploading(false);
    }
}

async function optimizeImage(file) {
    if (!file.type || !file.type.startsWith("image/") || file.type === "image/svg+xml") return file;
    if (file.size < 350 * 1024) return file;

    try {
        const bitmap = await createImageBitmap(file);
        const maxSide = 1600;
        const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));

        if (scale === 1 && file.size < 1.4 * 1024 * 1024) return file;

        const canvas = document.createElement("canvas");
        canvas.width = Math.round(bitmap.width * scale);
        canvas.height = Math.round(bitmap.height * scale);
        canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);

        const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/webp", 0.85));
        if (!blob) return file;

        const name = file.name.replace(/\.\w+$/, "") + ".webp";
        return new File([blob], name, { type: "image/webp" });
    } catch (error) {
        return file;
    }
}

function setPreview(image, placeholder, url) {
    if (url) {
        image.src = url;
        image.hidden = false;
        if (placeholder) placeholder.hidden = true;
    } else {
        image.removeAttribute("src");
        image.hidden = true;
        if (placeholder) placeholder.hidden = false;
    }
}

function updateLogoPreview() {
    const src = (content && content.brand.logo) || "assets/logo-codemaster.svg";
    $("logoPreview").src = src;
    $("adminLogo").src = src;
}

/* ---------- Supabase ---------- */

async function fetchDemoContent() {
    const response = await fetch("initial-content.json", { cache: "no-store" });
    if (!response.ok) throw new Error("No se encontró initial-content.json");
    return response.json();
}

async function loadCloud() {
    if (!supa) throw new Error("Configura Supabase en supabase-config.js.");

    const { data, error } = await supa
        .from("cm_site")
        .select("content, updated_at")
        .eq("id", 1)
        .maybeSingle();

    if (error) throw error;

    let raw = data && data.content;
    let note = "";

    if (!raw) {
        raw = await fetchDemoContent();
        note = " · sin datos en la nube, se cargó el ejemplo";
    }

    content = normalizeContent(raw || {});
    renderAll();

    const updated = data && data.updated_at
        ? " · última publicación: " + new Date(data.updated_at).toLocaleString()
        : "";

    $("connectionStatus").textContent = "Conectado a Supabase" + updated + note + ".";
    $("saveState").textContent = "Sesión segura activa";
}

async function saveCloud(showToast) {
    if (!supa || !content) throw new Error("No hay conexión o contenido cargado.");

    $("saveState").textContent = "Guardando cambios…";

    const { error } = await supa
        .from("cm_site")
        .upsert({
            id: 1,
            content,
            updated_at: new Date().toISOString()
        }, { onConflict: "id" });

    if (error) throw error;

    $("saveState").textContent = "Publicado · " + new Date().toLocaleTimeString();

    if (showToast) toast("Cambios publicados correctamente.");
}

function scheduleSave() {
    if (!content) return;

    clearTimeout(saveTimer);
    $("saveState").textContent = "Cambios pendientes…";

    saveTimer = setTimeout(async () => {
        try {
            await saveCloud(false);
            $("saveState").textContent = "Guardado automático · " + new Date().toLocaleTimeString();
        } catch (error) {
            console.error(error);
            $("saveState").textContent = "Error al guardar";
            toast("No se pudo guardar: " + error.message, true);
        }
    }, 1200);
}

/* ---------- Render ---------- */

function renderAll() {
    updateLogoPreview();
    renderBlocks();
    renderProducts();
    renderCredentials();
    renderVideos();
    fillBrand();
    fillChrome();
}

function renderBlocks() {
    const list = $("blockList");

    if (!content.blocks.length) {
        list.innerHTML = '<div class="empty">No hay secciones todavía. Agrega la primera abajo.</div>';
        clearEditor();
        return;
    }

    list.innerHTML = content.blocks.map((block, index) => {
        const label = TYPE_LABEL[block.type] || block.type;
        return (
            '<div class="block-item' + (block.id === selectedBlock ? " selected" : "") + (block.visible === false ? " is-hidden" : "") + '">' +
                '<span class="block-index">' + (index + 1) + "</span>" +
                '<div class="block-info">' +
                    "<b title=\"" + esc(block.title || label) + "\">" + esc(block.title || label) + "</b>" +
                    "<small>" + esc(label) + " · " + (block.visible === false ? "Oculta" : "Visible") + "</small>" +
                "</div>" +
                '<div class="block-tools">' +
                    '<button class="icon-btn" type="button" data-move="' + index + '" data-dir="-1" title="Subir" ' + (index === 0 ? "disabled" : "") + ">↑</button>" +
                    '<button class="icon-btn" type="button" data-move="' + index + '" data-dir="1" title="Bajar" ' + (index === content.blocks.length - 1 ? "disabled" : "") + ">↓</button>" +
                    '<button class="btn ghost sm" type="button" data-edit="' + esc(block.id) + '">Editar</button>' +
                "</div>" +
            "</div>"
        );
    }).join("");
}

function clearEditor() {
    selectedBlock = null;
    $("blockEditor").classList.add("hidden");
    $("emptyEditor").classList.remove("hidden");
}

function selectBlock(id) {
    selectedBlock = id;
    $("emptyEditor").classList.add("hidden");
    $("blockEditor").classList.remove("hidden");
    renderBlocks();
    fillBlockEditor();
}

function toggleEditorGroups(type) {
    const structural = type === "software" || type === "videos" || type === "stats" || type === "credentials";
    $("imageGroup").hidden = structural || type === "banner";
    $("buttonsGroup").hidden = type === "software" || type === "videos" || type === "stats";
    $("itemsGroup").hidden = type !== "hero" && type !== "stats" && type !== "banner";
}

function fillBlockEditor() {
    const block = currentBlock();
    if (!block) return;

    $("editorSubtitle").textContent = block.title || TYPE_LABEL[block.type] || block.type;
    $("eId").value = block.id;
    $("eType").value = block.type;
    $("eVisible").checked = block.visible !== false;
    $("eEyebrow").value = block.eyebrow || "";
    $("eTitle").value = block.title || "";
    $("eText").value = block.text || "";
    $("eImageAlt").value = block.imageAlt || "";
    $("eImagePosition").value = block.imagePosition || "left";
    $("eBtnText").value = block.buttonText || "";
    $("eBtnLink").value = block.buttonLink || "";
    $("eBtnText2").value = block.buttonText2 || "";
    $("eBtnLink2").value = block.buttonLink2 || "";
    $("eItems").value = block.items.map(item => (item.value || "") + " | " + (item.label || "")).join("\n");
    $("eAlign").value = block.align || "left";
    $("eWidth").value = block.width;
    $("ePadding").value = block.padding;
    $("eFont").value = block.fontSize;
    $("eColor").value = block.color;
    $("eBackground").value = block.background;

    setPreview($("imagePreview"), $("imagePlaceholder"), block.image);
    $("eImage").value = "";
    toggleEditorGroups(block.type);
}

function applyBlock() {
    const block = currentBlock();
    if (!block) return;

    const newId = sanitizeId($("eId").value);
    if (newId && newId !== block.id && content.blocks.some(other => other !== block && other.id === newId)) {
        toast("Ese ancla ya está en uso por otra sección.", true);
        return;
    }
    if (newId) block.id = newId;

    block.type = $("eType").value;
    block.visible = $("eVisible").checked;
    block.eyebrow = $("eEyebrow").value;
    block.title = $("eTitle").value;
    block.text = $("eText").value;
    block.imageAlt = $("eImageAlt").value;
    block.imagePosition = $("eImagePosition").value;
    block.buttonText = $("eBtnText").value;
    block.buttonLink = $("eBtnLink").value;
    block.buttonText2 = $("eBtnText2").value;
    block.buttonLink2 = $("eBtnLink2").value;
    block.items = parseItems($("eItems").value);
    block.align = $("eAlign").value;
    block.width = Number($("eWidth").value) || 100;
    block.padding = Number($("ePadding").value) || 0;
    block.fontSize = Number($("eFont").value) || 34;
    block.color = $("eColor").value;
    block.background = $("eBackground").value;

    renderBlocks();
    fillBlockEditor();
    scheduleSave();
    toast("Sección actualizada.");
}

function addBlock() {
    const type = $("newBlockType").value;
    const block = blockDefaults(type);
    block.id = uniqueId(block.id);

    content.blocks.push(block);
    selectedBlock = block.id;

    $("emptyEditor").classList.add("hidden");
    $("blockEditor").classList.remove("hidden");

    renderBlocks();
    fillBlockEditor();
    scheduleSave();
    toast("Sección agregada.");
}

function moveBlock(index, direction) {
    const target = index + direction;
    if (target < 0 || target >= content.blocks.length) return;

    const temp = content.blocks[index];
    content.blocks[index] = content.blocks[target];
    content.blocks[target] = temp;

    renderBlocks();
    scheduleSave();
}

function duplicateBlock() {
    const block = currentBlock();
    if (!block) return;

    const copy = JSON.parse(JSON.stringify(block));
    copy.id = uniqueId(block.id + "-copia");
    copy.title = block.title ? block.title + " (copia)" : block.title;
    copy.visible = true;

    const index = content.blocks.indexOf(block);
    content.blocks.splice(index + 1, 0, copy);

    selectedBlock = copy.id;
    renderBlocks();
    fillBlockEditor();
    scheduleSave();
    toast("Sección duplicada.");
}

function deleteBlock() {
    const block = currentBlock();
    if (!block) return;
    if (!confirm("¿Eliminar esta sección? Esta acción no se puede deshacer.")) return;

    content.blocks = content.blocks.filter(item => item !== block);
    clearEditor();
    renderBlocks();
    scheduleSave();
    toast("Sección eliminada.");
}

/* ---------- Productos ---------- */

function productCover(product) {
    if (product.image) return product.image;
    if (/^[a-z0-9-]+$/i.test(product.id)) return "assets/covers/" + product.id + ".webp";
    return "";
}

function formatAdminPrice(product) {
    if (product.price == null || product.price === "") return "Cotizar";
    const num = Number(product.price);
    if (!Number.isFinite(num)) return "Cotizar";
    if (num === 0) return "Gratis";
    return "$" + num.toLocaleString("es-MX") + " " + (product.currency || "MXN");
}

function renderProducts() {
    const list = $("productList");

    if (!content.products.length) {
        list.innerHTML = '<div class="empty">No hay software registrado. Crea la primera ficha.</div>';
        return;
    }

    list.innerHTML = content.products.map((product, index) => {
        const cover = productCover(product);
        const initial = (product.name || "?").trim().charAt(0).toUpperCase();
        return (
            '<div class="record' + (product.published ? "" : " is-hidden") + '">' +
                '<div class="record-media">' +
                    (cover ? '<img src="' + esc(cover) + '" alt="" onerror="this.remove()">' : esc(initial)) +
                "</div>" +
                '<div class="record-info">' +
                    "<b>" + esc(product.name) + "</b>" +
                    "<small>" + esc(product.category || "Sin categoría") + " · " + esc(formatAdminPrice(product)) + " · " + esc(product.version || "Sin versión") + " · " + (product.published ? "Publicado" : "Oculto") + "</small>" +
                "</div>" +
                '<div class="record-tools">' +
                    '<button class="icon-btn" type="button" data-pmove="' + index + '" data-dir="-1" title="Subir" ' + (index === 0 ? "disabled" : "") + ">↑</button>" +
                    '<button class="icon-btn" type="button" data-pmove="' + index + '" data-dir="1" title="Bajar" ' + (index === content.products.length - 1 ? "disabled" : "") + ">↓</button>" +
                    '<button class="btn ghost sm" type="button" data-pedit="' + esc(product.id) + '">Editar</button>' +
                    '<button class="btn danger sm" type="button" data-pdel="' + esc(product.id) + '">Eliminar</button>' +
                "</div>" +
            "</div>"
        );
    }).join("");
}

function openProductForm(product) {
    const item = product || {};
    editingProduct = item.id || null;
    productDraftImage = item.image || "";

    $("productForm").classList.remove("hidden");
    $("productFormTitle").textContent = item.id ? "Editar ficha" : "Nueva ficha de software";

    $("pName").value = item.name || "";
    $("pCategory").value = item.category || "";
    $("pVersion").value = item.version || "";
    $("pStatus").value = item.status || "";
    $("pLicenseType").value = item.licenseType || "Por definir";
    $("pBadge").value = item.badge || "";
    $("pDownload").value = item.downloadUrl || "";
    $("pLicense").value = item.license || "";
    $("pPrice").value = item.price != null ? item.price : "";
    $("pCurrency").value = item.currency === "USD" ? "USD" : "MXN";
    $("pBilling").value = item.billing || "";
    $("pDelivery").value = item.delivery || "";
    $("pHardware").checked = Boolean(item.includesHardware);
    $("pDescription").value = item.description || "";
    $("pFeatures").value = (item.features || []).join("\n");
    $("pModules").value = (item.modules || []).join("\n");
    $("pRequirements").value = item.requirements || "";
    $("pPublished").checked = item.published !== false;
    setPreview($("pImagePreview"), $("pImagePlaceholder"), productDraftImage);
    $("pImage").value = "";

    $("productForm").scrollIntoView({ behavior: "smooth", block: "start" });
}

function closeProductForm() {
    $("productForm").classList.add("hidden");
    editingProduct = null;
    productDraftImage = "";
    $("pImage").value = "";
}

function saveProduct() {
    const name = $("pName").value.trim();
    if (!name) {
        toast("Escribe el nombre del software.", true);
        $("pName").focus();
        return;
    }

    const rawPrice = $("pPrice").value.trim();
    const parsedPrice = rawPrice === "" ? null : (Number.isFinite(Number(rawPrice)) ? Math.max(0, Number(rawPrice)) : null);

    const product = {
        id: editingProduct || "product-" + randomId().slice(0, 8),
        name,
        category: $("pCategory").value,
        version: $("pVersion").value,
        status: $("pStatus").value,
        licenseType: $("pLicenseType").value,
        license: $("pLicense").value,
        price: parsedPrice,
        currency: $("pCurrency").value === "USD" ? "USD" : "MXN",
        billing: $("pBilling").value.trim(),
        delivery: $("pDelivery").value.trim(),
        includesHardware: $("pHardware").checked,
        badge: $("pBadge").value,
        description: $("pDescription").value,
        features: splitLines($("pFeatures").value),
        modules: splitLines($("pModules").value),
        requirements: $("pRequirements").value,
        downloadUrl: $("pDownload").value,
        image: productDraftImage,
        published: $("pPublished").checked
    };

    const index = content.products.findIndex(item => item.id === product.id);
    if (index >= 0) content.products[index] = product;
    else content.products.push(product);

    closeProductForm();
    renderProducts();
    scheduleSave();
    toast("Ficha de software guardada.");
}

/* ---------- Credenciales ---------- */

function renderCredentials() {
    const list = $("credentialList");

    if (!content.credentials.length) {
        list.innerHTML = '<div class="empty">No hay credenciales registradas. Agrega la primera para dar confianza a tus clientes.</div>';
        return;
    }

    list.innerHTML = content.credentials.map((credential, index) => {
        const initial = (credential.title || "?").trim().charAt(0).toUpperCase();
        return (
            '<div class="record' + (credential.published ? "" : " is-hidden") + '">' +
                '<div class="record-media">' +
                    (credential.image
                        ? '<img src="' + esc(credential.image) + '" alt="" onerror="this.remove()">'
                        : esc(initial)) +
                "</div>" +
                '<div class="record-info">' +
                    "<b>" + esc(credential.title) + "</b>" +
                    "<small>" + esc(credential.issuer) + " · " + esc(credential.year || "Sin vigencia") + " · " + (credential.published ? "Publicada" : "Oculta") + "</small>" +
                "</div>" +
                '<div class="record-tools">' +
                    '<button class="icon-btn" type="button" data-cmove="' + index + '" data-dir="-1" title="Subir" ' + (index === 0 ? "disabled" : "") + ">↑</button>" +
                    '<button class="icon-btn" type="button" data-cmove="' + index + '" data-dir="1" title="Bajar" ' + (index === content.credentials.length - 1 ? "disabled" : "") + ">↓</button>" +
                    '<button class="btn ghost sm" type="button" data-cedit="' + esc(credential.id) + '">Editar</button>' +
                    '<button class="btn danger sm" type="button" data-cdel="' + esc(credential.id) + '">Eliminar</button>' +
                "</div>" +
            "</div>"
        );
    }).join("");
}

function openCredentialForm(credential) {
    const item = credential || {};
    editingCredential = item.id || null;
    credentialDraftImage = item.image || "";

    $("credentialForm").classList.remove("hidden");
    $("credentialFormTitle").textContent = item.id ? "Editar credencial" : "Nueva credencial";

    $("cTitle").value = item.title || "";
    $("cIssuer").value = item.issuer || "CodeMaster";
    $("cYear").value = item.year || "";
    $("cLink").value = item.link || "";
    $("cDescription").value = item.description || "";
    $("cPublished").checked = item.published !== false;
    setPreview($("cImagePreview"), $("cImagePlaceholder"), credentialDraftImage);
    $("cImage").value = "";

    $("credentialForm").scrollIntoView({ behavior: "smooth", block: "start" });
}

function closeCredentialForm() {
    $("credentialForm").classList.add("hidden");
    editingCredential = null;
    credentialDraftImage = "";
    $("cImage").value = "";
}

function saveCredential() {
    const title = $("cTitle").value.trim();
    if (!title) {
        toast("Escribe el nombre de la credencial.", true);
        $("cTitle").focus();
        return;
    }

    const credential = {
        id: editingCredential || "cred-" + randomId().slice(0, 8),
        title,
        issuer: $("cIssuer").value.trim() || "CodeMaster",
        year: $("cYear").value.trim(),
        link: $("cLink").value.trim(),
        description: $("cDescription").value,
        image: credentialDraftImage,
        published: $("cPublished").checked
    };

    const index = content.credentials.findIndex(item => item.id === credential.id);
    if (index >= 0) content.credentials[index] = credential;
    else content.credentials.push(credential);

    closeCredentialForm();
    renderCredentials();
    scheduleSave();
    toast("Credencial guardada.");
}

/* ---------- Videos ---------- */

function renderVideos() {
    const list = $("videoList");

    if (!content.videos.length) {
        list.innerHTML = '<div class="empty">No hay videos registrados.</div>';
        return;
    }

    list.innerHTML = content.videos.map((video, index) => {
        const thumb = video.thumbnail ||
            (video.youtubeId ? "https://i.ytimg.com/vi/" + encodeURIComponent(video.youtubeId) + "/hqdefault.jpg" : "");
        return (
            '<div class="record' + (video.published ? "" : " is-hidden") + '">' +
                '<div class="record-media" style="width:96px">' +
                    (thumb ? '<img src="' + esc(thumb) + '" alt="" onerror="this.remove()">' : "▶") +
                "</div>" +
                '<div class="record-info">' +
                    "<b>" + esc(video.title) + "</b>" +
                    "<small>" + esc(video.youtubeId || "Sin video") + " · " + (video.published ? "Publicado" : "Oculto") + "</small>" +
                "</div>" +
                '<div class="record-tools">' +
                    '<button class="icon-btn" type="button" data-vmove="' + index + '" data-dir="-1" title="Subir" ' + (index === 0 ? "disabled" : "") + ">↑</button>" +
                    '<button class="icon-btn" type="button" data-vmove="' + index + '" data-dir="1" title="Bajar" ' + (index === content.videos.length - 1 ? "disabled" : "") + ">↓</button>" +
                    '<button class="btn ghost sm" type="button" data-vedit="' + esc(video.id) + '">Editar</button>' +
                    '<button class="btn danger sm" type="button" data-vdel="' + esc(video.id) + '">Eliminar</button>' +
                "</div>" +
            "</div>"
        );
    }).join("");
}

function openVideoForm(video) {
    const item = video || {};
    editingVideo = item.id || null;
    videoDraftThumb = item.thumbnail || "";

    $("videoForm").classList.remove("hidden");
    $("videoFormTitle").textContent = item.id ? "Editar video" : "Nuevo video";

    $("vTitle").value = item.title || "";
    $("vId").value = item.youtubeId || "";
    $("vDescription").value = item.description || "";
    $("vPublished").checked = item.published !== false;
    setPreview($("vThumbPreview"), $("vThumbPlaceholder"), videoDraftThumb);
    $("vThumb").value = "";

    $("videoForm").scrollIntoView({ behavior: "smooth", block: "start" });
}

function closeVideoForm() {
    $("videoForm").classList.add("hidden");
    editingVideo = null;
    videoDraftThumb = "";
    $("vThumb").value = "";
}

function saveVideo() {
    const title = $("vTitle").value.trim();
    const youtubeId = extractYouTube($("vId").value);

    if (!title) {
        toast("Escribe el título del video.", true);
        $("vTitle").focus();
        return;
    }
    if (!youtubeId) {
        toast("No pudimos reconocer el enlace de YouTube.", true);
        $("vId").focus();
        return;
    }

    const video = {
        id: editingVideo || "video-" + randomId().slice(0, 8),
        title,
        youtubeId,
        description: $("vDescription").value,
        thumbnail: videoDraftThumb,
        published: $("vPublished").checked
    };

    const index = content.videos.findIndex(item => item.id === video.id);
    if (index >= 0) content.videos[index] = video;
    else content.videos.push(video);

    closeVideoForm();
    renderVideos();
    scheduleSave();
    toast("Video guardado.");
}

/* ---------- Marca ---------- */

function fillBrand() {
    const brand = content.brand;

    $("bName").value = brand.name;
    $("bEmail").value = brand.email;
    $("bWhatsapp").value = brand.whatsapp;
    $("bTagline").value = brand.tagline;
    $("bDescription").value = brand.description;
    $("bAccent").value = brand.accent;
    $("bAccent2").value = brand.accent2;
    $("bBackground").value = brand.background;
    $("bSurface").value = brand.surface;
    $("bText").value = brand.textColor;
    $("bFont").value = brand.font;
    $("bRadius").value = brand.radius;

    SOCIALS.forEach(network => {
        const input = $("s" + network.key.charAt(0).toUpperCase() + network.key.slice(1));
        if (input) input.value = brand.social[network.key] || "";
    });

    updateLogoPreview();
}

function saveBrand() {
    const name = $("bName").value.trim();
    if (!name) {
        toast("Escribe el nombre de la marca.", true);
        $("bName").focus();
        return;
    }

    Object.assign(content.brand, {
        name,
        email: $("bEmail").value.trim(),
        whatsapp: $("bWhatsapp").value.replace(/[^\d]/g, ""),
        tagline: $("bTagline").value,
        description: $("bDescription").value,
        accent: $("bAccent").value,
        accent2: $("bAccent2").value,
        background: $("bBackground").value,
        surface: $("bSurface").value,
        textColor: $("bText").value,
        font: $("bFont").value,
        radius: Number($("bRadius").value) || 0
    });

    SOCIALS.forEach(network => {
        const input = $("s" + network.key.charAt(0).toUpperCase() + network.key.slice(1));
        if (input) content.brand.social[network.key] = input.value.trim();
    });

    if ($("bApplyAll").checked) {
        content.blocks.forEach((block, index) => {
            block.background = index % 2 === 0 ? content.brand.background : content.brand.surface;
            block.color = content.brand.textColor;
        });
    }

    renderAll();
    saveCloud(true).catch(error => {
        toast("Error al guardar: " + error.message, true);
    });
}

/* ---------- Cabecera y pie ---------- */

function renderNavList() {
    const list = $("navList");

    if (!content.header.nav.length) {
        list.innerHTML = '<div class="empty">Sin enlaces. Agrega el primero.</div>';
        return;
    }

    list.innerHTML = content.header.nav.map((item, index) => (
        '<div class="nav-row">' +
            '<input data-nav-label="' + index + '" value="' + esc(item.label) + '" placeholder="Etiqueta" aria-label="Etiqueta">' +
            '<input data-nav-href="' + index + '" value="' + esc(item.href) + '" placeholder="#seccion" aria-label="Enlace">' +
            '<button class="icon-btn" type="button" data-nav-move="' + index + '" data-dir="-1" title="Subir" ' + (index === 0 ? "disabled" : "") + ">↑</button>" +
            '<button class="icon-btn" type="button" data-nav-move="' + index + '" data-dir="1" title="Bajar" ' + (index === content.header.nav.length - 1 ? "disabled" : "") + ">↓</button>" +
            '<button class="icon-btn" type="button" data-nav-del="' + index + '" title="Quitar">×</button>' +
        "</div>"
    )).join("");
}

function fillChrome() {
    $("hVisible").checked = content.header.visible;
    $("hSticky").checked = content.header.sticky;
    $("hCtaText").value = content.header.ctaText;
    $("hCtaLink").value = content.header.ctaLink;
    $("fVisible").checked = content.footer.visible;
    $("fText").value = content.footer.text;
    $("fCopyright").value = content.footer.copyright;
    renderNavList();
}

function saveChrome() {
    content.header.visible = $("hVisible").checked;
    content.header.sticky = $("hSticky").checked;
    content.header.ctaText = $("hCtaText").value;
    content.header.ctaLink = $("hCtaLink").value;
    content.footer.visible = $("fVisible").checked;
    content.footer.text = $("fText").value;
    content.footer.copyright = $("fCopyright").value;

    content.header.nav = content.header.nav.filter(item => item.label.trim() || item.href.trim());

    renderNavList();
    saveCloud(true).catch(error => {
        toast("Error al guardar: " + error.message, true);
    });
}

/* ---------- Sesión ---------- */

function showLogin() {
    $("login").classList.remove("hidden");
    $("app").classList.add("hidden");
}

function showApp() {
    $("login").classList.add("hidden");
    $("app").classList.remove("hidden");
}

async function boot() {
    if (!supa) {
        showLogin();
        $("loginMsg").textContent = "Configura Supabase en supabase-config.js.";
        $("connectionStatus").textContent = "Falta configurar Supabase.";
        return;
    }

    const { data, error } = await supa.auth.getSession();
    if (error) throw error;

    if (!data.session) {
        showLogin();
        return;
    }

    try {
        await loadCloud();
        loadOrders();
        showApp();
    } catch (error) {
        console.error(error);
        showLogin();
        $("loginMsg").textContent = "No se pudo cargar: " + error.message;
    }
}

/* ---------- Pedidos web ---------- */

const ORDER_STATUSES = ["Pendiente", "En seguimiento", "Confirmado", "Entregado", "Cancelado"];

function renderOrders(orders) {
    const list = $("ordersList");
    if (!list) return;

    if (!orders || !orders.length) {
        list.innerHTML = '<div class="empty">Todavía no hay pedidos web registrados desde el sitio público.</div>';
        return;
    }

    list.innerHTML = orders.map(order => {
        const customer = order.customer || {};
        const totalText = order.total > 0
            ? "$" + Number(order.total).toLocaleString("es-MX") + " " + (order.currency || "MXN")
            : "Por cotizar";
        const dateText = order.createdAt ? new Date(order.createdAt).toLocaleString() : "";

        return (
            '<div class="order-card">' +
                '<div class="order-head">' +
                    "<div>" +
                        "<b>" + esc(order.orderId) + " · " + esc(customer.name || "Cliente") + "</b>" +
                        "<small>" + esc(dateText) + (customer.business ? " · " + esc(customer.business) : "") + "</small>" +
                    "</div>" +
                    '<select class="order-status" data-order-status="' + esc(order.orderId) + '" aria-label="Estado del pedido">' +
                        ORDER_STATUSES.map(status =>
                            '<option value="' + esc(status) + '"' + (order.status === status ? " selected" : "") + ">" + esc(status) + "</option>"
                        ).join("") +
                    "</select>" +
                "</div>" +
                '<div class="order-meta">' +
                    "<span><b>Total:</b> " + esc(totalText) + "</span>" +
                    (customer.phone ? "<span><b>Tel/WhatsApp:</b> " + esc(customer.phone) + "</span>" : "") +
                    (customer.email ? "<span><b>Correo:</b> " + esc(customer.email) + "</span>" : "") +
                    (customer.modality ? "<span><b>Modalidad:</b> " + esc(customer.modality) + "</span>" : "") +
                "</div>" +
                '<ul class="order-items">' +
                    (order.items || []).map(item =>
                        "<li>" + esc(item.qty || 1) + "× " + esc(item.name) + " — " + esc(formatAdminPrice(item)) + "</li>"
                    ).join("") +
                "</ul>" +
                (customer.notes ? '<p class="order-notes"><b>Notas:</b> ' + esc(customer.notes) + "</p>" : "") +
            "</div>"
        );
    }).join("");
}

async function loadOrders() {
    const list = $("ordersList");
    if (!list) return;
    try {
        const response = await fetch("/api/orders", { cache: "no-store" });
        if (!response.ok) throw new Error("No se pudieron cargar los pedidos.");
        const payload = await response.json();
        renderOrders(payload.orders || []);
    } catch (error) {
        list.innerHTML = '<div class="empty">' + esc(error.message || "Error al consultar pedidos.") + "</div>";
    }
}

/* ---------- Navegación ---------- */

const TITLES = {
    builder: "Constructor visual",
    products: "Software y programas",
    orders: "Pedidos web",
    credentials: "Credenciales y certificados",
    videos: "Videos",
    brand: "Marca y estilo",
    chrome: "Cabecera y pie",
    settings: "Conexión y respaldo"
};

document.querySelectorAll(".nav").forEach(button => {
    button.addEventListener("click", () => {
        document.querySelectorAll(".nav").forEach(item => item.classList.remove("active"));
        document.querySelectorAll(".tab").forEach(tab => tab.classList.remove("active"));

        button.classList.add("active");
        const tab = $("tab-" + button.dataset.tab);
        if (tab) tab.classList.add("active");
        $("tabTitle").textContent = TITLES[button.dataset.tab] || button.textContent.trim();
        $("app").classList.remove("side-open");
        if (button.dataset.tab === "orders") loadOrders();
    });
});

$("sideToggle").addEventListener("click", () => $("app").classList.add("side-open"));
$("sideBackdrop").addEventListener("click", () => $("app").classList.remove("side-open"));

$("saveAll").addEventListener("click", async () => {
    try {
        clearTimeout(saveTimer);
        await saveCloud(true);
    } catch (error) {
        toast(error.message, true);
    }
});

$("logout").addEventListener("click", async () => {
    if (supa) await supa.auth.signOut();
    location.reload();
});

$("loginForm").addEventListener("submit", async event => {
    event.preventDefault();

    if (!supa) {
        $("loginMsg").textContent = "Configura supabase-config.js primero.";
        return;
    }

    $("loginBtn").disabled = true;
    $("loginMsg").textContent = "Comprobando credenciales…";

    const { error } = await supa.auth.signInWithPassword({
        email: $("email").value.trim(),
        password: $("password").value
    });

    $("loginBtn").disabled = false;

    if (error) {
        $("loginMsg").textContent = error.message;
        $("loginMsg").classList.add("error");
        return;
    }

    $("loginMsg").classList.remove("error");
    await boot();
});

/* ---------- Eventos: constructor ---------- */

$("blockList").addEventListener("click", event => {
    const move = event.target.closest("[data-move]");
    if (move) {
        moveBlock(Number(move.dataset.move), Number(move.dataset.dir));
        return;
    }

    const edit = event.target.closest("[data-edit]");
    if (edit) selectBlock(edit.dataset.edit);
});

$("addBlock").addEventListener("click", addBlock);
$("applyBlock").addEventListener("click", applyBlock);
$("deleteBlock").addEventListener("click", deleteBlock);
$("duplicateBlock").addEventListener("click", duplicateBlock);
$("eType").addEventListener("change", () => toggleEditorGroups($("eType").value));

$("eImage").addEventListener("change", async event => {
    const file = event.target.files[0];
    const block = currentBlock();
    if (!file || !block) return;

    try {
        block.image = await uploadFile(file, "sections");
        setPreview($("imagePreview"), $("imagePlaceholder"), block.image);
        scheduleSave();
        toast("Imagen subida correctamente.");
    } catch (error) {
        toast(error.message, true);
    } finally {
        event.target.value = "";
    }
});

$("removeImage").addEventListener("click", () => {
    const block = currentBlock();
    if (!block) return;
    block.image = "";
    setPreview($("imagePreview"), $("imagePlaceholder"), "");
    scheduleSave();
    toast("Imagen quitada.");
});

/* ---------- Eventos: productos ---------- */

$("newProduct").addEventListener("click", () => openProductForm(null));
document.querySelectorAll("[data-close-product]").forEach(button => button.addEventListener("click", closeProductForm));
$("saveProduct").addEventListener("click", saveProduct);

$("productList").addEventListener("click", event => {
    const move = event.target.closest("[data-pmove]");
    if (move) {
        const index = Number(move.dataset.pmove);
        const target = index + Number(move.dataset.dir);
        if (target >= 0 && target < content.products.length) {
            const temp = content.products[index];
            content.products[index] = content.products[target];
            content.products[target] = temp;
            renderProducts();
            scheduleSave();
        }
        return;
    }

    const edit = event.target.closest("[data-pedit]");
    if (edit) {
        openProductForm(content.products.find(item => item.id === edit.dataset.pedit));
        return;
    }

    const del = event.target.closest("[data-pdel]");
    if (del) {
        if (!confirm("¿Eliminar esta ficha de software?")) return;
        content.products = content.products.filter(item => item.id !== del.dataset.pdel);
        renderProducts();
        scheduleSave();
        toast("Software eliminado.");
    }
});

$("pImage").addEventListener("change", async event => {
    const file = event.target.files[0];
    if (!file) return;

    try {
        productDraftImage = await uploadFile(file, "products");
        setPreview($("pImagePreview"), $("pImagePlaceholder"), productDraftImage);
        toast("Portada subida. Guarda la ficha para publicarla.");
    } catch (error) {
        toast(error.message, true);
    } finally {
        event.target.value = "";
    }
});

$("removePImage").addEventListener("click", () => {
    productDraftImage = "";
    setPreview($("pImagePreview"), $("pImagePlaceholder"), "");
    toast("Portada quitada. Guarda la ficha para aplicar el cambio.");
});

/* ---------- Eventos: pedidos web ---------- */

if ($("refreshOrders")) {
    $("refreshOrders").addEventListener("click", async () => {
        await loadOrders();
        toast("Lista de pedidos actualizada.");
    });
}

if ($("ordersList")) {
    $("ordersList").addEventListener("change", async event => {
        const select = event.target.closest("[data-order-status]");
        if (!select) return;
        const orderId = select.dataset.orderStatus;
        const status = select.value;
        try {
            const response = await fetch("/api/orders/" + encodeURIComponent(orderId), {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ status })
            });
            if (!response.ok) throw new Error("No se pudo actualizar el estado.");
            toast("Pedido " + orderId + " actualizado a «" + status + "».");
        } catch (error) {
            toast(error.message, true);
        }
    });
}

/* ---------- Eventos: credenciales ---------- */

$("newCredential").addEventListener("click", () => openCredentialForm(null));
document.querySelectorAll("[data-close-credential]").forEach(button => button.addEventListener("click", closeCredentialForm));
$("saveCredential").addEventListener("click", saveCredential);

$("credentialList").addEventListener("click", event => {
    const move = event.target.closest("[data-cmove]");
    if (move) {
        const index = Number(move.dataset.cmove);
        const target = index + Number(move.dataset.dir);
        if (target >= 0 && target < content.credentials.length) {
            const temp = content.credentials[index];
            content.credentials[index] = content.credentials[target];
            content.credentials[target] = temp;
            renderCredentials();
            scheduleSave();
        }
        return;
    }

    const edit = event.target.closest("[data-cedit]");
    if (edit) {
        openCredentialForm(content.credentials.find(item => item.id === edit.dataset.cedit));
        return;
    }

    const del = event.target.closest("[data-cdel]");
    if (del) {
        if (!confirm("¿Eliminar esta credencial?")) return;
        content.credentials = content.credentials.filter(item => item.id !== del.dataset.cdel);
        renderCredentials();
        scheduleSave();
        toast("Credencial eliminada.");
    }
});

$("cImage").addEventListener("change", async event => {
    const file = event.target.files[0];
    if (!file) return;

    try {
        credentialDraftImage = await uploadFile(file, "credentials");
        setPreview($("cImagePreview"), $("cImagePlaceholder"), credentialDraftImage);
        toast("Sello subido. Guarda la credencial para publicarla.");
    } catch (error) {
        toast(error.message, true);
    } finally {
        event.target.value = "";
    }
});

$("cRemoveImage").addEventListener("click", () => {
    credentialDraftImage = "";
    setPreview($("cImagePreview"), $("cImagePlaceholder"), "");
    toast("Sello quitado. Guarda la credencial para aplicar el cambio.");
});

/* ---------- Eventos: videos ---------- */

$("newVideo").addEventListener("click", () => openVideoForm(null));
document.querySelectorAll("[data-close-video]").forEach(button => button.addEventListener("click", closeVideoForm));
$("saveVideo").addEventListener("click", saveVideo);

$("videoList").addEventListener("click", event => {
    const move = event.target.closest("[data-vmove]");
    if (move) {
        const index = Number(move.dataset.vmove);
        const target = index + Number(move.dataset.dir);
        if (target >= 0 && target < content.videos.length) {
            const temp = content.videos[index];
            content.videos[index] = content.videos[target];
            content.videos[target] = temp;
            renderVideos();
            scheduleSave();
        }
        return;
    }

    const edit = event.target.closest("[data-vedit]");
    if (edit) {
        openVideoForm(content.videos.find(item => item.id === edit.dataset.vedit));
        return;
    }

    const del = event.target.closest("[data-vdel]");
    if (del) {
        if (!confirm("¿Eliminar este video?")) return;
        content.videos = content.videos.filter(item => item.id !== del.dataset.vdel);
        renderVideos();
        scheduleSave();
        toast("Video eliminado.");
    }
});

$("vThumb").addEventListener("change", async event => {
    const file = event.target.files[0];
    if (!file) return;

    try {
        videoDraftThumb = await uploadFile(file, "videos");
        setPreview($("vThumbPreview"), $("vThumbPlaceholder"), videoDraftThumb);
        toast("Miniatura subida. Guarda el video para publicarla.");
    } catch (error) {
        toast(error.message, true);
    } finally {
        event.target.value = "";
    }
});

$("removeVThumb").addEventListener("click", () => {
    videoDraftThumb = "";
    setPreview($("vThumbPreview"), $("vThumbPlaceholder"), "");
});

/* ---------- Eventos: marca ---------- */

$("saveBrand").addEventListener("click", saveBrand);

$("logoFile").addEventListener("change", async event => {
    const file = event.target.files[0];
    if (!file) return;

    try {
        content.brand.logo = await uploadFile(file, "logos");
        updateLogoPreview();
        scheduleSave();
        toast("Logotipo actualizado.");
    } catch (error) {
        toast(error.message, true);
    } finally {
        event.target.value = "";
    }
});

$("removeLogo").addEventListener("click", () => {
    content.brand.logo = "";
    updateLogoPreview();
    scheduleSave();
    toast("Logotipo quitado.");
});

document.querySelectorAll("[data-preset]").forEach(button => {
    button.addEventListener("click", () => {
        const preset = PRESETS[button.dataset.preset];
        if (!preset) return;

        $("bAccent").value = preset.accent;
        $("bAccent2").value = preset.accent2;
        $("bBackground").value = preset.background;
        $("bSurface").value = preset.surface;
        $("bText").value = preset.textColor;

        if (button.dataset.preset === "light") $("bApplyAll").checked = true;

        document.querySelectorAll(".preset").forEach(item => item.classList.remove("is-active"));
        button.classList.add("is-active");

        toast("Colores aplicados. Pulsa «Guardar identidad y estilos».");
    });
});

/* ---------- Eventos: cabecera y pie ---------- */

$("saveChrome").addEventListener("click", saveChrome);

$("navList").addEventListener("input", event => {
    const input = event.target;
    const labelIndex = input.getAttribute("data-nav-label");
    const hrefIndex = input.getAttribute("data-nav-href");

    if (labelIndex != null) content.header.nav[Number(labelIndex)].label = input.value;
    if (hrefIndex != null) content.header.nav[Number(hrefIndex)].href = input.value;
});

$("navList").addEventListener("click", event => {
    const move = event.target.closest("[data-nav-move]");
    if (move) {
        const index = Number(move.dataset.navMove);
        const target = index + Number(move.dataset.dir);
        if (target >= 0 && target < content.header.nav.length) {
            const temp = content.header.nav[index];
            content.header.nav[index] = content.header.nav[target];
            content.header.nav[target] = temp;
            renderNavList();
            scheduleSave();
        }
        return;
    }

    const del = event.target.closest("[data-nav-del]");
    if (del) {
        content.header.nav.splice(Number(del.dataset.navDel), 1);
        renderNavList();
        scheduleSave();
    }
});

$("addNav").addEventListener("click", () => {
    content.header.nav.push({ label: "Nueva sección", href: "#" });
    renderNavList();
    scheduleSave();
});

/* ---------- Eventos: ajustes ---------- */

$("saveNow").addEventListener("click", async () => {
    try {
        clearTimeout(saveTimer);
        await saveCloud(true);
    } catch (error) {
        toast(error.message, true);
    }
});

$("reloadData").addEventListener("click", async () => {
    try {
        await loadCloud();
        toast("Contenido recargado desde la nube.");
    } catch (error) {
        toast(error.message, true);
    }
});

$("exportBtn").addEventListener("click", () => {
    if (!content) return;

    const blob = new Blob([JSON.stringify(content, null, 2)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "codemaster-contenido-" + new Date().toISOString().slice(0, 10) + ".json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(link.href);
    toast("Copia de seguridad descargada.");
});

$("importFile").addEventListener("change", async event => {
    const file = event.target.files[0];
    if (!file) return;

    try {
        const data = JSON.parse(await file.text());
        content = normalizeContent(data);
        selectedBlock = null;
        renderAll();
        clearEditor();
        await saveCloud(true);
        toast("Contenido importado y publicado.");
    } catch (error) {
        toast("No se pudo importar: " + error.message, true);
    } finally {
        event.target.value = "";
    }
});

$("restoreDemo").addEventListener("click", async () => {
    if (!confirm("Se reemplazará todo el contenido actual por el ejemplo de CodeMaster. ¿Continuar?")) return;

    try {
        content = normalizeContent(await fetchDemoContent());
        selectedBlock = null;
        renderAll();
        clearEditor();
        await saveCloud(true);
        toast("Contenido de ejemplo restaurado.");
    } catch (error) {
        toast(error.message, true);
    }
});

/* ---------- Inicio ---------- */

BLOCK_TYPES.forEach(type => {
    $("newBlockType").insertAdjacentHTML("beforeend", '<option value="' + type.value + '">' + type.label + "</option>");
    $("eType").insertAdjacentHTML("beforeend", '<option value="' + type.value + '">' + type.label + "</option>");
});

FONTS.forEach(font => {
    $("bFont").insertAdjacentHTML("beforeend", '<option value="' + font + '">' + font + "</option>");
});

$("newBlockType").value = "hero";

if (configured && supa) {
    boot().catch(error => {
        console.error(error);
        showLogin();
        $("loginMsg").textContent = error.message;
        $("loginMsg").classList.add("error");
    });
} else {
    showLogin();
    $("loginMsg").textContent = configured
        ? "No se pudo cargar la librería de Supabase. Revisa tu conexión."
        : "Configura Supabase en supabase-config.js.";
    $("connectionStatus").textContent = "Falta configurar Supabase.";
}
