-- CODEMASTER ADMIN 5.0
-- Configuracion completa de base de datos y almacenamiento.
-- Ejecuta este archivo completo en Supabase > SQL Editor.
--
-- IMPORTANTE: reemplaza el UUID de administrador (73a388a2-a137-4694-a4fa-2aaeb73f5eae)
-- por el UUID de TU usuario en Authentication > Users si es diferente.

-- 1. TABLA PRINCIPAL
CREATE TABLE IF NOT EXISTS public.cm_site (
    id BIGINT PRIMARY KEY CHECK (id = 1),
    content JSONB NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.cm_site ENABLE ROW LEVEL SECURITY;

-- 2. LECTURA PUBLICA DEL SITIO
DROP POLICY IF EXISTS "Public can read CodeMaster site" ON public.cm_site;

CREATE POLICY "Public can read CodeMaster site"
ON public.cm_site
FOR SELECT
TO anon, authenticated
USING (true);

-- 3. ESCRITURA SOLO DEL ADMINISTRADOR
DROP POLICY IF EXISTS "Only owner can update CodeMaster site" ON public.cm_site;

CREATE POLICY "Only owner can update CodeMaster site"
ON public.cm_site
FOR ALL
TO authenticated
USING (auth.uid() = '73a388a2-a137-4694-a4fa-2aaeb73f5eae'::uuid)
WITH CHECK (auth.uid() = '73a388a2-a137-4694-a4fa-2aaeb73f5eae'::uuid);

-- 4. CONTENIDO INICIAL (no sobrescribe datos existentes)
INSERT INTO public.cm_site (id, content)
VALUES (1, $json${
  "version": 6,
  "brand": {
    "name": "CodeMaster",
    "tagline": "Desarrollando soluciones tecnológicas para ti.",
    "description": "Software, herramientas y proyectos creados para mejorar tu experiencia en el mundo digital.",
    "email": "codemastermx20@gmail.com",
    "whatsapp": "",
    "logo": "assets/logo-codemaster.svg",
    "accent": "#13bfff",
    "accent2": "#22d3ff",
    "background": "#050b16",
    "surface": "#0a1828",
    "textColor": "#f4f8ff",
    "font": "Sora",
    "radius": 18,
    "social": {
      "facebook": "",
      "instagram": "",
      "youtube": "",
      "tiktok": "",
      "x": ""
    }
  },
  "header": {
    "visible": true,
    "sticky": true,
    "ctaText": "Contáctanos",
    "ctaLink": "#contacto",
    "nav": [
      { "label": "Inicio", "href": "#inicio" },
      { "label": "Software", "href": "#software" },
      { "label": "Credenciales", "href": "#credenciales" },
      { "label": "Videos", "href": "#videos" },
      { "label": "Contacto", "href": "#contacto" }
    ]
  },
  "footer": {
    "visible": true,
    "text": "Software y herramientas creadas para impulsar tu negocio.",
    "copyright": ""
  },
  "blocks": [
    {
      "id": "inicio",
      "type": "hero",
      "visible": true,
      "eyebrow": "Desarrollo de software",
      "title": "Tecnología creada para avanzar",
      "text": "Descubre software, herramientas y soluciones desarrolladas por CodeMaster para tu día a día.",
      "image": "assets/hero.webp",
      "imageAlt": "Ecosistema de software CodeMaster",
      "imagePosition": "right",
      "buttonText": "Explorar software",
      "buttonLink": "#software",
      "buttonText2": "Hablemos",
      "buttonLink2": "#contacto",
      "align": "left",
      "width": 100,
      "padding": 96,
      "fontSize": 58,
      "color": "#f4f8ff",
      "background": "#071426",
      "items": [
        { "value": "5", "label": "Proyectos en marcha" },
        { "value": "100%", "label": "Desarrollo propio" },
        { "value": "1:1", "label": "Atención directa" }
      ]
    },
    {
      "id": "banner-confianza",
      "type": "banner",
      "visible": true,
      "eyebrow": "Confianza y respaldo",
      "title": "Tecnología profesional con respaldo real",
      "text": "Cada solución CodeMaster pasa por revisión de seguridad, pruebas de calidad y acompañamiento directo. Tu información y tu operación quedan en buenas manos.",
      "image": "",
      "imageAlt": "",
      "imagePosition": "left",
      "buttonText": "Ver credenciales",
      "buttonLink": "#credenciales",
      "buttonText2": "Hablemos",
      "buttonLink2": "#contacto",
      "align": "left",
      "width": 100,
      "padding": 72,
      "fontSize": 40,
      "color": "#f4f8ff",
      "background": "#050b16",
      "items": [
        { "value": "100%", "label": "Código propio" },
        { "value": "0", "label": "Datos compartidos" },
        { "value": "24/7", "label": "Atención directa" },
        { "value": "+5", "label": "Proyectos activos" }
      ]
    },
    {
      "id": "soluciones",
      "type": "text",
      "visible": true,
      "eyebrow": "Qué hacemos",
      "title": "Soluciones digitales a tu medida",
      "text": "Creamos herramientas claras, rápidas y fáciles de usar. Cada proyecto incluye su ficha con versión, requisitos, licencia y condiciones, para que sepas exactamente qué estás instalando.",
      "image": "assets/covers/codemaster-pos.webp",
      "imageAlt": "Sistema de punto de venta CodeMaster POS",
      "imagePosition": "right",
      "buttonText": "Conocer los proyectos",
      "buttonLink": "#software",
      "buttonText2": "",
      "buttonLink2": "",
      "align": "left",
      "width": 100,
      "padding": 88,
      "fontSize": 38,
      "color": "#f4f8ff",
      "background": "#050b16",
      "items": []
    },
    {
      "id": "software",
      "type": "software",
      "visible": true,
      "eyebrow": "Catálogo",
      "title": "Nuestro software",
      "text": "Herramientas y aplicaciones CodeMaster, listas para conocer y probar.",
      "image": "",
      "imageAlt": "",
      "imagePosition": "left",
      "buttonText": "",
      "buttonLink": "",
      "buttonText2": "",
      "buttonLink2": "",
      "align": "left",
      "width": 100,
      "padding": 88,
      "fontSize": 40,
      "color": "#f4f8ff",
      "background": "#050b16",
      "items": []
    },
    {
      "id": "credenciales",
      "type": "credentials",
      "visible": true,
      "eyebrow": "Credenciales y estándares",
      "title": "Profesionales en los que puedes confiar",
      "text": "Seguridad, calidad y soporte no se improvisan. Estos son los estándares con los que trabajamos en cada proyecto.",
      "image": "",
      "imageAlt": "",
      "imagePosition": "left",
      "buttonText": "Solicitar información",
      "buttonLink": "#contacto",
      "buttonText2": "",
      "buttonLink2": "",
      "align": "center",
      "width": 100,
      "padding": 88,
      "fontSize": 40,
      "color": "#f4f8ff",
      "background": "#071426",
      "items": []
    },
    {
      "id": "videos",
      "type": "videos",
      "visible": true,
      "eyebrow": "Multimedia",
      "title": "Videos y tutoriales",
      "text": "Demostraciones, guías y novedades de nuestros proyectos.",
      "image": "",
      "imageAlt": "",
      "imagePosition": "left",
      "buttonText": "",
      "buttonLink": "",
      "buttonText2": "",
      "buttonLink2": "",
      "align": "left",
      "width": 100,
      "padding": 88,
      "fontSize": 40,
      "color": "#f4f8ff",
      "background": "#071426",
      "items": []
    },
    {
      "id": "contacto",
      "type": "contact",
      "visible": true,
      "eyebrow": "Contacto",
      "title": "Hablemos de tu próximo proyecto",
      "text": "Cuéntanos qué necesitas y te respondemos lo antes posible.",
      "image": "",
      "imageAlt": "",
      "imagePosition": "left",
      "buttonText": "",
      "buttonLink": "",
      "buttonText2": "",
      "buttonLink2": "",
      "align": "center",
      "width": 100,
      "padding": 88,
      "fontSize": 40,
      "color": "#f4f8ff",
      "background": "#071426",
      "items": []
    }
  ],
  "products": [
    {
      "id": "cm-shield",
      "name": "CM-Shield",
      "category": "Seguridad",
      "version": "0.9 beta",
      "status": "En desarrollo",
      "licenseType": "Privada",
      "license": "Acceso anticipado",
      "description": "Proyecto de seguridad informática para análisis y supervisión del equipo, con un panel ligero y avisos claros.",
      "features": [
        "Monitoreo de procesos en segundo plano",
        "Alertas de actividad sospechosa",
        "Panel de control ligero y claro"
      ],
      "requirements": "Windows 10/11 · 4 GB de RAM",
      "downloadUrl": "",
      "image": "assets/covers/cm-shield.webp",
      "badge": "Beta",
      "published": true
    },
    {
      "id": "codemaster-pos",
      "name": "CodeMaster POS",
      "category": "Gestión comercial",
      "version": "1.0",
      "status": "En desarrollo",
      "licenseType": "Comercial",
      "license": "Licencia por sucursal",
      "description": "Punto de venta y administración para negocios: ventas, inventario, clientes y reportes en un solo lugar.",
      "features": [
        "Ventas, inventario y clientes en un panel",
        "Compatible con lectores de código de barras",
        "Reportes diarios y cierre de caja"
      ],
      "requirements": "Windows · Impresora térmica opcional",
      "downloadUrl": "",
      "image": "assets/covers/codemaster-pos.webp",
      "badge": "Comercial",
      "published": true
    },
    {
      "id": "codemaster-tv",
      "name": "CodeMaster TV",
      "category": "Multimedia",
      "version": "0.8",
      "status": "Prototipo",
      "licenseType": "Prueba",
      "license": "Demo privada",
      "description": "Reproductor multimedia rápido y ligero, con catálogo organizado por categorías para pantallas grandes.",
      "features": [
        "Reproductor rápido y ligero",
        "Catálogo por categorías y favoritos",
        "Compatible con Android y Smart TV"
      ],
      "requirements": "Android 8+ · 2 GB de RAM",
      "downloadUrl": "",
      "image": "assets/covers/codemaster-tv.webp",
      "badge": "Demo",
      "published": true
    },
    {
      "id": "codemaster-radio",
      "name": "CodeMaster Radio",
      "category": "Audio digital",
      "version": "0.6",
      "status": "Prototipo",
      "licenseType": "Prueba",
      "license": "Demo privada",
      "description": "Transmisión y programación de audio con panel para locutores y horarios configurables.",
      "features": [
        "Transmisión continua estable",
        "Programación por horarios",
        "Panel simple para locutores"
      ],
      "requirements": "Navegador moderno · Conexión estable",
      "downloadUrl": "",
      "image": "assets/covers/codemaster-radio.webp",
      "badge": "Demo",
      "published": true
    },
    {
      "id": "duel-master",
      "name": "DUEL MASTER",
      "category": "Videojuego",
      "version": "Demo",
      "status": "Prototipo",
      "licenseType": "Gratis",
      "license": "Uso personal",
      "description": "Juego de duelos rápidos en el navegador, con controles simples y partidas cortas.",
      "features": [
        "Duelos rápidos en el navegador",
        "Controles simples y directos",
        "Funciona sin instalar nada"
      ],
      "requirements": "Navegador moderno",
      "downloadUrl": "",
      "image": "assets/covers/duel-master.webp",
      "badge": "Gratis",
      "published": true
    }
  ],
  "credentials": [
    {
      "id": "cred-desarrollo-seguro",
      "title": "Desarrollo seguro de software",
      "issuer": "CodeMaster",
      "year": "2026",
      "description": "Revisión de código, control de versiones y pruebas en cada entrega para reducir riesgos.",
      "image": "",
      "link": "",
      "published": true
    },
    {
      "id": "cred-proteccion-datos",
      "title": "Protección de datos y privacidad",
      "issuer": "CodeMaster",
      "year": "2026",
      "description": "Buenas prácticas para resguardar la información de clientes y usuarios en todo el proceso.",
      "image": "",
      "link": "",
      "published": true
    },
    {
      "id": "cred-soporte-directo",
      "title": "Soporte y acompañamiento directo",
      "issuer": "CodeMaster",
      "year": "2026",
      "description": "Atención humana, tiempos de respuesta claros y actualizaciones continuas del producto.",
      "image": "",
      "link": "",
      "published": true
    },
    {
      "id": "cred-calidad-entrega",
      "title": "Control de calidad en cada entrega",
      "issuer": "CodeMaster",
      "year": "2026",
      "description": "Pruebas funcionales y revisión final antes de publicar cualquier proyecto o actualización.",
      "image": "",
      "link": "",
      "published": true
    }
  ],
  "videos": []
}$json$::jsonb)
ON CONFLICT (id) DO NOTHING;

-- 5. ALMACENAMIENTO DE IMAGENES
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'cm-assets',
    'cm-assets',
    true,
    8388608,
    ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']
)
ON CONFLICT (id) DO UPDATE SET public = true;

-- 6. LECTURA PUBLICA DE IMAGENES
DROP POLICY IF EXISTS "Public can view CodeMaster assets" ON storage.objects;

CREATE POLICY "Public can view CodeMaster assets"
ON storage.objects
FOR SELECT
TO anon, authenticated
USING (bucket_id = 'cm-assets');

-- 7. SUBIR IMAGENES COMO ADMINISTRADOR
DROP POLICY IF EXISTS "Only owner can upload CodeMaster assets" ON storage.objects;

CREATE POLICY "Only owner can upload CodeMaster assets"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
    bucket_id = 'cm-assets'
    AND auth.uid() = '73a388a2-a137-4694-a4fa-2aaeb73f5eae'::uuid
);

-- 8. ACTUALIZAR IMAGENES
DROP POLICY IF EXISTS "Only owner can update CodeMaster assets" ON storage.objects;

CREATE POLICY "Only owner can update CodeMaster assets"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
    bucket_id = 'cm-assets'
    AND auth.uid() = '73a388a2-a137-4694-a4fa-2aaeb73f5eae'::uuid
)
WITH CHECK (
    bucket_id = 'cm-assets'
    AND auth.uid() = '73a388a2-a137-4694-a4fa-2aaeb73f5eae'::uuid
);

-- 9. ELIMINAR IMAGENES
DROP POLICY IF EXISTS "Only owner can delete CodeMaster assets" ON storage.objects;

CREATE POLICY "Only owner can delete CodeMaster assets"
ON storage.objects
FOR DELETE
TO authenticated
USING (
    bucket_id = 'cm-assets'
    AND auth.uid() = '73a388a2-a137-4694-a4fa-2aaeb73f5eae'::uuid
);

-- 10. ACTUALIZACION EN VIVO (opcional, evita errores si ya esta activa)
DO $$
BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.cm_site;
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

-- 11. VERIFICACION
SELECT id, content->'brand'->>'name' AS nombre, updated_at FROM public.cm_site;
