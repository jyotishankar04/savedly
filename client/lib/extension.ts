/** Keep the extension private until the launch build opts in. */
export const CHROME_EXTENSION_ENABLED = process.env.NEXT_PUBLIC_CHROME_EXTENSION_ENABLED === "true";

export const CHROME_WEB_STORE_URL = "https://chromewebstore.google.com/detail/savedly/ohhfepdoalacfbbjplmnflhjcjbkhfgp";

/** Public cards can still reference the extension from a previous launch. */
export function isExtensionLink(url: string | null): boolean {
  return !!url && /(?:\/chrome-extension\b|\/help\/(?:docs\/get-started\/)?extension\b|chromewebstore\.google\.com|chrome\.google\.com\/webstore)/i.test(url);
}
