# CodeMaster 5.0 — Sitio web profesional + panel de administración

Sitio estático para GitHub Pages con panel privado (Supabase) para personalizar **todo** sin tocar código: secciones y su orden, textos, imágenes, logotipo, colores, tipografía, menú, botones, cabecera, pie, redes y fichas de programas.

## Novedades de esta versión

- Rediseño completo del sitio público: portada, tarjetas, filtros por categoría, ventana de detalles, videos con miniatura, contacto/WhatsApp, animaciones y modo móvil cuidado.
- Portadas automáticas para los programas (`assets/covers/`) con respaldo visual si no hay imagen.
- Constructor visual ampliado: etiquetas, botones con enlace, posición de imagen, anclas, indicadores, colores por sección y duplicado de secciones.
- Software con **imagen de portada**, características, requisitos, licencia, etiqueta y orden.
- Videos con **miniatura personalizada** y orden.
- Marca y estilo: logo, 5 colores, 7 tipografías, redondeo, paletas listas y opción de aplicar el tema a todas las secciones.
- Cabecera y pie editables: menú con etiquetas y enlaces, botón principal, visibilidad, texto y copyright.
- Copia de seguridad: exportar/importar JSON y restaurar contenido de ejemplo.
- Compresión automática de imágenes antes de subirlas a Supabase Storage.
- Compatibilidad total con el contenido anterior guardado en Supabase (se completa con valores por defecto).

## Archivos

| Archivo | Función |
| --- | --- |
| `index.html` | Página pública. |
| `site.css`, `site.js` | Diseño y renderizado del sitio. |
| `admin.html`, `admin.css`, `admin.js` | Panel de administración. |
| `content.js` | Esquema y normalización compartida (sitio + panel). |
| `initial-content.json` | Contenido de ejemplo y respaldo si Supabase no responde. |
| `supabase-config.js` | URL y clave pública de Supabase. |
| `supabase-setup.sql` | Tabla, permisos RLS, storage y contenido inicial. |
| `assets/` | Logo, imagen de portada y portadas de programas. |

## Instalación desde cero

1. Crea un proyecto en <https://supabase.com>.
2. Copia **Project URL** y **anon/public key** desde Project Settings → API y pégalos en `supabase-config.js`. No uses la `service_role` key.
3. En Authentication → Users crea tu usuario administrador (correo y contraseña).
4. Copia el UUID de tu usuario.
5. Abre `supabase-setup.sql` y reemplaza el UUID `73a388a2-a137-4694-a4fa-2aaeb73f5eae` por el tuyo en **todas** las apariciones.
6. Ejecuta el archivo completo en Supabase → SQL Editor.
7. Sube todos los archivos y carpetas de este proyecto a la raíz del repositorio de GitHub (`index.html` en la raíz).
8. En GitHub → Settings → Pages elige la rama `main` y carpeta `/(root)`.
9. Entra a `https://TU-USUARIO.github.io/TU-REPOSITORIO/admin.html`, inicia sesión y edita.
10. Abre la página pública: los cambios guardados aparecen al recargar (y en vivo si Realtime está activo).

URLs del repositorio actual:

- Web: <https://willalvarezwa01-a11y.github.io/CodeMasterMx/>
- Panel: <https://willalvarezwa01-a11y.github.io/CodeMasterMx/admin.html>

## Guía rápida del panel

- **Constructor**: agrega secciones (portada, texto, imagen, software, videos, indicadores, contacto), cámbialas de orden con las flechas, duplícalas, ocúltalas o edítalas. Cada campo se aplica con «Aplicar cambios a la sección».
- **Software**: crea fichas con portada, categoría, versión, estado, licencia, etiqueta destacada, características, requisitos, enlace de descarga y visibilidad.
- **Videos**: pega un ID o URL de YouTube y, si quieres, sube una miniatura propia.
- **Marca y estilo**: sube el logo, define nombre, frase, correo, WhatsApp, colores, tipografía y redondeo. Las paletas rellenan los colores al instante; pulsa «Guardar identidad y estilos».
- **Cabecera y pie**: muestra u oculta la cabecera, fija el menú al hacer scroll, edita el botón principal y los enlaces del menú, y personaliza el pie y el copyright.
- **Conexión y respaldo**: exporta/importa el contenido en JSON o restaura el contenido de ejemplo (reemplaza lo actual).

## Personalización total

- **Posiciones**: orden de secciones, posición de la imagen (izquierda/derecha), alineación, ancho y espaciado.
- **Logos**: logotipo principal (cabecera, pie y portada) y una portada distinta por programa.
- **Colores**: acento, segundo acento, fondo, superficies y texto; paletas Océano, Esmeralda, Atardecer, Violeta y Claro.
- **Textos**: etiquetas, títulos, descripciones, botones, características, requisitos, menú, pie y copyright.
- **Imágenes**: secciones, portadas de programas, miniaturas de videos y logo. Se optimizan a WEBP antes de subirse.
- **Programas**: fichas completas con visibilidad y orden; las tarjetas muestran la portada y una ventana con todos los detalles.

## Publicación automática

Supabase guarda el contenido en la tabla `cm_site`. La página pública lo consulta al cargar y, con Realtime, se actualiza al guardar. No hace falta volver a subir el sitio a GitHub por cada cambio de contenido. Si Supabase no responde, el sitio usa `initial-content.json` para no quedar en blanco.

## Seguridad

- El panel exige inicio de sesión de Supabase.
- Las políticas RLS limitan la escritura al UUID del administrador configurado en el SQL.
- Los visitantes solo pueden leer contenido y assets públicos.
- La `anon key` está hecha para el frontend; RLS es obligatoria.
- Nunca publiques la `service_role` key ni tokens personales en JavaScript.

## Notas

- Las portadas de `assets/covers/` y la imagen `assets/hero.webp` son ilustraciones generadas para el ejemplo; puedes reemplazarlas desde el panel.
- Para cambiar de administrador, actualiza el UUID en las políticas RLS del SQL.
- El panel necesita conexión a internet y un proyecto Supabase configurado.
