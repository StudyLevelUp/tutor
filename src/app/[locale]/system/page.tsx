import { notFound } from 'next/navigation';
import { SystemCheck } from '@/components/system-check';

/** Development-only page that proves the foundations work end to end. */
export default function SystemPage() {
  if (process.env.NODE_ENV !== 'development') notFound();
  return <SystemCheck />;
}
