import type { Lang } from "./index";

// Textos del banner de cookies, de la política de cookies y del interruptor de /admin.
// Archivo aparte para no engordar funnel.ts (límite de 300 líneas por archivo).

interface CookieRow { name: string; who: string; purpose: string; duration: string }

export interface ConsentTexts {
  banner: { title: string; body: string; accept: string; reject: string; configure: string; };
  footer: { settings: string; policy: string };
  policy: {
    title: string; intro: string;
    headers: [string, string, string, string];
    rows: CookieRow[];
    storageTitle: string; storage: string;
    thirdTitle: string; third: string;
    manageTitle: string; manage: string; manageBtn: string;
    storedNow: { granted: string; denied: string; none: string };
  };
  admin: { label: string; on: string; off: string; saving: string; hint: string };
}

const es: ConsentTexts = {
  banner: {
    title: "Tu privacidad",
    body: "Usamos el Píxel de Meta (cookies _fbp/_fbc) para medir la eficacia de nuestros anuncios. Solo se activa si lo aceptas.",
    accept: "Aceptar",
    reject: "Rechazar",
    configure: "Configurar / más información",
  },
  footer: { settings: "Configurar cookies", policy: "Política de cookies" },
  policy: {
    title: "8. Política de cookies",
    intro: "Una cookie es un pequeño archivo que se guarda en tu dispositivo. Estas son las que usa este sitio. Las no necesarias (publicidad) solo se activan si las aceptas en el banner, y puedes cambiar tu decisión cuando quieras. Volvemos a preguntarte como máximo cada 13 meses.",
    headers: ["Cookie", "Titular", "Para qué sirve", "Duración"],
    rows: [
      { name: "_fbp", who: "Meta (propia, creada por el Píxel)", purpose: "Identifica el navegador para medir las campañas de Meta Ads. Requiere consentimiento.", duration: "90 días" },
      { name: "_fbc", who: "Meta (propia, creada por el Píxel)", purpose: "Guarda el clic en el anuncio (parámetro fbclid) para atribuir conversiones. Requiere consentimiento.", duration: "90 días" },
      { name: "ab_variant", who: "CalculaTuCasa.com (propia)", purpose: "Recuerda qué versión (A o B) de la página ves para que no cambie entre visitas. No contiene datos personales.", duration: "1 año" },
    ],
    storageTitle: "Almacenamiento local",
    storage: "Guardamos en tu navegador: tu decisión sobre las cookies (ctc_cookie_consent, hasta 13 meses, localStorage) y, si llegas desde un enlace con tu nombre, ese nombre para rellenar el formulario (ctc_prefill_name, hasta cerrar la pestaña, sessionStorage).",
    thirdTitle: "Servicios de terceros",
    third: "Para mostrar mapas y buscar direcciones se consultan servicios de OpenStreetMap/Nominatim y unpkg.com, que pueden recibir tu dirección IP. No instalan cookies publicitarias.",
    manageTitle: "Cómo cambiar tu decisión",
    manage: "Pulsa el botón o el enlace «Configurar cookies» del pie de página. También puedes borrar las cookies desde los ajustes de tu navegador.",
    manageBtn: "Cambiar mi decisión",
    storedNow: { granted: "Decisión actual: aceptadas.", denied: "Decisión actual: rechazadas.", none: "Todavía no has decidido." },
  },
  admin: {
    label: "Banner de cookies",
    on: "Activo en web",
    off: "Desactivado",
    saving: "Guardando...",
    hint: "Activa o desactiva el banner de consentimiento. Con él activo, el Píxel de Meta no se carga hasta que el visitante acepta.",
  },
};

const ca: ConsentTexts = {
  banner: {
    title: "La teva privacitat",
    body: "Fem servir el Píxel de Meta (galetes _fbp/_fbc) per mesurar l'eficàcia dels nostres anuncis. Només s'activa si l'acceptes.",
    accept: "Acceptar",
    reject: "Rebutjar",
    configure: "Configurar / més informació",
  },
  footer: { settings: "Configurar galetes", policy: "Política de galetes" },
  policy: {
    title: "8. Política de galetes",
    intro: "Una galeta és un petit fitxer que es desa al teu dispositiu. Aquestes són les que fa servir aquest lloc. Les no necessàries (publicitat) només s'activen si les acceptes al bàner, i pots canviar la teva decisió quan vulguis. Tornem a preguntar-te com a màxim cada 13 mesos.",
    headers: ["Galeta", "Titular", "Per a què serveix", "Durada"],
    rows: [
      { name: "_fbp", who: "Meta (pròpia, creada pel Píxel)", purpose: "Identifica el navegador per mesurar les campanyes de Meta Ads. Requereix consentiment.", duration: "90 dies" },
      { name: "_fbc", who: "Meta (pròpia, creada pel Píxel)", purpose: "Desa el clic a l'anunci (paràmetre fbclid) per atribuir conversions. Requereix consentiment.", duration: "90 dies" },
      { name: "ab_variant", who: "CalculaTuCasa.com (pròpia)", purpose: "Recorda quina versió (A o B) de la pàgina veus perquè no canviï entre visites. No conté dades personals.", duration: "1 any" },
    ],
    storageTitle: "Emmagatzematge local",
    storage: "Desem al teu navegador: la teva decisió sobre les galetes (ctc_cookie_consent, fins a 13 mesos, localStorage) i, si arribes des d'un enllaç amb el teu nom, aquest nom per emplenar el formulari (ctc_prefill_name, fins que tanquis la pestanya, sessionStorage).",
    thirdTitle: "Serveis de tercers",
    third: "Per mostrar mapes i cercar adreces es consulten serveis d'OpenStreetMap/Nominatim i unpkg.com, que poden rebre la teva adreça IP. No instal·len galetes publicitàries.",
    manageTitle: "Com canviar la teva decisió",
    manage: "Prem el botó o l'enllaç «Configurar galetes» del peu de pàgina. També pots esborrar les galetes des dels ajustos del navegador.",
    manageBtn: "Canviar la meva decisió",
    storedNow: { granted: "Decisió actual: acceptades.", denied: "Decisió actual: rebutjades.", none: "Encara no has decidit." },
  },
  admin: {
    label: "Bàner de galetes",
    on: "Actiu al web",
    off: "Desactivat",
    saving: "Desant...",
    hint: "Activa o desactiva el bàner de consentiment. Quan és actiu, el Píxel de Meta no es carrega fins que el visitant accepta.",
  },
};

const en: ConsentTexts = {
  banner: {
    title: "Your privacy",
    body: "We use the Meta Pixel (_fbp/_fbc cookies) to measure how well our ads perform. It only runs if you accept.",
    accept: "Accept",
    reject: "Reject",
    configure: "Settings / more info",
  },
  footer: { settings: "Cookie settings", policy: "Cookie policy" },
  policy: {
    title: "8. Cookie policy",
    intro: "A cookie is a small file stored on your device. These are the ones this site uses. Non-essential ones (advertising) only run if you accept them in the banner, and you can change your choice at any time. We ask again at most every 13 months.",
    headers: ["Cookie", "Owner", "Purpose", "Duration"],
    rows: [
      { name: "_fbp", who: "Meta (first-party, set by the Pixel)", purpose: "Identifies the browser to measure Meta Ads campaigns. Requires consent.", duration: "90 days" },
      { name: "_fbc", who: "Meta (first-party, set by the Pixel)", purpose: "Stores the ad click (fbclid parameter) to attribute conversions. Requires consent.", duration: "90 days" },
      { name: "ab_variant", who: "CalculaTuCasa.com (first-party)", purpose: "Remembers which version (A or B) of the page you see so it does not change between visits. Contains no personal data.", duration: "1 year" },
    ],
    storageTitle: "Local storage",
    storage: "We store in your browser: your cookie choice (ctc_cookie_consent, up to 13 months, localStorage) and, if you arrive from a link containing your name, that name to pre-fill the form (ctc_prefill_name, until you close the tab, sessionStorage).",
    thirdTitle: "Third-party services",
    third: "To show maps and look up addresses we query OpenStreetMap/Nominatim and unpkg.com, which may receive your IP address. They do not set advertising cookies.",
    manageTitle: "How to change your choice",
    manage: "Use the button or the “Cookie settings” link in the footer. You can also delete cookies from your browser settings.",
    manageBtn: "Change my choice",
    storedNow: { granted: "Current choice: accepted.", denied: "Current choice: rejected.", none: "You have not chosen yet." },
  },
  admin: {
    label: "Cookie banner",
    on: "Active on site",
    off: "Disabled",
    saving: "Saving...",
    hint: "Turns the consent banner on or off. When on, the Meta Pixel does not load until the visitor accepts.",
  },
};

const ALL: Record<Lang, ConsentTexts> = { es, ca, en };
export function consentT(lang: Lang): ConsentTexts { return ALL[lang] ?? es; }
