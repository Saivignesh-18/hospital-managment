/**
 * Stethoscope line illustration (white, on the violet promo panel).
 * Drawn with currentColor so the caller controls the tint.
 */
export function StethoscopeArt({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 200 290"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {/* ear tips */}
      <circle cx="64" cy="30" r="7" fill="currentColor" stroke="none" />
      <circle cx="136" cy="30" r="7" fill="currentColor" stroke="none" />

      {/* binaural tubes meeting at a junction */}
      <path d="M64 36 C 48 74 58 104 100 116" />
      <path d="M136 36 C 152 74 142 104 100 116" />

      {/* main tubing looping down toward the chestpiece */}
      <path d="M100 116 C 100 162 156 160 156 202 C 156 246 96 250 86 214" />
      <path d="M86 214 C 82 200 78 196 72 194" />

      {/* chestpiece / diaphragm */}
      <circle cx="58" cy="200" r="22" fill="none" />
      <circle cx="58" cy="200" r="9" fill="currentColor" stroke="none" />
    </svg>
  );
}
