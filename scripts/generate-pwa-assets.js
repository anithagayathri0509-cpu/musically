const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

// Ensure directories exist
const publicDir = path.join(__dirname, '..', 'public');
const iconsDir = path.join(publicDir, 'icons');
if (!fs.existsSync(iconsDir)) {
  fs.mkdirSync(iconsDir, { recursive: true });
}

// 1. Generate 1-second silent WAV file
function createSilentWav() {
  const sampleRate = 8000;
  const numChannels = 1;
  const bytesPerSample = 1;
  const numSamples = sampleRate; // 1 second
  const subChunk2Size = numSamples * numChannels * bytesPerSample;
  const chunkSize = 36 + subChunk2Size;

  const buffer = Buffer.alloc(44 + subChunk2Size);
  // ChunkID
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(chunkSize, 4);
  buffer.write('WAVE', 8);
  // Subchunk1
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16); // Subchunk1Size (16 for PCM)
  buffer.writeUInt16LE(1, 20); // AudioFormat (1 for PCM)
  buffer.writeUInt16LE(numChannels, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * numChannels * bytesPerSample, 28); // ByteRate
  buffer.writeUInt16LE(numChannels * bytesPerSample, 32); // BlockAlign
  buffer.writeUInt16LE(8, 34); // BitsPerSample
  // Subchunk2
  buffer.write('data', 36);
  buffer.writeUInt32LE(subChunk2Size, 40);
  // Fill silence (for 8-bit unsigned PCM, 128 (0x80) is zero level)
  buffer.fill(0x80, 44);

  fs.writeFileSync(path.join(publicDir, 'silent.wav'), buffer);
  // Also save as silent.mp3 alias just in case
  fs.writeFileSync(path.join(publicDir, 'silent.mp3'), buffer);
  console.log('Silent audio files created at public/silent.wav');
}

// 2. Generate pure PNG images with CRC32 & Deflate
function createPng(width, height, r, g, b, innerGold = true) {
  // Simple uncompressed or deflated raw RGBA image
  const rowSize = width * 4;
  const rawData = Buffer.alloc((rowSize + 1) * height);

  for (let y = 0; y < height; y++) {
    const rowOffset = y * (rowSize + 1);
    rawData[rowOffset] = 0; // Filter type 0 (None)
    for (let x = 0; x < width; x++) {
      const pxOffset = rowOffset + 1 + x * 4;
      // Distance from center
      const dx = x - width / 2;
      const dy = y - height / 2;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const maxRadius = width / 2;

      if (innerGold && dist < maxRadius * 0.55 && dist > maxRadius * 0.15) {
        // Glowing gold ring / vinyl record
        rawData[pxOffset] = 250;     // R
        rawData[pxOffset + 1] = 204; // G
        rawData[pxOffset + 2] = 21;  // B
        rawData[pxOffset + 3] = 255; // A
      } else if (innerGold && dist <= maxRadius * 0.15) {
        // Glowing center dot
        rawData[pxOffset] = 0;
        rawData[pxOffset + 1] = 240;
        rawData[pxOffset + 2] = 255;
        rawData[pxOffset + 3] = 255;
      } else {
        // Dark background
        rawData[pxOffset] = r;
        rawData[pxOffset + 1] = g;
        rawData[pxOffset + 2] = b;
        rawData[pxOffset + 3] = 255;
      }
    }
  }

  const deflated = zlib.deflateSync(rawData);

  // PNG Signature
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // CRC Table
  const crcTable = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      if (c & 1) c = 0xedb88320 ^ (c >>> 1);
      else c = c >>> 1;
    }
    crcTable[n] = c;
  }

  function crc32(buf) {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) {
      c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
    }
    return (c ^ 0xffffffff) >>> 0;
  }

  function makeChunk(type, data) {
    const len = data.length;
    const chunk = Buffer.alloc(12 + len);
    chunk.writeUInt32BE(len, 0);
    chunk.write(type, 4);
    data.copy(chunk, 8);
    const crc = crc32(chunk.slice(4, 8 + len));
    chunk.writeUInt32BE(crc, 8 + len);
    return chunk;
  }

  // IHDR chunk
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8; // bit depth
  ihdrData[9] = 6; // color type RGBA
  ihdrData[10] = 0; // compression
  ihdrData[11] = 0; // filter
  ihdrData[12] = 0; // interlace
  const ihdrChunk = makeChunk('IHDR', ihdrData);

  // IDAT chunk
  const idatChunk = makeChunk('IDAT', deflated);

  // IEND chunk
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

// 3. Create SVG App Icon
const svgIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <radialGradient id="bg" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#18181f" />
      <stop offset="100%" stop-color="#0a0a0d" />
    </radialGradient>
    <linearGradient id="gold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#fef08a" />
      <stop offset="50%" stop-color="#facc15" />
      <stop offset="100%" stop-color="#eab308" />
    </linearGradient>
    <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="12" result="blur" />
      <feComposite in="SourceGraphic" in2="blur" operator="over" />
    </filter>
  </defs>
  <rect width="512" height="512" rx="104" fill="url(#bg)" />
  <circle cx="256" cy="256" r="180" fill="none" stroke="#22222a" stroke-width="8" />
  <circle cx="256" cy="256" r="140" fill="none" stroke="#2a2a35" stroke-width="6" />
  <circle cx="256" cy="256" r="90" fill="none" stroke="#333342" stroke-width="4" />
  <circle cx="256" cy="256" r="48" fill="url(#gold)" filter="url(#glow)" />
  <!-- Musical Bars -->
  <g fill="url(#gold)" filter="url(#glow)">
    <rect x="176" y="210" width="16" height="92" rx="8" />
    <rect x="216" y="160" width="16" height="192" rx="8" />
    <rect x="256" y="120" width="16" height="272" rx="8" />
    <rect x="296" y="180" width="16" height="152" rx="8" />
    <rect x="336" y="220" width="16" height="72" rx="8" />
  </g>
</svg>`;

fs.writeFileSync(path.join(iconsDir, 'icon.svg'), svgIcon, 'utf8');

// Generate PNGs
const png192 = createPng(192, 192, 10, 10, 13, true);
const png512 = createPng(512, 512, 10, 10, 13, true);

fs.writeFileSync(path.join(iconsDir, 'icon-192.png'), png192);
fs.writeFileSync(path.join(iconsDir, 'icon-512.png'), png512);
fs.writeFileSync(path.join(iconsDir, 'icon-maskable-192.png'), png192);
fs.writeFileSync(path.join(iconsDir, 'icon-maskable-512.png'), png512);
fs.writeFileSync(path.join(iconsDir, 'apple-touch-icon.png'), png192);
fs.writeFileSync(path.join(publicDir, 'apple-touch-icon.png'), png192);

createSilentWav();
console.log('PWA assets generated successfully!');
