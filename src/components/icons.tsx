// 그돈씨 라인 아이콘 세트 — 이모지 대체용. 단색 stroke, 24px 그리드, currentColor.
import type { ReactNode } from "react";

export type IconName =
  | "coffee"
  | "bowl"
  | "plate"
  | "lunchbox"
  | "utensils"
  | "film"
  | "car"
  | "tv"
  | "train"
  | "cookie"
  | "wallet"
  | "plane"
  | "ticket"
  | "headphones"
  | "suitcase"
  | "clock"
  | "share"
  | "close"
  | "check"
  | "bag"
  | "shield"
  | "flame"
  | "chevron";

const PATHS: Record<IconName, ReactNode> = {
  coffee: (
    <>
      <path d="M5 8h11v4a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5V8Z" />
      <path d="M16 9h1.5a2.5 2.5 0 0 1 0 5H16" />
      <path d="M7 2.6v2M10 2.6v2M13 2.6v2" />
      <path d="M4 21h13" />
    </>
  ),
  bowl: (
    <>
      <path d="M3.5 11h17a8.5 8.5 0 0 1-17 0Z" />
      <path d="M12 3.5v2.2M9 4.6v1.4M15 4.6v1.4" />
    </>
  ),
  plate: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="3.6" />
    </>
  ),
  lunchbox: (
    <>
      <rect x="4" y="5.5" width="16" height="13" rx="3" />
      <path d="M4 12h16M12 5.5v13" />
    </>
  ),
  utensils: (
    <>
      <path d="M7 3v18" />
      <path d="M5 3v4a2 2 0 0 0 4 0V3" />
      <path d="M16 3c-1.6 1.4-1.6 5.2 0 6.6V21" />
    </>
  ),
  film: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <path d="M7.5 4v16M16.5 4v16M3 9h4.5M16.5 9H21M3 15h4.5M16.5 15H21" />
    </>
  ),
  car: (
    <>
      <path d="M5 11l1.4-3.8A2 2 0 0 1 8.3 6h7.4a2 2 0 0 1 1.9 1.2L19 11" />
      <rect x="3" y="11" width="18" height="6" rx="2" />
      <circle cx="7.5" cy="17.4" r="1.4" />
      <circle cx="16.5" cy="17.4" r="1.4" />
    </>
  ),
  tv: (
    <>
      <rect x="3" y="5" width="18" height="12" rx="2.5" />
      <path d="M8.5 21h7M12 17v4" />
    </>
  ),
  train: (
    <>
      <rect x="5" y="3" width="14" height="13" rx="3.5" />
      <path d="M5 10.5h14M9 20l-2 2M15 20l2 2" />
      <circle cx="9" cy="13.3" r="1" />
      <circle cx="15" cy="13.3" r="1" />
    </>
  ),
  cookie: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="10" cy="10" r="0.9" />
      <circle cx="14.2" cy="12.6" r="0.9" />
      <circle cx="10.6" cy="15" r="0.9" />
    </>
  ),
  wallet: (
    <>
      <path d="M3 7.5a2 2 0 0 1 2-2h11.5a1.5 1.5 0 0 1 1.5 1.5" />
      <rect x="3" y="6.5" width="18" height="12.5" rx="2.5" />
      <path d="M16 12h5v3.4h-5a1.7 1.7 0 0 1 0-3.4Z" />
    </>
  ),
  plane: (
    <path d="M21 15.5v-1.7l-7.6-4.6V4a1.4 1.4 0 0 0-2.8 0v5.2L3 13.8v1.7l7.6-2.3v4.6l-1.9 1.4v1.3L12 19.7l3.3 0.8v-1.3l-1.9-1.4v-4.6L21 15.5Z" />
  ),
  ticket: (
    <>
      <path d="M3 8.5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2 2 2 0 0 0 0 4 2 2 0 0 1 0 4H5a2 2 0 0 1-2-2 2 2 0 0 0 0-4Z" />
      <path d="M14.5 6.5v11" strokeDasharray="1.6 2.2" />
    </>
  ),
  headphones: (
    <>
      <path d="M4 14v-2a8 8 0 0 1 16 0v2" />
      <rect x="3" y="13" width="4" height="7" rx="2" />
      <rect x="17" y="13" width="4" height="7" rx="2" />
    </>
  ),
  suitcase: (
    <>
      <rect x="4" y="8" width="16" height="12" rx="2.5" />
      <path d="M9 8V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M9 12v4M15 12v4" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.4V12l3 1.8" />
    </>
  ),
  share: (
    <>
      <circle cx="6" cy="12" r="2.5" />
      <circle cx="17" cy="6" r="2.5" />
      <circle cx="17" cy="18" r="2.5" />
      <path d="M8.2 10.9 14.8 7.1M8.2 13.1 14.8 16.9" />
    </>
  ),
  close: <path d="M6 6l12 12M18 6 6 18" />,
  check: <path d="M5 12.5 10 17.5 19 7" />,
  bag: (
    <>
      <path d="M6.5 8h11l-.9 11a2 2 0 0 1-2 1.8H9.4a2 2 0 0 1-2-1.8L6.5 8Z" />
      <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3 5 6v5.5c0 4 3 7 7 8.5 4-1.5 7-4.5 7-8.5V6l-7-3Z" />
      <path d="M9 11.5 11 13.5 15 9.5" />
    </>
  ),
  chevron: <path d="M9 6l6 6-6 6" />,
  flame: (
    <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5Z" />
  ),
};

interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
  stroke?: number;
  className?: string;
}

export function Icon({ name, size = 20, color, stroke = 1.7, className }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color ?? "currentColor"}
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {PATHS[name]}
    </svg>
  );
}
