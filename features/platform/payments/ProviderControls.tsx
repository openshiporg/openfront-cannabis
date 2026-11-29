'use client';
import { useActionState } from 'react';
import { buttonClass, inputClass, labelClass } from '@/features/platform/components/cannabis-ui';
import { connectCardProvider, updatePaymentProviderInstalled, linkTenderProvider } from './actions';

export function ProviderToggle({ id, installed }: { id: string; installed: boolean }) {
  const [state, action, pending] = useActionState(updatePaymentProviderInstalled, null as any);
  return <form action={action} className="flex items-center gap-2"><input type="hidden" name="providerId" value={id}/><input type="hidden" name="isInstalled" value={String(!installed)}/><button disabled={pending} className="inline-flex min-h-9 items-center rounded-[5px] border border-border px-3 text-[13px] font-medium hover:bg-muted/50">{installed ? 'Switch off' : 'Switch on'}</button>{state?.error && <span role="alert">{state.error}</span>}</form>;
}
export function TenderProviderLink({ providers, tenders }: { providers: Array<{id:string;name:string}>; tenders: Array<{id:string;displayName:string;type:string}> }) {
  const [state, action, pending] = useActionState(linkTenderProvider, null as any);
  return <form action={action} className="grid gap-2 sm:grid-cols-3"><label className="text-xs">Payment type at the counter<select required name="tenderId" className="mt-1 block w-full rounded border bg-background p-2">{tenders.filter(t=>t.type!=='cash').map(t=><option key={t.id} value={t.id}>{t.displayName}</option>)}</select></label><label className="text-xs">Payment provider<select required name="providerId" className="mt-1 block w-full rounded border bg-background p-2">{providers.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label><button disabled={pending} className="self-end rounded border px-3 py-2 text-sm">Save</button>{state?.error&&<span role="alert">{state.error}</span>}</form>;
}

/** Where the store enters its Authorize.net keys. Nothing is saved until Authorize.net accepts them. */
export function CardKeysForm({ connected }: { connected: boolean }) {
  const [state, action, pending] = useActionState(connectCardProvider, null as { error?: string; success?: boolean; apiLoginId?: string } | null);
  if (state?.success) return <p role="status" className="text-sm">Authorize.net is connected. Shoppers can now pay by card when they order online.</p>;
  return <form action={action} className="grid max-w-xl gap-3">
    <p className="text-[13px] text-muted-foreground">Find these in your Authorize.net account under Account, then API Credentials &amp; Keys. We check them with Authorize.net before saving.</p>
    <label className={labelClass}>API login ID<input name="apiLoginId" required maxLength={60} autoComplete="off" spellCheck={false} defaultValue={state?.apiLoginId} className={inputClass} /></label>
    <label className={labelClass}>Transaction key<input name="transactionKey" type="password" required maxLength={60} autoComplete="off" className={inputClass} /></label>
    <label className={labelClass}>Signature key (optional)<input name="signatureKey" type="password" maxLength={300} autoComplete="off" className={inputClass} /><span className="mt-1 block font-normal text-muted-foreground">Lets Authorize.net tell this store about voids and refunds made in its own website.</span></label>
    {state?.error && <p role="alert" className="text-sm font-medium text-destructive">{state.error}</p>}
    <div><button type="submit" disabled={pending} className={buttonClass('primary', 'max-sm:min-h-11')}>{pending ? 'Checking with Authorize.net…' : connected ? 'Replace keys' : 'Connect Authorize.net'}</button></div>
  </form>;
}
