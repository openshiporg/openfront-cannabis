import type { MetadataRoute } from 'next';
import { getBaseUrl } from '@/features/dashboard/lib/getBaseUrl';
import { getPublicCannabisMenu } from '@/features/storefront/lib/data/menu';

export const dynamic = 'force-dynamic';

/** The public pages: the menu, the visit page and each product on the menu right now. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [base, menu] = await Promise.all([getBaseUrl(), getPublicCannabisMenu()]);
  return [
    { url: `${base}/`, changeFrequency: 'daily', priority: 1 },
    { url: `${base}/visit`, changeFrequency: 'monthly', priority: 0.6 },
    ...menu.products.map(product => ({ url: `${base}/menu/${product.id}`, changeFrequency: 'daily' as const, priority: 0.8 })),
  ];
}
