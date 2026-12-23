// Decodificadores locais de IPS, BPS e UPS para uso no build-roms.mjs.
// XDelta é tratado pelo binário tools/xdelta3.

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
    table[i] = c >>> 0;
  }
  return table;
})();

export function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = (c >>> 8) ^ CRC_TABLE[(c ^ bytes[i]) & 0xff];
  return (c ^ 0xffffffff) >>> 0;
}

function readU32(bytes, offset) {
  if (offset < 0 || offset + 4 > bytes.length) throw new Error('Checksum ausente no patch.');
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(offset, true);
}

function readVarInt(bytes, state, limit) {
  let value = 0;
  let shift = 1;
  for (let i = 0; i < 8; i++) {
    if (state.pos >= limit) throw new Error('Patch truncado.');
    const b = bytes[state.pos++];
    value += (b & 0x7f) * shift;
    if (value > Number.MAX_SAFE_INTEGER) throw new Error('Número inválido no patch.');
    if (b & 0x80) return value;
    shift *= 128;
    value += shift;
  }
  throw new Error('Número inválido no patch.');
}

function signedValue(n) {
  return n % 2 ? -Math.floor(n / 2) : Math.floor(n / 2);
}

export function applyIps(source, patch) {
  if (patch.length < 8 || String.fromCharCode(...patch.subarray(0, 5)) !== 'PATCH') {
    throw new Error('Patch IPS inválido.');
  }
  let pos = 5;
  let size = source.length;
  const records = [];
  const byte = () => {
    if (pos >= patch.length) throw new Error('Patch IPS truncado.');
    return patch[pos++];
  };
  const readN = (count) => {
    let value = 0;
    for (let i = 0; i < count; i++) value = value * 256 + byte();
    return value;
  };
  for (;;) {
    if (pos + 3 > patch.length) throw new Error('Patch IPS truncado.');
    const offset = readN(3);
    if (offset === 0x454f46) break;
    const length = readN(2);
    if (length === 0) {
      const rleLength = readN(2);
      if (rleLength === 0) throw new Error('RLE inválido no IPS.');
      const value = byte();
      size = Math.max(size, offset + rleLength);
      records.push({ offset, length: rleLength, value });
    } else {
      if (pos + length > patch.length) throw new Error('Patch IPS truncado.');
      const data = patch.slice(pos, pos + length);
      pos += length;
      size = Math.max(size, offset + length);
      records.push({ offset, length, data });
    }
  }
  if (patch.length - pos === 3) {
    const truncated = readN(3);
    if (truncated < size) size = truncated;
  }
  const out = new Uint8Array(size);
  out.set(source.subarray(0, Math.min(source.length, size)));
  for (const rec of records) {
    if (rec.offset >= size) continue;
    const length = Math.min(rec.length, size - rec.offset);
    if (rec.data) out.set(rec.data.subarray(0, length), rec.offset);
    else out.fill(rec.value, rec.offset, rec.offset + length);
  }
  return out;
}

export function applyBps(source, patch) {
  if (patch.length < 16 || String.fromCharCode(...patch.subarray(0, 4)) !== 'BPS1') {
    throw new Error('Patch BPS inválido.');
  }
  const footerStart = patch.length - 12;
  if (crc32(patch.subarray(0, patch.length - 4)) !== readU32(patch, patch.length - 4)) {
    throw new Error('CRC do patch BPS não confere.');
  }
  if (crc32(source) !== readU32(patch, footerStart)) {
    throw new Error('CRC da ROM base não confere com o patch BPS.');
  }
  const state = { pos: 4 };
  const sourceSize = readVarInt(patch, state, footerStart);
  const targetSize = readVarInt(patch, state, footerStart);
  if (sourceSize !== source.length) throw new Error('Tamanho da ROM base incompatível com o patch BPS.');
  const metaSize = readVarInt(patch, state, footerStart);
  state.pos += metaSize;
  const out = new Uint8Array(targetSize);
  let outPos = 0;
  let sourceRel = 0;
  let targetRel = 0;
  while (outPos < targetSize) {
    const action = readVarInt(patch, state, footerStart);
    const mode = action % 4;
    const length = Math.floor(action / 4) + 1;
    if (outPos + length > targetSize) throw new Error('Comando BPS excede a saída.');
    if (mode === 0) {
      if (outPos + length > source.length) throw new Error('Leitura inválida no BPS.');
      out.set(source.subarray(outPos, outPos + length), outPos);
      outPos += length;
    } else if (mode === 1) {
      if (state.pos + length > footerStart) throw new Error('Patch BPS truncado.');
      out.set(patch.subarray(state.pos, state.pos + length), outPos);
      state.pos += length;
      outPos += length;
    } else if (mode === 2) {
      sourceRel += signedValue(readVarInt(patch, state, footerStart));
      if (sourceRel < 0 || sourceRel + length > source.length) throw new Error('Cópia inválida no BPS.');
      out.set(source.subarray(sourceRel, sourceRel + length), outPos);
      sourceRel += length;
      outPos += length;
    } else {
      targetRel += signedValue(readVarInt(patch, state, footerStart));
      if (targetRel < 0 || targetRel >= outPos) throw new Error('Cópia de saída inválida no BPS.');
      for (let i = 0; i < length; i++) {
        if (targetRel >= outPos) throw new Error('Cópia de saída inválida no BPS.');
        out[outPos++] = out[targetRel++];
      }
    }
  }
  if (state.pos !== footerStart) throw new Error('Dados extras no BPS.');
  if (crc32(out) !== readU32(patch, footerStart + 4)) throw new Error('CRC da ROM gerada não confere (BPS).');
  return out;
}

export function applyUps(source, patch) {
  if (patch.length < 16 || String.fromCharCode(...patch.subarray(0, 4)) !== 'UPS1') {
    throw new Error('Patch UPS inválido.');
  }
  const footerStart = patch.length - 12;
  if (crc32(patch.subarray(0, patch.length - 4)) !== readU32(patch, patch.length - 4)) {
    throw new Error('CRC do patch UPS não confere.');
  }
  if (crc32(source) !== readU32(patch, footerStart)) {
    throw new Error('CRC da ROM base não confere com o patch UPS.');
  }
  const state = { pos: 4 };
  const sourceSize = readVarInt(patch, state, footerStart);
  const targetSize = readVarInt(patch, state, footerStart);
  if (sourceSize !== source.length) throw new Error('Tamanho da ROM base incompatível com o patch UPS.');
  const out = new Uint8Array(targetSize);
  out.set(source.subarray(0, Math.min(source.length, targetSize)));
  let offset = 0;
  const maxSize = Math.max(sourceSize, targetSize);
  while (state.pos < footerStart) {
    offset += readVarInt(patch, state, footerStart);
    if (offset > maxSize) throw new Error('Offset inválido no UPS.');
    while (state.pos < footerStart) {
      const xorByte = patch[state.pos++];
      if (xorByte === 0) break;
      if (offset < targetSize) out[offset] = (offset < sourceSize ? source[offset] : 0) ^ xorByte;
      offset++;
    }
    offset++;
    if (offset > maxSize + 1) throw new Error('Offset inválido no UPS.');
  }
  if (crc32(out) !== readU32(patch, footerStart + 4)) throw new Error('CRC da ROM gerada não confere (UPS).');
  return out;
}

// Usado apenas em testes rápidos do módulo.
export function _selfTest() {
  // ESPAÇO
  const a = (...xs) => Uint8Array.from(xs);
  const out = a(1, 9, 3);
  const src = a(1, 2, 3);
  const ips = a(80, 65, 84, 67, 72, 0, 0, 1, 0, 1, 9, 69, 79, 70);
  if (Buffer.compare(Buffer.from(applyIps(src, ips)), Buffer.from(out)) !== 0) throw new Error('IPS self-test failed');
  const le = (n) => [n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255];
  const finish = (body) => {
    const head = a(...body, ...le(crc32(src)), ...le(crc32(out)));
    return a(...head, ...le(crc32(head)));
  };
  const bps = finish([66, 80, 83, 49, 131, 131, 128, 128, 129, 9, 128]);
  if (Buffer.compare(Buffer.from(applyBps(src, bps)), Buffer.from(out)) !== 0) throw new Error('BPS self-test failed');
  const ups = finish([85, 80, 83, 49, 131, 131, 129, 11, 0]);
  if (Buffer.compare(Buffer.from(applyUps(src, ups)), Buffer.from(out)) !== 0) throw new Error('UPS self-test failed');
  return true;
}
