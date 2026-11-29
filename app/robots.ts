import type { MetadataRoute } from 'next';
import { getBaseUrl } from '@/features/dashboard/lib/getBaseUrl';

export const dynamic = 'force-dynamic';

/** The shop is public; staff pages, accounts, bags and orders are not for search engines. */
export default async function robots(): Promise<MetadataRoute.Robots> {
  const base = await getBaseUrl();
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/dashboard', '/account', '/bag', '/order', '/api'] }],
    ...(base ? { sitemap: `${base}/sitemap.xml` } : {}),
  };
}
