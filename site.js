
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const URL = window.CM_SUPABASE_URL;
const KEY = window.CM_SUPABASE_ANON_KEY;

const page = document.getElementById("page");
const logo = document.getElementById("logo");
const footer = document.getElementById("footer");

function esc(s) {
    return String(s ?? "").replace(/[&<>"']/g, c => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;",
        '"': "&quot;", "'": "&#39;"
    }[c]));
}

function normalizeContent(c) {
    c ||= {};
    c.brand ||= {};
    c.blocks ||= [];
    c.products ||= [];
    c.videos ||= [];
    return c;
}

function render(c) {
    c = normalizeContent(c);

    const b = c.brand;

    document.title = b.name || "CodeMaster";
    document.body.style.background = b.background || "#06101d";
    document.body.style.color = b.textColor || "#f4f8ff";

    document.documentElement.style.setProperty(
        "--accent",
        b.accent || "#13bfff"
    );

    if (logo && b.logo) logo.src = b.logo;

    footer.textContent =
        "© " + new Date().getFullYear() + " " +
        (b.name || "CodeMaster") +
        " · Todos los derechos reservados.";

    page.innerHTML = c.blocks
        .filter(x => x.visible !== false)
        .map(x => renderBlock(x, c))
        .join("");
}

function renderBlock(x, c) {
    const style = `
        background:${esc(x.background || "#06101d")};
        color:${esc(x.color || "#f4f8ff")};
        padding:${Number(x.padding ?? 48)}px 22px;
        text-align:${esc(x.align || "left")}
    `;

    const inner = `
        max-width:${Math.min(1200, Math.max(320, Number(x.width ?? 100) * 12))}px
    `;

    let body = "";

    if (x.type === "hero") {
        body = `
            <div class="hero-grid">
                <div>
                    <h1 style="font-size:${Number(x.fontSize || 44)}px">
                        ${esc(x.title)}
                    </h1>
                    <p>${esc(x.text)}</p>
                    <a class="btn" href="#software">Explorar software</a>
                </div>
                ${x.image ? `<img class="hero-image" src="${esc(x.image)}" alt="">` : ""}
            </div>
        `;
    }

    else if (x.type === "text") {
        body = `
            <h2 style="font-size:${Number(x.fontSize || 30)}px">
                ${esc(x.title)}
            </h2>
            <p>${esc(x.text)}</p>
            ${x.image ? `<img class="block-image" src="${esc(x.image)}" alt="">` : ""}
        `;
    }

    else if (x.type === "image") {
        body = `
            <h2>${esc(x.title)}</h2>
            ${x.text ? `<p>${esc(x.text)}</p>` : ""}
            ${x.image
                ? `<img class="block-image" src="${esc(x.image)}" alt="">`
                : "<p class='empty'>Imagen pendiente de agregar.</p>"
            }
        `;
    }

    else if (x.type === "software") {
        body = `
            <h2>${esc(x.title || "Software")}</h2>
            <p>${esc(x.text || "")}</p>

            <div class="software-grid" id="software">
                ${(c.products || [])
                    .filter(p => p.published !== false)
                    .map(p => `
                        <article class="software-card">
                            <span class="license">${esc(p.licenseType || "Por definir")}</span>
                            <h3>${esc(p.name)}</h3>
                            <p>${esc(p.description)}</p>
                            <p>
                                Versión: ${esc(p.version || "No especificada")}<br>
                                Licencia: ${esc(p.license || p.licenseType || "Por definir")}
                            </p>
                            ${p.downloadUrl
                                ? `<a class="btn" href="${esc(p.downloadUrl)}" target="_blank" rel="noopener">Descargar</a>`
                                : ""
                            }
                        </article>
                    `).join("")
                }
            </div>
        `;
    }

    else if (x.type === "videos") {
        body = `
            <h2>${esc(x.title || "Videos")}</h2>
            <p>${esc(x.text || "")}</p>

            <div class="video-grid" id="videos">
                ${(c.videos || [])
                    .filter(v => v.published !== false && v.youtubeId)
                    .map(v => `
                        <article class="video-card">
                            <iframe
                                loading="lazy"
                                src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.youtubeId)}"
                                title="${esc(v.title)}"
                                allowfullscreen>
                            </iframe>
                            <h3>${esc(v.title)}</h3>
                            <p>${esc(v.description)}</p>
                        </article>
                    `).join("") || "<p class='empty'>Próximamente.</p>"
                }
            </div>
        `;
    }

    else if (x.type === "contact") {
        body = `
            <h2>${esc(x.title)}</h2>
            <p>${esc(x.text)}</p>
            ${c.brand.email
                ? `<a class="btn contact-email" href="mailto:${encodeURIComponent(c.brand.email)}">Contactar: ${esc(c.brand.email)}</a>`
                : ""
            }
        `;
    }

    return `
        <section class="block" id="${esc(x.id || x.type)}" style="${style}">
            <div class="block-inner" style="${inner}">
                ${body}
            </div>
        </section>
    `;
}

async function start() {
    if (!URL || !KEY) {
        throw Error("Falta configurar Supabase.");
    }

    const supa = createClient(URL, KEY);

    const { data, error } = await supa
        .from("cm_site")
        .select("content")
        .eq("id", 1)
        .single();

    if (error) throw error;

    render(data.content);

    // Escucha los cambios publicados desde el panel.
    supa.channel("cm-site-live")
        .on(
            "postgres_changes",
            {
                event: "*",
                schema: "public",
                table: "cm_site",
                filter: "id=eq.1"
            },
            payload => {
                if (payload.new && payload.new.content) {
                    render(payload.new.content);
                }
            }
        )
        .subscribe();
}

start().catch(error => {
    page.innerHTML = `
        <div class="loading">
            <h2>CodeMaster está en configuración</h2>
            <p>${esc(error.message || "No se pudo cargar el contenido.")}</p>
            <p>Comprueba la configuración de Supabase y los permisos de acceso.</p>
        </div>
    `;
});
