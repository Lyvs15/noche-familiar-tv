import React from 'react';

// Catálogo de avatares ilustrados en SVG ligero (sin enlaces externos)
// organizados por franquicia: Los Simpson, Mario Bros, Hello Kitty, Bob Esponja y KND.
export const GRUPOS_AVATARES = [
  {
    serie: 'Los Simpson',
    items: [
      { id: 'simpson-homero', nombre: 'Homero', bg: '#1E88E5' },
      { id: 'simpson-marge', nombre: 'Marge', bg: '#43A047' },
      { id: 'simpson-bart', nombre: 'Bart', bg: '#E53935' },
      { id: 'simpson-lisa', nombre: 'Lisa', bg: '#FB8C00' },
    ],
  },
  {
    serie: 'Mario Bros',
    items: [
      { id: 'mario-mario', nombre: 'Mario', bg: '#C62828' },
      { id: 'mario-luigi', nombre: 'Luigi', bg: '#2E7D32' },
      { id: 'mario-peach', nombre: 'Peach', bg: '#EC407A' },
      { id: 'mario-toad', nombre: 'Toad', bg: '#1565C0' },
    ],
  },
  {
    serie: 'Hello Kitty',
    items: [
      { id: 'kitty-hello', nombre: 'Hello Kitty', bg: '#F48FB1' },
      { id: 'kitty-kuromi', nombre: 'Kuromi', bg: '#4A148C' },
      { id: 'kitty-melody', nombre: 'My Melody', bg: '#F06292' },
    ],
  },
  {
    serie: 'Bob Esponja',
    items: [
      { id: 'bob-esponja', nombre: 'Bob Esponja', bg: '#0288D1' },
      { id: 'bob-patricio', nombre: 'Patricio', bg: '#00ACC1' },
      { id: 'bob-calamardo', nombre: 'Calamardo', bg: '#3949AB' },
    ],
  },
  {
    serie: 'KND Chicos del Barrio',
    items: [
      { id: 'knd-1', nombre: 'Número 1', bg: '#B71C1C' },
      { id: 'knd-3', nombre: 'Número 3', bg: '#2E7D32' },
      { id: 'knd-4', nombre: 'Número 4', bg: '#E65100' },
      { id: 'knd-5', nombre: 'Número 5', bg: '#1565C0' },
    ],
  },
];

export const TODOS_AVATARES = GRUPOS_AVATARES.flatMap((g) => g.items);

function DibujoAvatar({ id }) {
  switch (id) {
    // --- Los Simpson ---
    case 'simpson-homero':
      return (
        <>
          <ellipse cx="32" cy="36" rx="16" ry="20" fill="#FDD835" />
          <path d="M24 17 Q27 10 31 16 M31 16 Q35 10 38 17" stroke="#222" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <circle cx="26" cy="31" r="4.5" fill="#fff" stroke="#222" strokeWidth="1.5" />
          <circle cx="37" cy="31" r="4.5" fill="#fff" stroke="#222" strokeWidth="1.5" />
          <circle cx="27" cy="31" r="1.4" fill="#222" />
          <circle cx="38" cy="31" r="1.4" fill="#222" />
          <ellipse cx="32" cy="44" rx="12" ry="9" fill="#D7B377" stroke="#222" strokeWidth="1.3" />
          <path d="M26 45 Q32 49 38 45" stroke="#222" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        </>
      );
    case 'simpson-marge':
      return (
        <>
          <rect x="20" y="6" width="24" height="28" rx="12" fill="#1565C0" />
          <circle cx="23" cy="14" r="5" fill="#1565C0" />
          <circle cx="41" cy="14" r="5" fill="#1565C0" />
          <circle cx="32" cy="10" r="6" fill="#1565C0" />
          <ellipse cx="32" cy="40" rx="13" ry="14" fill="#FDD835" />
          <circle cx="27" cy="37" r="3.8" fill="#fff" stroke="#222" strokeWidth="1.3" />
          <circle cx="37" cy="37" r="3.8" fill="#fff" stroke="#222" strokeWidth="1.3" />
          <circle cx="27.5" cy="37" r="1.3" fill="#222" />
          <circle cx="37.5" cy="37" r="1.3" fill="#222" />
          <path d="M27 46 Q32 49 37 46" stroke="#222" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <circle cx="26" cy="54" r="2.8" fill="#E53935" />
          <circle cx="32" cy="55" r="2.8" fill="#E53935" />
          <circle cx="38" cy="54" r="2.8" fill="#E53935" />
        </>
      );
    case 'simpson-bart':
      return (
        <>
          <path d="M18 26 L20 14 L25 22 L29 12 L33 22 L37 12 L41 22 L45 14 L46 26 L46 46 Q32 56 18 46 Z" fill="#FDD835" />
          <circle cx="26" cy="34" r="4.5" fill="#fff" stroke="#222" strokeWidth="1.4" />
          <circle cx="37" cy="34" r="4.5" fill="#fff" stroke="#222" strokeWidth="1.4" />
          <circle cx="27" cy="34" r="1.4" fill="#222" />
          <circle cx="38" cy="34" r="1.4" fill="#222" />
          <path d="M25 45 Q32 49 40 44" stroke="#222" strokeWidth="2" fill="none" strokeLinecap="round" />
        </>
      );
    case 'simpson-lisa':
      return (
        <>
          <polygon points="32,8 37,20 49,15 44,27 54,32 44,38 47,48 32,46 17,48 20,38 10,32 20,27 15,15 27,20" fill="#FDD835" />
          <circle cx="32" cy="36" r="13" fill="#FDD835" />
          <circle cx="27" cy="34" r="4" fill="#fff" stroke="#222" strokeWidth="1.3" />
          <circle cx="37" cy="34" r="4" fill="#fff" stroke="#222" strokeWidth="1.3" />
          <circle cx="27.5" cy="34" r="1.3" fill="#222" />
          <circle cx="37.5" cy="34" r="1.3" fill="#222" />
          <path d="M27 43 Q32 46 37 43" stroke="#222" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <circle cx="26" cy="52" r="2.5" fill="#fff" />
          <circle cx="32" cy="53" r="2.5" fill="#fff" />
          <circle cx="38" cy="52" r="2.5" fill="#fff" />
        </>
      );

    // --- Mario Bros ---
    case 'mario-mario':
      return (
        <>
          <circle cx="32" cy="38" r="15" fill="#FFCC99" />
          <path d="M14 28 Q32 10 50 28 Z" fill="#E53935" />
          <rect x="14" y="25" width="36" height="6" rx="3" fill="#B71C1C" />
          <circle cx="32" cy="20" r="5.5" fill="#fff" />
          <text x="32" y="23" textAnchor="middle" fontSize="8" fontWeight="900" fill="#E53935">M</text>
          <circle cx="26" cy="35" r="2.3" fill="#222" />
          <circle cx="38" cy="35" r="2.3" fill="#222" />
          <ellipse cx="32" cy="40" rx="4.5" ry="3.2" fill="#FFB07C" />
          <path d="M20 45 Q26 42 32 45 Q38 42 44 45 Q38 51 32 48 Q26 51 20 45 Z" fill="#3E2723" />
        </>
      );
    case 'mario-luigi':
      return (
        <>
          <ellipse cx="32" cy="39" rx="13" ry="16" fill="#FFCC99" />
          <path d="M15 27 Q32 9 49 27 Z" fill="#43A047" />
          <rect x="15" y="24" width="34" height="6" rx="3" fill="#1B5E20" />
          <circle cx="32" cy="19" r="5.5" fill="#fff" />
          <text x="32" y="22" textAnchor="middle" fontSize="8" fontWeight="900" fill="#2E7D32">L</text>
          <circle cx="27" cy="35" r="2.2" fill="#222" />
          <circle cx="37" cy="35" r="2.2" fill="#222" />
          <ellipse cx="32" cy="40" rx="4" ry="3.2" fill="#FFB07C" />
          <path d="M21 46 Q32 42 43 46 Q32 51 21 46 Z" fill="#3E2723" />
        </>
      );
    case 'mario-peach':
      return (
        <>
          <circle cx="32" cy="38" r="17" fill="#FFD54F" />
          <circle cx="32" cy="40" r="13" fill="#FFE0BD" />
          <polygon points="23,22 26,12 32,18 38,12 41,22" fill="#FFC107" stroke="#E65100" strokeWidth="1.2" />
          <circle cx="32" cy="18" r="1.8" fill="#E91E63" />
          <circle cx="27" cy="38" r="2.2" fill="#1E88E5" />
          <circle cx="37" cy="38" r="2.2" fill="#1E88E5" />
          <path d="M28 45 Q32 48 36 45" stroke="#E91E63" strokeWidth="2" fill="none" strokeLinecap="round" />
        </>
      );
    case 'mario-toad':
      return (
        <>
          <ellipse cx="32" cy="26" rx="22" ry="16" fill="#fff" />
          <circle cx="32" cy="20" r="6" fill="#E53935" />
          <circle cx="17" cy="27" r="5" fill="#E53935" />
          <circle cx="47" cy="27" r="5" fill="#E53935" />
          <rect x="20" y="34" width="24" height="19" rx="10" fill="#FFE0BD" />
          <ellipse cx="27" cy="42" rx="2" ry="3.5" fill="#222" />
          <ellipse cx="37" cy="42" rx="2" ry="3.5" fill="#222" />
          <path d="M28 48 Q32 51 36 48" stroke="#222" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        </>
      );

    // --- Hello Kitty ---
    case 'kitty-hello':
      return (
        <>
          <polygon points="15,28 19,12 29,22" fill="#fff" />
          <polygon points="49,28 45,12 35,22" fill="#fff" />
          <ellipse cx="32" cy="37" rx="20" ry="16" fill="#fff" />
          <circle cx="42" cy="22" r="5" fill="#E53935" />
          <circle cx="49" cy="25" r="4.5" fill="#E53935" />
          <circle cx="45.5" cy="23.5" r="2.5" fill="#B71C1C" />
          <ellipse cx="24" cy="37" rx="2.2" ry="3" fill="#222" />
          <ellipse cx="40" cy="37" rx="2.2" ry="3" fill="#222" />
          <ellipse cx="32" cy="41" rx="3" ry="2" fill="#FFD54F" />
          <path d="M10 35 L18 36 M10 40 L18 40 M46 36 L54 35 M46 40 L54 40" stroke="#222" strokeWidth="1.6" strokeLinecap="round" />
        </>
      );
    case 'kitty-kuromi':
      return (
        <>
          <polygon points="14,32 10,10 26,24" fill="#212121" />
          <polygon points="50,32 54,10 38,24" fill="#212121" />
          <circle cx="11" cy="11" r="3" fill="#F48FB1" />
          <circle cx="53" cy="11" r="3" fill="#F48FB1" />
          <ellipse cx="32" cy="38" rx="19" ry="16" fill="#212121" />
          <ellipse cx="32" cy="41" rx="14" ry="11" fill="#fff" />
          <circle cx="32" cy="27" r="3.5" fill="#F48FB1" />
          <circle cx="26" cy="40" r="2.2" fill="#222" />
          <circle cx="38" cy="40" r="2.2" fill="#222" />
          <path d="M29 45 Q32 47 35 45" stroke="#222" strokeWidth="1.6" fill="none" />
        </>
      );
    case 'kitty-melody':
      return (
        <>
          <ellipse cx="21" cy="18" rx="6" ry="13" fill="#F48FB1" transform="rotate(-12 21 18)" />
          <ellipse cx="43" cy="18" rx="6" ry="13" fill="#F48FB1" transform="rotate(12 43 18)" />
          <ellipse cx="32" cy="39" rx="19" ry="15" fill="#F48FB1" />
          <ellipse cx="32" cy="41" rx="14" ry="11" fill="#fff" />
          <circle cx="26" cy="40" r="2.2" fill="#222" />
          <circle cx="38" cy="40" r="2.2" fill="#222" />
          <ellipse cx="32" cy="43" rx="2.5" ry="1.8" fill="#FFD54F" />
          <circle cx="43" cy="28" r="4" fill="#fff" />
          <circle cx="43" cy="28" r="1.8" fill="#FFD54F" />
        </>
      );

    // --- Bob Esponja ---
    case 'bob-esponja':
      return (
        <>
          <rect x="14" y="12" width="36" height="40" rx="6" fill="#FFEB3B" stroke="#F9A825" strokeWidth="2" />
          <circle cx="20" cy="19" r="2.5" fill="#C0CA33" />
          <circle cx="44" cy="44" r="3" fill="#C0CA33" />
          <circle cx="25" cy="29" r="6" fill="#fff" stroke="#222" strokeWidth="1.4" />
          <circle cx="39" cy="29" r="6" fill="#fff" stroke="#222" strokeWidth="1.4" />
          <circle cx="26" cy="29" r="2.8" fill="#29B6F6" />
          <circle cx="40" cy="29" r="2.8" fill="#29B6F6" />
          <circle cx="26" cy="29" r="1.3" fill="#222" />
          <circle cx="40" cy="29" r="1.3" fill="#222" />
          <path d="M22 40 Q32 46 42 40" stroke="#222" strokeWidth="2" fill="none" strokeLinecap="round" />
          <rect x="28" y="42" width="3.5" height="4.5" fill="#fff" stroke="#222" strokeWidth="1" />
          <rect x="33" y="42" width="3.5" height="4.5" fill="#fff" stroke="#222" strokeWidth="1" />
        </>
      );
    case 'bob-patricio':
      return (
        <>
          <path d="M32 8 Q46 32 48 52 L16 52 Q18 32 32 8 Z" fill="#FF8A80" />
          <ellipse cx="27" cy="32" rx="4" ry="5.5" fill="#fff" stroke="#222" strokeWidth="1.3" />
          <ellipse cx="37" cy="32" rx="4" ry="5.5" fill="#fff" stroke="#222" strokeWidth="1.3" />
          <circle cx="27" cy="33" r="1.6" fill="#222" />
          <circle cx="37" cy="33" r="1.6" fill="#222" />
          <path d="M23 24 L29 26 M41 24 L35 26" stroke="#222" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M25 43 Q32 48 39 43" stroke="#222" strokeWidth="2" fill="none" strokeLinecap="round" />
        </>
      );
    case 'bob-calamardo':
      return (
        <>
          <ellipse cx="32" cy="26" rx="18" ry="15" fill="#80CBC4" />
          <rect x="22" y="34" width="20" height="18" rx="8" fill="#80CBC4" />
          <rect x="21" y="29" width="22" height="5" fill="#4DB6AC" />
          <ellipse cx="26" cy="35" rx="3.5" ry="4.5" fill="#FFF59D" stroke="#222" strokeWidth="1.2" />
          <ellipse cx="38" cy="35" rx="3.5" ry="4.5" fill="#FFF59D" stroke="#222" strokeWidth="1.2" />
          <rect x="25" y="34" width="2.2" height="2.2" fill="#B71C1C" />
          <rect x="37" y="34" width="2.2" height="2.2" fill="#B71C1C" />
          <ellipse cx="32" cy="43" rx="4" ry="7" fill="#80CBC4" stroke="#00695C" strokeWidth="1.2" />
        </>
      );

    // --- KND Los Chicos del Barrio ---
    case 'knd-1':
      return (
        <>
          <circle cx="32" cy="34" r="17" fill="#FFCC99" />
          <rect x="16" y="28" width="14" height="9" rx="3" fill="#111" />
          <rect x="34" y="28" width="14" height="9" rx="3" fill="#111" />
          <rect x="29" y="31" width="6" height="2.5" fill="#111" />
          <path d="M27 44 Q32 42 37 44" stroke="#222" strokeWidth="2" fill="none" strokeLinecap="round" />
          <text x="32" y="18" textAnchor="middle" fontSize="9" fontWeight="900" fill="#fff">1</text>
        </>
      );
    case 'knd-3':
      return (
        <>
          <circle cx="32" cy="34" r="18" fill="#111" />
          <circle cx="32" cy="36" r="14" fill="#FFE0BD" />
          <path d="M18 28 Q32 22 46 28 L46 20 Q32 14 18 20 Z" fill="#111" />
          <path d="M24 35 Q27 32 30 35 M34 35 Q37 32 40 35" stroke="#222" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <path d="M27 43 Q32 48 37 43" stroke="#E53935" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        </>
      );
    case 'knd-4':
      return (
        <>
          <circle cx="32" cy="36" r="15" fill="#FFCC99" />
          <path d="M14 34 Q16 12 32 12 Q48 12 50 34 L45 30 L39 34 L32 29 L25 34 L19 30 Z" fill="#FFD54F" />
          <path d="M26 44 Q32 42 38 44" stroke="#222" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        </>
      );
    case 'knd-5':
      return (
        <>
          <circle cx="32" cy="38" r="15" fill="#8D5524" />
          <path d="M14 30 Q32 12 50 30 Z" fill="#E53935" />
          <rect x="12" y="27" width="40" height="6" rx="3" fill="#B71C1C" />
          <circle cx="26" cy="38" r="2.3" fill="#111" />
          <circle cx="38" cy="38" r="2.3" fill="#111" />
          <path d="M27 45 Q32 48 37 45" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" />
        </>
      );
    default:
      return (
        <>
          <circle cx="32" cy="32" r="16" fill="#FFD56B" />
          <circle cx="26" cy="30" r="2.5" fill="#3D2600" />
          <circle cx="38" cy="30" r="2.5" fill="#3D2600" />
          <path d="M25 38 Q32 44 39 38" stroke="#3D2600" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </>
      );
  }
}

export function Avatar({ id, size = 44, className = '' }) {
  const meta = TODOS_AVATARES.find((a) => a.id === id);
  const bg = meta?.bg || '#234B36';
  return (
    <span
      className={`inline-flex items-center justify-center rounded-full overflow-hidden shrink-0 border-2 border-white/30 shadow ${className}`}
      style={{ width: size, height: size, backgroundColor: bg }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 64 64" width={size} height={size}>
        <DibujoAvatar id={id} />
      </svg>
    </span>
  );
}
