'use client';

import { useState } from 'react';
import { Heart } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import useAlert from '@/hooks/useAlert';
import { addToFavourites } from '@/actions/favourites';
import { cn } from '@/lib/utils';

interface LoveButtonProps {
  propertyId: any;
  className?: string;
  favourites?: string[];
}

/** Save / unsave a listing (Figma "Card 3": 40px white circle with a heart). Updates at once and rolls back on failure. */
export default function LoveButton({ propertyId, className = '', favourites }: LoveButtonProps) {
  const { user } = useAuth();
  const { setAlert } = useAlert();
  const [ids, setIds] = useState(favourites || []);
  const liked = ids.includes(propertyId);

  const toggle = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) return setAlert('Login to save properties', 'info');
    const prev = ids;
    setIds(liked ? ids.filter((id) => id !== propertyId) : [...ids, propertyId]);
    const res = await addToFavourites(propertyId);
    if (!res.success) {
      setIds(prev);
      setAlert(res.message || 'Failed to update favourites', 'error');
    } else setAlert(res.data ? 'Added to favourites' : 'Removed from favourites', 'info');
  };

  return (
    <button type="button" onClick={toggle} aria-pressed={liked} title={user ? (liked ? 'Remove from favourites' : 'Add to favourites') : 'Login to save'}
      aria-label={liked ? 'Remove from favourites' : 'Add to favourites'}
      className={cn('flex size-10 shrink-0 items-center justify-center rounded-full bg-[#fbfcff] transition-transform hover:scale-105 active:scale-95', className)}>
      {liked
        ? <Heart className="size-5 text-[#2e62ff]" fill="currentColor" strokeWidth={1.75} />
        // eslint-disable-next-line @next/next/no-img-element
        : <img src="/icons/card/heart.svg" alt="" width={20} height={20} className="size-5" />}
    </button>
  );
}
