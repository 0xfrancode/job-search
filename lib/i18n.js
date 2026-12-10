/**
 * Every user-facing string lives here, in both languages.
 *
 * Keys must stay identical in both dictionaries: a test enforces it, because a
 * missing translation fails silently at runtime as an undefined label.
 */
export const DICTIONARIES = {
  en: {
    docTitle: "job//search — remote junior roles",
    tagline:
      "Remote junior roles in QA automation, tech support and software development, open from Latin America.",
    filter: "Filter",
    placeholder: "company, title, location…",
    family: "Family",
    all: "All",
    familyQa: "QA automation",
    familySupport: "tech support",
    familyDeveloper: "developer",
    newOnly: "New only",
    badgeNew: "new",
    unstated: "Include roles with no stated level",
    metaJunior: "junior roles",
    metaUnstated: "unstated level",
    metaNew: "new today",
    metaSources: "sources scanned",
    rolesOne: "{n} role listed",
    rolesOther: "{n} roles listed",
    empty: "No roles match these filters.",
    updated: "Updated {date}.",
    footerData: "Data comes from public, keyless job APIs; nothing is scraped per visit.",
    footerVia: "Remote listings via",
    footerRule:
      'A role is listed only when it names a junior level, or states 0–3 years of experience. Everything else is behind the "no stated level" switch.',
    themeToDark: "dark",
    themeToLight: "light",
    themeLabel: "Switch theme",
    langTo: "español",
    langLabel: "Switch to Spanish",
    levelUnstated: "level not stated",
    scopeLatam: "LatAm",
    scopeWorldwide: "worldwide",
    scopeUnknown: "region unstated",
    scopeUs: "US",
    scopeEu: "EU",
    scopeApac: "APAC",
    scopeMea: "MEA",
    relToday: "today",
    relOneDay: "1 day ago",
    relDays: "{n} days ago",
    relOneMonth: "1 month ago",
    relMonths: "{n} months ago",
    relUnknown: "date unknown",
    loadError: "Could not load data/jobs.json ({detail}).",
  },
  es: {
    docTitle: "job//search — roles junior remotos",
    tagline:
      "Roles junior remotos de QA automation, soporte técnico y desarrollo, abiertos desde Latinoamérica.",
    filter: "Filtrar",
    placeholder: "empresa, título, ubicación…",
    family: "Área",
    all: "Todos",
    familyQa: "QA automation",
    familySupport: "soporte técnico",
    familyDeveloper: "desarrollo",
    newOnly: "Solo nuevos",
    badgeNew: "nuevo",
    unstated: "Incluir roles sin nivel declarado",
    metaJunior: "roles junior",
    metaUnstated: "sin nivel declarado",
    metaNew: "nuevos hoy",
    metaSources: "fuentes",
    rolesOne: "{n} rol listado",
    rolesOther: "{n} roles listados",
    empty: "Ningún rol coincide con estos filtros.",
    updated: "Actualizado {date}.",
    footerData:
      "Los datos vienen de APIs públicas de empleo sin claves; no se scrapea nada por visita.",
    footerVia: "Listados remotos vía",
    footerRule:
      'Un rol entra solo si nombra un nivel junior o declara 0–3 años de experiencia. Todo lo demás está detrás del interruptor "sin nivel declarado".',
    themeToDark: "oscuro",
    themeToLight: "claro",
    themeLabel: "Cambiar tema",
    langTo: "english",
    langLabel: "Switch to English",
    levelUnstated: "nivel no declarado",
    scopeLatam: "LatAm",
    scopeWorldwide: "global",
    scopeUnknown: "región sin aclarar",
    scopeUs: "EE. UU.",
    scopeEu: "UE",
    scopeApac: "APAC",
    scopeMea: "MEA",
    relToday: "hoy",
    relOneDay: "hace 1 día",
    relDays: "hace {n} días",
    relOneMonth: "hace 1 mes",
    relMonths: "hace {n} meses",
    relUnknown: "fecha desconocida",
    loadError: "No se pudo cargar data/jobs.json ({detail}).",
  },
};

export const LANGUAGES = Object.freeze(["en", "es"]);

function fill(template, vars) {
  return Object.entries(vars ?? {}).reduce(
    (text, [key, value]) => text.split(`{${key}}`).join(String(value)),
    template,
  );
}

/**
 * @param {"en" | "es"} language
 * @param {string} key
 * @param {Record<string, string | number>} [vars]
 */
export function translate(language, key, vars) {
  const dictionary = DICTIONARIES[language] ?? DICTIONARIES.en;
  const template = dictionary[key] ?? DICTIONARIES.en[key];
  if (template === undefined) throw new Error(`Missing translation key: ${key}`);
  return fill(template, vars);
}

/** First visit follows the browser, then the reader's own choice wins. */
export function detectLanguage(browserLanguages = []) {
  const first = String(browserLanguages[0] ?? "").toLowerCase();
  return first.startsWith("es") ? "es" : "en";
}

export function formatUpdatedAt(iso, language) {
  const stamp = new Date(iso).toISOString().slice(0, 16).replace("T", " ");
  return translate(language, "updated", { date: `${stamp} UTC` });
}

const DAY = 86_400_000;

/** @param {string} iso @param {"en" | "es"} language @param {Date} [now] */
export function relativeDate(iso, language, now = new Date()) {
  if (!iso) return translate(language, "relUnknown");
  const then = Date.parse(iso);
  if (Number.isNaN(then)) return translate(language, "relUnknown");

  const days = Math.floor((now.getTime() - then) / DAY);
  if (days <= 0) return translate(language, "relToday");
  if (days === 1) return translate(language, "relOneDay");
  if (days < 30) return translate(language, "relDays", { n: days });

  const months = Math.floor(days / 30);
  return months === 1
    ? translate(language, "relOneMonth")
    : translate(language, "relMonths", { n: months });
}

export function rolesListedCount(count, language) {
  return translate(language, count === 1 ? "rolesOne" : "rolesOther", { n: count });
}
