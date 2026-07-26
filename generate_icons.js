import sharp from 'sharp';
import fs from 'fs';
import path from 'path';

const outputDir = path.join(process.cwd(), 'public', 'icons');
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

// SVG template for SALUT One Cahaya Merapi App Icon
const generateSvg = (size, isMaskable = false) => {
  const padding = isMaskable ? size * 0.15 : size * 0.05;
  const innerSize = size - (padding * 2);

  return `
  <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
    <rect width="${size}" height="${size}" fill="#2F2FBF" rx="${isMaskable ? 0 : size * 0.22}"/>
    <g transform="translate(${padding}, ${padding}) scale(${innerSize / 100})">
      <!-- Outer Glow Ring / Shield -->
      <path d="M 50 10 L 85 25 L 85 60 C 85 78 50 92 50 92 C 50 92 15 78 15 60 L 15 25 Z" fill="#ffffff" opacity="0.15"/>
      <!-- Inner Shield / Emblem -->
      <path d="M 50 15 L 80 28 L 80 58 C 80 73 50 85 50 85 C 50 85 20 73 20 58 L 20 28 Z" fill="#ffffff"/>
      <!-- UT Yellow Crest & SALUT One Symbol -->
      <circle cx="50" cy="45" r="22" fill="#F59E0B"/>
      <!-- Book / Graduation Cap / Star Symbol inside icon -->
      <path d="M 50 32 L 66 40 L 50 48 L 34 40 Z" fill="#2F2FBF"/>
      <path d="M 38 43.5 L 38 52 C 38 55 62 55 62 52 L 62 43.5" fill="none" stroke="#2F2FBF" stroke-width="2.5" stroke-linecap="round"/>
      <!-- Text S1 / SALUT -->
      <text x="50" y="77" font-family="-apple-system, BlinkMacSystemFont, Arial, sans-serif" font-weight="900" font-size="12" fill="#2F2FBF" text-anchor="middle" letter-spacing="1">SALUT</text>
    </g>
  </svg>
  `;
};

const sizes = [72, 96, 128, 144, 152, 180, 192, 384, 512];

async function buildIcons() {
  for (const size of sizes) {
    const svgStr = generateSvg(size, false);
    const fileName = size === 180 ? 'apple-touch-icon.png' : `icon-${size}x${size}.png`;
    await sharp(Buffer.from(svgStr))
      .png()
      .toFile(path.join(outputDir, fileName));
    console.log(`Generated ${fileName}`);
  }

  // Generate Maskable 512x512
  const maskableSvg = generateSvg(512, true);
  await sharp(Buffer.from(maskableSvg))
    .png()
    .toFile(path.join(outputDir, 'maskable-icon-512x512.png'));
  console.log('Generated maskable-icon-512x512.png');

  // Favicon 32x32 in public root
  const faviconSvg = generateSvg(32, false);
  await sharp(Buffer.from(faviconSvg))
    .png()
    .toFile(path.join(process.cwd(), 'public', 'favicon.png'));
  console.log('Generated favicon.png');
}

buildIcons().catch(err => {
  console.error('Failed to generate icons:', err);
});
