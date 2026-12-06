import Link from 'next/link';
import type { CSSProperties } from 'react';
import { cn } from '@/lib/utils';
import { formatPrice } from '../lib/format';
import { chapterInk } from '../lib/chapters';
import { QuickAdd } from './QuickAdd';

export type TileProduct = {
  id: string; name: string; form: string; priceCents?: number; imageUrl?: string | null; description?: string | null;
  adultUseEligible?: boolean; medicalEligible?: boolean;
  potency?: { unit: 'percent' | 'mg'; thc: number | null; cbd: number | null; strain: string | null } | null;
};

/** "Hybrid", "THC 24.5%", "CBD 0.1%": only what staff recorded from the label. */
export function potencyFacts(product: TileProduct): string[] {
  const potency = product.potency; if (!potency) return [];
  const unit = potency.unit === 'percent' ? '%' : ' mg';
  return [potency.strain ? (potency.strain === 'cbd' ? 'CBD' : potency.strain[0].toUpperCase() + potency.strain.slice(1)) : '', potency.thc != null ? `THC ${potency.thc}${unit}` : '', potency.cbd != null ? `CBD ${potency.cbd}${unit}` : ''].filter(Boolean);
}

export const channelLabel = (product: TileProduct) => [product.adultUseEligible && 'Adult-use', product.medicalEligible && 'Medical'].filter(Boolean).join(' · ');

/** One catalog entry: name and price on one baseline, a spec line, the description's first lines. */
export function CatalogEntry({ product, currencyCode, showChannel = true }: { product: TileProduct; currencyCode?: string | null; showChannel?: boolean }) {
  const channel = showChannel ? channelLabel(product) : '';
  // The row is the link to the item; the add button sits beside it, never inside it.
  return <div style={{ '--chapter': chapterInk(product.form) } as CSSProperties} className="cn-entry flex min-w-0 items-start gap-3 sm:gap-4">
  <Link href={`/menu/${encodeURIComponent(product.id)}`} className="group flex min-w-0 flex-1 gap-4 py-4 transition-transform duration-150 active:scale-[0.995] sm:py-5">
    {product.imageUrl && <span className="block size-[72px] shrink-0 overflow-hidden rounded-[3px] bg-cn-raise sm:size-[88px]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={product.imageUrl} alt="" loading="lazy" className="size-full object-cover" />
    </span>}
    <span className="block min-w-0 flex-1">
      <span className="flex items-baseline justify-between gap-4">
        <span className="cn-name cn-entry-name min-w-0 break-words text-[22px] leading-[26px] text-cn-ink sm:text-[24px] sm:leading-[28px]">{product.name}</span>
        {product.priceCents != null && <span className="cn-display cn-num shrink-0 text-[24px] text-cn-ink sm:text-[26px]">{formatPrice(product.priceCents, currencyCode)}</span>}
      </span>
      <span className="mt-1.5 flex flex-wrap items-baseline gap-x-3 gap-y-0.5 text-[14px] text-cn-ink-2">
        <span>{product.form}</span>
        {potencyFacts(product).map(fact => <span key={fact} className="cn-num text-cn-ink">{fact}</span>)}
        {channel && <span>{channel}</span>}
      </span>
      {product.description && <span className="mt-1.5 line-clamp-2 block max-w-[60ch] text-[15px] [text-wrap:pretty] leading-[22px] text-cn-ink-3">{product.description}</span>}
    </span>
  </Link>
  {product.priceCents != null && <span className="shrink-0 pt-3 sm:pt-4"><QuickAdd product={{ id: product.id, name: product.name, priceCents: product.priceCents }} /></span>}
  </div>;
}

/** The item's plate: its photo when there is one, otherwise its chapter's ink with the item's record printed on it. */
export function ProductPlate({ product, specs, className }: { product: TileProduct; specs: Array<[string, string]>; className?: string }) {
  if (product.imageUrl) {
    // Capped so the tall jar photos never push the purchase block off screen: 400px on a phone (where it
    // sits below Add to bag), and the viewport under the header on a wide screen.
    return <div className={cn('aspect-[4/5] max-h-[400px] w-full overflow-hidden rounded-[4px] bg-cn-raise lg:max-h-[calc(100svh-220px)] lg:min-h-[420px]', className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={product.imageUrl} alt="" className="size-full object-cover" loading="eager" />
    </div>;
  }
  // No photo: the plate is printed like the jar's label. On a wide screen the square's top carries the item's name so it never reads as an empty frame.
  return <div style={{ background: chapterInk(product.form) }} className={cn('flex w-full flex-col justify-between gap-10 overflow-hidden rounded-[4px] p-5 text-cn-on-ink sm:p-8 lg:aspect-square', className)}>
    <div aria-hidden="true" className="hidden min-w-0 lg:block">
      <p className="text-[15px] font-semibold">{product.form}</p>
      <p className="cn-display mt-3 max-w-[14ch] break-words text-[64px] [text-wrap:balance] xl:text-[80px]">{product.name}</p>
    </div>
    <dl aria-label="Item record">
      {specs.map(([term, value]) => <div key={term} className="grid grid-cols-[7rem_minmax(0,1fr)] items-baseline gap-4 border-t border-cn-on-ink/25 py-2.5 sm:grid-cols-[9rem_minmax(0,1fr)]">
        <dt className="text-[15px] font-semibold">{term}</dt>
        <dd className="cn-display cn-num min-w-0 break-words text-[30px] sm:text-[44px]">{value}</dd>
      </div>)}
    </dl>
  </div>;
}
