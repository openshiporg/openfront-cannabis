import { getPublicCannabisMenu, getPublicCannabisStorefrontSettings } from '../lib/data/menu';
import { notFound } from 'next/navigation';
import { menuForms, menuItems } from './MenuPage';
import { OrderStatus } from '../components/OrderStatus';
import { StorefrontShell, storeName } from '../components/StorefrontShell';
import { addressLines, directionsHref } from '../lib/visit';

export async function OrderPage({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  let id = '';
  try { id = decodeURIComponent(reference); } catch { notFound(); }
  if (!/^PU-[0-9A-F]{12}$/.test(id)) notFound();
  const [settings, menu] = await Promise.all([getPublicCannabisStorefrontSettings(), getPublicCannabisMenu()]);
  return <StorefrontShell settings={settings} forms={menuForms(menuItems(menu))}>
    <section className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 sm:py-14"><OrderStatus reference={id} store={{ name: storeName(settings), address: addressLines(settings.visit), directions: directionsHref(settings.visit) }} /></section>
  </StorefrontShell>;
}
