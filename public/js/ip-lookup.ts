/**
 * The country of the visitor by the IP address, from ipinfo.io.
 */

const requests = new Map<string, Promise<string | null>>()

/**
 * Ask ipinfo.io for the country of the visitor.
 *
 * One request per API key for the whole page: every field with the lookup
 * shares it. Never rejects: a failed lookup is "no country".
 *
 * @param token API key of ipinfo.io, may be empty.
 * @returns Lower-case ISO2 code or null.
 */
export function lookupCountry (token: string): Promise<string | null> {
  let request = requests.get(token)

  if (!request) {
    const url = 'https://ipinfo.io/json' + (token ? '?token=' + encodeURIComponent(token) : '')

    request = fetch(url, { headers: { Accept: 'application/json' } })
      .then(response => response.ok ? response.json() : null)
      .then((data: { country?: unknown } | null) => typeof data?.country === 'string' ? data.country.toLowerCase() : null)
      .catch(() => null)

    requests.set(token, request)
  }

  return request
}
