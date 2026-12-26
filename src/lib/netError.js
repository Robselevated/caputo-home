// Did this request fail on the way (no signal, a stalled radio, our own abort
// timeout) rather than get turned down by the server? The phone can say it is
// online while nothing gets through, so navigator.onLine alone is not enough.
// Server errors always carry a code; these never do.
const NETWORK_RE = /^(?:TypeError|AbortError|TimeoutError|FetchError|NetworkError)\b|failed to fetch|load failed|networkerror|network connection was lost|network request failed|was aborted|request timed out/i

// The access token ran out and could not be refreshed yet.
const TOKEN_CODES = new Set(['PGRST301', 'PGRST303'])

export function isNetworkFailure(error) {
  if (!error || typeof error !== 'object') return false
  if (error.__timeout) return true
  if (TOKEN_CODES.has(error.code)) return true
  if (error.code && typeof error.code === 'string') return false
  return NETWORK_RE.test(error.name && error.name !== 'Error' ? `${error.name}: ${error.message}` : String(error.message ?? ''))
}
