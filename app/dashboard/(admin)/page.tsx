import { redirect } from 'next/navigation';

// Staff open on the Control room. The record lists stay under Models in the sidebar.
export default function DashboardIndexPage() {
  redirect('/dashboard/platform');
}
