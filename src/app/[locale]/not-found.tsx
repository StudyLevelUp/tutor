import { NotFoundContent } from '@/components/common/not-found-content';

/** 404 outside the signed-in shell. */
export default function NotFound() {
  return (
    <main id="main">
      <NotFoundContent />
    </main>
  );
}
