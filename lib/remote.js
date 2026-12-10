/**
 * Remote detection for sources that also list onsite roles (the ATS boards).
 *
 * Field names differ per ATS and some are outright unreliable: Ashby marks
 * hybrid San Francisco roles with `isRemote: true`. So `workplaceType` wins when
 * the source provides it, and the location string is only a fallback.
 *
 * The location fallback matches remote wording only, never a geographic
 * eligibility token. "Buenos Aires, Argentina" means an office in Buenos Aires,
 * and a role open to Argentina is normally listed as "Remote - Argentina", which
 * the remote wording already catches.
 */

const REMOTE_TOKENS =
  /\b(remote|worldwide|anywhere|distributed|telecommute|wfh|work from home)\b/i;

export function looksRemote(location) {
  return REMOTE_TOKENS.test(String(location ?? ""));
}

/**
 * @param {object} job
 * @param {true|false|null} job.remoteHint explicit flag from the source, when it has one
 * @param {string} job.location location label
 * @returns {boolean}
 */
export function isRemote({ remoteHint, location }) {
  if (remoteHint === true) return true;
  if (remoteHint === false) return false;
  return looksRemote(location);
}
