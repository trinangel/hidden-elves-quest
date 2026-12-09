import { STATIONS, TEAMS } from './data.js';

export function renderFlagSvg(stationId, className = 'flag-svg') {
  switch (stationId) {
    case 'demo':
      return `<svg class="${className}" viewBox="0 0 60 40" aria-hidden="true">
        <rect width="60" height="40" rx="5" fill="#FFFFFF" stroke="#E2D8C5" stroke-width="1.5"/>
        <circle cx="30" cy="20" r="9" fill="#CD2E3A"/>
        <path d="M21 20a9 9 0 0 0 18 0a4.5 4.5 0 0 0-9 0a4.5 4.5 0 0 1-9 0z" fill="#0047A0"/>
        <g stroke="#1D1D1B" stroke-width="1.8" stroke-linecap="round">
          <line x1="10" y1="8" x2="15" y2="12"/><line x1="8" y1="11" x2="13" y2="15"/>
          <line x1="45" y1="12" x2="50" y2="8"/><line x1="47" y1="15" x2="52" y2="11"/>
          <line x1="10" y1="32" x2="15" y2="28"/><line x1="8" y1="29" x2="13" y2="25"/>
          <line x1="45" y1="28" x2="50" y2="32"/><line x1="47" y1="25" x2="52" y2="29"/>
        </g>
      </svg>`;
    case 'mexico':
      return `<svg class="${className}" viewBox="0 0 60 40" aria-hidden="true">
        <rect width="20" height="40" rx="4" fill="#006847"/>
        <rect x="20" width="20" height="40" fill="#FFFFFF"/>
        <rect x="40" width="20" height="40" rx="4" fill="#CE1126"/>
        <rect x="16" width="8" height="40" fill="#FFFFFF" opacity="0"/>
        <circle cx="30" cy="20" r="5" fill="#8C5A2B"/>
        <path d="M25 22c2 3 8 3 10 0" stroke="#1E6B45" stroke-width="2" fill="none"/>
      </svg>`;
    case 'japan':
      return `<svg class="${className}" viewBox="0 0 60 40" aria-hidden="true">
        <rect width="60" height="40" rx="5" fill="#FFFFFF" stroke="#E2D8C5" stroke-width="1.5"/>
        <circle cx="30" cy="20" r="10.5" fill="#BC002D"/>
      </svg>`;
    case 'australia':
      return `<svg class="${className}" viewBox="0 0 60 40" aria-hidden="true">
        <rect width="60" height="40" rx="5" fill="#012169"/>
        <rect width="26" height="19" rx="3" fill="#012169"/>
        <path d="M0 0L26 19M26 0L0 19" stroke="#FFFFFF" stroke-width="3.2"/>
        <path d="M0 0L26 19M26 0L0 19" stroke="#C8102E" stroke-width="1.4"/>
        <path d="M13 0V19M0 9.5H26" stroke="#FFFFFF" stroke-width="5"/>
        <path d="M13 0V19M0 9.5H26" stroke="#C8102E" stroke-width="2.6"/>
        <circle cx="13" cy="29" r="3" fill="#FFFFFF"/>
        <circle cx="43" cy="12" r="2.2" fill="#FFFFFF"/>
        <circle cx="50" cy="19" r="2.2" fill="#FFFFFF"/>
        <circle cx="41" cy="24" r="2.2" fill="#FFFFFF"/>
        <circle cx="47" cy="31" r="2.5" fill="#FFFFFF"/>
      </svg>`;
    case 'norway':
      return `<svg class="${className}" viewBox="0 0 60 40" aria-hidden="true">
        <rect width="60" height="40" rx="5" fill="#BA0C2F"/>
        <rect x="15" width="10" height="40" fill="#FFFFFF"/>
        <rect y="15" width="60" height="10" fill="#FFFFFF"/>
        <rect x="17.5" width="5" height="40" fill="#00205B"/>
        <rect y="17.5" width="60" height="5" fill="#00205B"/>
      </svg>`;
    case 'ethiopia':
      return `<svg class="${className}" viewBox="0 0 60 40" aria-hidden="true">
        <rect width="60" height="13.5" rx="4" fill="#078930"/>
        <rect y="13.3" width="60" height="13.4" fill="#FCDD09"/>
        <rect y="26.5" width="60" height="13.5" rx="4" fill="#DA121A"/>
        <rect y="13" width="60" height="14" fill="#FCDD09"/>
        <circle cx="30" cy="20" r="8.5" fill="#0F47AF"/>
        <polygon points="30,13.5 31.8,18.2 36.8,18.2 32.8,21.1 34.3,25.8 30,23 25.7,25.8 27.2,21.1 23.2,18.2 28.2,18.2" fill="#FCDD09"/>
      </svg>`;
    default:
      return '';
  }
}

export function renderElfSvg(teamColor = '#C82D3E', size = 48) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
    <circle cx="32" cy="36" r="24" fill="#FFF7E6" stroke="${teamColor}" stroke-width="3"/>
    <path d="M14 27C16 14 27 8 36 8C42 8 52 13 51 25L14 27Z" fill="${teamColor}"/>
    <circle cx="49" cy="12" r="4.5" fill="#F2C94C"/>
    <path d="M12 26C19 22 45 22 52 26C52 30 48 32 45 31C39 29 25 29 19 31C16 32 12 30 12 26Z" fill="#FFFFFF"/>
    <circle cx="32" cy="39" r="13" fill="#FAD7B8"/>
    <path d="M19 37C15 35 14 39 18 41" fill="#FAD7B8"/>
    <path d="M45 37C49 35 50 39 46 41" fill="#FAD7B8"/>
    <circle cx="27" cy="38" r="2" fill="#213128"/>
    <circle cx="37" cy="38" r="2" fill="#213128"/>
    <circle cx="24" cy="42" r="2.2" fill="#F4978E" opacity="0.7"/>
    <circle cx="40" cy="42" r="2.2" fill="#F4978E" opacity="0.7"/>
    <path d="M27 44C29.5 47 34.5 47 37 44" stroke="#9B3B2B" stroke-width="2" stroke-linecap="round" fill="none"/>
  </svg>`;
}

export function renderTeamCharacterSvg(teamId) {
  switch (teamId) {
    case 'red':
      return `<svg class="team-character-svg" viewBox="0 0 160 182" aria-hidden="true">
        <ellipse cx="80" cy="170" rx="40" ry="7" fill="rgba(16, 45, 32, 0.11)"/>
        <!-- Decorative winter sparkles -->
        <circle cx="28" cy="44" r="3" fill="#F3B6BE" opacity="0.7"/>
        <circle cx="134" cy="56" r="2.5" fill="#F2C94C" opacity="0.85"/>
        <path d="M128 30l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#F2C94C" opacity="0.9"/>
        <!-- Striped stockings -->
        <rect x="63" y="130" width="11" height="28" rx="5" fill="#FFFFFF"/>
        <rect x="86" y="130" width="11" height="28" rx="5" fill="#FFFFFF"/>
        <path d="M63 136h11M63 144h11M63 152h11M86 136h11M86 144h11M86 152h11" stroke="#C82D3E" stroke-width="3.5"/>
        <!-- Curled elf boots -->
        <path d="M74 155H56c-5 0-8-4-6-8 2 2 5 3 8 2l16-1v7z" fill="#7F1D2A"/>
        <path d="M86 155h18c5 0 8-4 6-8-2 2-5 3-8 2l-16-1v7z" fill="#7F1D2A"/>
        <circle cx="50" cy="146" r="3.2" fill="#F2C94C"/>
        <circle cx="110" cy="146" r="3.2" fill="#F2C94C"/>
        <!-- Arms (left resting, right waving) -->
        <path d="M56 96C44 102 39 114 42 123" stroke="#C82D3E" stroke-width="12" stroke-linecap="round" fill="none"/>
        <circle cx="42" cy="125" r="6.5" fill="#7F1D2A"/>
        <path d="M104 96C116 90 124 78 122 68" stroke="#C82D3E" stroke-width="12" stroke-linecap="round" fill="none"/>
        <circle cx="122" cy="66" r="6.5" fill="#7F1D2A"/>
        <!-- Red Elf Coat -->
        <path d="M55 92h50l9 42H46l9-42z" fill="#C82D3E"/>
        <path d="M46 131h68" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round"/>
        <!-- Belt & Gold Buckle -->
        <rect x="51" y="114" width="58" height="7" fill="#2A1E1E"/>
        <rect x="74" y="112" width="12" height="11" rx="2" fill="none" stroke="#F2C94C" stroke-width="3"/>
        <!-- Cozy Striped Scarf -->
        <path d="M56 89c14 7 34 7 48 0 3 6 1 12-5 13-14 3-24 3-38 0-6-1-8-7-5-13z" fill="#FFFFFF" stroke="#C82D3E" stroke-width="2"/>
        <path d="M92 96l10 21c1 3-2 6-5 5l-7-3-3-22z" fill="#C82D3E"/>
        <path d="M94 105l8 2M96 112l8 2" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>
        <!-- Pointed Elf Ears -->
        <path d="M56 64C46 60 44 68 55 73Z" fill="#FAD7B8"/>
        <path d="M104 64C114 60 116 68 105 73Z" fill="#FAD7B8"/>
        <!-- Head & Hair -->
        <circle cx="80" cy="66" r="24" fill="#FAD7B8"/>
        <path d="M57 58c4-8 14-12 23-12s19 4 23 12c-5-3-12-5-23-5s-18 2-23 5z" fill="#4A2C1D"/>
        <!-- Face -->
        <circle cx="71" cy="66" r="3.2" fill="#1E2B22"/>
        <circle cx="89" cy="66" r="3.2" fill="#1E2B22"/>
        <circle cx="72" cy="64.8" r="1.1" fill="#FFFFFF"/>
        <circle cx="90" cy="64.8" r="1.1" fill="#FFFFFF"/>
        <circle cx="65" cy="73" r="4" fill="#F4978E" opacity="0.65"/>
        <circle cx="95" cy="73" r="4" fill="#F4978E" opacity="0.65"/>
        <path d="M73 75c3.5 4.5 10.5 4.5 14 0" stroke="#8C2F23" stroke-width="2.4" stroke-linecap="round" fill="none"/>
        <!-- Curled Red Elf Hat + Bell -->
        <path d="M54 52C58 26 78 14 103 18c8 1 13 6 12 12-6-3-13-2-18 2-6 5-7 13-7 20H54z" fill="#C82D3E"/>
        <circle cx="116" cy="31" r="6" fill="#F2C94C"/>
        <circle cx="116" cy="32.5" r="1.5" fill="#8C5A08"/>
        <rect x="52" y="47" width="56" height="10" rx="5" fill="#FFFFFF"/>
      </svg>`;

    case 'green':
      return `<svg class="team-character-svg" viewBox="0 0 160 182" aria-hidden="true">
        <ellipse cx="80" cy="170" rx="40" ry="7" fill="rgba(16, 45, 32, 0.11)"/>
        <circle cx="30" cy="52" r="3" fill="#A9DFBE" opacity="0.85"/>
        <circle cx="132" cy="40" r="2.8" fill="#F2C94C" opacity="0.85"/>
        <path d="M32 26l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#1E6B45" opacity="0.45"/>
        <!-- Striped stockings -->
        <rect x="63" y="130" width="11" height="28" rx="5" fill="#FFFDF8"/>
        <rect x="86" y="130" width="11" height="28" rx="5" fill="#FFFDF8"/>
        <path d="M63 136h11M63 144h11M63 152h11M86 136h11M86 144h11M86 152h11" stroke="#1E6B45" stroke-width="3.5"/>
        <!-- Curled elf boots -->
        <path d="M74 155H56c-5 0-8-4-6-8 2 2 5 3 8 2l16-1v7z" fill="#12422B"/>
        <path d="M86 155h18c5 0 8-4 6-8-2 2-5 3-8 2l-16-1v7z" fill="#12422B"/>
        <circle cx="50" cy="146" r="3.2" fill="#F2C94C"/>
        <circle cx="110" cy="146" r="3.2" fill="#F2C94C"/>
        <!-- Arms (holding a clue scroll) -->
        <path d="M56 96C43 102 41 114 49 121" stroke="#1E6B45" stroke-width="12" stroke-linecap="round" fill="none"/>
        <path d="M104 96C117 100 121 111 114 119" stroke="#1E6B45" stroke-width="12" stroke-linecap="round" fill="none"/>
        <!-- Forest Green Tunic -->
        <path d="M55 92h50l9 42H46l9-42z" fill="#1E6B45"/>
        <!-- Scalloped Jester Elf Collar -->
        <path d="M54 91l9 12 9-10 8 11 8-11 9 10 9-12z" fill="#74C69D"/>
        <!-- Belt & Gold Buckle -->
        <rect x="51" y="114" width="58" height="7" fill="#2A1E1E"/>
        <rect x="74" y="112" width="12" height="11" rx="2" fill="none" stroke="#F2C94C" stroke-width="3"/>
        <!-- Rolled Quest Map Scroll in hands -->
        <g transform="rotate(-10 112 118)">
          <rect x="98" y="113" width="26" height="10" rx="4" fill="#FFF3D1" stroke="#D4A024" stroke-width="2"/>
          <line x1="110" y1="113" x2="110" y2="123" stroke="#C82D3E" stroke-width="2.5"/>
        </g>
        <circle cx="50" cy="121" r="6" fill="#12422B"/>
        <circle cx="113" cy="120" r="6" fill="#12422B"/>
        <!-- Pointed Elf Ears -->
        <path d="M56 64C45 60 44 68 55 73Z" fill="#ECC19C"/>
        <path d="M104 64C115 60 116 68 105 73Z" fill="#ECC19C"/>
        <!-- Head & Chestnut Bangs -->
        <circle cx="80" cy="66" r="24" fill="#ECC19C"/>
        <path d="M57 59c6-9 14-12 24-12 10 0 18 4 22 12-7-4-14-4-21-2-7-2-17-2-25 2z" fill="#5C3A21"/>
        <!-- Face -->
        <circle cx="71" cy="66" r="3.2" fill="#1E2B22"/>
        <circle cx="89" cy="66" r="3.2" fill="#1E2B22"/>
        <circle cx="72" cy="64.8" r="1.1" fill="#FFFFFF"/>
        <circle cx="90" cy="64.8" r="1.1" fill="#FFFFFF"/>
        <circle cx="65" cy="73" r="4" fill="#E78F8E" opacity="0.6"/>
        <circle cx="95" cy="73" r="4" fill="#E78F8E" opacity="0.6"/>
        <path d="M73 75c3.5 4.5 10.5 4.5 14 0" stroke="#7A2E1D" stroke-width="2.4" stroke-linecap="round" fill="none"/>
        <!-- Pointed Pine Elf Cap + Holly Berry -->
        <path d="M53 51L82 11l25 40H53z" fill="#1E6B45"/>
        <circle cx="82" cy="11" r="5.5" fill="#F2C94C"/>
        <path d="M51 48h58l-3 8H54l-3-8z" fill="#74C69D"/>
        <circle cx="97" cy="49" r="3.5" fill="#C82D3E"/>
        <circle cx="102" cy="51" r="2.8" fill="#C82D3E"/>
      </svg>`;

    case 'gold':
      return `<svg class="team-character-svg" viewBox="0 0 160 182" aria-hidden="true">
        <ellipse cx="80" cy="170" rx="40" ry="7" fill="rgba(16, 45, 32, 0.11)"/>
        <path d="M27 36l2.5 5.5 5.5 2.5-5.5 2.5-2.5 5.5-2.5-5.5-5.5-2.5 5.5-2.5z" fill="#D4A024" opacity="0.8"/>
        <circle cx="134" cy="44" r="3" fill="#F2C94C" opacity="0.9"/>
        <!-- Striped stockings -->
        <rect x="63" y="130" width="11" height="28" rx="5" fill="#FFFDF8"/>
        <rect x="86" y="130" width="11" height="28" rx="5" fill="#FFFDF8"/>
        <path d="M63 136h11M63 144h11M63 152h11M86 136h11M86 144h11M86 152h11" stroke="#D4A024" stroke-width="3.5"/>
        <!-- Curled elf boots -->
        <path d="M74 155H56c-5 0-8-4-6-8 2 2 5 3 8 2l16-1v7z" fill="#8A5A08"/>
        <path d="M86 155h18c5 0 8-4 6-8-2 2-5 3-8 2l-16-1v7z" fill="#8A5A08"/>
        <circle cx="50" cy="146" r="3.2" fill="#FFF4D2"/>
        <circle cx="110" cy="146" r="3.2" fill="#FFF4D2"/>
        <!-- Braided pigtails -->
        <path d="M58 72c-6 8-7 18-4 25" stroke="#C57B27" stroke-width="7" stroke-linecap="round" fill="none"/>
        <path d="M102 72c6 8 7 18 4 25" stroke="#C57B27" stroke-width="7" stroke-linecap="round" fill="none"/>
        <!-- Star Wand held up -->
        <line x1="122" y1="74" x2="132" y2="46" stroke="#8A5A08" stroke-width="3.5" stroke-linecap="round"/>
        <polygon points="133,34 136,41 143,41 137.5,45.5 139.5,52.5 133,48 126.5,52.5 128.5,45.5 123,41 130,41" fill="#F2C94C" stroke="#B87D0E" stroke-width="1.5"/>
        <!-- Arms -->
        <path d="M56 96C45 102 41 113 44 123" stroke="#D4A024" stroke-width="12" stroke-linecap="round" fill="none"/>
        <circle cx="44" cy="124" r="6" fill="#8A5A08"/>
        <path d="M104 96C116 91 122 82 122 72" stroke="#D4A024" stroke-width="12" stroke-linecap="round" fill="none"/>
        <circle cx="122" cy="72" r="6" fill="#8A5A08"/>
        <!-- Golden Tunic -->
        <path d="M55 92h50l9 42H46l9-42z" fill="#D4A024"/>
        <path d="M55 92c12 8 38 8 50 0" stroke="#FFF9E6" stroke-width="6" stroke-linecap="round" fill="none"/>
        <!-- Star emblem on tunic -->
        <polygon points="80,98 82.2,103 87.5,103 83.2,106.2 84.8,111.5 80,108.2 75.2,111.5 76.8,106.2 72.5,103 77.8,103" fill="#FFF9E6"/>
        <!-- Belt -->
        <rect x="51" y="116" width="58" height="6.5" fill="#5C3A08"/>
        <rect x="74" y="114" width="12" height="10.5" rx="2" fill="none" stroke="#FFF4D2" stroke-width="2.8"/>
        <!-- Pointed Elf Ears -->
        <path d="M56 64C46 60 44 68 55 73Z" fill="#FFE0C4"/>
        <path d="M104 64C114 60 116 68 105 73Z" fill="#FFE0C4"/>
        <!-- Head -->
        <circle cx="80" cy="66" r="24" fill="#FFE0C4"/>
        <path d="M57 58c5-9 15-13 23-13s18 4 23 13c-7-4-15-5-23-5s-16 1-23 5z" fill="#C57B27"/>
        <!-- Face -->
        <circle cx="71" cy="66" r="3.2" fill="#1E2B22"/>
        <circle cx="89" cy="66" r="3.2" fill="#1E2B22"/>
        <circle cx="72" cy="64.8" r="1.1" fill="#FFFFFF"/>
        <circle cx="90" cy="64.8" r="1.1" fill="#FFFFFF"/>
        <circle cx="65" cy="73" r="4" fill="#F4978E" opacity="0.7"/>
        <circle cx="95" cy="73" r="4" fill="#F4978E" opacity="0.7"/>
        <path d="M73 75c3.5 4.5 10.5 4.5 14 0" stroke="#8C3B2B" stroke-width="2.4" stroke-linecap="round" fill="none"/>
        <!-- Golden Star Hat -->
        <path d="M54 51C57 26 73 14 96 16c8 1 14 5 14 11-6-2-12-1-16 3-5 4-6 12-5 21H54z" fill="#D4A024"/>
        <circle cx="111" cy="27" r="6" fill="#FFF9E6" stroke="#B87D0E" stroke-width="1.5"/>
        <rect x="52" y="47" width="56" height="9.5" rx="4.75" fill="#FFF9E6"/>
      </svg>`;

    case 'blue':
    default:
      return `<svg class="team-character-svg" viewBox="0 0 160 182" aria-hidden="true">
        <ellipse cx="80" cy="170" rx="40" ry="7" fill="rgba(16, 45, 32, 0.11)"/>
        <circle cx="28" cy="48" r="3" fill="#AFCFF4" opacity="0.9"/>
        <circle cx="132" cy="36" r="2.5" fill="#AFCFF4" opacity="0.9"/>
        <circle cx="126" cy="54" r="2" fill="#1E5FA8" opacity="0.4"/>
        <!-- Striped stockings -->
        <rect x="63" y="130" width="11" height="28" rx="5" fill="#FFFFFF"/>
        <rect x="86" y="130" width="11" height="28" rx="5" fill="#FFFFFF"/>
        <path d="M63 136h11M63 144h11M63 152h11M86 136h11M86 144h11M86 152h11" stroke="#1E5FA8" stroke-width="3.5"/>
        <!-- Curled elf boots -->
        <path d="M74 155H56c-5 0-8-4-6-8 2 2 5 3 8 2l16-1v7z" fill="#133C6D"/>
        <path d="M86 155h18c5 0 8-4 6-8-2 2-5 3-8 2l-16-1v7z" fill="#133C6D"/>
        <circle cx="50" cy="146" r="3.2" fill="#EAF3FD"/>
        <circle cx="110" cy="146" r="3.2" fill="#EAF3FD"/>
        <!-- Arms -->
        <path d="M56 96C44 102 39 113 43 123" stroke="#1E5FA8" stroke-width="12" stroke-linecap="round" fill="none"/>
        <circle cx="43" cy="124" r="6" fill="#133C6D"/>
        <path d="M104 96C116 93 124 84 124 73" stroke="#1E5FA8" stroke-width="12" stroke-linecap="round" fill="none"/>
        <circle cx="124" cy="72" r="6" fill="#133C6D"/>
        <!-- Glowing Snowflake above right mitten -->
        <g stroke="#1E5FA8" stroke-width="2" stroke-linecap="round">
          <line x1="126" y1="45" x2="126" y2="61"/>
          <line x1="118" y1="53" x2="134" y2="53"/>
          <line x1="120.5" y1="47.5" x2="131.5" y2="58.5"/>
          <line x1="131.5" y1="47.5" x2="120.5" y2="58.5"/>
        </g>
        <!-- Frost Blue Tunic -->
        <path d="M55 92h50l9 42H46l9-42z" fill="#1E5FA8"/>
        <path d="M46 131h68" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round"/>
        <!-- Fluffy Winter Collar -->
        <circle cx="63" cy="93" r="6" fill="#FFFFFF"/>
        <circle cx="74" cy="95" r="6.5" fill="#FFFFFF"/>
        <circle cx="86" cy="95" r="6.5" fill="#FFFFFF"/>
        <circle cx="97" cy="93" r="6" fill="#FFFFFF"/>
        <!-- Belt -->
        <rect x="51" y="114" width="58" height="7" fill="#10253F"/>
        <rect x="74" y="112" width="12" height="11" rx="2" fill="none" stroke="#AFCFF4" stroke-width="3"/>
        <!-- Pointed Elf Ears -->
        <path d="M56 64C46 60 44 68 55 73Z" fill="#F6CEB0"/>
        <path d="M104 64C114 60 116 68 105 73Z" fill="#F6CEB0"/>
        <!-- Head -->
        <circle cx="80" cy="66" r="24" fill="#F6CEB0"/>
        <path d="M57 58c5-8 14-12 23-12s18 4 23 12c-6-3-14-4-23-4s-17 1-23 4z" fill="#23354D"/>
        <!-- Face -->
        <circle cx="71" cy="66" r="3.2" fill="#1E2B22"/>
        <circle cx="89" cy="66" r="3.2" fill="#1E2B22"/>
        <circle cx="72" cy="64.8" r="1.1" fill="#FFFFFF"/>
        <circle cx="90" cy="64.8" r="1.1" fill="#FFFFFF"/>
        <circle cx="65" cy="73" r="4" fill="#F4978E" opacity="0.7"/>
        <circle cx="95" cy="73" r="4" fill="#F4978E" opacity="0.7"/>
        <path d="M73 75c3.5 4.5 10.5 4.5 14 0" stroke="#8C3B2B" stroke-width="2.4" stroke-linecap="round" fill="none"/>
        <!-- Blue Winter Elf Cap -->
        <path d="M53 51C55 27 69 13 80 13s25 14 27 38H53z" fill="#1E5FA8"/>
        <circle cx="80" cy="13" r="6.5" fill="#FFFFFF"/>
        <rect x="51" y="47" width="58" height="10" rx="5" fill="#FFFFFF"/>
        <circle cx="80" cy="33" r="3.5" fill="#AFCFF4"/>
      </svg>`;
  }
}

export function renderTeamStampIconSvg(teamId, isEarned = false) {
  const fillMode = isEarned ? 'currentColor' : 'none';
  switch (teamId) {
    case 'red':
      // Lucide Flower2 / Holly blossom icon
      return `<svg class="team-stamp-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M12 16.5A4.5 4.5 0 1 1 7.5 12 4.5 4.5 0 1 1 12 7.5a4.5 4.5 0 1 1 4.5 4.5 4.5 4.5 0 1 1-4.5 4.5Z" fill="${isEarned ? 'rgba(255,255,255,0.22)' : 'none'}"/>
        <circle cx="12" cy="12" r="2.8" fill="${fillMode}"/>
      </svg>`;
    case 'green':
      // Lucide TreePine icon
      return `<svg class="team-stamp-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="m17 14 3 3.3a1 1 0 0 1-.7 1.7H4.7a1 1 0 0 1-.7-1.7L7 14h-.3a1 1 0 0 1-.7-1.7L9 9h-.2A1 1 0 0 1 8 7.3L12 3l4 4.3a1 1 0 0 1-.8 1.7H15l3 3.3a1 1 0 0 1-.7 1.7H17Z" fill="${isEarned ? 'rgba(255,255,255,0.22)' : 'none'}"/>
        <path d="M12 22v-3"/>
      </svg>`;
    case 'gold':
      // Lucide Star icon
      return `<svg class="team-stamp-icon" viewBox="0 0 24 24" fill="${fillMode}" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
      </svg>`;
    case 'blue':
    default:
      // Lucide Snowflake icon
      return `<svg class="team-stamp-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <line x1="2" x2="22" y1="12" y2="12"/>
        <line x1="12" x2="12" y1="2" y2="22"/>
        <path d="m20 16-4-4 4-4"/>
        <path d="m4 8 4 4-4 4"/>
        <path d="m16 4-4 4-4-4"/>
        <path d="m8 20 4-4 4 4"/>
      </svg>`;
  }
}

export function renderQrMiniIconSvg() {
  return `<svg class="qr-mini-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <rect width="5" height="5" x="3" y="3" rx="1"/>
    <rect width="5" height="5" x="16" y="3" rx="1"/>
    <rect width="5" height="5" x="3" y="16" rx="1"/>
    <path d="M21 16h-3a2 2 0 0 0-2 2v3"/>
    <path d="M21 21v.01"/>
    <path d="M12 7v3a2 2 0 0 1-2 2H7"/>
    <path d="M3 12h.01"/>
    <path d="M12 3h.01"/>
    <path d="M12 16v.01"/>
    <path d="M16 12h1"/>
    <path d="M21 12v.01"/>
    <path d="M12 21v-1"/>
  </svg>`;
}

export function renderLockMiniIconSvg() {
  return `<svg class="lock-mini-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <rect width="18" height="11" x="3" y="11" rx="2" ry="2"/>
    <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
  </svg>`;
}

export function renderHeroAtmosphereSvg() {
  return `<svg class="hero-atmosphere-svg" viewBox="0 0 1200 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <!-- World map latitude/longitude curves & quest flight trail -->
    <g fill="none" stroke="#FFFFFF" stroke-width="1.4">
      <ellipse cx="920" cy="115" rx="220" ry="135"/>
      <ellipse cx="920" cy="115" rx="135" ry="135"/>
      <ellipse cx="920" cy="115" rx="58" ry="135"/>
      <line x1="680" y1="115" x2="1160" y2="115"/>
      <path d="M720 62 Q920 88 1120 62"/>
      <path d="M720 168 Q920 142 1120 168"/>
      <path d="M60 175 C250 70, 470 195, 700 92 S 980 45, 1150 130" stroke-dasharray="6 7" stroke-width="1.8"/>
    </g>
    <!-- Subtle Compass Rose -->
    <g transform="translate(920, 115)" fill="none" stroke="#FFFFFF" stroke-width="1.5">
      <circle r="34"/>
      <circle r="6" fill="#FFFFFF"/>
      <polygon points="0,-46 7,-10 0,-16 -7,-10" fill="#FFFFFF"/>
      <polygon points="0,46 7,10 0,16 -7,10"/>
      <polygon points="46,0 10,7 16,0 10,-7"/>
      <polygon points="-46,0 -10,7 -16,0 -10,-7"/>
    </g>
    <!-- Delicate drifting snowflakes & winter stars -->
    <g stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round">
      <g transform="translate(135, 48)">
        <line x1="-8" y1="0" x2="8" y2="0"/><line x1="0" y1="-8" x2="0" y2="8"/>
        <line x1="-5.5" y1="-5.5" x2="5.5" y2="5.5"/><line x1="5.5" y1="-5.5" x2="-5.5" y2="5.5"/>
      </g>
      <g transform="translate(510, 42) scale(0.85)">
        <line x1="-8" y1="0" x2="8" y2="0"/><line x1="0" y1="-8" x2="0" y2="8"/>
        <line x1="-5.5" y1="-5.5" x2="5.5" y2="5.5"/><line x1="5.5" y1="-5.5" x2="-5.5" y2="5.5"/>
      </g>
      <g transform="translate(765, 172) scale(0.95)">
        <line x1="-8" y1="0" x2="8" y2="0"/><line x1="0" y1="-8" x2="0" y2="8"/>
        <line x1="-5.5" y1="-5.5" x2="5.5" y2="5.5"/><line x1="5.5" y1="-5.5" x2="-5.5" y2="5.5"/>
      </g>
      <g transform="translate(1075, 58) scale(0.8)">
        <line x1="-8" y1="0" x2="8" y2="0"/><line x1="0" y1="-8" x2="0" y2="8"/>
        <line x1="-5.5" y1="-5.5" x2="5.5" y2="5.5"/><line x1="5.5" y1="-5.5" x2="-5.5" y2="5.5"/>
      </g>
    </g>
    <g fill="#FFFFFF">
      <circle cx="265" cy="96" r="2.4"/>
      <circle cx="390" cy="158" r="2"/>
      <circle cx="628" cy="76" r="2.5"/>
      <circle cx="835" cy="44" r="2"/>
      <circle cx="1020" cy="176" r="2.4"/>
    </g>
  </svg>`;
}

export function renderStationElfSvg(stationId, size = 64) {
  switch (stationId) {
    case 'mexico':
      return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="36" r="24" fill="#FFF4DE" stroke="#CE1126" stroke-width="3"/>
        <path d="M14 27C16 14 27 7 37 7C44 7 52 13 51 25L14 27Z" fill="#006847"/>
        <circle cx="50" cy="12" r="4.5" fill="#F2C94C"/>
        <path d="M11 26C19 21 45 21 53 26C53 30 48 32 45 31C39 29 25 29 19 31C16 32 11 30 11 26Z" fill="#CE1126"/>
        <polygon points="32,12 34,17 39,17 35,20 36,24 32,21 28,24 29,20 25,17 30,17" fill="#F2C94C"/>
        <circle cx="32" cy="39" r="13" fill="#F4C7A1"/>
        <path d="M19 37C14 35 13 39 18 41" fill="#F4C7A1"/>
        <path d="M45 37C50 35 51 39 46 41" fill="#F4C7A1"/>
        <circle cx="27" cy="38" r="2.1" fill="#213128"/>
        <circle cx="37" cy="38" r="2.1" fill="#213128"/>
        <circle cx="23.5" cy="42" r="2.3" fill="#F4978E" opacity="0.75"/>
        <circle cx="40.5" cy="42" r="2.3" fill="#F4978E" opacity="0.75"/>
        <path d="M26 44C29 48 35 48 38 44" stroke="#8C3B2B" stroke-width="2.2" stroke-linecap="round" fill="none"/>
      </svg>`;
    case 'japan':
      return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="36" r="24" fill="#EEF4FF" stroke="#1E3A8A" stroke-width="3"/>
        <path d="M14 27C16 14 27 8 36 8C42 8 52 13 51 25L14 27Z" fill="#1E3A8A"/>
        <circle cx="49" cy="12" r="4.5" fill="#FF70A6"/>
        <path d="M12 26C19 22 45 22 52 26C52 30 48 32 45 31C39 29 25 29 19 31C16 32 12 30 12 26Z" fill="#FFFFFF"/>
        <circle cx="32" cy="18" r="4" fill="#FFD166"/>
        <circle cx="32" cy="39" r="13" fill="#FFE0C8"/>
        <path d="M19 37C15 35 14 39 18 41" fill="#FFE0C8"/>
        <path d="M45 37C49 35 50 39 46 41" fill="#FFE0C8"/>
        <circle cx="27" cy="38" r="2.1" fill="#1E293B"/>
        <circle cx="37" cy="38" r="2.1" fill="#1E293B"/>
        <circle cx="23.5" cy="42" r="2.4" fill="#FF8FA3" opacity="0.75"/>
        <circle cx="40.5" cy="42" r="2.4" fill="#FF8FA3" opacity="0.75"/>
        <path d="M27.5 44.5C30 47 34 47 36.5 44.5" stroke="#9B3B2B" stroke-width="2" stroke-linecap="round" fill="none"/>
      </svg>`;
    case 'australia':
      return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="36" r="24" fill="#E6F8FF" stroke="#0077B6" stroke-width="3"/>
        <path d="M14 27C16 14 27 8 36 8C42 8 52 13 51 25L14 27Z" fill="#0096C7"/>
        <circle cx="49" cy="12" r="4.5" fill="#FFD166"/>
        <path d="M12 26C19 22 45 22 52 26C52 30 48 32 45 31C39 29 25 29 19 31C16 32 12 30 12 26Z" fill="#FFD166"/>
        <circle cx="32" cy="39" r="13" fill="#FAD2AE"/>
        <path d="M19 37C15 35 14 39 18 41" fill="#FAD2AE"/>
        <path d="M45 37C49 35 50 39 46 41" fill="#FAD2AE"/>
        <!-- Cool beach sunglasses -->
        <rect x="21" y="34" width="9.5" height="6" rx="2.5" fill="#1E293B"/>
        <rect x="33.5" y="34" width="9.5" height="6" rx="2.5" fill="#1E293B"/>
        <line x1="30.5" y1="36.5" x2="33.5" y2="36.5" stroke="#1E293B" stroke-width="2"/>
        <path d="M27 44.5C29.5 47.5 34.5 47.5 37 44.5" stroke="#9B3B2B" stroke-width="2.2" stroke-linecap="round" fill="none"/>
      </svg>`;
    case 'norway':
      return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="36" r="24" fill="#F2F7FB" stroke="#BA0C2F" stroke-width="3"/>
        <path d="M18 39C16 44 17 50 20 52" stroke="#E0A94F" stroke-width="4" stroke-linecap="round"/>
        <path d="M46 39C48 44 47 50 44 52" stroke="#E0A94F" stroke-width="4" stroke-linecap="round"/>
        <path d="M14 27C16 14 27 8 36 8C42 8 52 13 51 25L14 27Z" fill="#BA0C2F"/>
        <circle cx="49" cy="12" r="4.5" fill="#FFFFFF"/>
        <path d="M12 26C19 22 45 22 52 26C52 30 48 32 45 31C39 29 25 29 19 31C16 32 12 30 12 26Z" fill="#00205B"/>
        <circle cx="32" cy="17" r="3" fill="#FFFFFF"/>
        <circle cx="32" cy="39" r="13" fill="#FFE4CC"/>
        <path d="M19 37C15 35 14 39 18 41" fill="#FFE4CC"/>
        <path d="M45 37C49 35 50 39 46 41" fill="#FFE4CC"/>
        <circle cx="27" cy="38" r="2" fill="#1E293B"/>
        <circle cx="37" cy="38" r="2" fill="#1E293B"/>
        <circle cx="23.5" cy="42" r="2.4" fill="#F4978E" opacity="0.8"/>
        <circle cx="40.5" cy="42" r="2.4" fill="#F4978E" opacity="0.8"/>
        <path d="M27.5 44.5C30 47 34 47 36.5 44.5" stroke="#9B3B2B" stroke-width="2" stroke-linecap="round" fill="none"/>
      </svg>`;
    case 'ethiopia':
      return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="36" r="24" fill="#FFF8E1" stroke="#078930" stroke-width="3"/>
        <path d="M14 27C16 14 27 8 36 8C42 8 52 13 51 25L14 27Z" fill="#078930"/>
        <circle cx="49" cy="12" r="4.5" fill="#FCDD09"/>
        <path d="M12 26C19 22 45 22 52 26C52 30 48 32 45 31C39 29 25 29 19 31C16 32 12 30 12 26Z" fill="#DA121A"/>
        <circle cx="32" cy="18" r="3.5" fill="#FCDD09"/>
        <circle cx="32" cy="39" r="13" fill="#B6784B"/>
        <path d="M19 37C15 35 14 39 18 41" fill="#B6784B"/>
        <path d="M45 37C49 35 50 39 46 41" fill="#B6784B"/>
        <circle cx="27" cy="38" r="2.1" fill="#1D1D1B"/>
        <circle cx="37" cy="38" r="2.1" fill="#1D1D1B"/>
        <circle cx="23.5" cy="42" r="2.2" fill="#E07A5F" opacity="0.7"/>
        <circle cx="40.5" cy="42" r="2.2" fill="#E07A5F" opacity="0.7"/>
        <path d="M27 44.5C29.5 47.5 34.5 47.5 37 44.5" stroke="#5A2A1A" stroke-width="2.1" stroke-linecap="round" fill="none"/>
      </svg>`;
    case 'demo':
    default:
      return renderElfSvg('#163D2B', size);
  }
}

export function renderStationSceneSvg(stationId, isPlaying = false) {
  const animClass = isPlaying ? 'scene-playing' : '';
  switch (stationId) {
    case 'demo':
      return `<svg class="scene-svg ${animClass}" viewBox="0 0 420 210" aria-hidden="true">
        <defs>
          <linearGradient id="skyDemo" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#142C47"/>
            <stop offset="100%" stop-color="#274E6B"/>
          </linearGradient>
        </defs>
        <rect width="420" height="210" rx="18" fill="url(#skyDemo)"/>
        <circle cx="62" cy="42" r="3" fill="#FFF3B0" class="twinkle-1"/>
        <circle cx="140" cy="28" r="2.5" fill="#FFF3B0" class="twinkle-2"/>
        <circle cx="330" cy="36" r="3" fill="#FFF3B0" class="twinkle-1"/>
        <circle cx="378" cy="60" r="2.5" fill="#FFF3B0" class="twinkle-2"/>
        <rect x="0" y="168" width="420" height="42" fill="#F3EDE0"/>
        <!-- City lights & tree -->
        <rect x="34" y="100" width="40" height="68" rx="4" fill="#1F3E5A"/>
        <rect x="44" y="112" width="8" height="10" fill="#F2C94C" class="twinkle-1"/>
        <rect x="58" y="112" width="8" height="10" fill="#F2C94C"/>
        <rect x="44" y="132" width="8" height="10" fill="#F2C94C"/>
        <polygon points="150,48 110,115 190,115" fill="#1E6B45"/>
        <polygon points="150,78 100,145 200,145" fill="#185738"/>
        <rect x="142" y="145" width="16" height="23" fill="#7C4D2B"/>
        <polygon points="150,28 155,40 168,40 158,47 162,59 150,51 138,59 142,47 132,40 145,40" fill="#F2C94C" class="float-bob"/>
        <circle cx="138" cy="95" r="4" fill="#D63B4F" class="twinkle-1"/>
        <circle cx="164" cy="108" r="4" fill="#F2C94C" class="twinkle-2"/>
        <circle cx="132" cy="130" r="4" fill="#FFF3B0" class="twinkle-1"/>
        <circle cx="170" cy="134" r="4" fill="#D63B4F" class="twinkle-2"/>
        <!-- Christmas Cake & Card -->
        <rect x="255" y="122" width="94" height="46" rx="10" fill="#FFFDF8" stroke="#E7C8A0" stroke-width="2"/>
        <path d="M255 134 Q270 144 285 134 T315 134 T349 134 L349 124 Q302 114 255 124 Z" fill="#F7DCE2"/>
        <circle cx="282" cy="117" r="7" fill="#D63B4F"/>
        <circle cx="302" cy="114" r="7.5" fill="#D63B4F"/>
        <circle cx="322" cy="117" r="7" fill="#D63B4F"/>
        <rect x="299" y="96" width="6" height="16" rx="2" fill="#F2C94C"/>
        <ellipse cx="302" cy="91" rx="4" ry="6" fill="#FF9F1C" class="twinkle-1"/>
        <rect x="242" y="166" width="120" height="8" rx="4" fill="#D4A024"/>
      </svg>`;

    case 'mexico':
      return `<svg class="scene-svg ${animClass}" viewBox="0 0 420 210" aria-hidden="true">
        <defs>
          <linearGradient id="skyMexico" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#221942"/>
            <stop offset="100%" stop-color="#4B2B5C"/>
          </linearGradient>
        </defs>
        <rect width="420" height="210" rx="18" fill="url(#skyMexico)"/>
        <rect x="0" y="166" width="420" height="44" fill="#E8D5B7"/>
        <!-- Hanging Star Piñata -->
        <line x1="295" y1="0" x2="295" y2="48" stroke="#F2C94C" stroke-width="2.5"/>
        <g class="float-bob">
          <polygon points="295,42 308,74 342,74 315,94 326,126 295,107 264,126 275,94 248,74 282,74" fill="#F2C94C" stroke="#D63B4F" stroke-width="3"/>
          <circle cx="295" cy="84" r="14" fill="#1E6B45"/>
          <circle cx="295" cy="84" r="6" fill="#FFFFFF"/>
        </g>
        <!-- Falling sweets -->
        <rect x="268" y="138" width="12" height="7" rx="3" fill="#D63B4F" class="twinkle-1"/>
        <rect x="308" y="144" width="12" height="7" rx="3" fill="#2EC4B6" class="twinkle-2"/>
        <!-- Candlelight Parade -->
        <g>
          <circle cx="90" cy="116" r="13" fill="#FAD7B8"/>
          <rect x="78" y="130" width="24" height="36" rx="8" fill="#D63B4F"/>
          <circle cx="145" cy="118" r="12" fill="#F4C7A1"/>
          <rect x="134" y="131" width="22" height="35" rx="8" fill="#1E6B45"/>
          <circle cx="198" cy="120" r="12" fill="#FAD7B8"/>
          <rect x="187" y="133" width="22" height="33" rx="8" fill="#1E5FA8"/>
          <!-- Glowing Candles -->
          <rect x="108" y="128" width="6" height="18" rx="2" fill="#FFFDF8"/>
          <circle cx="111" cy="123" r="6" fill="#FFD166" opacity="0.45" class="twinkle-1"/>
          <ellipse cx="111" cy="123" rx="3" ry="5" fill="#FF9F1C"/>
          <rect x="162" y="130" width="6" height="17" rx="2" fill="#FFFDF8"/>
          <circle cx="165" cy="125" r="6" fill="#FFD166" opacity="0.45" class="twinkle-2"/>
          <ellipse cx="165" cy="125" rx="3" ry="5" fill="#FF9F1C"/>
        </g>
      </svg>`;

    case 'japan':
      return `<svg class="scene-svg ${animClass}" viewBox="0 0 420 210" aria-hidden="true">
        <defs>
          <linearGradient id="skyJapan" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#101E3D"/>
            <stop offset="100%" stop-color="#223B70"/>
          </linearGradient>
        </defs>
        <rect width="420" height="210" rx="18" fill="url(#skyJapan)"/>
        <rect x="0" y="168" width="420" height="42" fill="#EEF4FB"/>
        <!-- Illuminated trees -->
        <path d="M55 168 L55 125 M55 142 L35 122 M55 138 L75 118" stroke="#7A5638" stroke-width="6" stroke-linecap="round"/>
        <circle cx="55" cy="112" r="32" fill="#254C8A" opacity="0.75"/>
        <circle cx="38" cy="108" r="4" fill="#FFD166" class="twinkle-1"/>
        <circle cx="58" cy="96" r="4" fill="#FF70A6" class="twinkle-2"/>
        <circle cx="72" cy="118" r="4" fill="#70D6FF" class="twinkle-1"/>
        <circle cx="48" cy="126" r="4" fill="#FFF3B0" class="twinkle-2"/>
        <path d="M135 168 L135 130" stroke="#7A5638" stroke-width="5" stroke-linecap="round"/>
        <circle cx="135" cy="116" r="28" fill="#1F4078" opacity="0.8"/>
        <circle cx="122" cy="110" r="3.5" fill="#70D6FF" class="twinkle-2"/>
        <circle cx="144" cy="104" r="3.5" fill="#FFD166" class="twinkle-1"/>
        <circle cx="135" cy="124" r="3.5" fill="#FF70A6" class="twinkle-2"/>
        <!-- Japanese Strawberry Sponge Cake -->
        <rect x="242" y="114" width="112" height="54" rx="10" fill="#FFFDF8" stroke="#F4D3D8" stroke-width="2"/>
        <rect x="242" y="138" width="112" height="8" fill="#D63B4F" opacity="0.85"/>
        <path d="M242 124 Q256 134 270 124 T298 124 T326 124 T354 124 L354 114 L242 114 Z" fill="#FFFFFF"/>
        <!-- Strawberries -->
        <path d="M270 112 C270 98 286 98 286 112 Z" fill="#D63B4F"/>
        <path d="M292 112 C292 94 310 94 310 112 Z" fill="#D63B4F"/>
        <path d="M316 112 C316 98 332 98 332 112 Z" fill="#D63B4F"/>
        <rect x="232" y="166" width="132" height="8" rx="4" fill="#D4A024"/>
      </svg>`;

    case 'australia':
      return `<svg class="scene-svg ${animClass}" viewBox="0 0 420 210" aria-hidden="true">
        <defs>
          <linearGradient id="skyAus" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#4CC9F0"/>
            <stop offset="100%" stop-color="#A8E6FF"/>
          </linearGradient>
        </defs>
        <rect width="420" height="210" rx="18" fill="url(#skyAus)"/>
        <circle cx="355" cy="48" r="24" fill="#FFD166" class="twinkle-1"/>
        <!-- Ocean & Beach -->
        <rect x="0" y="118" width="420" height="46" fill="#0096C7"/>
        <path d="M0 154 Q35 144 70 154 T140 154 T210 154 T280 154 T350 154 T420 154 L420 210 L0 210 Z" fill="#F9DF9F"/>
        <!-- Surfing Santa -->
        <g class="float-bob">
          <ellipse cx="145" cy="144" rx="56" ry="11" fill="#F2C94C" stroke="#D63B4F" stroke-width="3"/>
          <rect x="132" y="100" width="26" height="30" rx="8" fill="#D63B4F"/>
          <circle cx="145" cy="86" r="12" fill="#FAD7B8"/>
          <path d="M133 88 Q145 103 157 88 Z" fill="#FFFFFF"/>
          <path d="M133 78 L145 62 L157 78 Z" fill="#D63B4F"/>
          <circle cx="145" cy="61" r="4" fill="#FFFFFF"/>
        </g>
        <!-- Beach Barbecue Grill -->
        <rect x="285" y="138" width="52" height="18" rx="8" fill="#2B2D42"/>
        <line x1="296" y1="156" x2="290" y2="180" stroke="#2B2D42" stroke-width="4"/>
        <line x1="326" y1="156" x2="332" y2="180" stroke="#2B2D42" stroke-width="4"/>
        <circle cx="304" cy="126" r="4" fill="#FFFFFF" opacity="0.65" class="twinkle-1"/>
        <circle cx="318" cy="118" r="5" fill="#FFFFFF" opacity="0.55" class="twinkle-2"/>
      </svg>`;

    case 'norway':
    default:
      return `<svg class="scene-svg ${animClass}" viewBox="0 0 420 210" aria-hidden="true">
        <defs>
          <linearGradient id="skyNor" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#14324A"/>
            <stop offset="100%" stop-color="#275B78"/>
          </linearGradient>
        </defs>
        <rect width="420" height="210" rx="18" fill="url(#skyNor)"/>
        <circle cx="65" cy="40" r="3" fill="#FFFFFF" class="twinkle-1"/>
        <circle cx="185" cy="28" r="3" fill="#FFFFFF" class="twinkle-2"/>
        <circle cx="290" cy="44" r="2.5" fill="#FFFFFF" class="twinkle-1"/>
        <rect x="0" y="164" width="420" height="46" fill="#F2F7FB"/>
        <!-- Snowy Pine & Cabin -->
        <polygon points="75,55 42,115 108,115" fill="#1F513A"/>
        <polygon points="75,85 35,155 115,155" fill="#163D2B"/>
        <rect x="68" y="155" width="14" height="15" fill="#7C4D2B"/>
        <!-- Rice Porridge Bowl with Lucky Almond -->
        <path d="M190 128 H292 C292 162 266 172 241 172 C216 172 190 162 190 128 Z" fill="#B8293D"/>
        <ellipse cx="241" cy="128" rx="51" ry="13" fill="#FFFDF5" stroke="#E8DEC8" stroke-width="2"/>
        <ellipse cx="241" cy="128" rx="9" ry="5" fill="#8C5A2B" class="twinkle-1"/>
        <rect x="262" y="102" width="10" height="28" rx="4" transform="rotate(24 262 102)" fill="#D4A024"/>
        <!-- Carol Notes -->
        <text x="322" y="88" font-size="28" fill="#F2C94C" class="float-bob">♪</text>
        <text x="355" y="114" font-size="24" fill="#FFF3B0" class="twinkle-2">♫</text>
      </svg>`;

    case 'ethiopia':
      return `<svg class="scene-svg ${animClass}" viewBox="0 0 420 210" aria-hidden="true">
        <defs>
          <linearGradient id="skyEth" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#193A28"/>
            <stop offset="100%" stop-color="#2D6A4F"/>
          </linearGradient>
        </defs>
        <rect width="420" height="210" rx="18" fill="url(#skyEth)"/>
        <circle cx="72" cy="38" r="3" fill="#FCDD09" class="twinkle-1"/>
        <circle cx="208" cy="26" r="3" fill="#FCDD09" class="twinkle-2"/>
        <circle cx="348" cy="44" r="3" fill="#FCDD09" class="twinkle-1"/>
        <rect x="0" y="164" width="420" height="46" fill="#E9DFC7"/>
        <!-- White celebration outfits & candle -->
        <circle cx="88" cy="112" r="13" fill="#9C6239"/>
        <path d="M72 126 Q88 122 104 126 L108 164 H68 Z" fill="#FFFFFF" stroke="#D4A024" stroke-width="2"/>
        <rect x="112" y="126" width="6" height="20" rx="2" fill="#FFFDF8"/>
        <ellipse cx="115" cy="121" rx="3.5" ry="5.5" fill="#FF9F1C" class="twinkle-1"/>
        <!-- Traditional Drum (Kebero) -->
        <g class="float-bob">
          <ellipse cx="215" cy="138" rx="44" ry="26" fill="#9E5A2A" stroke="#FCDD09" stroke-width="3"/>
          <ellipse cx="176" cy="138" rx="11" ry="24" fill="#FFF5DC" stroke="#7A431D" stroke-width="2"/>
          <ellipse cx="254" cy="138" rx="11" ry="24" fill="#FFF5DC" stroke="#7A431D" stroke-width="2"/>
          <path d="M185 117 L200 160 L215 114 L230 160 L245 117" stroke="#FCDD09" stroke-width="2.5" fill="none"/>
        </g>
        <!-- Genna Hockey Sticks & Ball -->
        <path d="M312 102 L334 156 Q338 164 348 160" stroke="#D4A024" stroke-width="6" stroke-linecap="round" fill="none"/>
        <path d="M372 102 L352 156 Q348 164 338 160" stroke="#DA121A" stroke-width="6" stroke-linecap="round" fill="none"/>
        <circle cx="343" cy="158" r="7" fill="#FFFFFF" stroke="#078930" stroke-width="2" class="twinkle-2"/>
        <text x="200" y="84" font-size="26" fill="#FCDD09" class="twinkle-1">♪ ♫</text>
      </svg>`;
  }
}

export function createIllustratedSnapshot(stationId, teamId = 'red') {
  if (typeof document === 'undefined') return '';
  const station = STATIONS[stationId] || STATIONS.demo;
  const team = TEAMS[teamId] || TEAMS.red;

  // True 4:3 postcard canvas so .photo-preview-frame (aspect-ratio: 4/3) never crops edges
  const W = 640;
  const H = 480;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const palettes = {
    demo: ['#183654', '#2E5B7D', '#F2C94C', ['🎄', '🎂', '✨']],
    mexico: ['#2A1D4B', '#5C2F6B', '#F2C94C', ['🕯️', '🪅', '🎉']],
    japan: ['#142447', '#2B4C8C', '#FF8FA3', ['🎄', '🍗', '🍰']],
    australia: ['#006BA6', '#0096C7', '#FFD166', ['☀️', '🏄', '🍖']],
    norway: ['#163D2B', '#285E45', '#FFF3B0', ['🧹', '🧙‍♀️', '❄️']],
    ethiopia: ['#0A6E2A', '#1E5B3A', '#FCDD09', ['🕯️', '🥁', '🏑']]
  };
  const [bgTop, bgBottom, accent, stickers] = palettes[stationId] || palettes.demo;

  // 1. Outer cream postcard paper + festive airmail holiday stripe frame
  ctx.fillStyle = '#FFFDF8';
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  const stripeW = 22;
  const stripeColors = [team.color, '#FFFDF8', '#1E6B45', '#FFFDF8', accent, '#FFFDF8'];
  let stripeIdx = 0;
  for (let offset = -H; offset < W + H; offset += stripeW) {
    ctx.fillStyle = stripeColors[stripeIdx % stripeColors.length];
    stripeIdx += 1;
    ctx.beginPath();
    ctx.moveTo(offset, 0);
    ctx.lineTo(offset + stripeW, 0);
    ctx.lineTo(offset + stripeW - H, H);
    ctx.lineTo(offset - H, H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Warm cream inner postcard mat
  ctx.fillStyle = '#FFFDF8';
  ctx.beginPath();
  ctx.roundRect(11, 11, W - 22, H - 22, 20);
  ctx.fill();

  // 2. Country gradient stage with generous inner padding
  const stageX = 20;
  const stageY = 20;
  const stageW = W - 40;
  const stageH = H - 40;
  const grad = ctx.createLinearGradient(0, stageY, 0, stageY + stageH);
  grad.addColorStop(0, bgTop);
  grad.addColorStop(1, bgBottom);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(stageX, stageY, stageW, stageH, 16);
  ctx.fill();

  // Subtle stitched inner postcard border
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 253, 248, 0.34)';
  ctx.lineWidth = 1.8;
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  ctx.roundRect(stageX + 10, stageY + 10, stageW - 20, stageH - 20, 12);
  ctx.stroke();
  ctx.restore();

  // Twinkling background snow/stars
  ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
  for (let i = 0; i < 16; i += 1) {
    const x = 44 + ((i * 97 + 31) % (W - 88));
    const y = 38 + ((i * 53 + 19) % 190);
    ctx.beginPath();
    ctx.arc(x, y, (i % 3) + 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  const padX = 50; // 30px inside the gradient stage so text never crowds edges

  // 3. Team badge pill (top-left)
  ctx.save();
  ctx.font = '600 20px "Lexend", "Segoe UI", sans-serif';
  const teamLabel = `${team.emoji} ${team.name}`;
  const pillW = Math.max(196, Math.ceil(ctx.measureText(teamLabel).width) + 38);
  ctx.shadowColor = 'rgba(0, 0, 0, 0.22)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = team.color;
  ctx.beginPath();
  ctx.roundRect(padX, 46, pillW, 44, 22);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.textBaseline = 'middle';
  ctx.fillText(teamLabel, padX + 18, 69);
  ctx.restore();

  // 4. Festive Perforated Postage Stamp & Postmark (top-right)
  const stampX = W - padX - 88;
  const stampY = 44;
  const stampW = 88;
  const stampH = 100;

  // Wavy postmark cancellation lines + circular postmark seal
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 253, 248, 0.42)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(stampX - 18, stampY + 52, 24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = '700 9px "Lexend", "Segoe UI", sans-serif';
  ctx.fillStyle = 'rgba(255, 253, 248, 0.68)';
  ctx.textAlign = 'center';
  ctx.fillText('NORTH POLE', stampX - 18, stampY + 49);
  ctx.fillText('DEC 25', stampX - 18, stampY + 60);
  for (let row = 0; row < 3; row += 1) {
    const wy = stampY + 38 + row * 12;
    ctx.beginPath();
    ctx.moveTo(stampX - 56, wy);
    ctx.bezierCurveTo(stampX - 42, wy - 5, stampX - 28, wy + 5, stampX - 10, wy);
    ctx.stroke();
  }
  ctx.restore();

  // Stamp paper with perforated edge dots
  ctx.save();
  ctx.translate(stampX + stampW / 2, stampY + stampH / 2);
  ctx.rotate(0.04);
  ctx.shadowColor = 'rgba(0, 0, 0, 0.26)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = '#FFFDF8';
  ctx.beginPath();
  ctx.roundRect(-stampW / 2, -stampH / 2, stampW, stampH, 6);
  ctx.fill();
  ctx.shadowColor = 'transparent';

  // Inner colored stamp frame
  ctx.fillStyle = team.color;
  ctx.beginPath();
  ctx.roundRect(-stampW / 2 + 7, -stampH / 2 + 7, stampW - 14, stampH - 14, 4);
  ctx.fill();

  // Perforation notches along stamp border
  ctx.fillStyle = bgTop;
  for (let px = -stampW / 2 + 10; px <= stampW / 2 - 10; px += 11) {
    ctx.beginPath();
    ctx.arc(px, -stampH / 2, 3, 0, Math.PI * 2);
    ctx.arc(px, stampH / 2, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let py = -stampH / 2 + 10; py <= stampH / 2 - 10; py += 11) {
    ctx.beginPath();
    ctx.arc(-stampW / 2, py, 3, 0, Math.PI * 2);
    ctx.arc(stampW / 2, py, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.globalAlpha = 1;
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '34px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
  ctx.fillText('🎄', 0, -6);
  ctx.font = '700 10px "Lexend", "Segoe UI", sans-serif';
  ctx.fillStyle = '#FFF4D2';
  ctx.fillText('ELF POST ★ 25', 0, 30);
  ctx.restore();

  // 5. Country Title & Subtitle (padded cleanly at padX = 50)
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = accent;
  ctx.font = '700 40px "Quicksand", "Segoe UI", sans-serif';
  ctx.fillText(station.country.toUpperCase(), padX, 146);

  ctx.fillStyle = '#FFFDF8';
  ctx.font = '500 22px "Lexend", "Segoe UI", sans-serif';
  ctx.fillText(station.title, padX, 180);
  ctx.restore();

  // 6. Middle Sticker Showcase Stage
  const bannerX = padX - 4;
  const bannerY = 206;
  const bannerW = W - (padX - 4) * 2;
  const bannerH = 186;
  ctx.save();
  ctx.fillStyle = 'rgba(255, 253, 248, 0.17)';
  ctx.strokeStyle = 'rgba(255, 253, 248, 0.38)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(bannerX, bannerY, bannerW, bannerH, 22);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Draw the 3 vibrant, full-opacity die-cut stickers with white borders & drop shadows
  const stickerCentersX = [122, 238, 354];
  const stickerAngles = [-0.1, 0.07, -0.07];
  const stickerCenterY = bannerY + bannerH / 2;

  stickers.forEach((icon, idx) => {
    const cx = stickerCentersX[idx];
    const cy = stickerCenterY + (idx === 1 ? -5 : 4);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(stickerAngles[idx]);
    ctx.globalAlpha = 1;

    // White die-cut sticker medallion with drop shadow
    ctx.shadowColor = 'rgba(8, 22, 36, 0.34)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(-47, -47, 94, 94, 28);
    ctx.fill();

    // Subtle inner sticker trim ring
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-41, -41, 82, 82, 23);
    ctx.stroke();

    // Full-opacity vibrant icon with white die-cut contour halo
    ctx.font = '50px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#FFFFFF';
    ctx.strokeText(icon, 0, 3);
    ctx.fillStyle = '#111111';
    ctx.globalAlpha = 1;
    ctx.fillText(icon, 0, 3);
    ctx.restore();
  });

  // Cute Elf team seal on the right side of the banner
  const elfCx = 498;
  const elfCy = stickerCenterY;
  ctx.save();
  ctx.globalAlpha = 1;
  ctx.shadowColor = 'rgba(8, 22, 36, 0.32)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = '#FFFDF8';
  ctx.beginPath();
  ctx.arc(elfCx, elfCy, 54, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = team.color;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.font = '50px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#111111';
  ctx.fillText('🧝', elfCx, elfCy + 3);
  ctx.restore();

  // 7. Footer Caption (cleanly inset at padX = 50)
  ctx.save();
  ctx.globalAlpha = 1;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.font = '500 17px "Lexend", "Segoe UI", sans-serif';
  ctx.fillText('Hidden Elves Quest • Classroom Snap', padX, 430);

  if (station.elfName) {
    ctx.textAlign = 'right';
    ctx.fillStyle = accent;
    ctx.font = '600 16px "Lexend", "Segoe UI", sans-serif';
    ctx.fillText(`★ ${station.elfBadge || station.elfName}`, W - padX, 430);
  }
  ctx.restore();

  return canvas.toDataURL('image/jpeg', 0.86);
}
