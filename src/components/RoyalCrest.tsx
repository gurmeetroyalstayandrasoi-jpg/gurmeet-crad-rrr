import { Cloud, CloudOff, Loader2 } from 'lucide-react';
import { ConnectionMode } from '../types';

export function RoyalCrest({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="royalGoldGrad" x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F5D061" />
          <stop offset="50%" stopColor="#D4AF37" />
          <stop offset="100%" stopColor="#9B7A1B" />
        </linearGradient>
      </defs>
      <rect
        x="4"
        y="4"
        width="56"
        height="56"
        rx="12"
        stroke="url(#royalGoldGrad)"
        strokeWidth="1.75"
        fill="#11100C"
      />
      <rect
        x="8"
        y="8"
        width="48"
        height="48"
        rx="8"
        stroke="url(#royalGoldGrad)"
        strokeOpacity="0.32"
        strokeWidth="1"
      />
      <path
        d="M17 41L21 24L28.5 31L32 20L35.5 31L43 24L47 41H17Z"
        stroke="url(#royalGoldGrad)"
        strokeWidth="2"
        strokeLinejoin="round"
        fill="url(#royalGoldGrad)"
        fillOpacity="0.16"
      />
      <circle cx="32" cy="17.5" r="2" fill="#F5D061" />
      <circle cx="20.5" cy="21.5" r="1.5" fill="#D4AF37" />
      <circle cx="43.5" cy="21.5" r="1.5" fill="#D4AF37" />
      <path d="M18 45H46" stroke="url(#royalGoldGrad)" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function ConnectionStatusBadge({
  mode,
  onClick,
}: {
  mode: ConnectionMode;
  onClick?: () => void;
}) {
  const interactiveClasses = onClick
    ? 'cursor-pointer hover:brightness-110 transition-all'
    : 'cursor-default';

  if (mode === 'connecting') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[#D4AF37]/40 bg-[#1A1812] text-[#F5D061] whitespace-nowrap shrink-0 ${interactiveClasses}`}
        onClick={onClick}
      >
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
        Connecting Cloud...
      </span>
    );
  }

  if (mode === 'cloud') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-emerald-500/40 bg-emerald-950/50 text-emerald-300 whitespace-nowrap shrink-0 ${interactiveClasses}`}
        onClick={onClick}
        title="Connected to Firebase Firestore real-time sync"
      >
        <Cloud className="w-3.5 h-3.5 text-[#F5D061]" />
        Cloud Synced (Firebase)
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-amber-500/40 bg-amber-950/40 text-amber-300 whitespace-nowrap shrink-0 ${interactiveClasses}`}
      onClick={onClick}
      title="Using offline LocalStorage fallback. Configure Firebase in Settings for multi-device sync."
    >
      <CloudOff className="w-3.5 h-3.5 text-amber-400" />
      Local Mode
    </span>
  );
}
