import type { DeclarationKind } from "./declarations";

declare global {
  interface Window {
    /** Set by the Umami script in index.html; missing when it is blocked or has not loaded yet. */
    umami?: { track: (event: string, data?: Record<string, string | number>) => unknown };
  }
}

/**
 * Counts a generated PDF in Umami, telling the two declarations apart.
 * Only the declaration kind is sent, never anything from the form.
 *
 * Tracking is best effort: it must never get in the way of the form, so a
 * blocked or failing script is ignored.
 */
export function trackPdfGenerated(kind: DeclarationKind): void {
  try {
    window.umami?.track("tax-relief-pdf-generated", { kind });
  } catch {
    // Analytics is optional.
  }
}
