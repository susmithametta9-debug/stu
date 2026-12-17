/**
 * DISTANT HILLS
 * =============
 * Two faint ridges along the bottom of the window, like the far edge of a
 * landscape painting. They sit behind everything and only show in the
 * margins, giving the page a quiet sense of place.
 */
export default function DistantHills() {
  return (
    <svg
      className="absolute inset-x-0 bottom-0 h-[13vh] w-full opacity-80 [mask-image:linear-gradient(to_bottom,black_40%,transparent)]"
      viewBox="0 0 1600 200"
      preserveAspectRatio="none"
      aria-hidden
    >
      <path
        d="M0 120 C 160 80, 300 70, 460 96 C 600 118, 720 74, 880 82 C 1040 90, 1160 120, 1300 104 C 1420 92, 1520 96, 1600 104 V 200 H 0 Z"
        fill="hsl(var(--hill-far))"
      />
      <path
        d="M0 160 C 200 132, 380 140, 560 156 C 720 170, 900 138, 1100 146 C 1280 152, 1440 140, 1600 148 V 200 H 0 Z"
        fill="hsl(var(--hill-near))"
      />
    </svg>
  );
}
