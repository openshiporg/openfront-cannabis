import type { Metadata } from 'next';
import { AccountResetPage } from '@/features/storefront/screens/AccountPage';
export default AccountResetPage;
export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Reset password', robots: { index: false } };
