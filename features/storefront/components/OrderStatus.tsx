'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { formatPrice } from '../lib/format';
import { publicGraphql } from '../lib/api';

type Order = { reference: string; status: string; name: string; paymentMethod: string; paymentStatus: string; currencyCode: string; timezone: string; pickupStart: string; pickupEnd: string;
  subtotalCents: number; taxCents: number; discountCents: number; totalCents: number; lines: Array<{ title: string; units: number; totalCents: number }> };

const STATE: Record<string, string> = { reserved: 'Reserved. We’re getting it ready.', picking: 'We’re picking your order.', staged: 'Ready for pickup.', final_verification: 'Ready for pickup.', completed: 'Picked up. Thank you!', cancelled: 'This order was cancelled.', expired: 'The pickup time passed before this order was collected, so we released it. You’re welcome to order again.' };

const HEADING: Record<string, string> = { cancelled: 'Order cancelled', expired: 'Order expired', completed: 'Order picked up' };
const heading = (text: string) => <h1 className="cn-display mb-6 text-[56px] text-cn-ink sm:text-[88px]">{text}</h1>;

/** The confirmation page. The order is private to whoever placed it: the key travels in the URL fragment. */
export function OrderStatus({ reference, store }: { reference: string; store?: { name: string; address: string[]; directions: string | null } }) {
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState('');
  // The order link's key, kept for Cancel; it is never shown, so it needs no render.
  const proof = useRef('');
  const [busy, setBusy] = useState(false);
  const [locked, setLocked] = useState(false);
  const [asking, setAsking] = useState(false);
  useEffect(() => {
    // Arriving from checkout keeps the bag page's scroll; start at the top so the heading and reference are seen.
    const fromUrl = decodeURIComponent(window.location.hash.slice(1));
    const key = fromUrl || window.sessionStorage.getItem(`cn-order-${reference}`) || '';
    // No key: the order still opens for the signed-in shopper it belongs to.
    if (key) { window.sessionStorage.setItem(`cn-order-${reference}`, key); proof.current = key; }
    publicGraphql<{ cannabisPickupOrder: Order }>('query($r:String!,$p:String!){ cannabisPickupOrder(reference:$r, proof:$p) }', { r: reference, p: key }).then(data => { setOrder(data.cannabisPickupOrder); window.scrollTo(0, 0); }).catch(failure => { setError(key ? failure.message : 'Sign in to see this order, or open it from the link in your confirmation email.'); setLocked(!key); window.scrollTo(0, 0); });
  }, [reference]);

  const cancel = async () => {
    setBusy(true); setError('');
    try { await publicGraphql('mutation($r:String!,$p:String!){ cancelCannabisPickupOrder(reference:$r, proof:$p) }', { r: reference, p: proof.current }); setOrder(current => current && { ...current, status: 'cancelled' }); }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'Could not cancel.'); }
    setBusy(false); setAsking(false);
  };

  if (error && !order) return <>{heading('Your order')}<p role="alert" className="text-[17px] text-cn-ink">{error}</p>{locked && <p className="mt-6"><Link href={`/account/signin?next=${encodeURIComponent(`/order/${reference}`)}`} data-tone="ink" className="cn-btn min-h-12">Sign in</Link></p>}</>;
  if (!order) return <>{heading('Your order')}<p className="text-cn-ink-2">Loading your order…</p></>;
  const money = (cents: number) => formatPrice(cents, order.currencyCode);
  const when = (iso: string, opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-US', { timeZone: order.timezone || undefined, ...opts }).format(new Date(iso));
  const active = ['reserved', 'preliminarily_eligible'].includes(order.status);
  // A cancelled, expired or collected order has no pickup ahead: no window, no ID reminder.
  const closed = ['cancelled', 'expired', 'completed'].includes(order.status);
  return <>{heading(HEADING[order.status] ?? 'Order placed')}<div className="max-w-2xl space-y-6">
    <p className="text-[17px] text-cn-ink-2">{STATE[order.status] ?? 'Your order is being handled.'}</p>
    <p className="cn-display cn-num text-[44px] text-cn-ink" data-testid="order-reference">{order.reference}</p>
    {!closed && order.pickupStart && <p className="text-[18px] text-cn-ink">Pickup {when(order.pickupStart, { weekday: 'long', month: 'short', day: 'numeric' })}, {when(order.pickupStart, { hour: 'numeric', minute: '2-digit' })} – {when(order.pickupEnd, { hour: 'numeric', minute: '2-digit' })}</p>}
    {!closed && store && store.address.length > 0 && <p className="text-[17px] text-cn-ink-2">
      <span className="text-cn-ink">{store.name}</span>, {store.address.join(', ')}
      {store.directions && <>{' · '}<a href={store.directions} target="_blank" rel="noreferrer" className="cn-link inline-flex min-h-11 items-center">Directions</a></>}
    </p>}
    {!closed && <p className="border-l-2 border-cn-ink pl-4 text-[17px] text-cn-ink">Bring a valid government-issued photo ID. We check it before handing over your order.</p>}
    <ul className="border-t border-cn-line">{order.lines.map(line => <li key={line.title} className="flex justify-between gap-4 border-b border-cn-line py-3"><span>{line.units} × {line.title}</span><span className="cn-num">{money(line.totalCents)}</span></li>)}</ul>
    <dl className="space-y-1 text-[16px]">
      <div className="flex justify-between"><dt className="text-cn-ink-2">Subtotal</dt><dd className="cn-num">{money(order.subtotalCents)}</dd></div>
      {order.discountCents > 0 && <div className="flex justify-between"><dt className="text-cn-ink-2">Discount</dt><dd className="cn-num">−{money(order.discountCents)}</dd></div>}
      <div className="flex justify-between"><dt className="text-cn-ink-2">Tax</dt><dd className="cn-num">{money(order.taxCents)}</dd></div>
      <div className="flex justify-between text-[20px] font-semibold"><dt>Total</dt><dd className="cn-num">{money(order.totalCents)}</dd></div>
    </dl>
    <p className="text-cn-ink-2">{order.paymentMethod === 'card' && order.paymentStatus === 'unconfirmed' ? 'We are confirming your payment. Please do not pay again.' : ['cancelled', 'expired'].includes(order.status) ? (order.paymentMethod === 'card' ? 'Your card hold was released. You were not charged.' : 'No payment was taken.') : order.paymentMethod === 'card' ? (order.paymentStatus === 'authorized' ? 'Your card is authorized and is charged when you pick up.' : order.paymentStatus === 'voided' ? 'The card hold was released.' : order.paymentStatus === 'captured' ? 'Paid by card.' : order.paymentStatus === 'paid_at_pickup' ? 'Paid at pickup.' : '') : order.paymentStatus === 'paid_at_pickup' ? 'Paid at pickup.' : 'You’ll pay at pickup.'}</p>
    {error && <p role="alert" className="font-semibold text-cn-warn">{error}</p>}
    <div className="flex flex-wrap gap-2"><Link href="/#menu" className="cn-btn">Back to the menu</Link>{active && !asking && <button type="button" className="cn-btn" onClick={() => setAsking(true)}>Cancel order</button>}</div>
    {active && asking && <div role="group" aria-label="Cancel this order" className="space-y-3 border-l-2 border-cn-warn pl-4">
      <p className="text-[17px] text-cn-ink">Cancel this order? Your items go back on the shelf.</p>
      <div className="flex flex-wrap gap-2"><button type="button" data-tone="ink" className="cn-btn" disabled={busy} onClick={cancel}>{busy ? 'Cancelling…' : 'Yes, cancel it'}</button><button type="button" className="cn-btn" disabled={busy} onClick={() => setAsking(false)}>Keep my order</button></div>
    </div>}
  </div></>;
}
