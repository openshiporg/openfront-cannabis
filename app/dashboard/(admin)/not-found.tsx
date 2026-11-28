import { PageContainer } from '@/features/dashboard/components/PageContainer';
import { ButtonLink, PageTitle } from '@/features/platform/components/cannabis-ui';

/** A staff address that does not exist, or that this role cannot open, stays inside the dashboard. */
export default function DashboardNotFound() {
  return <PageContainer header={<PageTitle title="Page not found" />} breadcrumbs={[{ type: 'link', label: 'Platform', href: '/dashboard/platform' }, { type: 'page', label: 'Not found' }]}>
    <div className="space-y-4 px-4 pb-28 md:px-6">
      <p className="text-sm text-muted-foreground">This page does not exist, or your role cannot open it.</p>
      <ButtonLink href="/dashboard/platform">Control room</ButtonLink>
    </div>
  </PageContainer>;
}
