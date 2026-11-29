type Credentials = Record<string, unknown> | null | undefined;
const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
export type AuthorizeNetKeys = { apiLoginId: string; clientKey: string; env: "test" | "production" };

/**
 * The store's Authorize.net account, or null when card payment is not connected. Keys saved from the
 * Payment providers page (the provider record's credentials) come first; the host's environment is the fallback.
 * Only the public Accept.js identifiers are returned; the transaction key stays with the adapter.
 */
export function authorizeNetKeys(credentials?: Credentials): AuthorizeNetKeys | null {
  const saved = credentials && typeof credentials === "object" ? credentials : {};
  if (text(saved.apiLoginId) && text(saved.transactionKey) && text(saved.clientKey)) return { apiLoginId: text(saved.apiLoginId), clientKey: text(saved.clientKey), env: saved.env === "production" ? "production" : "test" };
  const env = process.env;
  if (env.AUTHORIZENET_API_LOGIN_ID && env.AUTHORIZENET_TRANSACTION_KEY && env.NEXT_PUBLIC_AUTHORIZENET_CLIENT_KEY && env.NEXT_PUBLIC_AUTHORIZENET_API_LOGIN_ID === env.AUTHORIZENET_API_LOGIN_ID) {
    return { apiLoginId: env.AUTHORIZENET_API_LOGIN_ID, clientKey: env.NEXT_PUBLIC_AUTHORIZENET_CLIENT_KEY, env: env.AUTHORIZENET_ENV === "production" ? "production" : "test" };
  }
  return null;
}

export function isPaymentProviderConfigured(code: string, credentials?: Credentials): boolean {
  if (code.startsWith("pp_manual")) return true;
  if (code.startsWith("pp_aeropay")) return Boolean(process.env.AEROPAY_API_KEY && process.env.AEROPAY_API_SECRET && process.env.AEROPAY_MERCHANT_ID && process.env.AEROPAY_WEBHOOK_SECRET && process.env.AEROPAY_BANK_ACCOUNT_ID);
  if (code.startsWith("pp_authorizenet")) return Boolean(authorizeNetKeys(credentials));
  return false;
}
export type PublicCardConfig = { provider: "authorizenet" } & AuthorizeNetKeys;
/** Only public Accept.js identifiers ever leave the server; Aeropay is server-mediated and exposes nothing. */
export function getPublicPaymentProviderConfig(code: string, credentials?: Credentials): PublicCardConfig | null {
  if (!code.startsWith("pp_authorizenet")) return null;
  const keys = authorizeNetKeys(credentials);
  return keys ? { provider: "authorizenet", ...keys } : null;
}
