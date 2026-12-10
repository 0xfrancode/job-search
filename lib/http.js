const USER_AGENT = "job-search/0.1 (personal job digest)";

/**
 * Every source in this project is a public JSON endpoint that needs no API key.
 * The only failure modes worth handling are slow responses and non-200s, so both
 * are turned into a thrown error with enough context to debug the source.
 */
export async function getJSON(url, { timeoutMs = 30000 } = {}) {
  const response = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status} from ${url}`);
  }

  return response.json();
}

const ENTITIES = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&apos;": "'",
  "&nbsp;": " ",
  "&rsquo;": "'",
  "&lsquo;": "'",
  "&ldquo;": '"',
  "&rdquo;": '"',
  "&mdash;": "-",
  "&ndash;": "-",
};

/**
 * Job descriptions arrive as HTML. We only need them for the years-of-experience
 * heuristic, so flatten to plain text and cap the size: a 400 KB description
 * would blow up the JSON for no benefit.
 */
export function stripHtml(html, limit = 4000) {
  let text = String(html ?? "")
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ");

  for (const [entity, char] of Object.entries(ENTITIES)) {
    text = text.split(entity).join(char);
  }

  return text.replace(/\s+/g, " ").trim().slice(0, limit);
}
