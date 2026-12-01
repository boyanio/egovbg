/**
 * The employer is identified by an ЕИК (9 digits, or 13 for a branch or
 * division) or by a 10-digit service number from the НАП register.
 */
export const EMPLOYER_ID_PATTERN = "\\d{9}|\\d{10}|\\d{13}";

export const isEmployerId = (value: string) => /^(\d{9}|\d{10}|\d{13})$/.test(value);

/** Only an ЕИК can be looked up in the Trade Register. */
export const isEik = (value: string) => /^(\d{9}|\d{13})$/.test(value);

/**
 * Company lookup endpoint; `?eik=<ЕИК>` is appended to it.
 *
 * The Trade Register API does not allow cross-origin requests, so the browser
 * cannot call it directly. In development the default path is forwarded to the
 * register by the Vite dev server (see vite.config.ts). Production builds set
 * VITE_EIK_LOOKUP_URL (see .env.production) to the PHP proxy in api/employer-lookup.php.
 */
const LOOKUP_URL: string = import.meta.env.VITE_EIK_LOOKUP_URL ?? "/api/employer-lookup";

/**
 * Looks up a company's name in the Bulgarian Trade Register.
 * Resolves to `null` when the register has no company with this ЕИК, and
 * rejects when the lookup itself fails.
 */
export async function lookupEmployerName(eik: string, signal?: AbortSignal): Promise<string | null> {
  // The register is keyed by the 9-digit ЕИК of the company itself.
  const response = await fetch(`${LOOKUP_URL}?eik=${eik.slice(0, 9)}`, {
    // The register translates the legal form (ЕАД → EAD) unless Bulgarian is requested.
    headers: { Accept: "application/json", "Accept-Language": "bg" },
    signal,
  });
  if (!response.ok) {
    throw new Error(`Employer lookup failed: ${response.status} ${response.statusText}`);
  }

  // An unknown ЕИК is answered with 200 and an empty body.
  const body = await response.text();
  if (!body) return null;

  const deed: { fullName?: string; companyName?: string } = JSON.parse(body);
  return deed.fullName || deed.companyName || null;
}
