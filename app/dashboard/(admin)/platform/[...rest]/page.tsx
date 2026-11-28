import { notFound } from 'next/navigation';

// An unknown staff address answers with the dashboard's own "Page not found", not the shop's.
export default function UnknownPlatformPage() {
  notFound();
}
