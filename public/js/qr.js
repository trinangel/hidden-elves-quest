// Pure ES module ISO/IEC 18004 QR Code encoder (Byte mode, Error Correction Level M, Versions 1-10)

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);

(() => {
  let x = 1;
  for (let i = 0; i < 255; i += 1) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i += 1) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function getRsGeneratorPoly(ecCount) {
  let poly = [1];
  for (let i = 0; i < ecCount; i += 1) {
    const next = new Array(poly.length + 1).fill(0);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j += 1) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function computeRsEcc(dataBytes, ecCount) {
  const gen = getRsGeneratorPoly(ecCount);
  const res = new Uint8Array(dataBytes.length + ecCount);
  res.set(dataBytes);
  for (let i = 0; i < dataBytes.length; i += 1) {
    const coef = res[i];
    if (coef !== 0) {
      for (let j = 1; j < gen.length; j += 1) {
        res[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return Array.from(res.slice(dataBytes.length));
}

// Level M block specifications for Versions 1..10: [count, dataCodewords, ecCodewords]
const LEVEL_M_SPECS = {
  1: { totalData: 16, blocks: [[1, 16, 10]], align: [] },
  2: { totalData: 28, blocks: [[1, 28, 16]], align: [6, 18] },
  3: { totalData: 44, blocks: [[1, 44, 26]], align: [6, 22] },
  4: { totalData: 64, blocks: [[2, 32, 18]], align: [6, 26] },
  5: { totalData: 86, blocks: [[2, 43, 24]], align: [6, 30] },
  6: { totalData: 108, blocks: [[4, 27, 16]], align: [6, 34] },
  7: { totalData: 124, blocks: [[4, 31, 18]], align: [6, 22, 38] },
  8: { totalData: 154, blocks: [[2, 38, 22], [2, 39, 22]], align: [6, 24, 42] },
  9: { totalData: 182, blocks: [[3, 36, 22], [2, 37, 22]], align: [6, 26, 46] },
  10: { totalData: 216, blocks: [[4, 43, 26], [1, 44, 26]], align: [6, 28, 50] }
};

function chooseVersion(byteLen) {
  for (let v = 1; v <= 10; v += 1) {
    const countBits = v <= 9 ? 8 : 16;
    const neededBits = 4 + countBits + byteLen * 8;
    const capacityBits = LEVEL_M_SPECS[v].totalData * 8;
    if (neededBits <= capacityBits) return v;
  }
  throw new Error('URL is too long for QR code encoder (max 213 bytes).');
}

function encodeDataCodewords(bytes, version) {
  const spec = LEVEL_M_SPECS[version];
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i -= 1) {
      bits.push((val >> i) & 1);
    }
  };

  // Byte mode (0100) + character count
  pushBits(0b0100, 4);
  pushBits(bytes.length, version <= 9 ? 8 : 16);
  for (const b of bytes) {
    pushBits(b, 8);
  }

  const maxBits = spec.totalData * 8;
  const termLen = Math.min(4, maxBits - bits.length);
  pushBits(0, termLen);

  while (bits.length % 8 !== 0) bits.push(0);

  const codewords = [];
  for (let i = 0; i < bits.length; i += 8) {
    let cw = 0;
    for (let j = 0; j < 8; j += 1) {
      cw = (cw << 1) | bits[i + j];
    }
    codewords.push(cw);
  }

  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  while (codewords.length < spec.totalData) {
    codewords.push(padBytes[padIdx % 2]);
    padIdx += 1;
  }

  // Split into blocks, compute ECC, and interleave
  const dataBlocks = [];
  const ecBlocks = [];
  let offset = 0;
  for (const [count, dataLen, ecLen] of spec.blocks) {
    for (let b = 0; b < count; b += 1) {
      const slice = codewords.slice(offset, offset + dataLen);
      offset += dataLen;
      dataBlocks.push(slice);
      ecBlocks.push(computeRsEcc(slice, ecLen));
    }
  }

  const interleaved = [];
  const maxDataLen = Math.max(...dataBlocks.map((b) => b.length));
  for (let i = 0; i < maxDataLen; i += 1) {
    for (const block of dataBlocks) {
      if (i < block.length) interleaved.push(block[i]);
    }
  }
  const maxEcLen = Math.max(...ecBlocks.map((b) => b.length));
  for (let i = 0; i < maxEcLen; i += 1) {
    for (const block of ecBlocks) {
      if (i < block.length) interleaved.push(block[i]);
    }
  }
  return interleaved;
}

function getBchFormatBits(mask) {
  // Level M = 00
  const data = (0b00 << 3) | mask;
  let rem = data << 10;
  const poly = 0x537;
  for (let shift = 4; shift >= 0; shift -= 1) {
    if (rem & (1 << (shift + 10))) {
      rem ^= poly << shift;
    }
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function getBchVersionBits(version) {
  let rem = version << 12;
  const poly = 0x1f25;
  for (let shift = 5; shift >= 0; shift -= 1) {
    if (rem & (1 << (shift + 12))) {
      rem ^= poly << shift;
    }
  }
  return (version << 12) | rem;
}

function createMatrix(size) {
  return Array.from({ length: size }, () => new Int8Array(size).fill(-1));
}

function placeFinder(matrix, isFunc, top, left) {
  const size = matrix.length;
  for (let dr = -1; dr <= 7; dr += 1) {
    for (let dc = -1; dc <= 7; dc += 1) {
      const r = top + dr;
      const c = left + dc;
      if (r < 0 || r >= size || c < 0 || c >= size) continue;
      const isBorder = dr === -1 || dr === 7 || dc === -1 || dc === 7;
      const isOuter = dr === 0 || dr === 6 || dc === 0 || dc === 6;
      const isCenter = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
      matrix[r][c] = !isBorder && (isOuter || isCenter) ? 1 : 0;
      isFunc[r][c] = 1;
    }
  }
}

function placeAlignment(matrix, isFunc, centerR, centerC) {
  for (let dr = -2; dr <= 2; dr += 1) {
    for (let dc = -2; dc <= 2; dc += 1) {
      const r = centerR + dr;
      const c = centerC + dc;
      const isDark = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
      matrix[r][c] = isDark ? 1 : 0;
      isFunc[r][c] = 1;
    }
  }
}

function buildBaseMatrix(version) {
  const size = 21 + (version - 1) * 4;
  const matrix = createMatrix(size);
  const isFunc = createMatrix(size).map((row) => row.fill(0));

  placeFinder(matrix, isFunc, 0, 0);
  placeFinder(matrix, isFunc, 0, size - 7);
  placeFinder(matrix, isFunc, size - 7, 0);

  // Alignment patterns
  const centers = LEVEL_M_SPECS[version].align;
  for (const r of centers) {
    for (const c of centers) {
      if ((r === 6 && c === 6) || (r === 6 && c === size - 7) || (r === size - 7 && c === 6)) {
        continue;
      }
      placeAlignment(matrix, isFunc, r, c);
    }
  }

  // Timing patterns
  for (let i = 8; i < size - 8; i += 1) {
    const bit = i % 2 === 0 ? 1 : 0;
    if (!isFunc[6][i]) {
      matrix[6][i] = bit;
      isFunc[6][i] = 1;
    }
    if (!isFunc[i][6]) {
      matrix[i][6] = bit;
      isFunc[i][6] = 1;
    }
  }

  // Dark module
  matrix[4 * version + 9][8] = 1;
  isFunc[4 * version + 9][8] = 1;

  // Reserve format info cells
  for (let i = 0; i < 9; i += 1) {
    if (i !== 6) {
      isFunc[8][i] = 1;
      isFunc[i][8] = 1;
    }
  }
  for (let i = 0; i < 8; i += 1) {
    isFunc[8][size - 1 - i] = 1;
    if (i < 7) isFunc[size - 1 - i][8] = 1;
  }

  // Version info for >= 7
  if (version >= 7) {
    const vBits = getBchVersionBits(version);
    for (let i = 0; i < 18; i += 1) {
      const bit = (vBits >> i) & 1;
      const a = Math.floor(i / 3);
      const b = size - 11 + (i % 3);
      matrix[a][b] = bit;
      isFunc[a][b] = 1;
      matrix[b][a] = bit;
      isFunc[b][a] = 1;
    }
  }

  return { size, matrix, isFunc };
}

function placeDataBits(matrix, isFunc, codewords) {
  const size = matrix.length;
  const bitStream = [];
  for (const cw of codewords) {
    for (let i = 7; i >= 0; i -= 1) {
      bitStream.push((cw >> i) & 1);
    }
  }

  let bitIdx = 0;
  let upward = true;
  for (let rightCol = size - 1; rightCol >= 1; rightCol -= 2) {
    if (rightCol === 6) rightCol -= 1;
    for (let step = 0; step < size; step += 1) {
      const r = upward ? size - 1 - step : step;
      for (let dc = 0; dc < 2; dc += 1) {
        const c = rightCol - dc;
        if (isFunc[r][c]) continue;
        matrix[r][c] = bitIdx < bitStream.length ? bitStream[bitIdx] : 0;
        bitIdx += 1;
      }
    }
    upward = !upward;
  }
}

function maskMatches(mask, r, c) {
  switch (mask) {
    case 0: return (r + c) % 2 === 0;
    case 1: return r % 2 === 0;
    case 2: return c % 3 === 0;
    case 3: return (r + c) % 3 === 0;
    case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    default: return false;
  }
}

function applyFormatBits(matrix, mask) {
  const size = matrix.length;
  const format = getBchFormatBits(mask);

  for (let i = 0; i <= 5; i += 1) matrix[8][i] = (format >> (14 - i)) & 1;
  matrix[8][7] = (format >> 8) & 1;
  matrix[8][8] = (format >> 7) & 1;
  matrix[7][8] = (format >> 6) & 1;
  for (let i = 0; i <= 5; i += 1) matrix[5 - i][8] = (format >> (5 - i)) & 1;

  for (let i = 0; i <= 6; i += 1) matrix[size - 1 - i][8] = (format >> (14 - i)) & 1;
  for (let i = 0; i <= 7; i += 1) matrix[8][size - 8 + i] = (format >> (7 - i)) & 1;
}

function computePenalty(matrix) {
  const size = matrix.length;
  let penalty = 0;

  // Rule 1 & 3 across rows and columns
  const scanLine = (getter) => {
    let runColor = -1;
    let runLen = 0;
    for (let i = 0; i < size; i += 1) {
      const val = getter(i);
      if (val === runColor) {
        runLen += 1;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runColor = val;
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);

    for (let i = 0; i <= size - 11; i += 1) {
      const pat1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
      const pat2 = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
      let m1 = true;
      let m2 = true;
      for (let k = 0; k < 11; k += 1) {
        const v = getter(i + k);
        if (v !== pat1[k]) m1 = false;
        if (v !== pat2[k]) m2 = false;
      }
      if (m1) penalty += 40;
      if (m2) penalty += 40;
    }
  };

  for (let r = 0; r < size; r += 1) scanLine((c) => matrix[r][c]);
  for (let c = 0; c < size; c += 1) scanLine((r) => matrix[r][c]);

  // Rule 2: 2x2 blocks
  for (let r = 0; r < size - 1; r += 1) {
    for (let c = 0; c < size - 1; c += 1) {
      const v = matrix[r][c];
      if (v === matrix[r][c + 1] && v === matrix[r + 1][c] && v === matrix[r + 1][c + 1]) {
        penalty += 3;
      }
    }
  }

  // Rule 4: dark ratio
  let darkCount = 0;
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (matrix[r][c] === 1) darkCount += 1;
    }
  }
  const pct = (darkCount * 100) / (size * size);
  const k = Math.floor(Math.abs(pct - 50) / 5);
  penalty += k * 10;
  return penalty;
}

export function encodeQrMatrix(text) {
  const bytes = new TextEncoder().encode(String(text));
  const version = chooseVersion(bytes.length);
  const codewords = encodeDataCodewords(bytes, version);
  const { size, matrix: base, isFunc } = buildBaseMatrix(version);
  placeDataBits(base, isFunc, codewords);

  let bestMask = 0;
  let bestScore = Infinity;
  let bestMatrix = null;

  for (let mask = 0; mask < 8; mask += 1) {
    const candidate = base.map((row, r) =>
      row.map((val, c) => (isFunc[r][c] ? val : maskMatches(mask, r, c) ? val ^ 1 : val))
    );
    applyFormatBits(candidate, mask);
    const score = computePenalty(candidate);
    if (score < bestScore) {
      bestScore = score;
      bestMask = mask;
      bestMatrix = candidate;
    }
  }

  return {
    version,
    size,
    mask: bestMask,
    matrix: bestMatrix.map((row) => Array.from(row, (v) => v === 1))
  };
}

export function renderQrSvg(
  text,
  {
    size = 180,
    quietZone = 4,
    darkColor = '#102D20',
    lightColor = '#FFFFFF',
    label = 'QR Code'
  } = {}
) {
  const { size: moduleCount, matrix } = encodeQrMatrix(text);
  const viewBoxSize = moduleCount + quietZone * 2;
  let pathData = '';
  for (let r = 0; r < moduleCount; r += 1) {
    for (let c = 0; c < moduleCount; c += 1) {
      if (matrix[r][c]) {
        pathData += `M${c + quietZone},${r + quietZone}h1v1h-1z`;
      }
    }
  }

  return `<svg class="qr-svg" width="${size}" height="${size}" viewBox="0 0 ${viewBoxSize} ${viewBoxSize}" role="img" aria-label="${String(label).replaceAll('"', '&quot;')}" shape-rendering="crispEdges">
    <rect width="${viewBoxSize}" height="${viewBoxSize}" fill="${lightColor}"/>
    <path d="${pathData}" fill="${darkColor}"/>
  </svg>`;
}
