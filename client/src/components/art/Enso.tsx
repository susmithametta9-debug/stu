/** Ensō: the zen brush circle, used as the app's logo. */
export default function Enso({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <path
        d="M30.5 6.5C19 3.5 7 11 6.2 23.5 5.4 36 15.5 43.6 26 42.2c10.4-1.4 16.8-11 15-21-1-5.6-4.6-9.6-8.2-11.6"
        fill="none"
        stroke="hsl(var(--primary))"
        strokeWidth="4.2"
        strokeLinecap="round"
        opacity="0.9"
      />
      <circle cx="24" cy="24" r="3.4" fill="hsl(var(--petal-edge))" />
    </svg>
  );
}
