import type { Metadata } from 'next';
import { VisitPage } from '@/features/storefront/screens/VisitPage';
import { getPublicCannabisStorefrontSettings } from '@/features/storefront/lib/data/menu';
import { getBaseUrl } from '@/features/dashboard/lib/getBaseUrl';
import { pageMetadata } from '@/features/storefront/lib/seo';
import { addressLines, openState } from '@/features/storefront/lib/visit';
import { coverPhoto } from '@/features/storefront/components/StorefrontShell';
export default VisitPage;
export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const [settings, base] = await Promise.all([getPublicCannabisStorefrontSettings(), getBaseUrl()]);
  const address = addressLines(settings.visit).join(', ');
  return pageMetadata({ base, path: '/visit', title: settings.businessName ? `${settings.businessName} · Visit` : 'Visit', description: [address, openState(settings.visit) ? `Daily ${openState(settings.visit)!.hours}` : ''].filter(Boolean).join(' · ') || settings.description, image: coverPhoto(settings).src });
}
