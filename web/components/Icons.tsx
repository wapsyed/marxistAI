type IconProps = { size?: number; className?: string };

const base = (size: number) => ({
  width: size,
  height: size,
  viewBox: '0 0 20 20',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
});

export function IconArrow({ size = 14, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M3.5 10h13M11 4.5l5.5 5.5L11 15.5" />
    </svg>
  );
}

export function IconArrowLeft({ size = 14, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M16.5 10h-13M9 4.5L3.5 10 9 15.5" />
    </svg>
  );
}

export function IconExternal({ size = 13, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M8 4H4.5A1.5 1.5 0 003 5.5v10A1.5 1.5 0 004.5 17h10a1.5 1.5 0 001.5-1.5V12" />
      <path d="M11 3h6v6M17 3l-8 8" />
    </svg>
  );
}

export function IconSearch({ size = 18, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <circle cx="8.5" cy="8.5" r="5.5" />
      <path d="M13 13l4.2 4.2" />
    </svg>
  );
}
