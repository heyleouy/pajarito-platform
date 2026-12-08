#!/usr/bin/env python3
"""
Generates supabase/fixtures/demo.sql: an OPTIONAL, fictional demo marketplace for local demos.

  python3 scripts/gen-demo-seed.py   # rewrites supabase/fixtures/demo.sql (deterministic)
  pnpm db:seed:demo                  # loads it (password from SEED_DEMO_PASSWORD in .env)

Shape (see docs/DECISIONS.md, demo data):
  - 50 professionals looking for property (investors and buyers' agents), each publishing one demand:
    35 in Montevideo, 15 in Ciudad de la Costa.
  - 100 professionals offering property (developers, builders, agencies, architects).
  - 150 offers, sent as proposals to matching demands: 100 in Montevideo, 50 in Ciudad de la Costa.
Every person, organization, e-mail (.test) and project is invented. No phone numbers.
Demands and proposals go through the real RPCs, so the data obeys the app's business rules.
"""
import random
from pathlib import Path

rng = random.Random(2026)
OUT = Path(__file__).resolve().parent.parent / "supabase" / "fixtures" / "demo.sql"

FIRST = ["Agustina", "Martín", "Valeria", "Nicolás", "Camila", "Santiago", "Florencia", "Matías", "Lucía", "Federico",
         "Carolina", "Diego", "Mariana", "Joaquín", "Sofía", "Pablo", "Victoria", "Gonzalo", "Natalia", "Facundo",
         "Andrea", "Rodrigo", "Paula", "Sebastián", "Cecilia", "Ignacio", "Daniela", "Emiliano", "Gabriela", "Tomás",
         "Verónica", "Bruno", "Lorena", "Maximiliano", "Silvana", "Alejandro", "Inés", "Leandro", "Rosario", "Germán"]
LAST = ["Rodríguez", "González", "Fernández", "Pereira", "Martínez", "Silva", "Sosa", "Suárez", "López", "Díaz",
        "Castro", "Méndez", "Núñez", "Olivera", "Acosta", "Ramos", "Benítez", "Cabrera", "Techera", "Correa",
        "Viera", "Píriz", "Larrosa", "Bentancor", "Ferreira", "Machado", "Cardozo", "Da Silva", "Rivero", "Barrios"]

MVD = ["Pocitos", "Punta Carretas", "Carrasco", "Buceo", "Malvín", "Parque Batlle", "Cordón", "Centro", "Parque Rodó",
       "Tres Cruces", "La Blanqueada", "Prado", "Punta Gorda", "Parque Miramar", "Aguada", "Unión", "Palermo", "Barrio Sur"]
COSTA = ["Solymar", "Lagomar", "El Pinar", "Shangrilá", "San José de Carrasco", "Lomas de Solymar", "Parque de Solymar",
         "Médanos de Solymar", "Colinas de Solymar", "Barra de Carrasco", "Montes de Solymar", "Parque Carrasco"]

# Invented organization names (no real companies).
SEEKER_ORGS = [
    ("Grupo Inversor Horizonte Sur", "investment_group"), ("Capital Rambla Inversiones", "investment_group"),
    ("Fondo Ceibo Renta", "investment_group"), ("Inversiones Tres Puentes", "investment_group"),
    ("Brújula Family Office", "investment_group"), ("Inmobiliaria Puerto Escondido", "agency"),
    ("Agentes del Prado", "agency"), ("Casas & Familias Inmobiliaria", "agency"), ("Inmobiliaria Arenas Claras", "agency"),
    ("Compradores Asociados", "agency"), ("Red Hogar Este", "agency"), ("Estudio Inmobiliario Ombú", "agency"),
]
OFFER_ORGS = [
    ("Desarrollos Altamira", "developer"), ("Torres del Sur Desarrollos", "developer"), ("Nativa Desarrollos", "developer"),
    ("Proyectos Bahía Clara", "developer"), ("Desarrollos Ceibal Norte", "developer"), ("Urbana Ocho Desarrollos", "developer"),
    ("Desarrollos Lomas Verdes", "developer"), ("Costa Nueva Proyectos", "developer"), ("Médanos Desarrollos", "developer"),
    ("Constructora Piedra Alta", "construction_company"), ("Obras del Litoral", "construction_company"),
    ("Constructora Faro Blanco", "construction_company"), ("Constructora Arroyo Seco", "construction_company"),
    ("Inmobiliaria Sur Profundo", "agency"), ("Inmobiliaria Brisa Marina", "agency"), ("Punto Norte Propiedades", "agency"),
    ("Inmobiliaria Las Acacias", "agency"), ("Propiedades del Este Costero", "agency"), ("Inmobiliaria Pinar Alto", "agency"),
    ("Inmobiliaria Rambla Clara", "agency"), ("Casa Lagomar Propiedades", "agency"), ("Solymar Hogares", "agency"),
    ("Estudio Trama Arquitectura", "architecture_studio"), ("Estudio Patio Arquitectos", "architecture_studio"),
    ("Taller Luz Sur", "architecture_studio"), ("Corredores Independientes Asociados", "independent"),
]
CATEGORY = {"investment_group": "investor", "agency": "real_estate_agency", "developer": "developer",
            "construction_company": "construction_company", "architecture_studio": "architect", "independent": "real_estate_agent"}
PROJECTS = ["Altos", "Mirador", "Terrazas", "Vista", "Jardines", "Residencias", "Puerto", "Brisas", "Plaza", "Atrio", "Faro", "Alameda"]

def slug(s: str) -> str:
    table = str.maketrans("áéíóúñü &", "aeiounu--")
    return "".join(c for c in s.lower().translate(table) if c.isalnum() or c == "-").strip("-")

def q(s) -> str:
    return "null" if s is None else "'" + str(s).replace("'", "''") + "'"

def money(n: int) -> str:
    return f"USD {n:,}".replace(",", ".")

def round_k(n: float, k: int = 5000) -> int:
    return int(round(n / k) * k)

# ---------- People ----------
used = set()
def person():
    while True:
        name = f"{rng.choice(FIRST)} {rng.choice(LAST)}"
        if name not in used:
            used.add(name)
            return name

orgs, people = [], []  # people: dict(id, name, email, org, role, category, headline, side)
for i, (name, kind) in enumerate(SEEKER_ORGS + OFFER_ORGS, start=1):
    orgs.append({"n": i, "name": name, "kind": kind, "side": "seek" if i <= len(SEEKER_ORGS) else "offer",
                 "city": "Ciudad de la Costa" if any(w in name for w in ("Lagomar", "Solymar", "Pinar", "Médanos", "Costa", "Arenas")) else "Montevideo"})

def add_people(side: str, count: int):
    pool = [o for o in orgs if o["side"] == side]
    for k in range(count):
        org = pool[k % len(pool)]
        first_in_org = not any(p["org"] == org["n"] for p in people)
        name = person()
        cat = CATEGORY[org["kind"]]
        if not first_in_org and org["kind"] == "agency":
            cat = "real_estate_agent"
        role = "org_admin" if first_in_org else ("sales_executive" if org["kind"] in ("developer", "construction_company") else "agent")
        headline = {
            "investor": "Inversión en vivienda promovida y renta", "real_estate_agency": "Dirección comercial",
            "real_estate_agent": "Agente inmobiliario", "developer": "Comercialización de proyectos",
            "construction_company": "Ventas de obra nueva", "architect": "Arquitectura, reciclajes y obra nueva",
        }[cat]
        pid = len(people) + 1
        email = f"{slug(name.split()[0])}.{slug(name.split()[-1])}{pid}@{slug(org['name'])[:24]}.demo.test"
        people.append({"id": f"de000000-0000-4000-8000-{pid:012d}", "n": pid, "name": name, "email": email, "org": org["n"],
                       "role": role, "category": cat, "headline": headline, "side": side, "city": org["city"]})

add_people("seek", 50)
add_people("offer", 100)
seekers = [p for p in people if p["side"] == "seek"]
offerers = [p for p in people if p["side"] == "offer"]

# ---------- Demands (50) ----------
REQ = {
    ("apartment", "investment", "pre_construction"): [
        "Inversor con capital disponible busca unidades en pozo bajo vivienda promovida, para renta a largo plazo.",
        "Buscamos 2 o 3 unidades en preventa con plan de pagos y entrega en menos de 30 meses.",
        "Interés en monoambientes o un dormitorio en pozo, con buena demanda de alquiler en la zona.",
    ],
    ("apartment", "residence", "ready"): [
        "Pareja con financiación aprobada busca apartamento luminoso, con garaje y gastos comunes moderados.",
        "Cliente con fondos propios busca vivienda para mudarse en menos de tres meses.",
        "Busca piso alto con balcón, preferentemente cerca de la rambla.",
    ],
    ("house", "residence", "ready"): [
        "Familia con capital propio busca casa con jardín y parrillero, cerca de colegios.",
        "Busca casa en una planta, con garaje para dos autos y patio.",
        "Cliente vende su apartamento y compra casa con fondo amplio para chicos y mascotas.",
    ],
    ("house", "residence", "under_construction"): [
        "Interesa casa a estrenar en barrio abierto o privado, con entrega en el próximo año.",
    ],
    ("land", "investment", None): ["Terreno apto para desarrollo de viviendas en régimen promovido."],
    ("building", "investment", "ready"): ["Edificio pequeño para reciclar y alquilar por unidades."],
}
mvd_mix = ([("apartment", "investment", "pre_construction")] * 14 + [("apartment", "residence", "ready")] * 9
           + [("house", "residence", "ready")] * 8 + [("land", "investment", None)] * 2 + [("building", "investment", "ready")] * 2)
costa_mix = ([("house", "residence", "ready")] * 8 + [("house", "residence", "under_construction")] * 3
             + [("apartment", "investment", "pre_construction")] * 3 + [("land", "investment", None)] * 1)
BUDGET = {
    "apartment": {"investment": (95000, 240000), "residence": (160000, 450000)},
    "house": {"residence": (180000, 750000)},
    "land": {"investment": (150000, 600000)},
    "building": {"investment": (500000, 1200000)},
}
rng.shuffle(mvd_mix)
rng.shuffle(costa_mix)
demands = []
for k, s in enumerate(seekers):
    city = "Montevideo" if k < 35 else "Ciudad de la Costa"
    ptype, purpose, stage = (mvd_mix if k < 35 else costa_mix)[k if k < 35 else k - 35]
    hood = rng.choice(MVD if city == "Montevideo" else COSTA)
    lo, hi = BUDGET[ptype][purpose]
    bmax = round_k(rng.uniform(lo, hi) * (0.75 if city != "Montevideo" and ptype != "house" else 1))
    bmin = round_k(bmax * rng.uniform(0.7, 0.9)) if rng.random() < 0.7 else None
    beds = None if ptype in ("land", "building") else rng.choice([1, 2, 2, 3] if ptype == "apartment" else [2, 3, 3, 4])
    if purpose == "investment" and ptype == "apartment":
        beds = rng.choice([None, 1, 1, 2])
    demands.append({"n": k + 1, "owner": s, "city": city, "hood": hood, "ptype": ptype, "purpose": purpose, "stage": stage,
                    "bmin": bmin, "bmax": bmax, "beds": beds, "req": rng.choice(REQ[(ptype, purpose, stage)]),
                    "hours_ago": rng.randint(2, 24 * 40)})

# ---------- Offers (150 proposals) ----------
def offer_text(d, o):
    price = round_k(d["bmax"] * rng.uniform(0.82, 1.0), 1000)
    hood = d["hood"] if rng.random() < 0.6 else rng.choice(MVD if d["city"] == "Montevideo" else COSTA)
    beds = d["beds"] or rng.choice([1, 2, 3])
    m2 = {1: rng.randint(38, 55), 2: rng.randint(58, 85), 3: rng.randint(85, 130), 4: rng.randint(130, 220)}[min(beds, 4)]
    name = f"{rng.choice(PROJECTS)} {hood}"
    cat = o["category"]
    if d["ptype"] == "apartment" and d["stage"] == "pre_construction":
        return (f"Proyecto {name}, en pozo bajo vivienda promovida. Unidades de {beds} dormitorio{'s' if beds > 1 else ''} "
                f"desde {money(price)}, {m2} m2. Entrega estimada {rng.choice(['2027', '2028'])}, plan de pagos en cuotas durante la obra. "
                f"Renta estimada de {rng.choice(['5,2', '5,6', '6,1', '6,4'])} % anual.")
    if d["ptype"] == "apartment":
        return (f"Apartamento en {hood} de {beds} dormitorio{'s' if beds > 1 else ''}, {m2} m2, "
                f"{rng.choice(['con garaje', 'con balcón al frente', 'piso alto con vista', 'reciclado a nuevo'])}. "
                f"Valor {money(price)}. {'Lo comercializamos en exclusiva.' if cat in ('real_estate_agency', 'real_estate_agent') else 'Disponible para visitar esta semana.'}")
    if d["ptype"] == "house":
        lot = rng.randint(300, 900) if d["city"] != "Montevideo" else rng.randint(250, 700)
        state = "a estrenar, entrega en seis meses" if d["stage"] == "under_construction" else rng.choice(["en excelente estado", "reciclada en 2024", "con piscina"])
        return (f"Casa en {hood}, {beds} dormitorios, {m2 + 40} m2 en terreno de {lot} m2, {state}. "
                f"{rng.choice(['Jardín con parrillero.', 'Garaje para dos autos.', 'A pocas cuadras de la playa.', 'Barrio tranquilo, cerca de colegios.'])} "
                f"Precio {money(price)}.")
    if d["ptype"] == "land":
        return f"Terreno en {hood} de {rng.randint(400, 1500)} m2, frente de {rng.randint(12, 30)} metros, apto para viviendas promovidas. Precio {money(price)}."
    return f"Edificio en {hood} con {rng.randint(4, 9)} unidades para reciclar, {rng.randint(350, 900)} m2 construidos. Precio {money(price)}."

offers = []  # (demand, offerer, text)
counts = {d["n"]: 0 for d in demands}
# Every offerer publishes at least one offer; local organizations go first in their own city.
slots = sorted(offerers, key=lambda o: o["city"] != "Ciudad de la Costa") + offerers[:50]
taken = set()
for city, total in (("Ciudad de la Costa", 50), ("Montevideo", 100)):
    city_demands = [d for d in demands if d["city"] == city]
    for _ in range(total):
        d = min(city_demands, key=lambda x: (counts[x["n"]], x["n"]))
        o = next(o for o in slots if (d["n"], o["n"]) not in taken)
        slots.remove(o)
        taken.add((d["n"], o["n"]))
        offers.append((d, o, offer_text(d, o)))
        counts[d["n"]] += 1

REPLIES_YES = ["Nos interesa, ¿podemos coordinar una visita?", "Coincide con lo que busca el cliente. Avancemos.",
               "Interesa. ¿Tienen planos y plan de pagos?", "Muy interesante para nuestra cartera."]
REPLIES_NO = ["Gracias, el cliente prefiere otra zona.", "Por ahora no coincide con el presupuesto.", "Gracias, ya avanzamos con otra opción."]
states = []
for k, _ in enumerate(offers):
    r = rng.random()
    states.append("matched" if r < 0.08 else "awaiting_acceptance" if r < 0.13 else "interest_confirmed" if r < 0.35
                  else "declined" if r < 0.45 else "proposal_sent")

# ---------- SQL ----------
L = []
w = L.append
w("-- pajarito DEMO DATA (optional, local demos only). FICTIONAL: people, organizations, e-mails (.demo.test) and")
w("-- projects are invented; there are no phone numbers. GENERATED by scripts/gen-demo-seed.py: edit the generator, not this file.")
w("-- Load with `pnpm db:seed:demo` (needs SEED_DEMO_PASSWORD in .env). Not loaded by db:seed, db:reset or the test suites.")
w(f"-- {len(seekers)} seekers · {len(offerers)} offerers · {len(demands)} demands · {len(offers)} offers "
  f"({sum(1 for d, _, _ in offers if d['city'] == 'Montevideo')} Montevideo, {sum(1 for d, _, _ in offers if d['city'] != 'Montevideo')} Ciudad de la Costa).")
w("\\set ON_ERROR_STOP on")
w("select set_config('seed.demo_password', :'demo_password', false);")
w("begin;")
w("do $$ begin if exists (select 1 from auth.users where email like '%.demo.test') then raise exception 'Demo data is already loaded. Run pnpm db:unseed:demo first to load it again.'; end if; end $$;")
w("create schema demo_tmp;")
w("""create function demo_tmp.act_as(p_id uuid) returns void language sql as $f$
  select set_config('request.jwt.claims', json_build_object('sub', p_id, 'role', 'authenticated')::text, true);
  select set_config('request.jwt.claim.sub', p_id::text, true);
$f$;""")
w("insert into public.organizations (id, name, kind, city) values")
w(",\n".join(f"  ('0d000000-0000-4000-8000-{o['n']:012d}', {q(o['name'])}, '{o['kind']}', {q(o['city'])})" for o in orgs) + ";")
w("create table demo_tmp.people (id uuid, email text, name text, category text, org int, role text, headline text, city text);")
w("insert into demo_tmp.people values")
w(",\n".join(f"  ('{p['id']}', {q(p['email'])}, {q(p['name'])}, '{p['category']}', {p['org']}, '{p['role']}', {q(p['headline'])}, {q(p['city'])})" for p in people) + ";")
w("""insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change, email_change_token_current,
  phone_change, phone_change_token, reauthentication_token)
select '00000000-0000-0000-0000-000000000000', p.id, 'authenticated', 'authenticated', p.email,
  extensions.crypt(current_setting('seed.demo_password'), extensions.gen_salt('bf')), now() - interval '60 days',
  '{"provider":"email","providers":["email"]}', '{}', now() - interval '60 days', now(), '', '', '', '', '', '', '', ''
from demo_tmp.people p;
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), p.id, p.id::text, jsonb_build_object('sub', p.id::text, 'email', p.email, 'email_verified', true), 'email', now(), now() - interval '60 days', now()
from demo_tmp.people p;
insert into public.professional_profiles (user_id, display_name, category, organization_id, headline, city, created_at, last_seen_at)
select p.id, p.name, p.category::public.professional_category, ('0d000000-0000-4000-8000-' || lpad(p.org::text, 12, '0'))::uuid,
  p.headline, p.city, now() - interval '60 days', now() - make_interval(hours => (random() * 96)::int)
from demo_tmp.people p;
insert into public.organization_memberships (organization_id, user_id, role, is_primary)
select ('0d000000-0000-4000-8000-' || lpad(p.org::text, 12, '0'))::uuid, p.id, p.role::public.org_role, true from demo_tmp.people p;
insert into public.professional_contacts (user_id, email) select p.id, p.email from demo_tmp.people p;""")
w("create table demo_tmp.demands (n int, owner uuid, city text, hood text, ptype text, purpose text, stage text, bmin numeric, bmax numeric, beds int, req text, hours_ago int, id uuid);")
w("insert into demo_tmp.demands values")
w(",\n".join(f"  ({d['n']}, '{d['owner']['id']}', {q(d['city'])}, {q(d['hood'])}, '{d['ptype']}', '{d['purpose']}', {q(d['stage'])}, "
             f"{d['bmin'] if d['bmin'] else 'null'}, {d['bmax']}, {d['beds'] if d['beds'] is not None else 'null'}, {q(d['req'])}, {d['hours_ago']}, null)" for d in demands) + ";")
w("""do $$
declare r record; v_id uuid;
begin
  for r in select * from demo_tmp.demands order by n loop
    perform demo_tmp.act_as(r.owner);
    v_id := public.create_demand(r.ptype::public.property_type, r.city, r.hood, r.bmax, r.bmin, 'USD', r.beds,
      r.purpose::public.demand_purpose, r.stage::public.development_stage, r.req, true,
      ('dd000000-0000-4000-8000-' || lpad(r.n::text, 12, '0'))::uuid);
    update public.demands set published_at = now() - make_interval(hours => r.hours_ago), created_at = now() - make_interval(hours => r.hours_ago + 1) where id = v_id;
    update demo_tmp.demands set id = v_id where n = r.n;
  end loop;
end $$;""")
w("create table demo_tmp.offers (k int, dn int, proposer uuid, msg text, target text, reply text);")
w("insert into demo_tmp.offers values")
rows = []
for k, ((d, o, text), st) in enumerate(zip(offers, states), start=1):
    reply = rng.choice(REPLIES_NO) if st == "declined" else rng.choice(REPLIES_YES) if st != "proposal_sent" else None
    rows.append(f"  ({k}, {d['n']}, '{o['id']}', {q(text)}, '{st}', {q(reply)})")
w(",\n".join(rows) + ";")
w("""do $$
declare r record; v_d public.demands; v_p uuid; v_at timestamptz;
begin
  for r in select * from demo_tmp.offers order by k loop
    select * into v_d from public.demands where id = (select id from demo_tmp.demands where n = r.dn);
    perform demo_tmp.act_as(r.proposer);
    v_p := public.submit_proposal(v_d.id, r.msg, ('ee000000-0000-4000-8000-' || lpad(r.k::text, 12, '0'))::uuid);
    if r.target in ('interest_confirmed', 'awaiting_acceptance', 'matched') then
      perform demo_tmp.act_as(v_d.owner_id);
      perform public.respond_to_proposal(v_p, 'interest', r.reply);
    elsif r.target = 'declined' then
      perform demo_tmp.act_as(v_d.owner_id);
      perform public.respond_to_proposal(v_p, 'decline', r.reply);
    end if;
    if r.target in ('awaiting_acceptance', 'matched') then
      perform demo_tmp.act_as(r.proposer);
      perform public.accept_proposal(v_p);
    end if;
    if r.target = 'matched' then
      perform demo_tmp.act_as(v_d.owner_id);
      perform public.accept_proposal(v_p);
    end if;
    -- Backdate activity inside the demand's lifetime.
    v_at := least(v_d.published_at + make_interval(hours => 1 + (r.k % 20)), now() - interval '10 minutes');
    update public.proposals set created_at = v_at, updated_at = v_at + interval '3 hours' where id = v_p and v_at + interval '3 hours' < now();
    update public.matches set created_at = v_at + interval '4 hours' where proposal_id = v_p and v_at + interval '4 hours' < now();
  end loop;
end $$;""")
w("update public.notifications n set created_at = p.updated_at from public.proposals p where p.id = n.proposal_id and n.user_id in (select id from demo_tmp.people);")
w("update public.notifications set read_at = now() where created_at < now() - interval '2 days' and user_id in (select id from demo_tmp.people);")
w("""-- Audit events get the backdated time of what they record.
update public.audit_events e set created_at = d.published_at from public.demands d
  where e.entity_type = 'demand' and e.entity_id = d.id and e.action = 'demand.published' and e.actor_id in (select id from demo_tmp.people);
update public.audit_events e set created_at = p.created_at from public.proposals p
  where e.entity_type = 'proposal' and e.entity_id = p.id and e.action = 'proposal.submitted' and e.actor_id in (select id from demo_tmp.people);
update public.audit_events e set created_at = p.updated_at from public.proposals p
  where e.entity_type = 'proposal' and e.entity_id = p.id and e.action <> 'proposal.submitted' and e.actor_id in (select id from demo_tmp.people);
update public.audit_events e set created_at = m.created_at from public.matches m
  where e.entity_type = 'match' and e.entity_id = m.id and e.actor_id in (select id from demo_tmp.people);""")
w("select set_config('request.jwt.claims', '', true), set_config('request.jwt.claim.sub', '', true);")
w("drop schema demo_tmp cascade;")
w("commit;")
OUT.write_text("\n".join(L) + "\n", encoding="utf-8")
print(f"wrote {OUT.relative_to(OUT.parents[2])}: {len(people)} people, {len(demands)} demands, {len(offers)} offers")
