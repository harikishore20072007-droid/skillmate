interface BrandMarkProps {
  compact?: boolean;
}

export function BrandMark({ compact = false }: BrandMarkProps) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        width="28"
        height="28"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="32" height="32" rx="9" fill="url(#skillmate_grad)" />
        <path
          d="M9.5 18.5C9.5 14.91 12.41 12 16 12C17.85 12 19.52 12.77 20.7 14"
          stroke="white"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M22.5 13.5C22.5 17.09 19.59 20 16 20C14.15 20 12.48 19.23 11.3 18"
          stroke="#E0E7FF"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle cx="11" cy="21" r="2" fill="white" />
        <circle cx="21" cy="11" r="2" fill="white" />
        <defs>
          <linearGradient
            id="skillmate_grad"
            x1="0"
            y1="0"
            x2="32"
            y2="32"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#2563EB" />
            <stop offset="1" stopColor="#7C3AED" />
          </linearGradient>
        </defs>
      </svg>
      {!compact && (
        <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Skill<span className="text-blue-600 dark:text-blue-400">Mate</span>
        </span>
      )}
    </span>
  );
}
