'use client';

import Link from 'next/link';
import { Plus } from 'lucide-react';
import { MAX_UNITS, useBag } from '../lib/bag';
import { formatPrice } from '../lib/format';

/** Add one from the menu row, without opening the item. The bag count on the button is the confirmation. */
export function QuickAdd({ product }: { product: { id: string; name: string; priceCents: number } }) {
  const bag = useBag();
  const units = bag.items.find(item => item.id === product.id)?.units ?? 0;
  const full = units >= MAX_UNITS || (units === 0 && bag.items.length >= 10);
  return <button type="button" disabled={full} data-in-bag={units > 0 || undefined}
    aria-label={units > 0 ? `Add another ${product.name}, ${units} in bag` : `Add ${product.name} to bag`}
    onClick={() => bag.add(product, 1)} className="cn-add">
    {/* Keyed by the count so each add replays the pop. */}
    {units > 0 ? <span key={units} className="cn-add-count cn-num text-[16px] font-bold" aria-hidden="true">{units}</span> : <Plus className="size-5" aria-hidden="true" />}
  </button>;
}

/** The bag, pinned to the bottom of the menu once it holds something: count, subtotal, one tap to checkout. */
export function BagBar({ currencyCode }: { currencyCode?: string | null }) {
  const bag = useBag();
  if (!bag.ready || bag.count === 0) return null;
  return <>
    <div aria-hidden="true" className="h-[76px]" />
    <div className="cn-bagbar fixed inset-x-0 bottom-0 z-30 border-t border-cn-line bg-cn-bg pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <p className="min-w-0 text-[15px] text-cn-ink-2" aria-live="polite">
          <span className="cn-display cn-num mr-2 text-[26px] text-cn-ink">{formatPrice(bag.subtotalCents, currencyCode)}</span>
          <span className="whitespace-nowrap">{bag.count} {bag.count === 1 ? 'item' : 'items'} · before tax</span>
        </p>
        <Link href="/bag" data-tone="ink" className="cn-btn min-h-12 shrink-0">Order for pickup</Link>
      </div>
    </div>
  </>;
}
