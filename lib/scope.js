import { normalizeText } from "./text.js";

/**
 * Where a role is allowed to be performed from.
 *
 * A remote role restricted to the United States is useless to someone living in
 * Argentina, and the ATS boards encode that restriction only in the location
 * label. This module reads that label and buckets it.
 *
 * Order matters: an explicit LatAm mention wins over everything, and a named
 * country wins over the generic word "remote". That is why "Remote - US" is
 * bucketed as `us` and not as `worldwide`.
 */

const LATAM = /\b(latam|latin america|south america|central america|argentina|buenos aires|brazil|brasil|sao paulo|mexico|colombia|bogota|medellin|chile|santiago|peru|lima|uruguay|montevideo|paraguay|bolivia|ecuador|venezuela|costa rica|panama|guatemala|honduras|el salvador|nicaragua|dominican republic|puerto rico)\b/;

const NORTH_AMERICA = /\b(us|usa|united states|canada|north america|americas|toronto|vancouver|montreal|ontario|quebec|calgary|ottawa|edmonton|alberta|british columbia|new york|san francisco|seattle|chicago|austin|boston|atlanta|portland|los angeles|denver|miami|dallas|washington|philadelphia|phoenix|san diego|florida|texas|california|illinois|massachusetts|georgia|colorado|arizona|virginia|ohio|michigan|minnesota|oregon|utah|north carolina|tennessee|maryland|new jersey|connecticut|wisconsin|missouri|indiana|nevada)\b/;

const EUROPE = /\b(eu|europe|emea|germany|berlin|munich|united kingdom|uk|london|spain|madrid|barcelona|portugal|lisbon|poland|warsaw|netherlands|amsterdam|ireland|dublin|france|paris|italy|milan|switzerland|zurich|sweden|stockholm|denmark|copenhagen|norway|oslo|finland|helsinki|austria|vienna|belgium|brussels|czech|prague|romania|bucharest|estonia|tallinn|greece|athens|hungary|budapest)\b/;

const ASIA_PACIFIC = /\b(apac|asia|australia|sydney|melbourne|singapore|japan|tokyo|india|bangalore|bengaluru|philippines|manila|hong kong|korea|seoul|taiwan|taipei|indonesia|jakarta|vietnam|thailand|malaysia)\b/;

const MIDDLE_EAST_AFRICA = /\b(turkiye|turkey|istanbul|ankara|dubai|uae|israel|tel aviv|egypt|cairo|nigeria|lagos|kenya|nairobi|south africa|cape town|johannesburg|saudi|riyadh)\b/;

const WORLDWIDE = /\b(worldwide|anywhere|global)\b/;
const BARE_REMOTE = /^(fully )?remote( only)?$/;

export const DEFAULT_SCOPES = Object.freeze(["latam", "worldwide", "unknown"]);

/**
 * @param {string} location
 * @returns {"latam" | "us" | "eu" | "apac" | "mea" | "worldwide" | "unknown"}
 */
export function inferScope(location) {
  const text = normalizeText(location);
  if (!text) return "unknown";

  if (LATAM.test(text)) return "latam";
  if (NORTH_AMERICA.test(text)) return "us";
  if (EUROPE.test(text)) return "eu";
  if (ASIA_PACIFIC.test(text)) return "apac";
  if (MIDDLE_EAST_AFRICA.test(text)) return "mea";
  if (WORLDWIDE.test(text)) return "worldwide";
  if (BARE_REMOTE.test(text)) return "worldwide";

  return "unknown";
}

/**
 * @param {string} scope
 * @param {readonly string[]} [allowed]
 */
export function isEligibleScope(scope, allowed = DEFAULT_SCOPES) {
  return allowed.includes(scope);
}

/**
 * Some sources state eligibility as a country list instead of a location label,
 * which is far more reliable. Any LatAm country makes it reachable from
 * Argentina; a list of unrelated countries does not.
 *
 * @param {string[]} countries
 * @returns {"latam" | "worldwide" | "other" | null}
 */
export function scopeFromCountries(countries = []) {
  const list = countries.filter(Boolean);
  if (list.length === 0) return null;

  const text = normalizeText(list.join(" "));
  if (LATAM.test(text)) return "latam";
  if (WORLDWIDE.test(text) || /worldwide|anywhere/.test(text)) return "worldwide";

  return "other";
}

const ANY_REGION = new RegExp(
  [
    LATAM.source,
    NORTH_AMERICA.source,
    EUROPE.source,
    ASIA_PACIFIC.source,
    MIDDLE_EAST_AFRICA.source,
    WORLDWIDE.source,
  ].join("|"),
);

/**
 * True when a string names a country or region. Used by the dedupe key, because
 * "Junior Software Engineer (Argentina)" and "Junior Software Engineer (Brazil)"
 * are two different openings, while "(Contract)" and "(Remote)" are noise.
 */
export function mentionsRegion(text) {
  return ANY_REGION.test(normalizeText(text));
}
