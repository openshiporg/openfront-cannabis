import type { Metadata } from 'next';
import type { PublicCannabisMenu, PublicStorefrontSettingsResult } from './data/menu';

type Product = PublicCannabisMenu['products'][number];
const hhmm = (minute: number) => `${String(Math.floor(minute / 60) % 24).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;
const absolute = (base: string, path: string) => path.startsWith('http') ? path : `${base}${path}`;

/** Title, description, canonical address and the link preview for one public page. */
export function pageMetadata({ base, path, title, description, image }: { base: string; path: string; title: string; description?: string | null; image?: string | null }): Metadata {
  const images = image ? [absolute(base, image)] : undefined;
  return {
    title, description: description || undefined,
    alternates: { canonical: `${base}${path}` },
    openGraph: { type: 'website', url: `${base}${path}`, title, description: description || undefined, images },
    twitter: { card: images ? 'summary_large_image' : 'summary', title, description: description || undefined, images },
  };
}

/** The store as search engines read it: name, address, phone and daily hours, only from what the store has set. */
export function storeJsonLd(base: string, settings: PublicStorefrontSettingsResult, image?: string | null) {
  const visit = settings.visit; const address = visit?.address;
  if (!settings.businessName) return null;
  return {
    '@context': 'https://schema.org', '@type': 'Store', '@id': `${base}/#store`, name: settings.businessName, url: `${base}/`,
    ...(settings.description || settings.tagline ? { description: settings.description || settings.tagline } : {}),
    ...(image ? { image: absolute(base, image) } : {}),
    ...(visit?.phone ? { telephone: visit.phone } : {}),
    ...(address?.line1 ? { address: { '@type': 'PostalAddress', streetAddress: address.line1, addressLocality: address.city ?? undefined, addressRegion: address.region ?? undefined, postalCode: address.postalCode ?? undefined, addressCountry: address.country ?? undefined } } : {}),
    ...(visit?.hours ? { openingHoursSpecification: [{ '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], opens: hhmm(visit.hours.opensMinute), closes: hhmm(visit.hours.closesMinute) }] } : {}),
  };
}

/** One item on the menu: it is listed only while it is in stock, so the offer is in stock, for pickup at the store. */
export function productJsonLd(base: string, product: Product, currencyCode: string | null | undefined, storeName?: string | null) {
  return {
    '@context': 'https://schema.org', '@type': 'Product', name: product.name, category: product.form, url: `${base}/menu/${product.id}`,
    ...(product.description ? { description: product.description } : {}),
    ...(product.imageUrl ? { image: `${base}/menu/${product.id}/photo` } : {}),
    ...(product.priceCents != null && currencyCode ? { offers: { '@type': 'Offer', price: (product.priceCents / 100).toFixed(2), priceCurrency: currencyCode, availability: 'https://schema.org/InStock', availableDeliveryMethod: 'https://schema.org/OnSitePickup', url: `${base}/menu/${product.id}`, ...(storeName ? { seller: { '@type': 'Store', '@id': `${base}/#store`, name: storeName } } : {}) } } : {}),
  };
}

/** Serialized for a script tag: "<" is escaped so a product name can never close the tag. */
export const jsonLdText = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c');
