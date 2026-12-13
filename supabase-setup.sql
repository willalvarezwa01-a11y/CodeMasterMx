
-- CODEMASTER ADMIN 4.0
-- Configuracion completa de base de datos y almacenamiento

-- IMPORTANTE:
-- Verifica que este UUID sea el de tu usuario administrador
-- en Authentication > Users.

-- 1. TABLA PRINCIPAL
CREATE TABLE IF NOT EXISTS public.cm_site (
    id BIGINT PRIMARY KEY CHECK (id = 1),
    content JSONB NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.cm_site ENABLE ROW LEVEL SECURITY;

-- 2. PERMISOS DE LECTURA PUBLICA
DROP POLICY IF EXISTS "Public can read CodeMaster site"
ON public.cm_site;

CREATE POLICY "Public can read CodeMaster site"
ON public.cm_site
FOR SELECT
TO anon, authenticated
USING (true);

-- 3. PERMISOS DEL ADMINISTRADOR
DROP POLICY IF EXISTS "Only owner can update CodeMaster site"
ON public.cm_site;

CREATE POLICY "Only owner can update CodeMaster site"
ON public.cm_site
FOR ALL
TO authenticated
USING (
    auth.uid() = '856f673a-d3d6-4190-95a2-93baffff6f32'::uuid
)
WITH CHECK (
    auth.uid() = '856f673a-d3d6-4190-95a2-93baffff6f32'::uuid
);

-- 4. CONTENIDO INICIAL
INSERT INTO public.cm_site (id, content)
VALUES (
1,
'{
  "brand": {
    "name": "CodeMaster",
    "tagline": "Desarrollando soluciones tecnologicas para ti.",
    "description": "Software, herramientas y proyectos tecnologicos.",
    "email": "codemastermx20@gmail.com",
    "logo": "assets/logo-codemaster.svg",
    "accent": "#13bfff",
    "background": "#06101d",
    "textColor": "#f4f8ff"
  },
  "blocks": [
    {
      "id": "hero",
      "type": "hero",
      "visible": true,
      "title": "Tecnologia creada para avanzar",
      "text": "Descubre software, herramientas y soluciones desarrolladas por CodeMaster.",
      "image": "",
      "align": "left",
      "width": 100,
      "padding": 72,
      "fontSize": 44,
      "color": "#f4f8ff",
      "background": "#0a1c32"
    },
    {
      "id": "intro",
      "type": "text",
      "visible": true,
      "title": "Soluciones digitales",
      "text": "Explora nuestros proyectos, conoce sus caracteristicas y consulta sus condiciones de uso.",
      "image": "",
      "align": "center",
      "width": 100,
      "padding": 48,
      "fontSize": 28,
      "color": "#f4f8ff",
      "background": "#081525"
    },
    {
      "id": "software",
      "type": "software",
      "visible": true,
      "title": "Nuestro software",
      "text": "Herramientas y aplicaciones CodeMaster.",
      "align": "left",
      "width": 100,
      "padding": 48,
      "fontSize": 30,
      "color": "#f4f8ff",
      "background": "#06101d"
    },
    {
      "id": "videos",
      "type": "videos",
      "visible": true,
      "title": "Videos y tutoriales",
      "text": "Demostraciones, guias y novedades.",
      "align": "left",
      "width": 100,
      "padding": 48,
      "fontSize": 30,
      "color": "#f4f8ff",
      "background": "#081525"
    },
    {
      "id": "contact",
      "type": "contact",
      "visible": true,
      "title": "Hablemos de tu proximo proyecto",
      "text": "Contactanos para conocer mas sobre CodeMaster.",
      "align": "center",
      "width": 100,
      "padding": 56,
      "fontSize": 30,
      "color": "#f4f8ff",
      "background": "#0a1c32"
    }
  ],
  "products": [
    {
      "id": "cm-shield",
      "name": "CM-Shield",
      "category": "Seguridad",
      "version": "En desarrollo",
      "status": "En desarrollo",
      "licenseType": "Por definir",
      "license": "Por definir",
      "description": "Proyecto de seguridad informatica.",
      "requirements": "Por especificar",
      "downloadUrl": "",
      "published": true
    },
    {
      "id": "codemaster-pos",
      "name": "CodeMaster POS",
      "category": "Gestion comercial",
      "version": "En desarrollo",
      "status": "En desarrollo",
      "licenseType": "Por definir",
      "license": "Por definir",
      "description": "Sistema de punto de venta y administracion.",
      "requirements": "Por especificar",
      "downloadUrl": "",
      "published": true
    }
  ],
  "videos": []
}'::jsonb
)
ON CONFLICT (id) DO NOTHING;

-- 5. ALMACENAMIENTO DE IMAGENES
INSERT INTO storage.buckets (
    id,
    name,
    public,
    file_size_limit,
    allowed_mime_types
)
VALUES (
    'cm-assets',
    'cm-assets',
    true,
    8388608,
    ARRAY[
        'image/png',
        'image/jpeg',
        'image/webp',
        'image/svg+xml'
    ]
)
ON CONFLICT (id)
DO UPDATE SET public = true;

-- 6. LECTURA PUBLICA DE IMAGENES
DROP POLICY IF EXISTS "Public can view CodeMaster assets"
ON storage.objects;

CREATE POLICY "Public can view CodeMaster assets"
ON storage.objects
FOR SELECT
TO anon, authenticated
USING (bucket_id = 'cm-assets');

-- 7. SUBIR IMAGENES COMO ADMINISTRADOR
DROP POLICY IF EXISTS "Only owner can upload CodeMaster assets"
ON storage.objects;

CREATE POLICY "Only owner can upload CodeMaster assets"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
    bucket_id = 'cm-assets'
    AND auth.uid() = '856f673a-d3d6-4190-95a2-93baffff6f32'::uuid
);

-- 8. ACTUALIZAR IMAGENES
DROP POLICY IF EXISTS "Only owner can update CodeMaster assets"
ON storage.objects;

CREATE POLICY "Only owner can update CodeMaster assets"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
    bucket_id = 'cm-assets'
    AND auth.uid() = '856f673a-d3d6-4190-95a2-93baffff6f32'::uuid
)
WITH CHECK (
    bucket_id = 'cm-assets'
    AND auth.uid() = '856f673a-d3d6-4190-95a2-93baffff6f32'::uuid
);

-- 9. ELIMINAR IMAGENES
DROP POLICY IF EXISTS "Only owner can delete CodeMaster assets"
ON storage.objects;

CREATE POLICY "Only owner can delete CodeMaster assets"
ON storage.objects
FOR DELETE
TO authenticated
USING (
    bucket_id = 'cm-assets'
    AND auth.uid() = '856f673a-d3d6-4190-95a2-93baffff6f32'::uuid
);

-- 10. VERIFICACION
SELECT
    id,
    content->'brand'->>'name' AS nombre,
    updated_at
FROM public.cm_site;
