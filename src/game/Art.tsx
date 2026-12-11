// Rock-art figures for battles: thick brush strokes in the logo's colors.
import type { ArtId } from './battle'

const OCHRE = '#D18B2C'
const CREAM = '#f4efe8'
const MAROON = '#8a1a1a'
const BROWN = '#6a4a2a'

export function Figure({ art, size = 96 }: { art: ArtId; size?: number }) {
  return (
    <svg width={size} height={size * 0.8} viewBox="0 0 120 96" aria-hidden className="figure">
      {FIGURES[art]}
    </svg>
  )
}

/** A standing brush-stroke figure in one color, holding what marks them out. */
function person(color: string, held: React.ReactNode) {
  return (
    <g stroke={color} strokeLinecap="round" fill="none">
      <circle cx="54" cy="20" r="9" strokeWidth="6" />
      <line x1="54" y1="30" x2="56" y2="62" strokeWidth="7" />
      <line x1="56" y1="62" x2="45" y2="88" strokeWidth="6" />
      <line x1="56" y1="62" x2="67" y2="87" strokeWidth="6" />
      <line x1="55" y1="40" x2="40" y2="58" strokeWidth="5" />
      <line x1="55" y1="40" x2="72" y2="54" strokeWidth="5" />
      {held}
    </g>
  )
}

const FIGURES: Record<ArtId, React.ReactNode> = {
  // Jonathan carries a bow, Abiathar wears the ephod, Jashobeam a spear, Eleazar a sword, Shammah a shield.
  // Goliath: a towering champion in bronze, with a spear like a weaver's beam.
  goliath: (
    <g strokeLinecap="round" fill="none">
      <g stroke="#b0773a">
        <circle cx="58" cy="14" r="10" strokeWidth="7" />
        <line x1="58" y1="25" x2="60" y2="60" strokeWidth="11" />
        <line x1="60" y1="60" x2="47" y2="93" strokeWidth="9" />
        <line x1="60" y1="60" x2="74" y2="93" strokeWidth="9" />
        <line x1="58" y1="36" x2="38" y2="56" strokeWidth="7" />
        <line x1="58" y1="36" x2="80" y2="50" strokeWidth="7" />
      </g>
      <path d="M46 10 Q58 -2 70 10" stroke={OCHRE} strokeWidth="4" />
      <line x1="84" y1="4" x2="80" y2="96" stroke={BROWN} strokeWidth="6" />
      <path d="M84 4 L80 -6 L88 2 Z" fill={CREAM} stroke="none" />
    </g>
  ),
  // Philistines: a feathered headdress, as in Egyptian reliefs of the Sea Peoples (general inspiration only).
  philistine: person('#9a8a70', (
    <>
      <path d="M44 12 L46 0 M50 10 L52 -2 M56 10 L58 -2 M62 12 L64 0" stroke={MAROON} strokeWidth="3" />
      <line x1="72" y1="54" x2="96" y2="26" stroke={CREAM} strokeWidth="4" />
    </>
  )),
  archer: person('#9a8a70', (
    <>
      <path d="M44 12 L46 0 M52 10 L54 -2 M60 12 L62 0" stroke={MAROON} strokeWidth="3" />
      <path d="M80 30 Q94 54 80 78" stroke={BROWN} strokeWidth="3" />
    </>
  )),
  // Achish, a Philistine king: the feathered headdress with a gold band.
  achish: person('#9a8a70', (
    <>
      <path d="M44 12 L46 0 M50 10 L52 -2 M56 10 L58 -2 M62 12 L64 0" stroke={MAROON} strokeWidth="3" />
      <line x1="44" y1="11" x2="64" y2="11" stroke={OCHRE} strokeWidth="4" />
    </>
  )),
  // Ahimelech the priest, in a linen ephod.
  ahimelech: person('#e6dcc8', <rect x="47" y="38" width="16" height="20" rx="3" fill={CREAM} stroke={OCHRE} strokeWidth="2" />),
  // Saul wears a crown.
  saul: person('#b04a3a', <path d="M44 9 L48 2 L52 8 L56 1 L60 8 L64 2 L66 10 Z" fill={OCHRE} stroke="none" />),
  // Saul's men: Israelite soldiers, with a spear and a round shield.
  soldier: person('#8a6a4a', (
    <>
      <line x1="74" y1="10" x2="70" y2="92" stroke={BROWN} strokeWidth="4" />
      <circle cx="38" cy="58" r="10" fill={BROWN} stroke="none" />
    </>
  )),
  // Abigail: a head covering, and bread for David's men.
  abigail: person('#c9a0b8', (
    <>
      <path d="M43 22 Q44 6 54 6 Q64 6 65 22" stroke={CREAM} strokeWidth="4" />
      <rect x="72" y="48" width="18" height="10" rx="4" fill={OCHRE} stroke="none" />
    </>
  )),
  // Amalekites: desert raiders with a headcloth and a curved blade.
  amalekite: person('#a0703a', (
    <>
      <path d="M44 14 Q54 4 64 14 L66 24" stroke={CREAM} strokeWidth="4" />
      <path d="M72 54 Q90 50 94 30" stroke={CREAM} strokeWidth="4" />
    </>
  )),
  // Samuel, the prophet, carries the horn of oil.
  samuel: person('#d9cbb0', <path d="M72 54 Q86 50 90 38 L94 40 Q90 56 74 60 Z" fill={OCHRE} stroke="none" />),
  jonathan: person(CREAM, <path d="M80 30 Q94 54 80 78" stroke={OCHRE} strokeWidth="3" />),
  abiathar: person('#7f9be0', <rect x="47" y="38" width="16" height="20" rx="3" fill={OCHRE} stroke="none" />),
  jashobeam: person('#d4574a', <line x1="74" y1="10" x2="70" y2="92" stroke={BROWN} strokeWidth="4" />),
  eleazar: person('#3f9e7a', <line x1="72" y1="54" x2="96" y2="30" stroke={CREAM} strokeWidth="4" />),
  shammah: person('#b8a47e', <circle cx="38" cy="58" r="13" fill={MAROON} stroke={OCHRE} strokeWidth="3" />),
  david: (
    <g stroke={OCHRE} strokeLinecap="round" fill="none">
      <circle cx="54" cy="20" r="9" strokeWidth="6" />
      <line x1="54" y1="30" x2="57" y2="62" strokeWidth="7" />
      <line x1="57" y1="62" x2="46" y2="88" strokeWidth="6" />
      <line x1="57" y1="62" x2="68" y2="87" strokeWidth="6" />
      <line x1="55" y1="40" x2="40" y2="56" strokeWidth="5" />
      <line x1="55" y1="39" x2="76" y2="20" strokeWidth="5" />
      <path d="M76 20 Q96 4 88 -2" strokeWidth="2.5" />
      <circle cx="89" cy="4" r="3.5" fill={CREAM} stroke="none" />
      <line x1="36" y1="34" x2="40" y2="90" stroke={BROWN} strokeWidth="4" />
    </g>
  ),
  bear: (
    <g strokeLinecap="round">
      <ellipse cx="58" cy="56" rx="38" ry="22" fill={MAROON} />
      <circle cx="94" cy="44" r="13" fill={MAROON} />
      <circle cx="90" cy="31" r="5" fill={MAROON} />
      <circle cx="100" cy="42" r="2" fill={CREAM} />
      <g stroke={MAROON} strokeWidth="9">
        <line x1="32" y1="70" x2="30" y2="90" />
        <line x1="48" y1="74" x2="48" y2="91" />
        <line x1="70" y1="74" x2="72" y2="91" />
        <line x1="86" y1="68" x2="90" y2="89" />
      </g>
    </g>
  ),
  lion: (
    <g strokeLinecap="round">
      <ellipse cx="54" cy="58" rx="34" ry="16" fill={OCHRE} />
      <circle cx="92" cy="46" r="17" fill={MAROON} />
      <circle cx="94" cy="47" r="10" fill={OCHRE} />
      <circle cx="98" cy="44" r="1.8" fill="#171412" />
      <path d="M20 54 Q4 40 12 28" stroke={OCHRE} strokeWidth="4" fill="none" />
      <circle cx="12" cy="27" r="4" fill={MAROON} />
      <g stroke={OCHRE} strokeWidth="7">
        <line x1="30" y1="70" x2="28" y2="90" />
        <line x1="44" y1="72" x2="46" y2="91" />
        <line x1="66" y1="72" x2="66" y2="91" />
        <line x1="80" y1="68" x2="84" y2="89" />
      </g>
    </g>
  ),
  wolf: (
    <g strokeLinecap="round">
      <ellipse cx="56" cy="56" rx="32" ry="12" fill="#9a8a70" />
      <path d="M84 52 L104 46 L88 40 Z" fill="#9a8a70" />
      <path d="M86 42 L90 28 L94 41 Z" fill="#9a8a70" />
      <circle cx="96" cy="46" r="1.6" fill={CREAM} />
      <path d="M24 52 Q8 50 6 36" stroke="#9a8a70" strokeWidth="5" fill="none" />
      <g stroke="#9a8a70" strokeWidth="5">
        <line x1="34" y1="64" x2="30" y2="88" />
        <line x1="46" y1="66" x2="48" y2="89" />
        <line x1="66" y1="66" x2="66" y2="89" />
        <line x1="78" y1="63" x2="84" y2="87" />
      </g>
    </g>
  ),
  lamb: (
    <g strokeLinecap="round">
      <g fill={CREAM}>
        <circle cx="44" cy="54" r="12" />
        <circle cx="58" cy="48" r="13" />
        <circle cx="72" cy="54" r="12" />
        <circle cx="58" cy="60" r="12" />
      </g>
      <ellipse cx="86" cy="48" rx="8" ry="6" fill="#3a3028" />
      <g stroke="#3a3028" strokeWidth="4">
        <line x1="46" y1="68" x2="45" y2="86" />
        <line x1="56" y1="70" x2="56" y2="88" />
        <line x1="66" y1="70" x2="67" y2="88" />
        <line x1="74" y1="66" x2="76" y2="86" />
      </g>
    </g>
  ),
}
