import { normalizeText } from "./text.js";

/** The job families this board targets. */
export const ROLE_FAMILIES = Object.freeze(["qa-automation", "tech-support", "developer"]);

/**
 * Order is significant. "QA Automation Engineer" and "Support Engineer" both
 * contain "engineer", so the more specific families must be tested first.
 */
const RULES = [
  [
    "qa-automation",
    /\b(qa|sdet|quality assurance|test automation|automation|tester|testing)\b/,
  ],
  [
    "tech-support",
    /\b(support|help desk|service desk|desktop support|application support|technical support|customer support)\b/,
  ],
  [
    "developer",
    /\b(developer|engineer|programmer|software|full stack|fullstack|frontend|backend|devops|sre)\b/,
  ],
];

/**
 * @param {string} title
 * @returns {"qa-automation" | "tech-support" | "developer" | null}
 */
export function inferRoleFamily(title) {
  const normalized = normalizeText(title);
  if (!normalized) return null;

  for (const [family, pattern] of RULES) {
    if (pattern.test(normalized)) return family;
  }
  return null;
}
