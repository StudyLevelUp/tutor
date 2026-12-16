import { notFound } from 'next/navigation';

/** Unknown paths inside the app: the shell's 404. */
export default function CatchAll() {
  notFound();
}
