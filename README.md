# CodeMaster Admin 4.0 — CMS con constructor visual

## Qué incluye
- Página pública dinámica para GitHub Pages.
- Panel privado con autenticación Supabase.
- Constructor visual por secciones: agregar, eliminar, ocultar, reordenar.
- Edición de títulos, textos, alineación, ancho, tamaño de fuente, espaciado, color de texto y fondo.
- Carga de imágenes por sección y logotipo personalizado a Supabase Storage.
- Gestión de software, versiones, requisitos, enlaces y licencias.
- Gestión de videos de YouTube.
- Guardado en nube: al pulsar Guardar y publicar, los cambios se guardan en Supabase y la página pública los consulta automáticamente. No hay que volver a subir el sitio a GitHub para cada cambio.

## Requisito
GitHub Pages es alojamiento estático y no puede guardar cambios por sí solo. Este proyecto usa Supabase (Auth + Database + Storage) como backend.

## Instalación paso a paso
1. Crea un proyecto en https://supabase.com/.
2. En Supabase > Project Settings > API copia Project URL y anon/public key.
3. Edita `supabase-config.js`: pega esos dos valores. No uses la `service_role` key.
4. En Supabase > Authentication > Users crea tu usuario administrador con tu correo y contraseña.
5. Copia el UUID de ese usuario.
6. Abre `supabase-setup.sql`, reemplaza TODAS las apariciones de `ADMIN_USER_UUID` por el UUID de tu usuario. Ejecuta el SQL completo en SQL Editor.
7. En GitHub, sube directamente a la raíz del repositorio TODOS los archivos y carpetas de este ZIP (index.html debe quedar en la raíz).
8. En GitHub > Settings > Pages configura Deploy from a branch, rama `main`, carpeta `/(root)`.
9. Abre `https://TU-USUARIO.github.io/TU-REPOSITORIO/admin.html`, inicia sesión y empieza a editar.
10. Abre la página pública en otra pestaña. Los cambios guardados se reflejarán al recargar la página.

## URLs para tu repositorio actual
- Web: https://willalvarezwa01-a11y.github.io/CodeMasterMx/
- Admin: https://willalvarezwa01-a11y.github.io/CodeMasterMx/admin.html

## Uso del constructor
- En Constructor visual, selecciona una sección para editarla.
- Usa las flechas ↑ y ↓ para cambiar su posición.
- Agrega secciones de portada, texto, imagen, software, videos o contacto.
- Para agregar una imagen o logo, selecciona el archivo y espera a que termine la carga.
- Pulsa Guardar y publicar. Las modificaciones se almacenan en la nube.

## Seguridad
- El panel requiere inicio de sesión de Supabase.
- Las políticas RLS del SQL restringen escritura al UUID del administrador configurado.
- La web pública solo puede leer el contenido y los archivos públicos.
- La anon key está diseñada para estar en el frontend, pero RLS es obligatorio.
- NUNCA coloques la `service_role` key, contraseñas ni un token personal de GitHub en archivos JavaScript públicos.
- Para cambiar el administrador, actualiza las políticas RLS con el nuevo UUID.
- El panel requiere conexión a internet y Supabase.

## Nota
La web consulta el contenido de Supabase en cada visita. Los visitantes que ya tengan la página abierta deben recargarla para ver cambios recién guardados. No se reconstruye ni modifica el código fuente del sitio; el panel modifica el contenido y la configuración almacenados en la base de datos.
