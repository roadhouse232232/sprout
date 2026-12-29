const paths = {
  close: 'm6 6 12 12M18 6 6 18',
  back: 'm14.5 5-7 7 7 7',
  next: 'm9.5 5 7 7-7 7',
  save: 'M7 4h10v16l-5-4-5 4Z',
  check: 'm5 12.5 4.5 4.5L19 7',
  cross: 'm7 7 10 10M17 7 7 17',
  settings: 'M4 8h7M17 8h3M4 16h3M13 16h7M14 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM10 19a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  pause: 'M9 6v12M15 6v12',
  search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM15.5 15.5 20.5 20.5',
};

export function Icon({ name, filled }: { name: keyof typeof paths; filled?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="line-icon" aria-hidden="true" fill={filled ? 'currentColor' : 'none'}>
      <path d={paths[name]} />
    </svg>
  );
}
