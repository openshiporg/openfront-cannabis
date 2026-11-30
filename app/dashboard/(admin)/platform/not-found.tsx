import { PageContainer } from '@/features/dashboard/components/PageContainer';
import { ButtonLink, Notice, PageTitle } from '@/features/platform/components/cannabis-ui';

export default function PlatformNotFound() {
  return <PageContainer header={<PageTitle title="Page not found" />} breadcrumbs={[{ type: 'link', label: 'Platform', href: '/dashboard/platform' }, { type: 'page', label: 'Not found' }]}>
    <div className="px-4 md:px-6"><Notice tone="warn" action={<ButtonLink href="/dashboard/platform" tone="primary">Control room</ButtonLink>}>This page or record does not exist, or your role cannot open it.</Notice></div>
  </PageContainer>;
}
