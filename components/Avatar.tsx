const P: Record<string, string> = {
  ring: 'M24 9a15 15 0 1 0 14 10M27 17a9 9 0 0 1 0 14M31 13a15 15 0 0 1 0 22', pine: 'M24 7l9 12h-5l8 11H12l8-11h-5zM24 30v10', bird: 'M8 27c8 1 11-4 14-9 3-5 9-5 11-1l6 2-5 3c0 9-8 14-17 12l-7 4 3-6M20 26c4 2 8 0 9-4',
  moon: 'M31 9a16 16 0 1 0 8 21A13 13 0 0 1 31 9z', lantern: 'M18 14h12M19 14c0-9 10-9 10 0M17 18h14l2 18H15zM24 23v7M15 40h18', mountain: 'M5 38l13-22 7 11 4-6 14 17zM14 23l4 4 4-4', cup: 'M12 18h20v10a10 10 0 0 1-20 0zM32 20h4a4 4 0 0 1 0 9h-4M10 42h24M18 13c-2-3 2-4 0-7M26 13c-2-3 2-4 0-7', key: 'M17 25a8 8 0 1 1 7-4l16 16-4 4-4-4-3 3-4-4 3-3zM16 17h.1',
};
export default function Avatar({ name, size = 48 }: { name: string; size?: number }) { return <svg viewBox="0 0 48 48" width={size} height={size} className="avatar" aria-hidden="true"><path d={P[name] ?? P.ring} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>; }
