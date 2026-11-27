-- ============================================================
-- Menú del Día · Hostal Talamanca
-- Ejecutar completo en Supabase → SQL Editor
-- ============================================================

-- ---------- Ajustes (una sola fila) ----------
create table if not exists settings (
  id              int primary key default 1 check (id = 1),
  restaurant_name text    not null default 'El Hostal Talamanca',
  phone           text    not null default '666558729',
  default_price   numeric(6,2) not null default 18.90,
  languages       text[]  not null default array['es'],
  repeat_days     int     not null default 7,
  updated_at      timestamptz not null default now()
);
insert into settings (id) values (1) on conflict (id) do nothing;

-- ---------- Biblioteca de platos ----------
create table if not exists dishes (
  id                 uuid primary key default gen_random_uuid(),
  course             text not null check (course in ('primero','segundo','postre')),
  name_es            text not null,
  name_ca            text,
  name_en            text,
  name_de            text,
  allergens          int[] not null default '{}',        -- 1..14 (Reglamento UE 1169/2011)
  allergens_reviewed boolean not null default false,      -- el encargado ha confirmado los alérgenos
  tags               text[] not null default '{}',
  active             boolean not null default true,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create unique index if not exists dishes_course_name_uidx on dishes (course, lower(name_es));

-- ---------- Menús (uno por día) ----------
create table if not exists menus (
  id         uuid primary key default gen_random_uuid(),
  date       date not null unique,
  price      numeric(6,2) not null,
  phone      text not null,
  notes      text,
  languages  text[] not null default array['es'],
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists menu_items (
  id       uuid primary key default gen_random_uuid(),
  menu_id  uuid not null references menus(id) on delete cascade,
  dish_id  uuid not null references dishes(id) on delete restrict,
  course   text not null check (course in ('primero','segundo','postre')),
  position int  not null default 0
);
create index if not exists menu_items_menu_idx on menu_items (menu_id);
create index if not exists menu_items_dish_idx on menu_items (dish_id);

-- ---------- Guardado atómico de un menú ----------
create or replace function save_menu(p jsonb)
returns uuid
language plpgsql
as $$
declare
  v_id uuid;
begin
  insert into menus (date, price, phone, notes, languages, updated_at)
  values (
    (p->>'date')::date,
    (p->>'price')::numeric,
    p->>'phone',
    nullif(p->>'notes',''),
    coalesce(array(select jsonb_array_elements_text(p->'languages')), array['es']),
    now()
  )
  on conflict (date) do update set
    price      = excluded.price,
    phone      = excluded.phone,
    notes      = excluded.notes,
    languages  = excluded.languages,
    updated_at = now()
  returning id into v_id;

  delete from menu_items where menu_id = v_id;

  insert into menu_items (menu_id, dish_id, course, position)
  select v_id, (i->>'dish_id')::uuid, i->>'course', coalesce((i->>'position')::int, 0)
  from jsonb_array_elements(coalesce(p->'items','[]'::jsonb)) as i;

  return v_id;
end;
$$;

-- ---------- Seguridad ----------
-- La app accede SOLO desde el servidor con la service_role key.
-- Activamos RLS sin políticas: la clave pública (anon) no puede leer ni escribir nada.
alter table settings   enable row level security;
alter table dishes     enable row level security;
alter table menus      enable row level security;
alter table menu_items enable row level security;
revoke execute on function save_menu(jsonb) from anon, authenticated;

-- ---------- Datos iniciales: menú del 5/11/2026 ----------
-- Alérgenos SIN revisar: el encargado debe confirmarlos en «Platos».
insert into dishes (course, name_es, name_ca, name_en, name_de) values
  ('primero','Ensalada Queso de Cabra','Amanida de formatge de cabra','Goat''s cheese salad','Salat mit Ziegenkäse'),
  ('primero','Pastel de Puerros','Pastís de porros','Leek tart','Lauchkuchen'),
  ('primero','Sopa de Cebolla','Sopa de ceba','Onion soup','Zwiebelsuppe'),
  ('segundo','Dorada Horno','Orada al forn','Baked sea bream','Dorade aus dem Ofen'),
  ('segundo','Escalopines a la Crema','Escalopins a la crema','Escalopes in cream sauce','Schnitzel in Sahnesauce'),
  ('segundo','Tortilla de Queso','Truita de formatge','Cheese omelette','Käseomelett'),
  ('postre','Helado de Limón','Gelat de llimona','Lemon ice cream','Zitroneneis'),
  ('postre','Yogur','Iogurt','Yoghurt','Joghurt'),
  ('postre','Manzana Horno','Poma al forn','Baked apple','Bratapfel')
on conflict do nothing;

select save_menu(jsonb_build_object(
  'date','2026-11-05','price',18.90,'phone','666558729','languages',jsonb_build_array('es'),
  'items',(
    select jsonb_agg(jsonb_build_object('dish_id',id,'course',course,'position',pos))
    from (
      select id, course,
             row_number() over (partition by course order by array_position(array[
               'Ensalada Queso de Cabra','Pastel de Puerros','Sopa de Cebolla',
               'Dorada Horno','Escalopines a la Crema','Tortilla de Queso',
               'Helado de Limón','Yogur','Manzana Horno'], name_es)) - 1 as pos
      from dishes
      where name_es in ('Ensalada Queso de Cabra','Pastel de Puerros','Sopa de Cebolla',
                        'Dorada Horno','Escalopines a la Crema','Tortilla de Queso',
                        'Helado de Limón','Yogur','Manzana Horno')
    ) s
  )
));
