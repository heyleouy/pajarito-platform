#!/usr/bin/env python3
"""
Generates supabase/fixtures/demo.sql: an OPTIONAL, fictional demo marketplace for local demos.

  python3 scripts/gen-demo-seed.py   # rewrites supabase/fixtures/demo.sql (deterministic)
  pnpm db:seed:demo                  # loads it (password from SEED_DEMO_PASSWORD in .env)

Shape (see docs/DECISIONS.md, demo data):
  - 50 professionals looking for property (investors and buyers' agents), each publishing one demand:
    28 in Montevideo, 10 in Ciudad de la Costa, 12 in Maldonado (Punta del Este, La Barra, José Ignacio, ...).
  - 100 professionals offering property (developers, builders, agencies, architects).
  - 150 offers, sent as proposals to matching demands: 80 Montevideo, 30 Ciudad de la Costa, 40 Maldonado.
  - Budgets follow a price tier per neighborhood (see TIER_OF and PRICE), in plausible 2026 USD.
  - Publication times are relative to load time: at least 6 demands in the last 24 hours, 22 in the last 7 days.
Every person, organization, e-mail (.test) and project is invented. No phone numbers.
Demands and proposals go through the real RPCs, so the data obeys the app's business rules.
"""
import collections
import math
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
# City and neighborhood are free text in the app (demand form datalist), stored as typed. Maldonado is the department
# seat and the city the demand form shows; Punta del Este zones carry their name in the neighborhood.
MALDONADO = ["Península (Punta del Este)", "Playa Brava (Punta del Este)", "Playa Mansa (Punta del Este)",
             "Aidy Grill (Punta del Este)", "San Rafael (Punta del Este)", "La Barra", "Manantiales", "José Ignacio",
             "Pinares", "Maldonado Centro", "Piriápolis"]
HOODS = {"Montevideo": MVD, "Ciudad de la Costa": COSTA, "Maldonado": MALDONADO}
REGION = {"Montevideo": "Montevideo", "Ciudad de la Costa": "Ciudad de la Costa", "Maldonado": "Maldonado", "Punta del Este": "Maldonado"}

# Price tier per neighborhood: ultra > luxury > premium > upper > mid > afford.
TIER_OF = {
    **{h: "premium" for h in ("Carrasco", "Punta Carretas", "Pocitos", "Punta Gorda")},
    **{h: "mid" for h in ("Malvín", "Buceo", "Parque Rodó", "Parque Batlle", "Tres Cruces", "Parque Miramar")},
    **{h: "afford" for h in ("Cordón", "Centro", "La Blanqueada", "Prado", "Aguada", "Unión", "Palermo", "Barrio Sur")},
    **{h: "afford" for h in COSTA},
    **{h: "mid" for h in ("El Pinar", "Parque Carrasco", "Barra de Carrasco", "San José de Carrasco")},
    "José Ignacio": "ultra",
    **{h: "luxury" for h in ("Península (Punta del Este)", "Playa Brava (Punta del Este)", "Playa Mansa (Punta del Este)",
                              "La Barra", "Manantiales")},
    **{h: "upper" for h in ("Aidy Grill (Punta del Este)", "San Rafael (Punta del Este)", "Pinares")},
    "Maldonado Centro": "afford", "Piriápolis": "afford",
}
# Budget ranges (maximum, USD) per tier and kind of demand. Costa and Maldonado use their own rows for land and houses.
PRICE = {
    "ultra":   {"apt_inv": (300000, 800000), "apt_res": (350000, 900000), "house": (600000, 3000000), "land": (350000, 1800000), "building": (1500000, 2500000)},
    "luxury":  {"apt_inv": (180000, 450000), "apt_res": (250000, 650000), "house": (450000, 1800000), "land": (250000, 900000), "building": (1000000, 2200000)},
    "premium": {"apt_inv": (160000, 320000), "apt_res": (280000, 650000), "house": (500000, 1400000), "land": (300000, 800000), "building": (1000000, 2200000)},
    "upper":   {"apt_inv": (130000, 260000), "apt_res": (170000, 380000), "house": (300000, 800000), "land": (120000, 450000), "building": (600000, 1200000)},
    "mid":     {"apt_inv": (110000, 200000), "apt_res": (170000, 330000), "house": (280000, 620000), "land": (150000, 400000), "building": (600000, 1200000)},
    "afford":  {"apt_inv": (90000, 140000), "apt_res": (110000, 220000), "house": (160000, 380000), "land": (60000, 250000), "building": (400000, 850000)},
}
# Property types that make no sense in a given neighborhood (no lots in the dense core, no apartments in rural zones).
NO_LAND = {"Cordón", "Centro", "Tres Cruces", "Aguada", "Barrio Sur", "Parque Rodó", "Palermo", "Unión", "Península (Punta del Este)"}
NO_HOUSE = {"Cordón", "Centro", "Tres Cruces", "Aguada", "Barrio Sur", "Península (Punta del Este)"}
BUILDING_HOODS = {"Montevideo": ["Centro", "Cordón", "Barrio Sur", "Aguada", "Palermo", "Parque Rodó"], "Maldonado": ["Maldonado Centro", "Piriápolis"]}

def short(hood: str) -> str:
    return hood.split(" (")[0]

# Invented organization names (no real companies).
SEEKER_ORGS = [
    ("Grupo Inversor Horizonte Sur", "investment_group", "Montevideo"), ("Capital Rambla Inversiones", "investment_group", "Montevideo"),
    ("Fondo Ceibo Renta", "investment_group", "Montevideo"), ("Inversiones Tres Puentes", "investment_group", "Montevideo"),
    ("Brújula Family Office", "investment_group", "Montevideo"), ("Inmobiliaria Puerto Escondido", "agency", "Punta del Este"),
    ("Agentes del Prado", "agency", "Montevideo"), ("Casas & Familias Inmobiliaria", "agency", "Ciudad de la Costa"),
    ("Inmobiliaria Arenas Claras", "agency", "Ciudad de la Costa"), ("Compradores Asociados", "agency", "Montevideo"),
    ("Red Hogar Este", "agency", "Maldonado"), ("Estudio Inmobiliario Ombú", "agency", "Punta del Este"),
]
OFFER_ORGS = [
    ("Desarrollos Altamira", "developer", "Montevideo"), ("Torres del Sur Desarrollos", "developer", "Montevideo"),
    ("Nativa Desarrollos", "developer", "Montevideo"), ("Proyectos Bahía Clara", "developer", "Punta del Este"),
    ("Desarrollos Ceibal Norte", "developer", "Montevideo"), ("Urbana Ocho Desarrollos", "developer", "Montevideo"),
    ("Desarrollos Lomas Verdes", "developer", "Ciudad de la Costa"), ("Costa Nueva Proyectos", "developer", "Ciudad de la Costa"),
    ("Médanos Desarrollos", "developer", "Ciudad de la Costa"),
    ("Constructora Piedra Alta", "construction_company", "Montevideo"), ("Obras del Litoral", "construction_company", "Montevideo"),
    ("Constructora Faro Blanco", "construction_company", "Punta del Este"), ("Constructora Arroyo Seco", "construction_company", "Montevideo"),
    ("Inmobiliaria Sur Profundo", "agency", "Montevideo"), ("Inmobiliaria Brisa Marina", "agency", "Punta del Este"),
    ("Punto Norte Propiedades", "agency", "Montevideo"), ("Inmobiliaria Las Acacias", "agency", "Montevideo"),
    ("Propiedades del Este Costero", "agency", "Maldonado"), ("Inmobiliaria Pinar Alto", "agency", "Maldonado"),
    ("Inmobiliaria Rambla Clara", "agency", "Montevideo"), ("Casa Lagomar Propiedades", "agency", "Ciudad de la Costa"),
    ("Solymar Hogares", "agency", "Ciudad de la Costa"),
    ("Estudio Trama Arquitectura", "architecture_studio", "Montevideo"), ("Estudio Patio Arquitectos", "architecture_studio", "Montevideo"),
    ("Taller Luz Sur", "architecture_studio", "Maldonado"), ("Corredores Independientes Asociados", "independent", "Montevideo"),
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
for i, (name, kind, city) in enumerate(SEEKER_ORGS + OFFER_ORGS, start=1):
    orgs.append({"n": i, "name": name, "kind": kind, "side": "seek" if i <= len(SEEKER_ORGS) else "offer", "city": city})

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
    # Investment groups in cities with more investors than investment entries in MIX buy finished stock to rent.
    ("apartment", "investment", "ready"): [
        "Inversor busca apartamentos terminados para renta inmediata, con buena demanda de alquiler y gastos comunes bajos.",
        "Compra de unidades usadas en buen estado para alquilar a largo plazo, preferentemente con garaje.",
    ],
    ("house", "investment", "ready"): [
        "Inversor busca casa en buen estado para alquilar a familias, en zona con demanda sostenida.",
        "Interesa casa con potencial de reciclaje para poner en alquiler.",
    ],
    ("land", "investment", None): ["Terreno apto para desarrollo de viviendas en régimen promovido."],
    ("building", "investment", "ready"): ["Edificio pequeño para reciclar y alquilar por unidades."],
}
REQ_MALDONADO_LAND = ["Terreno para construir vivienda propia o desarrollo de pocas unidades, con servicios y buen acceso.",
                      "Busca lote con frente amplio, apto para vivienda unifamiliar, cerca de la costa."]
MIX = {
    "Montevideo": ([("apartment", "investment", "pre_construction")] * 11 + [("apartment", "residence", "ready")] * 8
                   + [("house", "residence", "ready")] * 6 + [("land", "investment", None)] * 2 + [("building", "investment", "ready")] * 1),
    "Ciudad de la Costa": ([("house", "residence", "ready")] * 5 + [("house", "residence", "under_construction")] * 2
                           + [("apartment", "investment", "pre_construction")] * 2 + [("land", "investment", None)] * 1),
    "Maldonado": ([("apartment", "investment", "pre_construction")] * 4 + [("apartment", "residence", "ready")] * 2
                  + [("house", "residence", "ready")] * 3 + [("house", "residence", "under_construction")] * 1
                  + [("land", "investment", None)] * 2),
}
for m in MIX.values():
    rng.shuffle(m)

def price_key(ptype: str, purpose: str) -> str:
    return {"land": "land", "building": "building", "house": "house"}.get(ptype) or ("apt_inv" if purpose == "investment" else "apt_res")

hood_use = collections.Counter()

def pick_hood(city: str, ptype: str) -> str:
    # Least-used eligible neighborhood first, so every neighborhood of a city shows up before one repeats.
    if ptype == "building":
        pool = BUILDING_HOODS[city]
    else:
        banned = NO_LAND if ptype == "land" else NO_HOUSE if ptype == "house" else set()
        pool = [h for h in HOODS[city] if h not in banned]
    least = min(hood_use[h] for h in pool)
    hood = rng.choice([h for h in pool if hood_use[h] == least])
    hood_use[hood] += 1
    return hood

def price_range(hood: str, ptype: str, purpose: str):
    return PRICE[TIER_OF[hood]][price_key(ptype, purpose)]

# Demand city follows the seeker's organization (Punta del Este counts as Maldonado); two Montevideo seekers fill Costa.
def demand_city(s):
    return REGION[s["city"]]
by_city = {c: [s for s in seekers if demand_city(s) == c] for c in HOODS}
for s in by_city["Montevideo"][-2:]:
    s["demand_city"] = "Ciudad de la Costa"
for c, ss in by_city.items():
    for s in ss:
        s.setdefault("demand_city", c)
assert {c: sum(1 for s in seekers if s["demand_city"] == c) for c in HOODS} == {"Montevideo": 28, "Ciudad de la Costa": 10, "Maldonado": 12}

# Publication ages in hours: 8 in the last 24 h (so "Nuevos en las últimas 24 h" is never empty), 14 more within 7 days,
# the rest within 40 days. Times are relative to load time (now() - interval).
ages = ([rng.randint(1, 23) for _ in range(8)] + [rng.randint(25, 24 * 7 - 1) for _ in range(14)]
        + [rng.randint(24 * 7 + 1, 24 * 40) for _ in range(28)])
rng.shuffle(ages)
demands = []
def take_mix(city: str, category: str):
    # Investment groups only publish investment demands; buyers' agents take residential ones while any are left.
    # When a city runs out of investment entries, an investor's residential entry becomes an investment one.
    want = "investment" if category == "investor" else "residence"
    mix = MIX[city]
    idx = next((i for i in range(len(mix) - 1, -1, -1) if mix[i][1] == want), len(mix) - 1)
    ptype, purpose, stage = mix.pop(idx)
    return (ptype, "investment", stage) if category == "investor" else (ptype, purpose, stage)

for k, s in enumerate(seekers):
    city = s["demand_city"]
    ptype, purpose, stage = take_mix(city, s["category"])
    hood = pick_hood(city, ptype)
    lo, hi = price_range(hood, ptype, purpose)
    bmax = round_k(rng.uniform(lo, hi), 5000 if hi < 1000000 else 25000)
    bmin = round_k(bmax * rng.uniform(0.7, 0.9)) if rng.random() < 0.7 else None
    beds = None if ptype in ("land", "building") else rng.choice([1, 2, 2, 3] if ptype == "apartment" else [2, 3, 3, 4])
    if purpose == "investment" and ptype == "apartment":
        beds = rng.choice([None, 1, 1, 2])
    req_key = (ptype, purpose, stage)
    options = REQ_MALDONADO_LAND if (ptype == "land" and city == "Maldonado") else REQ[req_key]
    if s["category"] != "investor":
        options = [r for r in options if not r.startswith("Inversor")] or options
    req = rng.choice(options)
    demands.append({"n": k + 1, "owner": s, "city": city, "hood": hood, "ptype": ptype, "purpose": purpose, "stage": stage,
                    "bmin": bmin, "bmax": bmax, "beds": beds, "req": req, "hours_ago": ages[k]})

# ---------- Offers (150 proposals) ----------
LOT = {"ultra": (2000, 8000), "luxury": (700, 2500), "upper": (500, 1500), "premium": (350, 800), "mid": (300, 700), "afford": (250, 600)}
LAND_M2 = {"ultra": (3000, 10000), "luxury": (800, 3000)}

def offer_text(d, o):
    price = round_k(d["bmax"] * rng.uniform(0.82, 1.0), 1000)
    if d["bmin"]:
        price = max(price, d["bmin"])
    tier = TIER_OF[d["hood"]]
    same_tier = [h for h in HOODS[d["city"]] if TIER_OF[h] == tier and (d["ptype"] != "land" or h not in NO_LAND)
                 and (d["ptype"] != "house" or h not in NO_HOUSE)]
    hood = d["hood"] if rng.random() < 0.6 or d["ptype"] == "building" else rng.choice(same_tier)
    beds = d["beds"] or rng.choice([1, 2, 3])
    m2 = {1: rng.randint(38, 55), 2: rng.randint(58, 85), 3: rng.randint(85, 130), 4: rng.randint(130, 220)}[min(beds, 4)]
    place = short(hood)
    name = f"{rng.choice(PROJECTS)} {place}"
    cat = o["category"]
    if d["ptype"] == "apartment" and d["stage"] == "pre_construction":
        return (f"Proyecto {name}, en pozo{' bajo vivienda promovida' if d['city'] != 'Maldonado' else ', a minutos de la playa'}. Unidades de {beds} dormitorio{'s' if beds > 1 else ''} "
                f"desde {money(price)}, {m2} m2. Entrega estimada {rng.choice(['2027', '2028'])}, plan de pagos en cuotas durante la obra. "
                f"Renta estimada de {rng.choice(['5,2', '5,6', '6,1', '6,4']) if d['city'] != 'Maldonado' else rng.choice(['4,8', '5,2', '5,8'])} % anual.")
    if d["ptype"] == "apartment":
        extras = ['con garaje', 'con balcón al frente', 'piso alto con vista', 'reciclado a nuevo']
        if d["city"] == "Maldonado":
            extras = ['con garaje y piscina del edificio', 'con balcón al mar', 'piso alto con vista a la bahía', 'a estrenar, con amenities']
        return (f"Apartamento en {place} de {beds} dormitorio{'s' if beds > 1 else ''}, {m2} m2, {rng.choice(extras)}. "
                f"Valor {money(price)}. {'Lo comercializamos en exclusiva.' if cat in ('real_estate_agency', 'real_estate_agent') else 'Disponible para visitar esta semana.'}")
    if d["ptype"] == "house":
        lot = rng.randint(*LOT[tier])
        state = "a estrenar, entrega en seis meses" if d["stage"] == "under_construction" else rng.choice(["en excelente estado", "reciclada en 2024", "con piscina"])
        extras = ['Jardín con parrillero.', 'Garaje para dos autos.', 'Barrio tranquilo, cerca de colegios.']
        if d["city"] != "Montevideo":
            extras.append('A pocas cuadras de la playa.')
        if tier in ("ultra", "luxury"):
            extras = ['Entre pinos y a pocos minutos de la playa.', 'Parque arbolado y espacio para piscina.', 'Barrio con seguridad y acceso rápido a la ruta.']
        return (f"Casa en {place}, {beds} dormitorios, {m2 + 40} m2 en terreno de {lot} m2, {state}. {rng.choice(extras)} Precio {money(price)}.")
    if d["ptype"] == "land":
        area = rng.randint(*LAND_M2[tier]) if tier in LAND_M2 else rng.randint(400, 1500)
        use = "apto para vivienda unifamiliar" if d["city"] == "Maldonado" else "apto para viviendas promovidas"
        return f"Terreno en {place} de {area} m2, frente de {round(math.sqrt(area) * rng.uniform(0.6, 1.2))} metros, {use}. Precio {money(price)}."
    return f"Edificio en {place} con {rng.randint(4, 9)} unidades para reciclar, {rng.randint(350, 900)} m2 construidos. Precio {money(price)}."

offers = []  # (demand, offerer, text)
counts = {d["n"]: 0 for d in demands}
# Every offerer publishes at least one offer (150 slots cover all 100 offerers); organizations local to a city go first.
slots = list(offerers) + offerers[:50]
taken = set()
for city, total in (("Ciudad de la Costa", 30), ("Maldonado", 40), ("Montevideo", 80)):
    city_demands = [d for d in demands if d["city"] == city]
    for _ in range(total):
        d = min(city_demands, key=lambda x: (counts[x["n"]], x["n"]))
        o = next(o for o in sorted(slots, key=lambda o: REGION[o["city"]] != city) if (d["n"], o["n"]) not in taken)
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
  f"({', '.join(str(sum(1 for d, _, _ in offers if d['city'] == c)) + ' ' + c for c in HOODS)}).")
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
