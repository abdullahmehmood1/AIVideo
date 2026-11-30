import * as THREE from 'three';
import { mulberry32 } from './prng';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D context unavailable');
  return [canvas, ctx];
}

export function createNewspaperTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(768, 1024);
  const rand = mulberry32(198401);

  // Distressed off-white archival newsprint
  ctx.fillStyle = '#D9D2C5';
  ctx.fillRect(0, 0, 768, 1024);

  // Paper grain & subtle age stains
  for (let i = 0; i < 4500; i++) {
    const x = rand() * 768;
    const y = rand() * 1024;
    const v = Math.floor(165 + rand() * 45);
    ctx.fillStyle = `rgba(${v - 20}, ${v - 25}, ${v - 32}, 0.22)`;
    ctx.fillRect(x, y, 2 + rand() * 3, 2 + rand() * 3);
  }

  // Border frame
  ctx.strokeStyle = '#1E2229';
  ctx.lineWidth = 6;
  ctx.strokeRect(32, 32, 704, 960);

  // Masthead
  ctx.fillStyle = '#14171D';
  ctx.fillRect(52, 56, 664, 4);
  ctx.font = 'bold 28px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('BHOPAL WEEKLY CHRONICLE  •  1984', 384, 100);
  ctx.fillRect(52, 118, 664, 3);

  // Main Headline
  ctx.font = '900 56px Georgia, serif';
  ctx.fillStyle = '#111318';
  ctx.fillText('BHOPAL... ON THE', 384, 210);
  ctx.fillText('EDGE OF A VOLCANO', 384, 278);

  ctx.fillStyle = '#8B1E1E';
  ctx.fillRect(140, 304, 488, 6);

  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillStyle = '#2B2F38';
  ctx.fillText('WARNING PRINTED MONTHS BEFORE DISASTER', 384, 348);

  // Simulated article columns
  ctx.textAlign = 'left';
  const colX = [60, 290, 520];
  for (const cx of colX) {
    let cy = 400;
    for (let line = 0; line < 26; line++) {
      const w = line % 5 === 4 ? 120 + rand() * 50 : 185;
      ctx.fillStyle = 'rgba(28, 32, 38, 0.72)';
      ctx.fillRect(cx, cy, w, 9);
      cy += 21;
    }
  }

  // Fold crease shadow
  const grad = ctx.createLinearGradient(0, 495, 0, 525);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(0.5, 'rgba(0,0,0,0.22)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 495, 768, 30);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createPressureDialTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const cx = 256;
  const cy = 256;

  ctx.fillStyle = '#141922';
  ctx.fillRect(0, 0, 512, 512);

  // Outer dial ring
  ctx.beginPath();
  ctx.arc(cx, cy, 232, 0, Math.PI * 2);
  ctx.fillStyle = '#1A212D';
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#334155';
  ctx.stroke();

  // Danger arc (> 40 PSI out of 80 PSI)
  const startAng = Math.PI * 0.75;
  const sweep = Math.PI * 1.5;
  const dangerStart = startAng + sweep * (40 / 80);
  const dangerEnd = startAng + sweep;

  ctx.beginPath();
  ctx.arc(cx, cy, 198, dangerStart, dangerEnd);
  ctx.lineWidth = 18;
  ctx.strokeStyle = '#B91C1C';
  ctx.stroke();

  // Ticks 0..80 PSI
  for (let psi = 0; psi <= 80; psi += 2) {
    const frac = psi / 80;
    const ang = startAng + sweep * frac;
    const isMajor = psi % 10 === 0;
    const rOuter = 212;
    const rInner = isMajor ? 180 : 196;

    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * rInner, cy + Math.sin(ang) * rInner);
    ctx.lineTo(cx + Math.cos(ang) * rOuter, cy + Math.sin(ang) * rOuter);
    ctx.lineWidth = isMajor ? 5 : 2;
    ctx.strokeStyle = psi >= 45 ? '#F59E0B' : '#E2E8F0';
    ctx.stroke();

    if (isMajor) {
      const rTxt = 148;
      ctx.font = 'bold 26px sans-serif';
      ctx.fillStyle = psi >= 50 ? '#EF4444' : '#F4F6F8';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(psi), cx + Math.cos(ang) * rTxt, cy + Math.sin(ang) * rTxt);
    }
  }

  ctx.font = 'bold 24px sans-serif';
  ctx.fillStyle = '#94A3B8';
  ctx.textAlign = 'center';
  ctx.fillText('TANK E-610', cx, 326);
  ctx.font = 'bold 30px sans-serif';
  ctx.fillStyle = '#F4F6F8';
  ctx.fillText('PSI', cx, 364);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createConcreteTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const rand = mulberry32(8402);

  ctx.fillStyle = '#3A3D42';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 9000; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const d = Math.floor((rand() - 0.5) * 34);
    const v = 58 + d;
    ctx.fillStyle = `rgb(${v}, ${v + 2}, ${v + 5})`;
    ctx.fillRect(x, y, 2 + rand() * 4, 2 + rand() * 4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createBrushedSteelTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const rand = mulberry32(8403);

  ctx.fillStyle = '#2A323D';
  ctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y++) {
    const delta = Math.floor((rand() - 0.5) * 18);
    ctx.fillStyle = `rgb(${42 + delta}, ${50 + delta}, ${61 + delta})`;
    ctx.fillRect(0, y, 512, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createBhopalGridTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 1024);
  const rand = mulberry32(198412);

  ctx.fillStyle = '#0B0E14';
  ctx.fillRect(0, 0, 1024, 1024);

  // Dark topographic contour lines
  ctx.strokeStyle = 'rgba(51, 65, 85, 0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 24; i++) {
    const p = i * 44;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 1024);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(1024, p);
    ctx.stroke();
  }

  // Warm residential street clusters
  for (let i = 0; i < 320; i++) {
    const x = rand() * 1024;
    const y = rand() * 1024;
    const distCenter = Math.hypot(x - 512, y - 512);
    if (distCenter < 130) continue; // Keep plant compound dark & isolated
    const w = 6 + rand() * 14;
    const h = 6 + rand() * 14;
    ctx.fillStyle = rand() > 0.35 ? 'rgba(224, 122, 22, 0.42)' : 'rgba(245, 158, 11, 0.25)';
    ctx.fillRect(x, y, w, h);
  }

  // Union Carbide perimeter outline
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 4;
  ctx.strokeRect(410, 410, 204, 204);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
