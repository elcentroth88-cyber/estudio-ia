-- DISEÑO MR · carpeta "Mi equipo". Pégalo completo en Supabase → SQL Editor y toca Run.
-- Las tablas quedan cerradas: la app solo puede usar las funciones de abajo, y cada una revisa quién eres.
create table if not exists public.mr_miembros(uid uuid primary key references auth.users(id) on delete cascade,nombre text not null,rol text not null check(rol in('dueno','editor','lector')),alta timestamptz not null default now());
create table if not exists public.mr_invitaciones(id uuid primary key default gen_random_uuid(),huella text not null unique,nombre text not null,rol text not null check(rol in('dueno','editor','lector')),vence timestamptz not null);
create table if not exists public.mr_plantillas(id uuid primary key default gen_random_uuid(),nombre text not null,cliente text not null default '',ancho int not null,alto int not null,mini text not null,imagen text not null,contenido text not null,version int not null default 1,por text not null,cambio timestamptz not null default now(),borrada timestamptz,link text unique);
create table if not exists public.mr_versiones(plantilla uuid not null references public.mr_plantillas(id) on delete cascade,version int not null,mini text not null,imagen text not null,contenido text not null,ancho int not null,alto int not null,por text not null,cambio timestamptz not null,primary key(plantilla,version));
alter table public.mr_miembros enable row level security;
alter table public.mr_invitaciones enable row level security;
alter table public.mr_plantillas enable row level security;
alter table public.mr_versiones enable row level security;
revoke all on public.mr_miembros,public.mr_invitaciones,public.mr_plantillas,public.mr_versiones from public,anon,authenticated;

create or replace function public.mr_exige(roles text[]) returns public.mr_miembros language plpgsql stable security definer set search_path='' as $$
declare m public.mr_miembros;begin
 select * into m from public.mr_miembros where uid=auth.uid();
 if m.uid is null then raise exception 'MR_SIN_EQUIPO';end if;
 if not m.rol=any(roles) then raise exception 'MR_SIN_PERMISO';end if;return m;end$$;

create or replace function public.mr_yo() returns json language sql stable security definer set search_path='' as $$
 select json_build_object('nombre',nombre,'rol',rol) from public.mr_miembros where uid=auth.uid()$$;

create or replace function public.mr_unirse(codigo text,tu_nombre text) returns json language plpgsql security definer set search_path='' as $$
declare i public.mr_invitaciones;r text;begin
 if auth.uid() is null then raise exception 'MR_SIN_SESION';end if;
 delete from public.mr_invitaciones where huella=encode(sha256(convert_to(codigo,'UTF8')),'hex') and vence>now() returning * into i;
 if i.id is null then
  if exists(select 1 from public.mr_miembros where uid=auth.uid()) then return public.mr_yo();end if;
  raise exception 'MR_INVITACION';end if;
 insert into public.mr_miembros as m(uid,nombre,rol) values(auth.uid(),left(coalesce(nullif(trim(tu_nombre),''),i.nombre),60),i.rol)
  on conflict(uid) do update set nombre=excluded.nombre,rol=case when m.rol='dueno' then 'dueno' else excluded.rol end;
 return public.mr_yo();end$$;

create or replace function public.mr_invitar(nombre text,rol text) returns text language plpgsql security definer set search_path='' as $$
declare c text:=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','');begin
 perform public.mr_exige(array['dueno']);
 if rol not in('editor','lector') then raise exception 'MR_SIN_PERMISO';end if;
 delete from public.mr_invitaciones where vence<now();
 insert into public.mr_invitaciones(huella,nombre,rol,vence) values(encode(sha256(convert_to(c,'UTF8')),'hex'),left(coalesce(nullif(trim(nombre),''),'Invitado'),60),rol,now()+interval '7 days');
 return c;end$$;

create or replace function public.mr_gente() returns json language plpgsql stable security definer set search_path='' as $$begin
 perform public.mr_exige(array['dueno']);
 return json_build_object('miembros',(select coalesce(json_agg(json_build_object('id',uid,'nombre',nombre,'rol',rol,'yo',uid=auth.uid()) order by alta),'[]'::json) from public.mr_miembros),
  'pendientes',(select coalesce(json_agg(json_build_object('id',id,'nombre',nombre,'rol',rol,'vence',vence) order by vence),'[]'::json) from public.mr_invitaciones where vence>now() and rol<>'dueno'));end$$;

create or replace function public.mr_cambiar_rol(persona uuid,rol text) returns void language plpgsql security definer set search_path='' as $$begin
 perform public.mr_exige(array['dueno']);
 if rol not in('editor','lector') then raise exception 'MR_SIN_PERMISO';end if;
 update public.mr_miembros m set rol=mr_cambiar_rol.rol where m.uid=persona and m.rol<>'dueno';end$$;

create or replace function public.mr_quitar(persona uuid) returns void language plpgsql security definer set search_path='' as $$begin
 perform public.mr_exige(array['dueno']);
 delete from public.mr_miembros where uid=persona and rol<>'dueno';delete from public.mr_invitaciones where id=persona;end$$;

create or replace function public.mr_lista() returns json language plpgsql stable security definer set search_path='' as $$
declare m public.mr_miembros;begin
 m:=public.mr_exige(array['dueno','editor','lector']);
 return (select coalesce(json_agg(json_build_object('id',id,'nombre',nombre,'cliente',cliente,'w',ancho,'h',alto,'mini',mini,'version',version,'por',por,'cambio',cambio,'borrada',borrada is not null,'link',case when m.rol<>'lector' then link end) order by cambio desc),'[]'::json) from public.mr_plantillas where borrada is null or m.rol='dueno' and borrada>now()-interval '30 days');end$$;

create or replace function public.mr_abrir(plantilla uuid) returns json language plpgsql stable security definer set search_path='' as $$
declare r json;begin
 perform public.mr_exige(array['dueno','editor','lector']);
 select json_build_object('nombre',nombre,'cliente',cliente,'version',version,'contenido',contenido) into r from public.mr_plantillas where id=plantilla and borrada is null;
 if r is null then raise exception 'MR_NO_ESTA';end if;return r;end$$;

create or replace function public.mr_guardar(plantilla uuid,nombre text,cliente text,ancho int,alto int,mini text,imagen text,contenido text,version_vista int) returns json language plpgsql security definer set search_path='' as $$
declare m public.mr_miembros;p public.mr_plantillas;begin
 m:=public.mr_exige(array['dueno','editor']);
 if length(contenido)>16000000 or length(imagen)>3000000 or length(mini)>300000 then raise exception 'MR_GRANDE';end if;
 delete from public.mr_plantillas where borrada<now()-interval '30 days';
 if plantilla is null then
  insert into public.mr_plantillas(nombre,cliente,ancho,alto,mini,imagen,contenido,por) values(left(mr_guardar.nombre,120),left(coalesce(mr_guardar.cliente,''),120),mr_guardar.ancho,mr_guardar.alto,mr_guardar.mini,mr_guardar.imagen,mr_guardar.contenido,m.nombre) returning * into p;
 else
  select * into p from public.mr_plantillas t where t.id=plantilla and t.borrada is null for update;
  if p.id is null then raise exception 'MR_NO_ESTA';end if;
  if version_vista is distinct from p.version then raise exception 'MR_CAMBIO:%',p.por;end if;
  insert into public.mr_versiones values(p.id,p.version,p.mini,p.imagen,p.contenido,p.ancho,p.alto,p.por,p.cambio);
  delete from public.mr_versiones v where v.plantilla=p.id and v.version<=p.version-5;
  update public.mr_plantillas t set ancho=mr_guardar.ancho,alto=mr_guardar.alto,mini=mr_guardar.mini,imagen=mr_guardar.imagen,contenido=mr_guardar.contenido,version=p.version+1,por=m.nombre,cambio=now() where t.id=p.id returning * into p;
 end if;
 return json_build_object('id',p.id,'version',p.version);end$$;

create or replace function public.mr_versiones_de(plantilla uuid) returns json language plpgsql stable security definer set search_path='' as $$begin
 perform public.mr_exige(array['dueno','editor']);
 return (select coalesce(json_agg(json_build_object('version',v.version,'mini',v.mini,'por',v.por,'cambio',v.cambio) order by v.version desc),'[]'::json) from public.mr_versiones v where v.plantilla=mr_versiones_de.plantilla);end$$;

create or replace function public.mr_regresar(plantilla uuid,a_version int) returns void language plpgsql security definer set search_path='' as $$
declare v public.mr_versiones;n int;begin
 perform public.mr_exige(array['dueno','editor']);
 select * into v from public.mr_versiones x where x.plantilla=mr_regresar.plantilla and x.version=a_version;
 if v.plantilla is null then raise exception 'MR_NO_ESTA';end if;
 select version into n from public.mr_plantillas t where t.id=v.plantilla and t.borrada is null;
 perform public.mr_guardar(v.plantilla,'','',v.ancho,v.alto,v.mini,v.imagen,v.contenido,n);end$$;

create or replace function public.mr_borrar(plantilla uuid,si boolean) returns void language plpgsql security definer set search_path='' as $$begin
 perform public.mr_exige(array['dueno']);
 update public.mr_plantillas set borrada=case when si then now() end,link=case when si then null else link end where id=plantilla;end$$;

create or replace function public.mr_link(plantilla uuid,prender boolean) returns text language plpgsql security definer set search_path='' as $$
declare r text;begin
 perform public.mr_exige(array['dueno','editor']);
 update public.mr_plantillas set link=case when prender then coalesce(link,replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','')) end where id=plantilla and borrada is null returning link into r;
 return r;end$$;

-- Lo único que se puede usar sin cuenta: ver una plantilla con su link, mientras esté prendido.
create or replace function public.mr_ver(ficha text,completa boolean) returns json language sql stable security definer set search_path='' as $$
 select json_build_object('nombre',nombre,'w',ancho,'h',alto,'imagen',case when not completa then imagen end,'contenido',case when completa then contenido end) from public.mr_plantillas where link=ficha and borrada is null$$;

do $$declare f regprocedure;begin
 for f in select p.oid::regprocedure from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname like 'mr\_%' loop
  execute format('revoke all on function %s from public,anon,authenticated',f);
  if f::text not like '%mr_exige%' then execute format('grant execute on function %s to authenticated',f);end if;
 end loop;end$$;
grant usage on schema public to anon,authenticated;
grant execute on function public.mr_ver(text,boolean) to anon;

-- Tu invitación de administrador. Sirve una vez y vence en 2 días. Si pierdes tu cuenta, copia el texto otra vez desde la app y córrelo de nuevo.
insert into public.mr_invitaciones(huella,nombre,rol,vence) values('__HUELLA__','Administrador','dueno',now()+interval '2 days') on conflict do nothing;
notify pgrst,'reload schema';
select 'Listo. Regresa a DISEÑO MR.' as resultado;
