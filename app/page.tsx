import type { Metadata } from 'next';
import MenuPage from '@/features/storefront/screens/MenuPage';
import { getPublicCannabisStorefrontSettings } from '@/features/storefront/lib/data/menu';
import { getBaseUrl } from '@/features/dashboard/lib/getBaseUrl';
import { pageMetadata } from '@/features/storefront/lib/seo';
import { coverPhoto } from '@/features/storefront/components/StorefrontShell';
export default MenuPage;
export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const [settings, base] = await Promise.all([getPublicCannabisStorefrontSettings(), getBaseUrl()]);
  return pageMetadata({ base, path: '/', title: settings.businessName ? `${settings.businessName} · Menu` : 'Dispensary menu', description: settings.description || settings.tagline || 'Dispensary menu.', image: coverPhoto(settings).src });
}
