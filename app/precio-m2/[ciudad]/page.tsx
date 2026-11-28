import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

interface BarrioInfo {
  cp: string;
  barrio: string;
  pisoM2: string;
  casaM2: string;
  perfil: string;
}

interface CityData {
  slug: string;
  nombre: string;
  comarca: string;
  mediaM2: string;
  rangoPiso90: string;
  intro: string;
  barrios: BarrioInfo[];
  faqs: { q: string; a: string }[];
}

const CITIES: Record<string, CityData> = {
  sabadell: {
    slug: "sabadell",
    nombre: "Sabadell",
    comarca: "Vallès Occidental (Barcelona)",
    mediaM2: "2.350 € – 2.750 €/m²",
    rangoPiso90: "210.000 € – 275.000 €",
    intro:
      "El precio de la vivienda en Sabadell varía significativamente según el código postal, la cercanía a las estaciones de FGC/Rodalies y extras clave como ascensor, terraza o plaza de parking.",
    barrios: [
      {
        cp: "08201",
        barrio: "Centre · Rambla",
        pisoM2: "2.650 – 3.250 €/m²",
        casaM2: "2.800 – 3.500 €/m²",
        perfil: "Alta demanda, zona peatonal y FGC Sabadell Plaça Major",
      },
      {
        cp: "08202",
        barrio: "Eixample · Sant Oleguer · Sol i Padris",
        pisoM2: "2.250 – 2.700 €/m²",
        casaM2: "2.400 – 2.950 €/m²",
        perfil: "Pisos familiares bien comunicados con salida rápida a C-58",
      },
      {
        cp: "08203",
        barrio: "Gràcia · Can Feu",
        pisoM2: "2.400 – 2.900 €/m²",
        casaM2: "2.550 – 3.100 €/m²",
        perfil: "Barrio en revalorización junto a FGC Can Feu | Gràcia",
      },
      {
        cp: "08204",
        barrio: "La Creu de Barberà · Espronceda",
        pisoM2: "1.850 – 2.300 €/m²",
        casaM2: "2.050 – 2.500 €/m²",
        perfil: "Alta rotación de compraventa y rentabilidad por alquiler",
      },
      {
        cp: "08205",
        barrio: "Can Rull · Cifuentes · Can Gambús",
        pisoM2: "2.050 – 2.850 €/m²",
        casaM2: "2.500 – 3.200 €/m²",
        perfil: "Contraste entre vivienda tradicional y obra reciente en Can Gambús",
      },
      {
        cp: "08206",
        barrio: "Can Llong · Castellarnau · Ca n'Oriac",
        pisoM2: "2.200 – 3.050 €/m²",
        casaM2: "2.600 – 3.450 €/m²",
        perfil: "Fuerte demanda familiar en Can Llong con piscina, parking y ascensor",
      },
      {
        cp: "08207",
        barrio: "Ca n'Oriac · Torreguitart · Sant Julià",
        pisoM2: "1.750 – 2.200 €/m²",
        casaM2: "1.950 – 2.450 €/m²",
        perfil: "Zona norte próxima a Sabadell Parc del Nord",
      },
      {
        cp: "08208",
        barrio: "La Creu Alta · Can Deu · La Concòrdia",
        pisoM2: "2.500 – 3.100 €/m²",
        casaM2: "2.650 – 3.300 €/m²",
        perfil: "Uno de los barrios más cotizados junto al Eix Macià y Parc Catalunya",
      },
    ],
    faqs: [
      {
        q: "¿Cuánto añade el ascensor o el parking al valor de un piso en Sabadell?",
        a: "En barrios como Centre (08201), La Creu Alta (08208) o Gràcia (08203), disponer de ascensor y plaza de parking en la misma finca puede incrementar el valor de mercado entre un 12% y un 22% respecto a una finca sin ascensor.",
      },
      {
        q: "¿Cómo puedo saber el precio exacto de mi piso o casa en Sabadell?",
        a: "Los precios por m² de cada barrio son medias orientativas. En CalculaTuCasa.com puedes introducir tu calle exacta, superficie, estado, ascensor y parking para obtener en 30 segundos una valoración ajustada con IA y un informe PDF gratuito.",
      },
    ],
  },
  terrassa: {
    slug: "terrassa",
    nombre: "Terrassa",
    comarca: "Vallès Occidental (Barcelona)",
    mediaM2: "2.150 € – 2.600 €/m²",
    rangoPiso90: "195.000 € – 260.000 €",
    intro:
      "El mercado residencial en Terrassa muestra diferencias marcadas entre el Centre, Vallparadís o Can Roca frente a barrios periféricos, además del impacto directo del estado de conservación y el parking.",
    barrios: [
      {
        cp: "08221",
        barrio: "Centre · Cementiri Vell · Vallparadís",
        pisoM2: "2.500 – 3.150 €/m²",
        casaM2: "2.650 – 3.400 €/m²",
        perfil: "Zona universitaria y comercial junto al Parc de Vallparadís y FGC",
      },
      {
        cp: "08222",
        barrio: "Antic Poble de Sant Pere · Vallparadís · Segle XX",
        pisoM2: "2.300 – 2.850 €/m²",
        casaM2: "2.500 – 3.100 €/m²",
        perfil: "Muy buscado por encanto histórico y cercanía al centro",
      },
      {
        cp: "08223",
        barrio: "Segle XX · Can Palet · Guadalhorce",
        pisoM2: "1.900 – 2.450 €/m²",
        casaM2: "2.100 – 2.650 €/m²",
        perfil: "Buena conexión de salida a C-58 y pisos en renovación",
      },
      {
        cp: "08224",
        barrio: "Can Boada · Maurina · Ca n'Aurell",
        pisoM2: "2.050 – 2.650 €/m²",
        casaM2: "2.250 – 2.850 €/m²",
        perfil: "Ca n'Aurell destaca por casas inglesas y pisos familiares",
      },
      {
        cp: "08225",
        barrio: "Can Roca · Pla del Bon Aire · Poble Nou",
        pisoM2: "2.350 – 2.950 €/m²",
        casaM2: "2.550 – 3.200 €/m²",
        perfil: "Barrio joven de edificios modernos junto a FGC Terrassa Nacions Unides",
      },
      {
        cp: "08226",
        barrio: "Sant Pere Nord · Can Tusell · Ègara",
        pisoM2: "1.800 – 2.250 €/m²",
        casaM2: "2.000 – 2.500 €/m²",
        perfil: "Compraventa activa de primera vivienda y pisos exteriores",
      },
      {
        cp: "08227",
        barrio: "Can Parellada · Les Fonts",
        pisoM2: "1.850 – 2.400 €/m²",
        casaM2: "2.200 – 2.850 €/m²",
        perfil: "Presencia destacada de casas unifamiliares con jardín y garaje",
      },
    ],
    faqs: [
      {
        q: "¿Qué zonas de Terrassa tienen mayor demanda de compra hoy?",
        a: "Centre y Vallparadís (08221), Antic Poble de Sant Pere (08222), Ca n'Aurell (08224) y Can Roca (08225) concentran gran parte de la demanda de compradores que buscan viviendas listas para entrar a vivir cerca de FGC.",
      },
      {
        q: "¿Cómo influye tener garaje o terraza en una vivienda en Terrassa?",
        a: "Tanto en pisos como en casas inglesas o adosadas en Terrassa, contar con garaje propio, terraza o jardín exterior incrementa notablemente el precio de cierre y reduce el tiempo medio de venta.",
      },
    ],
  },
};

export function generateStaticParams() {
  return Object.keys(CITIES).map((ciudad) => ({ ciudad }));
}

export function generateMetadata({
  params,
}: {
  params: { ciudad: string };
}): Metadata {
  const city = CITIES[params.ciudad?.toLowerCase()];
  if (!city) {
    return { title: "Precio m² por Ciudad | CalculaTuCasa.com" };
  }
  return {
    title: `¿Cuánto vale un piso en ${city.nombre}? Precio m² por barrios y CP | CalculaTuCasa.com`,
    description: `Consulta el precio por m² orientativo en cada barrio y código postal de ${city.nombre} (${city.comarca}) y calcula gratis en 30 segundos el valor exacto de tu vivienda con IA.`,
  };
}

export default function PrecioCiudadPage({
  params,
}: {
  params: { ciudad: string };
}) {
  const city = CITIES[params.ciudad?.toLowerCase()];
  if (!city) notFound();

  const ctaHref = `/?utm_source=seo_local&utm_campaign=precio_m2_${city.slug}`;
  const otherCities = Object.values(CITIES).filter((c) => c.slug !== city.slug);

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {/* Header */}
      <header className="border-b border-white/10 bg-slate-950/80 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-5 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-400 to-blue-500 flex items-center justify-center text-slate-950 font-black text-sm">
              C
            </div>
            <span className="font-bold text-white tracking-tight">CalculaTuCasa.com</span>
          </Link>
          <Link
            href={ctaHref}
            className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs sm:text-sm transition-colors"
          >
            Valorar mi vivienda gratis →
          </Link>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-5 py-12 space-y-12">
        {/* Hero */}
        <section className="space-y-4">
          <span className="inline-block px-3 py-1 rounded-full bg-blue-500/10 border border-blue-400/30 text-blue-300 text-xs font-semibold">
            📍 Guía de precios por barrio · {city.comarca}
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
            ¿Cuánto vale un piso o casa en{" "}
            <span className="bg-gradient-to-r from-emerald-400 to-blue-400 bg-clip-text text-transparent">
              {city.nombre}
            </span>
            ?
          </h1>
          <p className="text-slate-300 text-base sm:text-lg max-w-3xl leading-relaxed">
            {city.intro}
          </p>

          <div className="grid sm:grid-cols-2 gap-4 pt-2 max-w-2xl">
            <div className="bg-slate-900/80 border border-white/10 rounded-2xl p-4">
              <p className="text-xs text-slate-400">Rango medio orientativo en {city.nombre}</p>
              <p className="text-xl sm:text-2xl font-extrabold text-emerald-400 mt-1">
                {city.mediaM2}
              </p>
            </div>
            <div className="bg-slate-900/80 border border-white/10 rounded-2xl p-4">
              <p className="text-xs text-slate-400">Referencia piso tipo (~90 m²)</p>
              <p className="text-xl sm:text-2xl font-extrabold text-white mt-1">
                {city.rangoPiso90}
              </p>
            </div>
          </div>
        </section>

        {/* Tabla por código postal y barrio */}
        <section className="space-y-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-white">
              Precio del m² por Código Postal y Barrio en {city.nombre}
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Rangos orientativos de mercado según tipología. El valor real de cada inmueble depende de su estado, planta, ascensor y parking.
            </p>
          </div>

          <div className="overflow-x-auto bg-slate-900/70 border border-white/10 rounded-2xl">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-white/10 text-slate-400 uppercase text-[11px]">
                  <th className="py-3.5 px-4">CP</th>
                  <th className="py-3.5 px-4">Barrio / Zona</th>
                  <th className="py-3.5 px-4">Pisos (€/m²)</th>
                  <th className="py-3.5 px-4">Casas (€/m²)</th>
                  <th className="py-3.5 px-4">Características de la zona</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {city.barrios.map((b) => (
                  <tr key={b.cp} className="hover:bg-white/[0.02]">
                    <td className="py-3.5 px-4 font-mono font-bold text-emerald-300">{b.cp}</td>
                    <td className="py-3.5 px-4 font-semibold text-white">{b.barrio}</td>
                    <td className="py-3.5 px-4 text-slate-200 whitespace-nowrap">{b.pisoM2}</td>
                    <td className="py-3.5 px-4 text-slate-200 whitespace-nowrap">{b.casaM2}</td>
                    <td className="py-3.5 px-4 text-slate-400 text-xs">{b.perfil}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* CTA Banner */}
        <section className="bg-gradient-to-br from-slate-900 via-blue-950/60 to-emerald-950/40 border border-emerald-400/30 rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="space-y-2">
            <h2 className="text-xl sm:text-2xl font-bold text-white">
              Cada vivienda en {city.nombre} es única
            </h2>
            <p className="text-sm text-slate-300 max-w-xl">
              Calcula gratis en 30 segundos cuánto vale tu piso o casa teniendo en cuenta tu calle exacta, superficie, estado, ascensor, jardín y garaje/parking.
            </p>
          </div>
          <Link
            href={ctaHref}
            className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold text-sm whitespace-nowrap shadow-lg shadow-emerald-500/20"
          >
            Calcular el valor de mi casa →
          </Link>
        </section>

        {/* FAQs */}
        <section className="space-y-4">
          <h2 className="text-xl sm:text-2xl font-bold text-white">
            Preguntas frecuentes sobre valorar vivienda en {city.nombre}
          </h2>
          <div className="grid md:grid-cols-2 gap-4">
            {city.faqs.map((f) => (
              <div
                key={f.q}
                className="bg-slate-900/60 border border-white/10 rounded-2xl p-5 space-y-2"
              >
                <h3 className="text-sm font-bold text-white">{f.q}</h3>
                <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">{f.a}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Otras ciudades */}
        <section className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
          <div className="flex flex-wrap items-center gap-3">
            <span>Otras zonas del Vallès:</span>
            {otherCities.map((oc) => (
              <Link
                key={oc.slug}
                href={`/precio-m2/${oc.slug}`}
                className="text-blue-400 hover:underline font-semibold"
              >
                Precio m² en {oc.nombre} →
              </Link>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <Link href="/inmobiliarias" className="hover:text-white underline">
              Área para inmobiliarias
            </Link>
            <span>·</span>
            <Link href="/privacidad" className="hover:text-white underline">
              Privacidad
            </Link>
            <span>·</span>
            <Link href="/aviso-legal" className="hover:text-white underline">
              Aviso Legal
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
