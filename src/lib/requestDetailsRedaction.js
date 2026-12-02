// Redaction of conversation payloads in /api/usage/request-details.
//
// The stored details hold full prompts, tool calls and provider responses, so the
// API drops them by default (upstream security fix 8a527fec). Custom override for
// a private, trusted dashboard: REQUEST_DETAILS_REDACT=false returns them as stored.

export const REQUEST_DETAILS_PAYLOAD_KEYS = ["request", "providerRequest", "providerResponse", "response"];

/**
 * Fails CLOSED: only an explicit "false" (case-insensitive, trimmed) disables
 * redaction. Unset, empty, "0", "no", typos... all keep it on.
 */
export function shouldRedactRequestDetails(env = process.env) {
  return String(env?.REQUEST_DETAILS_REDACT ?? "").trim().toLowerCase() !== "false";
}

/** Replace each payload field with { redacted: true }; keep metadata untouched. */
export function redactRequestDetails(details) {
  return (details || []).map((d) => {
    const redacted = { ...d };
    for (const key of REQUEST_DETAILS_PAYLOAD_KEYS) {
      if (redacted[key] !== undefined) redacted[key] = { redacted: true };
    }
    return redacted;
  });
}
