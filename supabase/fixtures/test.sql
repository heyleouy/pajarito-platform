-- pajarito TEST FIXTURES (integration + E2E). FICTIONAL DATA ONLY. Not loaded by `pnpm db:seed`;
-- applied by `pnpm db:reset:test`, which the test suites run before they start.
-- Organizations, people, e-mails (.test domain) and phone numbers (+598 0000 …, not dialable)
-- are invented. Proposals and matches are created by calling the real RPCs as each user,
-- so the seed obeys the same business rules as the app. Timestamps are relative to now().
-- Password for every fixture account: Pajarito-Demo-2026 (local tests only).

create schema seed_tmp;

create function seed_tmp.mk_user(p_id uuid, p_email text) returns void language plpgsql as $$
begin
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change, email_change_token_current,
    phone_change, phone_change_token, reauthentication_token)
  values ('00000000-0000-0000-0000-000000000000', p_id, 'authenticated', 'authenticated', p_email,
    extensions.crypt('Pajarito-Demo-2026', extensions.gen_salt('bf')), now() - interval '90 days',
    '{"provider":"email","providers":["email"]}', '{}', now() - interval '90 days', now(),
    '', '', '', '', '', '', '', '');
  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), p_id, p_id::text, jsonb_build_object('sub', p_id::text, 'email', p_email, 'email_verified', true),
    'email', now(), now() - interval '90 days', now());
end $$;

create function seed_tmp.act_as(p_id uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_id, 'role', 'authenticated')::text, false);
  select set_config('request.jwt.claim.sub', p_id::text, false);
$$;

-- ---------- Organizations ----------
insert into public.organizations (id, name, kind, city) values
  ('0a000000-0000-4000-8000-000000000001', 'Inmobiliaria Rambla Sur', 'agency', 'Montevideo'),
  ('0a000000-0000-4000-8000-000000000002', 'Costa Este Desarrollos', 'developer', 'Montevideo'),
  ('0a000000-0000-4000-8000-000000000003', 'Bruma Propiedades', 'agency', 'Montevideo'),
  ('0a000000-0000-4000-8000-000000000004', 'Constructora Puerto Norte', 'construction_company', 'Montevideo'),
  ('0a000000-0000-4000-8000-000000000005', 'Estudio Lumen Arquitectura', 'architecture_studio', 'Montevideo'),
  ('0a000000-0000-4000-8000-000000000006', 'Grupo Inversor Atlántico', 'investment_group', 'Montevideo'),
  ('0a000000-0000-4000-8000-000000000007', 'Pocitos Viejo Negocios Inmobiliarios', 'agency', 'Montevideo'),
  ('0a000000-0000-4000-8000-000000000008', 'Carrasco Living', 'agency', 'Montevideo'),
  ('0a000000-0000-4000-8000-000000000009', 'Desarrollos Malvín Norte', 'developer', 'Montevideo'),
  ('0a000000-0000-4000-8000-000000000010', 'Núñez & Duarte Agentes', 'independent', 'Canelones'),
  ('0a000000-0000-4000-8000-000000000011', 'Inmobiliaria Demo Nueva', 'agency', 'Montevideo'),
  ('0a000000-0000-4000-8000-000000000099', 'pajarito · operación del piloto', 'independent', 'Montevideo');

-- ---------- Users and profiles ----------
-- u01 = Professional A (agency) · u02 = Professional B (developer) · u03 = unrelated third professional.
do $$
declare r record;
begin
  for r in select * from (values
    ('00000000-0000-4000-8000-000000000001'::uuid, 'martina@rambla-sur.test', 'Martina Ríos', 'real_estate_agency', '01', 'org_admin', 'Directora comercial', '+598 0000 0101', '+598 0000 0101'),
    ('00000000-0000-4000-8000-000000000002', 'diego@costa-este.test', 'Diego Ferrer', 'developer', '02', 'org_admin', 'Desarrollo de proyectos residenciales', '+598 0000 0202', '+598 0000 0202'),
    ('00000000-0000-4000-8000-000000000003', 'sofia@bruma.test', 'Sofía Laborde', 'real_estate_agency', '03', 'org_admin', 'Broker asociada', '+598 0000 0303', null),
    ('00000000-0000-4000-8000-000000000004', 'tomas@puerto-norte.test', 'Tomás Aguirre', 'construction_company', '04', 'org_admin', 'Gerente de proyectos', '+598 0000 0404', '+598 0000 0404'),
    ('00000000-0000-4000-8000-000000000005', 'valentina@lumen.test', 'Valentina Suárez', 'architect', '05', 'org_admin', 'Arquitecta, reciclajes y obra nueva', null, '+598 0000 0505'),
    ('00000000-0000-4000-8000-000000000006', 'federico@atlantico.test', 'Federico Castro', 'investor', '06', 'org_admin', 'Inversión en renta residencial', '+598 0000 0606', null),
    ('00000000-0000-4000-8000-000000000007', 'lucia@pocitos-viejo.test', 'Lucía Pereyra', 'real_estate_agency', '07', 'org_admin', 'Socia gerente', '+598 0000 0707', '+598 0000 0707'),
    ('00000000-0000-4000-8000-000000000008', 'andres@pocitos-viejo.test', 'Andrés Méndez', 'real_estate_agent', '07', 'agent', 'Agente inmobiliario', null, '+598 0000 0808'),
    ('00000000-0000-4000-8000-000000000009', 'camila@carrasco-living.test', 'Camila Olivera', 'real_estate_agency', '08', 'org_admin', 'Propiedades premium en Carrasco', '+598 0000 0909', '+598 0000 0909'),
    ('00000000-0000-4000-8000-000000000010', 'joaquin@malvin-norte.test', 'Joaquín Silva', 'developer', '09', 'org_admin', 'Comercialización de proyectos', '+598 0000 1010', null),
    ('00000000-0000-4000-8000-000000000011', 'paula@malvin-norte.test', 'Paula Benítez', 'developer', '09', 'agent', 'Ventas en pozo', null, '+598 0000 1111'),
    ('00000000-0000-4000-8000-000000000012', 'rodrigo@nd-agentes.test', 'Rodrigo Núñez', 'real_estate_agent', '10', 'org_admin', 'Agente independiente', '+598 0000 1212', '+598 0000 1212'),
    ('00000000-0000-4000-8000-000000000013', 'natalia@nd-agentes.test', 'Natalia Duarte', 'real_estate_agent', '10', 'agent', 'Agente independiente', null, '+598 0000 1313'),
    ('00000000-0000-4000-8000-000000000014', 'gonzalo@atlantico.test', 'Gonzalo Viera', 'investor', '06', 'agent', 'Analista de inversiones', '+598 0000 1414', null),
    ('00000000-0000-4000-8000-000000000015', 'ana@carrasco-living.test', 'Ana Ferreira', 'real_estate_agent', '08', 'agent', 'Agente comercial', null, '+598 0000 1515'),
    ('00000000-0000-4000-8000-000000000099', 'admin@pajarito.test', 'Operación pajarito', 'real_estate_agency', '99', 'org_admin', 'Administración del piloto', null, null)
  ) as t(id, email, name, category, org, role, headline, phone, whatsapp)
  loop
    perform seed_tmp.mk_user(r.id, r.email);
    insert into public.professional_profiles (user_id, display_name, category, organization_id, headline, city, created_at, last_seen_at)
    values (r.id, r.name, r.category::public.professional_category, ('0a000000-0000-4000-8000-0000000000' || r.org)::uuid,
            r.headline, 'Montevideo', now() - interval '90 days', now() - interval '1 day');
    insert into public.organization_memberships (organization_id, user_id, role, is_primary)
    values (('0a000000-0000-4000-8000-0000000000' || r.org)::uuid, r.id, r.role::public.org_role, true);
    insert into public.professional_contacts (user_id, email, phone, whatsapp)
    values (r.id, r.email, r.phone, r.whatsapp);
  end loop;
end $$;

insert into public.platform_admins (user_id) values ('00000000-0000-4000-8000-000000000099');

-- One pending invitation so the admin screen and the onboarding flow have data.
-- Token for local testing: demo-invitation-token-0001
insert into public.invitations (email, display_name, token_hash, category, organization_id, role, invited_by, expires_at, created_at)
values ('nueva@inmobiliaria-demo.test', 'Natalia Demo', encode(extensions.digest('demo-invitation-token-0001', 'sha256'), 'hex'),
        'real_estate_agency', '0a000000-0000-4000-8000-000000000011', 'org_admin', '00000000-0000-4000-8000-000000000099',
        now() + interval '14 days', now() - interval '1 day');

-- ---------- Demands ----------
-- Columns: owner, type, neighborhood, min, max, bedrooms, purpose, stage, requirements, hours_ago, final_status
create table seed_tmp.seed_demands (n int, owner int, ptype text, hood text, bmin numeric, bmax numeric, beds int,
  purpose text, stage text, req text, hours_ago int, final_status text);
insert into seed_tmp.seed_demands values
  ( 1,  7, 'apartment', 'Pocitos', 180000, 220000, 2, 'residence', 'ready', 'Cerca de la rambla, con balcón. Gastos comunes moderados.', 3, 'active'),
  ( 2,  9, 'house', 'Carrasco', 750000, 900000, 4, 'residence', 'ready', 'Con jardín y parrillero. Preferentemente en zona sur de Carrasco.', 6, 'active'),
  ( 3,  6, 'apartment', 'Punta Carretas', null, 450000, 3, 'investment', 'pre_construction', 'Proyecto con buena rentabilidad esperada para alquiler a largo plazo.', 10, 'active'),
  ( 4, 12, 'apartment', 'Parque Miramar', 250000, 320000, 2, 'residence', 'any', 'Preferentemente con terraza, garaje y buena iluminación natural.', 20, 'active'),
  ( 5,  3, 'apartment', 'Malvín', 140000, 180000, 1, 'investment', 'under_construction', 'Monoambiente o un dormitorio, entrega en menos de 18 meses.', 30, 'active'),
  ( 6, 15, 'house', 'Malvín', 320000, 400000, 3, 'residence', 'ready', 'Casa con patio, cerca de colegios.', 40, 'active'),
  ( 7,  1, 'apartment', 'Buceo', 200000, 260000, 2, 'either', 'ready', 'Con garaje. Puede requerir reciclaje menor.', 52, 'active'),
  ( 8,  8, 'apartment', 'Pocitos', 300000, 380000, 3, 'residence', 'ready', 'Piso alto, vista al mar deseable.', 70, 'active'),
  ( 9,  6, 'building', 'Cordón', 600000, 1000000, null, 'investment', 'ready', 'Edificio pequeño para reciclar y alquilar por unidades.', 90, 'active'),
  (10, 13, 'apartment', 'Punta Carretas', 380000, 420000, 2, 'residence', 'ready', 'Con amenities y seguridad 24 horas.', 120, 'active'),
  (11, 14, 'apartment', 'Parque Batlle', 150000, 200000, 2, 'investment', 'pre_construction', 'Preventa con plan de pagos.', 140, 'active'),
  (12,  9, 'house', 'Carrasco', null, 1000000, 5, 'residence', 'ready', 'Casa amplia con piscina, lote grande.', 160, 'active'),
  (13,  7, 'apartment', 'Pocitos', 120000, 150000, 1, 'investment', 'any', 'Para renta, cerca de transporte.', 200, 'active'),
  (14,  4, 'land', 'Buceo', 300000, 500000, null, 'investment', null, 'Terreno apto para edificio de altura media.', 230, 'active'),
  (15,  1, 'apartment', 'Parque Miramar', 280000, 300000, 2, 'residence', 'ready', 'Cerca de la rambla, con cochera.', 260, 'active'),
  (16, 12, 'office', 'Ciudad Vieja', 100000, 160000, null, 'investment', 'ready', 'Oficina con renta actual.', 300, 'active'),
  (17,  3, 'apartment', 'Carrasco', 400000, 550000, 3, 'residence', 'under_construction', 'Proyecto nuevo, con dos lugares de garaje.', 340, 'active'),
  (18,  8, 'apartment', 'Malvín', 220000, 260000, 2, 'residence', 'ready', 'Frente al mar o a una cuadra.', 400, 'active'),
  (19, 15, 'apartment', 'Buceo', 170000, 210000, 2, 'either', 'pre_construction', 'Con amenities, entrega 2028.', 480, 'active'),
  (20, 13, 'house', 'Punta Gorda', 450000, 600000, 4, 'residence', 'ready', 'Casa con vista despejada.', 600, 'active'),
  (21,  1, 'apartment', 'Pocitos', 250000, 290000, 2, 'residence', 'ready', 'Cerca de Kibón.', 900, 'closed'),
  (22,  9, 'house', 'Carrasco', 650000, 700000, 4, 'residence', 'ready', 'Con dependencia de servicio.', 1000, 'closed'),
  (23,  6, 'apartment', 'Punta Carretas', 200000, 240000, 1, 'investment', 'pre_construction', 'Unidades chicas para renta.', 1200, 'closed'),
  (24,  7, 'apartment', 'Parque Miramar', 310000, 350000, 3, 'residence', 'ready', 'Con terraza.', 1400, 'closed'),
  (25, 12, 'apartment', 'Malvín', 130000, 160000, 1, 'investment', 'ready', 'Con renta vigente.', 1600, 'closed'),
  (26,  3, 'house', 'Buceo', 280000, 340000, 3, 'residence', 'ready', 'Casa en PH.', 1800, 'closed'),
  (27,  8, 'apartment', 'Pocitos', 500000, 650000, 3, 'residence', 'ready', 'Penthouse.', 2000, 'archived'),
  (28, 14, 'commercial', 'Cordón', 150000, 250000, null, 'investment', 'ready', 'Local comercial en esquina.', 2200, 'archived'),
  (29,  1, 'apartment', 'Carrasco', 350000, 420000, 2, 'residence', 'ready', 'Borrador: confirmar presupuesto con el cliente.', 0, 'draft'),
  (30, 13, 'house', 'Parque Miramar', 380000, 450000, 3, 'residence', 'any', 'Borrador pendiente.', 0, 'draft');

do $$
declare r record; v_id uuid; v_owner uuid;
begin
  for r in select * from seed_tmp.seed_demands order by n loop
    v_owner := ('00000000-0000-4000-8000-0000000000' || lpad(r.owner::text, 2, '0'))::uuid;
    perform seed_tmp.act_as(v_owner);
    v_id := public.create_demand(r.ptype::public.property_type, 'Montevideo', r.hood, r.bmax, r.bmin, 'USD', r.beds,
      r.purpose::public.demand_purpose, r.stage::public.development_stage, r.req, r.final_status <> 'draft',
      ('d0000000-0000-4000-8000-0000000000' || lpad(r.n::text, 2, '0'))::uuid);
    update public.demands set published_at = case when r.final_status = 'draft' then null else now() - make_interval(hours => r.hours_ago) end,
      created_at = now() - make_interval(hours => r.hours_ago + 1)
    where id = v_id;
    update seed_tmp.seed_demands set req = v_id::text where n = r.n;
  end loop;
end $$;

-- ---------- Proposals ----------
-- Columns: demand n, proposer, message, target state.
create table seed_tmp.seed_proposals (dn int, proposer int, msg text, target text, reply text);
insert into seed_tmp.seed_proposals values
  ( 1,  2, 'Tenemos un 2 dormitorios a estrenar en Pocitos con balcón al frente. Podemos enviar la ficha completa.', 'matched', 'Interesante, coincide con lo que busca el cliente. Avancemos.'),
  ( 1, 10, 'Proyecto en Pocitos con entrega inmediata, dos dormitorios y balcón.', 'proposal_sent', null),
  ( 2,  4, 'Casa de 4 dormitorios en Carrasco Sur, terminada en 2025, con jardín y parrillero.', 'interest_confirmed', 'Nos interesa, ¿tiene garaje doble?'),
  ( 3, 10, 'Proyecto en pozo en Punta Carretas con unidades de 3 dormitorios y renta estimada atractiva.', 'awaiting_acceptance', 'Nos interesa recibir más detalle.'),
  ( 3,  2, 'Unidades de 3 dormitorios en desarrollo con entrega 2027.', 'declined', 'Gracias, el cliente prefiere otra zona.'),
  ( 4,  2, 'Tenemos un apartamento de 2 dormitorios en Parque Miramar con terraza y garaje.', 'matched', 'Perfecto, avancemos.'),
  ( 4,  9, 'Apartamento en Parque Miramar, 2 dormitorios, a 2 cuadras de la rambla.', 'proposal_sent', null),
  ( 5, 11, 'Monoambientes en Malvín con entrega en 12 meses y financiación.', 'proposal_sent', null),
  ( 6,  5, 'Casa reciclada por nuestro estudio en Malvín, 3 dormitorios y patio.', 'interest_confirmed', 'Me interesa. ¿Está disponible para visitar?'),
  ( 7, 12, 'Apartamento en Buceo con garaje, requiere pintura.', 'withdrawn', null),
  ( 8,  7, 'Piso 9 en Pocitos con vista al mar, 3 dormitorios.', 'proposal_sent', null),
  ( 9,  4, 'Edificio de 6 unidades en Cordón para reciclar.', 'matched', 'Muy interesante para nuestro fondo.'),
  (10, 10, 'Unidades con amenities en Punta Carretas, entrega inmediata.', 'proposal_sent', null),
  (12,  1, 'Casa en Carrasco con piscina y lote de 1.200 m2.', 'interest_confirmed', 'Interesa, coordinemos.'),
  (15,  2, 'Apartamento de 2 dormitorios en Parque Miramar con cochera.', 'proposal_sent', null),
  (17, 10, 'Proyecto nuevo en Carrasco con dos garajes por unidad.', 'awaiting_acceptance', 'Avancemos.'),
  (21,  7, 'Apartamento cerca de Kibón con 2 dormitorios.', 'matched', 'Coincide con el pedido.'),
  (22,  3, 'Casa con dependencia en Carrasco.', 'cancelled', null),
  (24,  9, 'Apartamento con terraza en Parque Miramar.', 'declined', 'No coincide el presupuesto.');

do $$
declare r record; v_d public.demands; v_p uuid; v_prop uuid; i int := 0;
begin
  for r in select * from seed_tmp.seed_proposals loop
    i := i + 1;
    select * into v_d from public.demands where id = (select req::uuid from seed_tmp.seed_demands where n = r.dn);
    v_prop := ('00000000-0000-4000-8000-0000000000' || lpad(r.proposer::text, 2, '0'))::uuid;
    -- closed demands get their proposals while still active
    if v_d.status <> 'active' then update public.demands set status = 'active', closed_at = null where id = v_d.id; end if;
    perform seed_tmp.act_as(v_prop);
    v_p := public.submit_proposal(v_d.id, r.msg, ('e0000000-0000-4000-8000-0000000000' || lpad(i::text, 2, '0'))::uuid);
    if r.target in ('interest_confirmed', 'awaiting_acceptance', 'matched') then
      perform seed_tmp.act_as(v_d.owner_id);
      perform public.respond_to_proposal(v_p, 'interest', r.reply);
    elsif r.target = 'declined' then
      perform seed_tmp.act_as(v_d.owner_id);
      perform public.respond_to_proposal(v_p, 'decline', r.reply);
    elsif r.target = 'withdrawn' then
      perform public.withdraw_proposal(v_p);
    end if;
    if r.target in ('awaiting_acceptance', 'matched') then
      perform seed_tmp.act_as(v_prop);
      perform public.accept_proposal(v_p);
    end if;
    if r.target = 'matched' then
      perform seed_tmp.act_as(v_d.owner_id);
      perform public.accept_proposal(v_p);
    end if;
    update public.proposals set created_at = v_d.published_at + interval '2 hours', updated_at = v_d.published_at + interval '5 hours'
    where id = v_p and v_d.published_at + interval '5 hours' < now();
    update public.matches set created_at = v_d.published_at + interval '6 hours' where proposal_id = v_p and v_d.published_at + interval '6 hours' < now();
  end loop;
end $$;

-- Apply final demand states (closing cancels still-open proposals, as in production).
do $$
declare r record;
begin
  for r in select * from seed_tmp.seed_demands where final_status in ('closed', 'archived') loop
    perform seed_tmp.act_as(('00000000-0000-4000-8000-0000000000' || lpad(r.owner::text, 2, '0'))::uuid);
    update public.demands set status = 'active' where id = r.req::uuid and status <> 'active';
    if r.final_status = 'closed' then perform public.close_demand(r.req::uuid); else perform public.archive_demand(r.req::uuid); end if;
    update public.demands set closed_at = published_at + interval '3 days' where id = r.req::uuid;
  end loop;
end $$;

-- A report for the moderation queue.
select seed_tmp.act_as('00000000-0000-4000-8000-000000000003');
select public.report_demand((select req::uuid from seed_tmp.seed_demands where n = 13), 'duplicate', 'Parece repetido con otro pedido de la misma inmobiliaria.');

-- Mark older notifications as read so unread counts look realistic.
update public.notifications n set created_at = p.updated_at from public.proposals p where p.id = n.proposal_id and p.updated_at < now() - interval '1 minute';
update public.notifications set read_at = now() where created_at < now() - interval '2 days';
-- Spread audit timestamps to match the backdated activity.
update public.audit_events e set created_at = coalesce((select d.published_at from public.demands d where d.id = e.entity_id), e.created_at)
where e.entity_type = 'demand' and e.action = 'demand.published';

select set_config('request.jwt.claims', '', false), set_config('request.jwt.claim.sub', '', false);

drop schema seed_tmp cascade;
