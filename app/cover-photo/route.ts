import { NextResponse } from 'next/server';
import { getBaseUrl } from '@/features/dashboard/lib/getBaseUrl';
import { getPublicCannabisStorefrontSettings } from '@/features/storefront/lib/data/menu';
import { coverPhoto } from '@/features/storefront/components/StorefrontShell';

export const dynamic = 'force-dynamic';

/** A lasting address for the store's cover photo, for link previews and search engines. */
export async function GET() {
  return NextResponse.redirect(new URL(coverPhoto(await getPublicCannabisStorefrontSettings()).src, await getBaseUrl()), 302);
}
