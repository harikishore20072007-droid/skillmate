import { useState } from 'react';
import { getInitials } from '../utils/validation';

interface AvatarProps {
  name: string;
  src?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  xs: 'h-7 w-7 text-[11px]',
  sm: 'h-9 w-9 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-base',
  xl: 'h-20 w-20 text-xl',
};

const PALETTES = [
  'bg-blue-600 text-white',
  'bg-violet-600 text-white',
  'bg-indigo-600 text-white',
  'bg-slate-800 text-white dark:bg-slate-700',
  'bg-sky-600 text-white',
];

function pickPalette(name: string): string {
  let sum = 0;
  for (let i = 0; i < name.length; i += 1) {
    sum += name.charCodeAt(i);
  }
  return PALETTES[sum % PALETTES.length];
}

export function Avatar({ name, src, size = 'md', className = '' }: AvatarProps) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(src && src.trim() && !failed);
  const sizeCls = SIZE_CLASSES[size];

  if (showImage) {
    return (
      <img
        src={src}
        alt={`${name} profile avatar`}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${sizeCls} shrink-0 rounded-full object-cover ring-1 ring-slate-200/80 dark:ring-slate-700/80 ${className}`}
      />
    );
  }

  return (
    <div
      aria-label={`${name} avatar`}
      className={`${sizeCls} ${pickPalette(name)} inline-flex shrink-0 items-center justify-center rounded-full font-display font-semibold tracking-tight select-none ${className}`}
    >
      {getInitials(name)}
    </div>
  );
}
