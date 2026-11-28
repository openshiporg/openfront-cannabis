'use client';

import { useState } from 'react';
import { formatMicrounits } from '@/features/lib/quantity';
import type { WorkspaceData } from '@/features/platform/workspaces/lib/contract';
import { formatUsableThrough, formatWhen, Pager, SearchForm } from '@/features/platform/operations/components/WorkspaceKit';
import { ButtonLink, Dot, DotLabel, Panel, Ref, StatusText, statusTone, TabBar, TabLink, Tabs, type DotTone, codeLabel, sentenceCase } from '@/features/platform/components/cannabis-ui';
import { PlaceHoldForm } from './PlaceHoldForm';
import { CountCorrectionForm, LabResultForm, PotencyForm, ReleaseHoldForm, ReleasePackageForm } from '@/features/platform/operations/components/SaleForms';
import { hasDiscrepancy, readable, readinessReasons, type CustodyPackage } from '../lib/custody';

type Props = { data: WorkspaceData<'inventory'>; params: Record<string, string | undefined> };
const FILTERS: Array<{ id: keyof WorkspaceData<'inventory'>['counts']; label: string; tone?: DotTone }> = [
  { id: 'all', label: 'All' }, { id: 'ready', label: 'Ready to sell', tone: 'ok' }, { id: 'receiving', label: 'Receiving', tone: 'warn' }, { id: 'held', label: 'Held or recalled', tone: 'danger' }, { id: 'closed', label: 'Depleted or destroyed', tone: 'muted' },
];

function packageTone(pkg: CustodyPackage): DotTone {
  if (hasDiscrepancy(pkg)) return 'danger';
  if (pkg.readiness.ready) return 'ok';
  return statusTone(pkg.status);
}

function potencyText(potency: Record<string, unknown> | null) {
  if (!potency || (potency.unit !== 'percent' && potency.unit !== 'mg')) return '';
  const unit = potency.unit === 'percent' ? '%' : ' mg';
  return [typeof potency.thc === 'number' ? `THC ${potency.thc}${unit}` : '', typeof potency.cbd === 'number' ? `CBD ${potency.cbd}${unit}` : '', typeof potency.strain === 'string' && potency.strain ? sentenceCase(potency.strain) : ''].filter(Boolean).join(' · ');
}

function Quantity({ pkg }: { pkg: CustodyPackage }) {
  if (pkg.balance.state === 'discrepancy') return <span className="font-medium text-destructive">Balance discrepancy</span>;
  if (pkg.balance.availableMicrounits === pkg.balance.onHandMicrounits) return <span className="tabular-nums">{formatMicrounits(pkg.balance.onHandMicrounits, pkg.unitOfMeasure)}</span>;
  return <span className="tabular-nums">{formatMicrounits(pkg.balance.availableMicrounits, pkg.unitOfMeasure)} <span className="text-muted-foreground">free of</span> {formatMicrounits(pkg.balance.onHandMicrounits, pkg.unitOfMeasure)}</span>;
}

function PackageDetail({ pkg, release, timezone }: { pkg: CustodyPackage; release: WorkspaceData<'inventory'>['actions']['release']; timezone: string | null }) {
  const reasons = readinessReasons(pkg);
  return <Panel id="package-detail" aria-label={`Package ${pkg.packageUid}`} data-testid="package-detail-drill-in" className="xl:sticky xl:top-4" title={<span className="flex flex-wrap items-baseline gap-x-3"><Ref className="break-all text-[13px]">{pkg.packageUid}</Ref><StatusText tone={packageTone(pkg)} className="text-xs">{sentenceCase(pkg.status)}</StatusText></span>}>
    <div className="space-y-5">
    <p className="text-[13px] text-muted-foreground">{pkg.product ? <>{pkg.product.name} · <Ref>{pkg.product.sku}</Ref></> : 'Product not recorded'} · Lot <Ref>{pkg.lotNumber}</Ref></p>
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-y border-border py-3 text-[13px]">
      <div className="col-span-2"><dt className="text-xs text-muted-foreground">Quantity</dt><dd className="mt-0.5"><Quantity pkg={pkg} /></dd></div>
      <div><dt className="text-xs text-muted-foreground">Lab result</dt><dd className="mt-0.5"><DotLabel tone={statusTone(pkg.testStatus)} >{sentenceCase(pkg.testStatus)}</DotLabel></dd></div>
      <div><dt className="text-xs text-muted-foreground">Usable through</dt><dd className="mt-0.5">{formatUsableThrough(pkg.expiresAt, timezone)}</dd></div>
      <div><dt className="text-xs text-muted-foreground">Batch</dt><dd className="mt-0.5 break-all font-mono text-xs">{pkg.productionBatchNumber}</dd></div>
      <div><dt className="text-xs text-muted-foreground">COA reference</dt><dd className="mt-0.5 break-all font-mono text-xs">{pkg.coaReference || 'Not recorded'}</dd></div>
      <div className="col-span-2"><dt className="text-xs text-muted-foreground">Potency on the menu</dt><dd className="mt-0.5">{potencyText(pkg.potencySnapshot) || 'Not recorded'}</dd></div>
      <div className="col-span-2"><dt className="text-xs text-muted-foreground">Source package</dt><dd className="mt-0.5 break-all font-mono text-xs">{pkg.sourcePackageUid || 'Not recorded'}</dd></div>
    </dl>
    {pkg.balance.state === 'discrepancy' && <p role="alert" className="flex items-baseline gap-2 text-sm text-destructive"><Dot tone="danger" />On-hand and reserved quantities don’t reconcile ({String(pkg.quantityOnHandMicrounits)} on hand, {String(pkg.reservedMicrounits)} reserved, stored microunits). Record an inventory discrepancy incident.</p>}
    {!['depleted', 'destroyed'].includes(pkg.status) && <PotencyForm key={`potency-${pkg.id}`} packageId={pkg.id} packageUid={pkg.packageUid} potency={pkg.potencySnapshot} />}
    <section>
      <h3 className="text-xs font-semibold text-foreground">Ready to sell</h3>
      {pkg.readiness.ready ? <p className="mt-1.5"><DotLabel tone="ok" className="text-sm">Ready</DotLabel></p> : <ul className="mt-1.5 space-y-1 text-sm">{reasons.map(reason => <li key={reason} className="flex items-baseline gap-2"><Dot tone="warn" />{reason}</li>)}</ul>}
      {!pkg.readiness.ready && pkg.status === 'receiving_hold' && !release.available && <p className="mt-2 text-xs text-muted-foreground">{release.reason}</p>}
      {['receiving_hold', 'quarantined'].includes(pkg.status) && <div className="mt-3 space-y-3">
        {release.available && pkg.testStatus === 'passed' && !pkg.holds.length && pkg.coaReference && pkg.labelVersion && <ReleasePackageForm key={`release-${pkg.id}`} packageId={pkg.id} packageUid={pkg.packageUid} />}
        <LabResultForm key={`lab-${pkg.id}`} packageId={pkg.id} packageUid={pkg.packageUid} labName={pkg.labName} labResultReference={pkg.labResultReference} coaReference={pkg.coaReference} />
      </div>}
    </section>
    <section>
      <h3 className="text-xs font-semibold text-foreground">Active holds {pkg.holdsCount > pkg.holds.length && <span className="font-normal text-muted-foreground">· latest {pkg.holds.length} of {pkg.holdsCount}</span>}</h3>
      {pkg.holds.length ? <ul className="mt-1.5 space-y-2">{pkg.holds.map(hold => <li key={hold.id} className="space-y-1.5 text-sm"><DotLabel tone="danger" >{sentenceCase(hold.type)} · {codeLabel(hold.reasonCode)}</DotLabel>{hold.reason && <p className="mt-0.5 pl-3.5 text-xs text-muted-foreground">{hold.reason}</p>}{hold.type === 'recall' ? <p className="pl-3.5 text-xs text-muted-foreground">Released by closing its recall</p> : <ReleaseHoldForm holdId={hold.id} label={`${sentenceCase(hold.type)} hold on ${pkg.packageUid}`} />}</li>)}</ul> : <p className="mt-1.5 text-sm text-muted-foreground">No active holds.</p>}
    </section>
    {!['depleted', 'destroyed'].includes(pkg.status) && <PlaceHoldForm key={pkg.id} packageId={pkg.id} packageUid={pkg.packageUid} />}
    {['saleable', 'quarantined'].includes(pkg.status) && <CountCorrectionForm key={`count-${pkg.id}-${pkg.version}`} packageId={pkg.id} packageUid={pkg.packageUid} version={pkg.version} unitOfMeasure={pkg.unitOfMeasure} />}
    <section>
      <h3 className="text-xs font-semibold text-foreground">History {pkg.eventsCount > pkg.events.length && <span className="font-normal text-muted-foreground">· latest {pkg.events.length} of {pkg.eventsCount}</span>}</h3>
      <ol className="mt-2 space-y-3 border-l border-border pl-3">{pkg.events.length ? pkg.events.map(event => <li key={event.id} className="text-xs">
        <p className="flex flex-wrap items-baseline gap-x-2"><span className="font-medium text-foreground">{sentenceCase(event.eventType)}</span><span className="font-mono">{event.quantityDeltaMicrounits >= 0 ? '+' : ''}{formatMicrounits(event.quantityDeltaMicrounits, pkg.unitOfMeasure)}</span></p>
        <p className="mt-0.5 text-muted-foreground">{formatWhen(event.occurredAt, timezone)} · <span className="font-mono">{event.manifest?.manifestNumber || 'No manifest'}</span> · {sentenceCase(event.stateReportStatus)}</p>
      </li>) : <li className="text-xs text-muted-foreground">No events recorded.</li>}</ol>
      {pkg.eventsCount > pkg.events.length && <ButtonLink href="/dashboard/inventory-events" tone="quiet" className="mt-3">All inventory events</ButtonLink>}
    </section>
    </div>
  </Panel>;
}

export function InventoryWorkbenchClient({ data, params }: Props) {
  const packages = data.packages.items;
  const [selectedId, setSelectedId] = useState(packages[0]?.id || '');
  const selected = packages.find(pkg => pkg.id === selectedId) ?? packages[0];
  const filterHref = (id: string) => { const query = new URLSearchParams(); if (id !== 'all') query.set('filter', id); if (params.search) query.set('search', params.search); const text = query.toString(); return `/dashboard/platform/inventory${text ? `?${text}` : ''}`; };
  return <div className="space-y-4 px-4 pb-28 md:px-6" data-testid="inventory-custody-workbench">
    <TabBar aside={<SearchForm basePath="/dashboard/platform/inventory" params={params} label="Search packages" placeholder="Package UID, lot or product" />}>
      <Tabs label="Package filters">{FILTERS.map(item => <TabLink key={item.id} href={filterHref(item.id)} active={data.filter === item.id} count={data.counts[item.id]}>{item.tone && <Dot tone={item.tone} />}{item.label}</TabLink>)}</Tabs>
    </TabBar>
    <section className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_26rem]" aria-label="Packages">
      <div className="min-w-0 overflow-hidden rounded-[6px] border border-border bg-card">
        <div aria-hidden="true" className="hidden h-8 grid-cols-[8.5rem_minmax(0,1.2fr)_minmax(0,1.5fr)_minmax(0,1fr)] items-center gap-4 border-b border-border bg-muted/50 px-3 text-xs font-medium text-muted-foreground md:grid"><span>Status</span><span>Package</span><span>Product and lot</span><span className="text-right">Quantity</span></div>
        <div role="listbox" aria-label="Packages" aria-controls="package-detail" className="divide-y divide-border/70">{packages.length ? packages.map(pkg => <button type="button" role="option" aria-selected={selected?.id === pkg.id} key={pkg.id} onClick={() => setSelectedId(pkg.id)} className="grid w-full gap-1 px-3 py-2 text-left text-[13px] transition-colors hover:bg-muted/40 aria-selected:bg-muted md:grid-cols-[8.5rem_minmax(0,1.2fr)_minmax(0,1.5fr)_minmax(0,1fr)] md:items-baseline md:gap-4">
          <StatusText tone={packageTone(pkg)}>{pkg.readiness.ready ? 'Ready to sell' : hasDiscrepancy(pkg) ? 'Discrepancy' : sentenceCase(pkg.status)}</StatusText>
          <Ref className="break-all font-medium">{pkg.packageUid}</Ref>
          <span className="text-xs text-muted-foreground">{pkg.product?.name || 'Product not recorded'} · Lot {pkg.lotNumber}</span>
          <span className="whitespace-nowrap text-xs md:text-right"><Quantity pkg={pkg} /></span>
        </button>) : <p className="px-3 py-10 text-center text-[13px] text-muted-foreground">{params.search || data.filter !== 'all' ? 'No packages match.' : 'No packages yet.'}</p>}</div>
        <Pager basePath="/dashboard/platform/inventory" params={params} nextCursor={data.packages.nextCursor} shown={packages.length} total={data.packages.total} noun="packages" />
      </div>
      {selected ? <PackageDetail pkg={selected} release={data.actions.release} timezone={data.timezone} /> : <aside className="rounded-[6px] border border-dashed border-border p-6 text-center text-[13px] text-muted-foreground">No package selected</aside>}
    </section>
    {!packages.length && !params.search && data.filter === 'all' && <ButtonLink href="/dashboard/platform/receiving" tone="primary">Receive a package</ButtonLink>}
  </div>;
}
