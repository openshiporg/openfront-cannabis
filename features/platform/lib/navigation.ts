import type { LucideIcon } from 'lucide-react';
import { AlertTriangle, BadgeCheck, Banknote, Boxes, ClipboardCheck, CreditCard, IdCard, LayoutDashboard, PackageCheck, Palette, Receipt, ReceiptText, Scale, ScrollText, ShieldAlert, ShoppingBasket, Store, Users } from 'lucide-react';

export interface PlatformNavItem {
  title: string;
  href: string;
  color: string;
  description: string;
  icon: LucideIcon;
  group?: string;
  // The control room is the platform root, so a prefix match would mark it active on every platform page.
  exact?: boolean;
  // The role grant the page's workspace query needs; the link is hidden for roles without it.
  permission?: string;
  // A second grant that also opens the page.
  orPermission?: string;
}

export interface PlatformNavGroup {
  id: string;
  title: string;
  icon: LucideIcon;
  items: PlatformNavItem[];
}

// Platform navigation items, relative to the dashboard basePath, as in the family Sidebar.
export const platformNavItems: PlatformNavItem[] = [
  { title: 'Control room', href: '/platform', color: 'slate', description: 'Today’s stock, incidents and authority at a glance.', icon: LayoutDashboard, group: 'standalone', exact: true },
  { title: 'Authority', href: '/platform/authority', permission: 'canManageAuthority', color: 'emerald', description: 'Licenses and staff credentials.', icon: BadgeCheck, group: 'operations' },
  { title: 'Staff', href: '/platform/staff', permission: 'canManagePeople', color: 'emerald', description: 'People, roles and access.', icon: Users, group: 'operations' },
  { title: 'Compliance', href: '/platform/compliance', permission: 'canManageCompliance', color: 'amber', description: 'Customer verification, package holds and recalls.', icon: ClipboardCheck, group: 'operations' },
  { title: 'Customers', href: '/platform/customers', permission: 'canManageCompliance', color: 'amber', description: 'Customer eligibility and history.', icon: IdCard, group: 'operations' },
  { title: 'Recalls', href: '/platform/recalls', permission: 'canManageCompliance', color: 'red', description: 'Recall cases and held packages.', icon: ShieldAlert, group: 'operations' },
  { title: 'Inventory', href: '/platform/inventory', permission: 'canManageInventory', color: 'green', description: 'Package stock, holds and custody history.', icon: Boxes, group: 'operations' },
  { title: 'Receiving', href: '/platform/receiving', permission: 'canManageInventory', color: 'teal', description: 'Receive packages against transfer manifests.', icon: PackageCheck, group: 'operations' },
  { title: 'Menu', href: '/platform/menu', permission: 'canManageInventory', color: 'lime', description: 'Products and what is ready to sell.', icon: ShoppingBasket, group: 'operations' },
  { title: 'Store Settings', href: '/platform/store-settings', permission: 'canManageAuthority', color: 'violet', description: 'Store name, logo and public description.', icon: Palette, group: 'operations' },
  { title: 'POS', href: '/platform/pos', permission: 'canManageSales', color: 'blue', description: 'Carts, order preparation and receipts.', icon: ReceiptText, group: 'operations' },
  { title: 'Sales', href: '/platform/sales', permission: 'canManageSales', color: 'blue', description: 'Receipts, state reporting and refunds.', icon: Receipt, group: 'operations' },
  { title: 'Cash', href: '/platform/cash', permission: 'canManageFinance', color: 'yellow', description: 'Registers, shifts and cash variances.', icon: Banknote, group: 'operations' },
  { title: 'Payment providers', href: '/platform/payment-providers', permission: 'canManageFinance', color: 'indigo', description: 'Cash, debit and bank payment adapters.', icon: CreditCard, group: 'operations' },
  { title: 'State reporting', href: '/platform/reconciliation', permission: 'canViewReports', orPermission: 'canManageIntegrations', color: 'indigo', description: 'Files for the state system and what it has confirmed.', icon: Scale, group: 'operations' },
  { title: 'Incidents', href: '/platform/incidents', permission: 'canManageCompliance', color: 'red', description: 'Compliance incidents and notification deadlines.', icon: AlertTriangle, group: 'operations' },
  { title: 'Audit log', href: '/platform/audit', permission: 'canViewReports', color: 'slate', description: 'Who did what, and when.', icon: ScrollText, group: 'operations' },
];

export const platformStandaloneItems = platformNavItems.filter((item) => item.group === 'standalone');

export const platformNavGroups: PlatformNavGroup[] = [
  { id: 'operations', title: 'Dispensary operations', icon: Store, items: platformNavItems.filter((item) => item.group === 'operations') },
];

export function getPlatformNavItemsWithBasePath(basePath: string) {
  return platformNavItems.map((item) => ({ ...item, href: `${basePath}${item.href}` }));
}

/**
 * Whether a role with these grants can open a dashboard platform href: the same grant the sidebar
 * hides the page by and the page's workspace query requires (a missing grant is a 404 there).
 * Detail pages follow their list page (customers/<id>, sales/<id>).
 */
export function canOpenPlatformHref(href: string, grants: Partial<Record<string, boolean>> | null | undefined) {
  const slug = href.split('/platform/')[1]?.split(/[/?#]/)[0];
  if (!slug) return true;
  const item = platformNavItems.find((entry) => entry.href === `/platform/${slug}`);
  return !item?.permission || grants?.[item.permission] === true || Boolean(item.orPermission && grants?.[item.orPermission] === true);
}
