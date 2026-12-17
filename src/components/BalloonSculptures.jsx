/**
 * Five sculpted 3D balloon silhouettes (no square/circle framing box).
 * Each figure follows its own organic balloon contour with glossy studio highlights.
 */

export function BalloonSculpture({ kind }) {
  switch (kind) {
    case 'dog':
      // Classic twisted glossy magenta balloon dog
      return (
        <svg
          viewBox="0 0 240 220"
          className="w-full h-full overflow-visible drop-shadow-[0_22px_26px_rgba(0,0,0,0.22)]"
        >
          <defs>
            <radialGradient id="dogGrad" cx="35%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#ffc7e6" />
              <stop offset="35%" stopColor="#eb3d96" />
              <stop offset="80%" stopColor="#941254" />
              <stop offset="100%" stopColor="#4f052a" />
            </radialGradient>
            <linearGradient id="dogHi" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="rgba(255,255,255,0.88)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0)" />
            </linearGradient>
          </defs>
          {/* Tail puff */}
          <ellipse cx="198" cy="108" rx="11" ry="11" fill="url(#dogGrad)" />
          <rect x="172" y="102" width="26" height="12" rx="6" transform="rotate(-14 185 108)" fill="url(#dogGrad)" />
          {/* Back legs */}
          <rect x="148" y="138" width="24" height="58" rx="12" transform="rotate(8 160 167)" fill="url(#dogGrad)" />
          <rect x="134" y="138" width="24" height="58" rx="12" transform="rotate(-10 146 167)" fill="url(#dogGrad)" />
          {/* Torso */}
          <rect x="78" y="114" width="96" height="36" rx="18" fill="url(#dogGrad)" />
          {/* Front legs */}
          <rect x="74" y="138" width="24" height="58" rx="12" transform="rotate(6 86 167)" fill="url(#dogGrad)" />
          <rect x="60" y="138" width="24" height="58" rx="12" transform="rotate(-8 72 167)" fill="url(#dogGrad)" />
          {/* Neck */}
          <rect x="62" y="74" width="28" height="54" rx="14" transform="rotate(-8 76 101)" fill="url(#dogGrad)" />
          {/* Ears */}
          <ellipse cx="64" cy="36" rx="13" ry="26" transform="rotate(-14 64 36)" fill="url(#dogGrad)" />
          <ellipse cx="80" cy="38" rx="13" ry="25" transform="rotate(10 80 38)" fill="url(#dogGrad)" />
          {/* Snout */}
          <rect x="26" y="54" width="60" height="30" rx="15" transform="rotate(-6 56 69)" fill="url(#dogGrad)" />
          {/* Studio highlights */}
          <ellipse cx="48" cy="62" rx="16" ry="5" transform="rotate(-6 48 62)" fill="url(#dogHi)" />
          <ellipse cx="122" cy="123" rx="30" ry="6" fill="url(#dogHi)" />
          <ellipse cx="62" cy="27" rx="4" ry="11" transform="rotate(-14 62 27)" fill="url(#dogHi)" />
        </svg>
      );

    case 'bear':
      // Puffy iridescent chrome-silver balloon bear doll
      return (
        <svg
          viewBox="0 0 220 220"
          className="w-full h-full overflow-visible drop-shadow-[0_24px_28px_rgba(0,0,0,0.22)]"
        >
          <defs>
            <radialGradient id="bearBody" cx="34%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="32%" stopColor="#cfd8e3" />
              <stop offset="70%" stopColor="#5e6875" />
              <stop offset="100%" stopColor="#232830" />
            </radialGradient>
            <radialGradient id="bearShine" cx="35%" cy="30%" r="55%">
              <stop offset="0%" stopColor="rgba(255,255,255,0.92)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0)" />
            </radialGradient>
          </defs>
          {/* Ears */}
          <circle cx="66" cy="48" r="24" fill="url(#bearBody)" />
          <circle cx="154" cy="48" r="24" fill="url(#bearBody)" />
          {/* Arms */}
          <ellipse cx="52" cy="134" rx="22" ry="30" transform="rotate(24 52 134)" fill="url(#bearBody)" />
          <ellipse cx="168" cy="134" rx="22" ry="30" transform="rotate(-24 168 134)" fill="url(#bearBody)" />
          {/* Legs */}
          <ellipse cx="82" cy="184" rx="24" ry="26" fill="url(#bearBody)" />
          <ellipse cx="138" cy="184" rx="24" ry="26" fill="url(#bearBody)" />
          {/* Belly */}
          <ellipse cx="110" cy="144" rx="46" ry="44" fill="url(#bearBody)" />
          {/* Head */}
          <ellipse cx="110" cy="78" rx="48" ry="42" fill="url(#bearBody)" />
          {/* Snout puff */}
          <ellipse cx="110" cy="88" rx="20" ry="14" fill="url(#bearBody)" />
          {/* Glossy studio highlights */}
          <ellipse cx="92" cy="56" rx="18" ry="9" transform="rotate(-20 92 56)" fill="url(#bearShine)" />
          <ellipse cx="94" cy="128" rx="16" ry="9" transform="rotate(-18 94 128)" fill="url(#bearShine)" />
          <ellipse cx="58" cy="38" rx="8" ry="5" transform="rotate(-25 58 38)" fill="url(#bearShine)" />
        </svg>
      );

    case 'bow':
      // Crinkled cobalt-blue metallic foil bow / burst balloon (matching screenshot 4)
      return (
        <svg
          viewBox="0 0 240 220"
          className="w-full h-full overflow-visible drop-shadow-[0_22px_28px_rgba(18,52,180,0.28)]"
        >
          <defs>
            <linearGradient id="bowFoil" x1="15%" y1="10%" x2="85%" y2="90%">
              <stop offset="0%" stopColor="#9ec2ff" />
              <stop offset="28%" stopColor="#2c5dff" />
              <stop offset="62%" stopColor="#0f258a" />
              <stop offset="100%" stopColor="#4f82ff" />
            </linearGradient>
            <linearGradient id="bowCrease" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="rgba(255,255,255,0.85)" />
              <stop offset="50%" stopColor="rgba(160,200,255,0.15)" />
              <stop offset="100%" stopColor="rgba(5,12,60,0.55)" />
            </linearGradient>
          </defs>
          <path
            d="M120 18 L142 64 L194 34 L170 86 L222 104 L172 132 L206 182 L148 164 L126 206 L102 162 L44 186 L74 134 L22 110 L72 86 L48 36 L98 62 Z"
            fill="url(#bowFoil)"
            stroke="#7da8ff"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M120 38 L134 86 L186 58 L154 106 L196 124 L146 138 L168 178 L120 148 L76 176 L94 132 L46 116 L90 96 L68 58 L108 82 Z"
            fill="url(#bowCrease)"
            opacity="0.72"
          />
          <circle cx="116" cy="108" r="22" fill="url(#bowFoil)" />
          <ellipse cx="108" cy="98" rx="9" ry="5" transform="rotate(-28 108 98)" fill="rgba(255,255,255,0.85)" />
        </svg>
      );

    case 'heart':
      // Quilted metallic silver-pewter foil heart balloon (matching screenshot 2)
      return (
        <svg
          viewBox="0 0 220 210"
          className="w-full h-full overflow-visible drop-shadow-[0_22px_26px_rgba(0,0,0,0.24)]"
        >
          <defs>
            <radialGradient id="heartFoil" cx="34%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="30%" stopColor="#bfc5ce" />
              <stop offset="68%" stopColor="#464b54" />
              <stop offset="100%" stopColor="#191b1f" />
            </radialGradient>
            <pattern id="quiltDots" width="14" height="14" patternUnits="userSpaceOnUse">
              <circle cx="7" cy="7" r="4.5" fill="rgba(255,255,255,0.24)" />
              <circle cx="5.5" cy="5.5" r="2" fill="rgba(255,255,255,0.65)" />
            </pattern>
          </defs>
          <path
            d="M110 192 C110 192 22 138 22 72 C22 40 46 20 74 20 C92 20 104 30 110 42 C116 30 128 20 146 20 C174 20 198 40 198 72 C198 138 110 192 110 192 Z"
            fill="url(#heartFoil)"
          />
          <path
            d="M110 192 C110 192 22 138 22 72 C22 40 46 20 74 20 C92 20 104 30 110 42 C116 30 128 20 146 20 C174 20 198 40 198 72 C198 138 110 192 110 192 Z"
            fill="url(#quiltDots)"
            opacity="0.7"
          />
          <ellipse cx="70" cy="54" rx="22" ry="11" transform="rotate(-30 70 54)" fill="rgba(255,255,255,0.75)" />
        </svg>
      );

    case 'letter':
    default:
      // Puffed 3D gold-vermilion foil balloon letter Z
      return (
        <svg
          viewBox="0 0 220 220"
          className="w-full h-full overflow-visible drop-shadow-[0_22px_28px_rgba(235,74,45,0.28)]"
        >
          <defs>
            <linearGradient id="letterFoil" x1="10%" y1="10%" x2="90%" y2="90%">
              <stop offset="0%" stopColor="#ffe1a8" />
              <stop offset="32%" stopColor="#f58b2a" />
              <stop offset="68%" stopColor="#eb4a2d" />
              <stop offset="100%" stopColor="#7a1507" />
            </linearGradient>
          </defs>
          <path
            d="M42 42 H178 C190 42 196 52 190 64 L96 154 H176 C188 154 196 164 196 176 C196 188 188 196 176 196 H44 C32 196 24 186 30 174 L124 84 H42 C30 84 24 74 24 62 C24 50 30 42 42 42 Z"
            fill="url(#letterFoil)"
            stroke="#ffd494"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <ellipse cx="78" cy="58" rx="34" ry="7" fill="rgba(255,255,255,0.75)" />
          <ellipse cx="148" cy="170" rx="28" ry="6" fill="rgba(255,255,255,0.55)" />
        </svg>
      );
  }
}
