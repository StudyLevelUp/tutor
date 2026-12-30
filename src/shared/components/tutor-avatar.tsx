import { cn } from '@/ui/lib/utils';
import Image from 'next/image';
import { initials } from '../lib/user';

/**
 * A person's photo (signed URL), or their initials on black. Used for
 * tutors on their profiles and for the signed-in person in the account menus.
 */
export function TutorAvatar({
  name,
  photoUrl,
  size = 'md',
  priority = false,
}: {
  name: string | null;
  photoUrl: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  priority?: boolean;
}) {
  const box = {
    xs: 'size-9 text-sm',
    sm: 'size-11 text-base',
    md: 'size-16 text-xl',
    lg: 'size-24 text-3xl',
    xl: 'size-28 text-4xl',
  }[size];
  return (
    <span
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary font-semibold text-on-primary',
        box,
      )}
    >
      {photoUrl ? (
        <Image
          src={photoUrl}
          alt=""
          fill
          sizes={{ xs: '36px', sm: '44px', md: '64px', lg: '96px', xl: '112px' }[size]}
          preload={priority}
          unoptimized
          className="object-cover"
        />
      ) : (
        <span aria-hidden="true">{initials(name)}</span>
      )}
    </span>
  );
}
