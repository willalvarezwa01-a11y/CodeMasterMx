# CodeMasterMx — sitio + panel de administración local

## Archivos que debes subir a la raíz del repositorio
- `index.html` — sitio público
- `site.js` — carga dinámica del contenido
- `site-data.json` — catálogo y configuración pública
- `styles.css` — diseño del sitio
- `admin.html` — panel editor
- `admin.js` — funciones del panel
- `admin.css` — diseño del panel
- `assets/logo-codemaster.svg` — logotipo

## Publicación en GitHub Pages
1. Descomprime el ZIP.
2. Sube TODO el contenido de esta carpeta directamente a la raíz del repositorio `CodeMasterMx`.
3. Confirma que `index.html` y `site-data.json` estén en la raíz y `assets/` contenga el logo.
4. En GitHub abre Settings > Pages. Selecciona `Deploy from a branch`, rama `main`, carpeta `/(root)`.
5. Sitio público: https://willalvarezwa01-a11y.github.io/CodeMasterMx/
6. Panel editor: https://willalvarezwa01-a11y.github.io/CodeMasterMx/admin.html

## Cómo usar el panel
1. Abre `admin.html` en tu navegador.
2. Entra a Software, Videos, Personalización o Información.
3. Realiza los cambios. El borrador se guarda en el almacenamiento local de ESE navegador.
4. Pulsa `Exportar cambios` para descargar `site-data.json`.
5. En GitHub, abre el repositorio > Add file > Upload files.
6. Sube el `site-data.json` exportado y confirma el commit. Esto actualiza el contenido que ven todos los visitantes.

## Limitación importante de seguridad y sincronización
Este es un editor local sin inicio de sesión y sin conexión de escritura a GitHub. No es un panel privado seguro: cualquier visitante puede abrir su interfaz, pero no obtiene acceso a tus archivos GitHub. Los cambios locales no se comparten automáticamente entre dispositivos y no se publican hasta subir el JSON exportado al repositorio. No almacenes contraseñas, tokens ni información privada en el JSON.

Para un panel administrativo real con inicio de sesión, roles y cambios publicados directamente desde la web, hace falta añadir un backend autenticado (por ejemplo, Supabase con políticas de acceso o un servicio propio). Nunca se debe colocar un token personal de GitHub dentro del JavaScript público.
