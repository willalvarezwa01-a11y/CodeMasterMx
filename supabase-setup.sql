-- CODEMASTER ADMIN 4.0 — ejecutar en Supabase > SQL Editor
-- 1) Crea un usuario en Authentication > Users antes de aplicar las políticas.
-- 2) Copia su UUID y reemplaza ADMIN_USER_UUID en las dos políticas indicadas.
create table if not exists public.cm_site (
  id bigint primary key check (id = 1),
  content jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.cm_site enable row level security;

drop policy if exists "Public can read CodeMaster site" on public.cm_site;
create policy "Public can read CodeMaster site"
on public.cm_site for select to anon, authenticated using (true);

drop policy if exists "Only owner can update CodeMaster site" on public.cm_site;
create policy "Only owner can update CodeMaster site"
on public.cm_site for all to authenticated
using (auth.uid() = '856f673a-d3d6-4190-95a2-93baffff6f32'::uuid)
with check (auth.uid() = '856f673a-d3d6-4190-95a2-93baffff6f32'::uuid);

insert into public.cm_site (id, content)
values (1, '{"brand": {"name": "CodeMaster", "tagline": "Desarrollando soluciones tecnológicas para ti.", "description": "Software, herramientas y proyectos tecnológicos.", "email": codemastermx20@gmail.com"", "logo": "assets/logo-codemaster.svg", "accent": "#13bfff", "background": "#06101d", "textColor": "#f4f8ff"}, "blocks": [{"id": "hero", "type": "hero", "visible": true, "title": "Tecnología creada para avanzar", "text": "Descubre software, herramientas y soluciones desarrolladas por CodeMaster.", "image": "", "align": "left", "width": 100, "padding": 72, "fontSize": 44, "color": "#f4f8ff", "background": "#0a1c32"}, {"id": "intro", "type": "text", "visible": true, "title": "Soluciones digitales", "text": "Explora nuestros proyectos, conoce sus características y consulta sus condiciones de uso.", "image": "", "align": "center", "width": 100, "padding": 48, "fontSize": 28, "color": "#f4f8ff", "background": "#081525"}, {"id": "software", "type": "software", "visible": true, "title": "Nuestro software", "text": "Herramientas y aplicaciones CodeMaster.", "align": "left", "width": 100, "padding": 48, "fontSize": 30, "color": "#f4f8ff", "background": "#06101d"}, {"id": "videos", "type": "videos", "visible": true, "title": "Videos y tutoriales", "text": "Demostraciones, guías y novedades.", "align": "left", "width": 100, "padding": 48, "fontSize": 30, "color": "#f4f8ff", "background": "#081525"}, {"id": "contact", "type": "contact", "visible": true, "title": "Hablemos de tu próximo proyecto", "text": "Contáctanos para conocer más sobre CodeMaster.", "align": "center", "width": 100, "padding": 56, "fontSize": 30, "color": "#f4f8ff", "background": "#0a1c32"}], "products": [{"id": "cm-shield", "name": "CM-Shield", "category": "Seguridad", "version": "En desarrollo", "status": "En desarrollo", "licenseType": "Por definir", "license": "Por definir", "description": "Proyecto de seguridad informática.", "requirements": "Por especificar", "downloadUrl": "", "published": true}, {"id": "codemaster-pos", "name": "CodeMaster POS", "category": "Gestión comercial", "version": "En desarrollo", "status": "En desarrollo", "licenseType": "Por definir", "license": "Por definir", "description": "Sistema de punto de venta y administración.", "requirements": "Por especificar", "downloadUrl": "", "published": true}], "videos": []}'::jsonb)
on conflict (id) do nothing;

-- Storage: crea el bucket público cm-assets desde Storage o usa este SQL.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cm-assets', 'cm-assets', true, 8388608, array['image/png','image/jpeg','image/webp','image/svg+xml'])
on conflict (id) do update set public = true;

drop policy if exists "Public can view CodeMaster assets" on storage.objects;
create policy "Public can view CodeMaster assets"
on storage.objects for select to anon, authenticated
using (bucket_id = 'cm-assets');

drop policy if exists "Only owner can upload CodeMaster assets" on storage.objects;
create policy "Only owner can upload CodeMaster assets"
on storage.objects for insert to authenticated
with check (bucket_id = 'cm-assets' and auth.uid() = '856f673a-d3d6-4190-95a2-93baffff6f32'::uuid);

drop policy if exists "Only owner can update CodeMaster assets" on storage.objects;
create policy "Only owner can update CodeMaster assets"
on storage.objects for update to authenticated
using (bucket_id = 'cm-assets' and auth.uid() = '856f673a-d3d6-4190-95a2-93baffff6f32::uuid)
with check (bucket_id = 'cm-assets' and auth.uid() = '856f673a-d3d6-4190-95a2-93baffff6f32'::uuid);

drop policy if exists "Only owner can delete CodeMaster assets" on storage.objects;
create policy "Only owner can delete CodeMaster assets"
on storage.objects for delete to authenticated
using (bucket_id = 'cm-assets' and auth.uid() = '856f673a-d3d6-4190-95a2-93baffff6f32'::uuid);
