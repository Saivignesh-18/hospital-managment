/**
 * Life Care brand mark — the stylised "person / V" healthcare logo.
 * Two rounded petals forming a V with a circular head above and a lighter
 * droplet where they overlap. Colours default to the light-on-purple look
 * from the reference; override via props when placing on other surfaces.
 */
export function HealthcareLogo({
  className,
  petal = '#E4DEFA',
  droplet = '#F2EFFC',
  head = '#FFFFFF',
}: {
  className?: string;
  petal?: string;
  droplet?: string;
  head?: string;
}) {
  return (
    <svg viewBox="0 0 120 120" className={className} fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      {/* two petals forming the V, anchored at the bottom point */}
      <rect x="44" y="26" width="32" height="80" rx="16" fill={petal} transform="rotate(32 60 104)" />
      <rect x="44" y="26" width="32" height="80" rx="16" fill={petal} transform="rotate(-32 60 104)" />
      {/* lighter droplet where the petals overlap */}
      <circle cx="60" cy="82" r="17" fill={droplet} />
      {/* head */}
      <circle cx="60" cy="30" r="15" fill={head} />
    </svg>
  );
}
