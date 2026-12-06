import type { Metadata } from 'next';
import { ProductPage } from '@/features/storefront/screens/ProductPage';
import { getPublicCannabisMenu, getPublicCannabisStorefrontSettings } from '@/features/storefront/lib/data/menu';
import { getBaseUrl } from '@/features/dashboard/lib/getBaseUrl';
import { pageMetadata } from '@/features/storefront/lib/seo';
import { formatPrice } from '@/features/storefront/lib/format';
export default ProductPage;
export const dynamic = 'force-dynamic';

/** The item's own name, price and photo, so a shared link previews the item and not the whole menu. */
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const [{ id }, menu, settings, base] = await Promise.all([params, getPublicCannabisMenu(), getPublicCannabisStorefrontSettings(), getBaseUrl()]);
  const product = menu.products.find(item => item.id === decodeURIComponent(id));
  if (!product) return { title: 'Not on the menu', robots: { index: false } };
  const store = settings.businessName;
  return pageMetadata({ base, path: `/menu/${product.id}`, title: store ? `${product.name} · ${store}` : product.name,
    description: [`${product.form} · ${formatPrice(product.priceCents, menu.currencyCode)}`, product.description].filter(Boolean).join(' · '), image: product.imageUrl ? `/menu/${product.id}/photo` : null });
}
