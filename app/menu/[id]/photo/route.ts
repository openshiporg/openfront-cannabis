import { NextResponse } from 'next/server';
import { getBaseUrl } from '@/features/dashboard/lib/getBaseUrl';
import { getPublicCannabisMenu } from '@/features/storefront/lib/data/menu';

export const dynamic = 'force-dynamic';

/** A lasting address for an item's photo. Stored photos are served through short-lived links, so link previews and search engines point here. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const [{ id }, menu] = await Promise.all([params, getPublicCannabisMenu()]);
  const url = menu.products.find(product => product.id === id)?.imageUrl;
  if (!url) return new NextResponse(null, { status: 404 });
  return NextResponse.redirect(new URL(url, await getBaseUrl()), 302);
}
