
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const configured =
    window.CM_SUPABASE_URL &&
    window.CM_SUPABASE_ANON_KEY &&
    !window.CM_SUPABASE_URL.includes("PEGA_AQUI") &&
    !window.CM_SUPABASE_ANON_KEY.includes("PEGA_AQUI");

const supa = configured
    ? createClient(window.CM_SUPABASE_URL, window.CM_SUPABASE_ANON_KEY)
    : null;

let content = null;
let selectedBlock = null;
let editingProduct = null;
let editingVideo = null;
let saveTimer = null;

const $ = id => document.getElementById(id);

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
}[c]));

function toast(message) {
    const t = $("toast");
    t.textContent = message;
    t.classList.add("show");
    setTimeout(() => t.classList.remove("show"), 2600);
}

function normalizeContent(data) {
    return {
        brand: data?.brand || {},
        blocks: Array.isArray(data?.blocks) ? data.blocks : [],
        products: Array.isArray(data?.products) ? data.products : [],
        videos: Array.isArray(data?.videos) ? data.videos : []
    };
}

async function loadCloud() {
    if (!supa) throw Error("Configura supabase-config.js.");

    const { data, error } = await supa
        .from("cm_site")
        .select("content")
        .eq("id", 1)
        .single();

    if (error) throw error;

    content = normalizeContent(data.content);
    renderAll();
}

async function saveCloud(showToast = true) {
    if (!supa || !content) {
        throw Error("No hay conexión o contenido cargado.");
    }

    $("saveState").textContent = "Guardando cambios...";

    const { error } = await supa
        .from("cm_site")
        .upsert({
            id: 1,
            content,
            updated_at: new Date().toISOString()
        }, { onConflict: "id" });

    if (error) throw error;

    $("saveState").textContent =
        "Publicado · " + new Date().toLocaleTimeString();

    if (showToast) toast("¡Cambios publicados correctamente!");
}

function scheduleSave() {
    clearTimeout(saveTimer);

    $("saveState").textContent = "Cambios pendientes...";

    saveTimer = setTimeout(async () => {
        try {
            await saveCloud(false);
            toast("Cambios guardados automáticamente.");
        } catch (e) {
            $("saveState").textContent = "Error al guardar";
            console.error(e);
            toast("No se pudo guardar: " + e.message);
        }
    }, 1200);
}

async function uploadFile(file, folder = "media") {
    if (!file) return null;

    if (file.size > 8 * 1024 * 1024) {
        throw Error("La imagen supera el límite de 8 MB.");
    }

    const ext = (file.name.split(".").pop() || "bin")
        .replace(/[^a-z0-9]/gi, "");

    const path = folder + "/" + crypto.randomUUID() + "." + ext;

    const { error } = await supa.storage
        .from("cm-assets")
        .upload(path, file, {
            upsert: false,
            contentType: file.type || "application/octet-stream"
        });

    if (error) throw error;

    const { data } = supa.storage
        .from("cm-assets")
        .getPublicUrl(path);

    return data.publicUrl;
}

function renderAll() {
    renderBlocks();
    renderProducts();
    renderVideos();
    fillBrand();

    $("connectionStatus").textContent =
        "Conectado a Supabase. Datos cargados correctamente.";

    $("saveState").textContent = "Conectado a la nube";
}

function renderBlocks() {
    $("blockList").innerHTML = content.blocks.map((b, i) => `
        <div class="block-item ${b.id === selectedBlock ? "selected" : ""}">
            <div class="block-name">
                <b>${esc(b.title || b.type)}</b>
                <small>${esc(b.type)} · ${b.visible === false ? "Oculta" : "Visible"}</small>
            </div>
            <div class="block-actions">
                <button data-up="${i}">↑</button>
                <button data-down="${i}">↓</button>
                <button data-edit="${esc(b.id)}">Editar</button>
            </div>
        </div>
    `).join("");

    $("blockList").querySelectorAll("[data-edit]").forEach(btn => {
        btn.onclick = () => selectBlock(btn.dataset.edit);
    });

    $("blockList").querySelectorAll("[data-up]").forEach(btn => {
        btn.onclick = () => moveBlock(+btn.dataset.up, -1);
    });

    $("blockList").querySelectorAll("[data-down]").forEach(btn => {
        btn.onclick = () => moveBlock(+btn.dataset.down, 1);
    });

    if (selectedBlock) fillBlockEditor();
}

function selectBlock(id) {
    selectedBlock = id;
    $("emptyEditor").classList.add("hidden");
    $("blockEditor").classList.remove("hidden");
    renderBlocks();
    fillBlockEditor();
}

function fillBlockEditor() {
    const b = content.blocks.find(x => x.id === selectedBlock);
    if (!b) return;

    $("eType").value = b.type;
    $("eTitle").value = b.title || "";
    $("eText").value = b.text || "";
    $("eAlign").value = b.align || "left";
    $("eWidth").value = b.width ?? 100;
    $("eFont").value = b.fontSize ?? 30;
    $("ePadding").value = b.padding ?? 48;
    $("eColor").value = b.color || "#f4f8ff";
    $("eBackground").value = b.background || "#06101d";
    $("eVisible").checked = b.visible !== false;

    $("imagePreview").src = b.image || "";
    $("imagePreview").style.display = b.image ? "block" : "none";
    $("eImage").value = "";
}

function applyBlock() {
    const b = content.blocks.find(x => x.id === selectedBlock);
    if (!b) return;

    b.type = $("eType").value;
    b.title = $("eTitle").value;
    b.text = $("eText").value;
    b.align = $("eAlign").value;
    b.width = +$("eWidth").value;
    b.fontSize = +$("eFont").value;
    b.padding = +$("ePadding").value;
    b.color = $("eColor").value;
    b.background = $("eBackground").value;
    b.visible = $("eVisible").checked;

    renderBlocks();
    scheduleSave();
    toast("Sección actualizada.");
}

async function moveBlock(i, d) {
    const j = i + d;
    if (j < 0 || j >= content.blocks.length) return;

    [content.blocks[i], content.blocks[j]] =
        [content.blocks[j], content.blocks[i]];

    renderBlocks();
    scheduleSave();
}

$("applyBlock").onclick = applyBlock;

$("addBlock").onclick = () => {
    const b = {
        id: "section-" + crypto.randomUUID().slice(0, 8),
        type: "text",
        visible: true,
        title: "Nueva sección",
        text: "Escribe aquí tu contenido.",
        image: "",
        align: "left",
        width: 100,
        padding: 48,
        fontSize: 30,
        color: "#f4f8ff",
        background: "#081525"
    };

    content.blocks.push(b);
    selectBlock(b.id);
    scheduleSave();
};

$("deleteBlock").onclick = () => {
    if (!confirm("¿Eliminar esta sección?")) return;

    content.blocks = content.blocks.filter(x => x.id !== selectedBlock);
    selectedBlock = null;

    $("blockEditor").classList.add("hidden");
    $("emptyEditor").classList.remove("hidden");

    renderBlocks();
    scheduleSave();
};

$("eImage").onchange = async e => {
    try {
        const file = e.target.files[0];
        if (!file) return;

        const url = await uploadFile(file);

        const b = content.blocks.find(x => x.id === selectedBlock);
        if (!b) return;

        b.image = url;
        $("imagePreview").src = url;
        $("imagePreview").style.display = "block";

        scheduleSave();
        toast("Imagen subida correctamente.");
    } catch (e) {
        alert(e.message);
    }
};

$("removeImage").onclick = () => {
    const b = content.blocks.find(x => x.id === selectedBlock);
    if (!b) return;

    b.image = "";
    $("imagePreview").src = "";
    $("imagePreview").style.display = "none";

    scheduleSave();
};

function renderProducts() {
    $("productList").innerHTML = content.products.map(p => `
        <div class="record">
            <div>
                <b>${esc(p.name)}</b>
                <small>${esc(p.version)} · ${esc(p.licenseType)} · ${p.published ? "Publicado" : "Oculto"}</small>
            </div>
            <div>
                <button class="ghost small" data-pe="${esc(p.id)}">Editar</button>
                <button class="danger small" data-pd="${esc(p.id)}">Eliminar</button>
            </div>
        </div>
    `).join("") || "<p class='empty'>No hay software registrado.</p>";

    document.querySelectorAll("[data-pe]").forEach(btn => {
        btn.onclick = () => productForm(
            content.products.find(p => p.id === btn.dataset.pe)
        );
    });

    document.querySelectorAll("[data-pd]").forEach(btn => {
        btn.onclick = () => {
            if (!confirm("¿Eliminar software?")) return;

            content.products = content.products.filter(
                p => p.id !== btn.dataset.pd
            );

            renderProducts();
            scheduleSave();
        };
    });
}

function productForm(p = {}) {
    editingProduct = p.id || null;

    $("productForm").classList.remove("hidden");

    $("pName").value = p.name || "";
    $("pCategory").value = p.category || "";
    $("pVersion").value = p.version || "";
    $("pStatus").value = p.status || "Publicado";
    $("pLicenseType").value = p.licenseType || "Por definir";
    $("pLicense").value = p.license || "";
    $("pDescription").value = p.description || "";
    $("pRequirements").value = p.requirements || "";
    $("pDownload").value = p.downloadUrl || "";
    $("pPublished").checked = p.published !== false;
}

$("newProduct").onclick = () => productForm();
$("cancelProduct").onclick = () => $("productForm").classList.add("hidden");

$("saveProduct").onclick = () => {
    const p = {
        id: editingProduct || "product-" + crypto.randomUUID().slice(0, 8),
        name: $("pName").value.trim(),
        category: $("pCategory").value,
        version: $("pVersion").value,
        status: $("pStatus").value,
        licenseType: $("pLicenseType").value,
        license: $("pLicense").value,
        description: $("pDescription").value,
        requirements: $("pRequirements").value,
        downloadUrl: $("pDownload").value,
        published: $("pPublished").checked
    };

    if (!p.name) return alert("Escribe el nombre del software.");

    const i = content.products.findIndex(x => x.id === p.id);

    if (i >= 0) content.products[i] = p;
    else content.products.push(p);

    $("productForm").classList.add("hidden");

    renderProducts();
    scheduleSave();
};

function yt(s) {
    const m = s.match(
        /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([A-Za-z0-9_-]{11})/
    );

    return m ? m[1] : s.trim();
}

function renderVideos() {
    $("videoList").innerHTML = content.videos.map(v => `
        <div class="record">
            <div>
                <b>${esc(v.title)}</b>
                <small>${esc(v.youtubeId)} · ${v.published ? "Publicado" : "Oculto"}</small>
            </div>
            <div>
                <button class="ghost small" data-ve="${esc(v.id)}">Editar</button>
                <button class="danger small" data-vd="${esc(v.id)}">Eliminar</button>
            </div>
        </div>
    `).join("") || "<p class='empty'>No hay videos registrados.</p>";

    document.querySelectorAll("[data-ve]").forEach(btn => {
        btn.onclick = () => videoForm(
            content.videos.find(v => v.id === btn.dataset.ve)
        );
    });

    document.querySelectorAll("[data-vd]").forEach(btn => {
        btn.onclick = () => {
            if (!confirm("¿Eliminar video?")) return;

            content.videos = content.videos.filter(
                v => v.id !== btn.dataset.vd
            );

            renderVideos();
            scheduleSave();
        };
    });
}

function videoForm(v = {}) {
    editingVideo = v.id || null;

    $("videoForm").classList.remove("hidden");

    $("vTitle").value = v.title || "";
    $("vId").value = v.youtubeId || "";
    $("vDescription").value = v.description || "";
    $("vPublished").checked = v.published !== false;
}

$("newVideo").onclick = () => videoForm();
$("cancelVideo").onclick = () => $("videoForm").classList.add("hidden");

$("saveVideo").onclick = () => {
    const v = {
        id: editingVideo || "video-" + crypto.randomUUID().slice(0, 8),
        title: $("vTitle").value.trim(),
        youtubeId: yt($("vId").value),
        description: $("vDescription").value,
        published: $("vPublished").checked
    };

    if (!v.title || !v.youtubeId) {
        return alert("Completa título e ID/URL.");
    }

    const i = content.videos.findIndex(x => x.id === v.id);

    if (i >= 0) content.videos[i] = v;
    else content.videos.push(v);

    $("videoForm").classList.add("hidden");

    renderVideos();
    scheduleSave();
};

function fillBrand() {
    const b = content.brand || {};

    $("bName").value = b.name || "";
    $("bEmail").value = b.email || "";
    $("bTagline").value = b.tagline || "";
    $("bDescription").value = b.description || "";
    $("bAccent").value = b.accent || "#13bfff";
    $("bBackground").value = b.background || "#06101d";
    $("bText").value = b.textColor || "#f4f8ff";

    $("logoPreview").src = b.logo || "assets/logo-codemaster.svg";
}

$("saveBrand").onclick = async () => {
    try {
        content.brand ||= {};

        const file = $("logoFile").files[0];

        if (file) {
            content.brand.logo = await uploadFile(file, "logos");
        }

        Object.assign(content.brand, {
            name: $("bName").value,
            email: $("bEmail").value,
            tagline: $("bTagline").value,
            description: $("bDescription").value,
            accent: $("bAccent").value,
            background: $("bBackground").value,
            textColor: $("bText").value
        });

        fillBrand();
        await saveCloud();

    } catch (e) {
        alert(e.message);
    }
};

$("saveAll").onclick = async () => {
    try {
        clearTimeout(saveTimer);
        await saveCloud();
    } catch (e) {
        alert(e.message);
    }
};

document.querySelectorAll(".nav").forEach(btn => {
    btn.onclick = () => {
        document.querySelectorAll(".nav").forEach(x =>
            x.classList.remove("active")
        );

        document.querySelectorAll(".tab").forEach(x =>
            x.classList.remove("active")
        );

        btn.classList.add("active");
        $("tab-" + btn.dataset.tab).classList.add("active");
        $("tabTitle").textContent = btn.textContent.trim();
    };
});

$("logout").onclick = async () => {
    if (supa) await supa.auth.signOut();
    location.reload();
};

$("reloadData").onclick = async () => {
    try {
        await loadCloud();
        toast("Contenido recargado desde la nube.");
    } catch (e) {
        alert(e.message);
    }
};

$("loginBtn").onclick = async () => {
    if (!supa) {
        $("loginMsg").textContent = "Configura supabase-config.js primero.";
        return;
    }

    const { error } = await supa.auth.signInWithPassword({
        email: $("email").value,
        password: $("password").value
    });

    if (error) {
        $("loginMsg").textContent = error.message;
        return;
    }

    await boot();
};

async function boot() {
    if (!supa) return;

    const { data, error } = await supa.auth.getSession();

    if (error) throw error;

    if (!data.session) {
        $("login").classList.remove("hidden");
        $("app").classList.add("hidden");
        return;
    }

    try {
        await loadCloud();

        $("login").classList.add("hidden");
        $("app").classList.remove("hidden");

        $("saveState").textContent = "Sesión segura activa";

    } catch (e) {
        $("loginMsg").textContent = e.message;
        $("login").classList.remove("hidden");
        $("app").classList.add("hidden");
    }
}

if (configured) {
    boot().catch(e => {
        console.error(e);
        $("loginMsg").textContent = e.message;
    });
} else {
    $("loginMsg").textContent = "Configura Supabase en supabase-config.js.";
    $("connectionStatus").textContent = "Falta configurar Supabase.";
}
