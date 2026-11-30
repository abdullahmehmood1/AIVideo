import React, { useMemo } from 'react';
import * as THREE from 'three';

export type CharacterMood = 'smug' | 'worried' | 'panicked' | 'sad';
export type CharacterRole = 'exec' | 'worker' | 'resident';

interface StickCharacterProps {
  position: [number, number, number];
  scale?: number;
  mood?: CharacterMood;
  role?: CharacterRole;
  wavePhase?: number;
  rotationY?: number;
}

function drawStickCharacterTexture(mood: CharacterMood, role: CharacterRole, waveBucket: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 384);

  const cx = 128;
  const armAngle = Math.sin(waveBucket * 0.5) * 0.35;

  // Legs
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 18, 265);
  ctx.lineTo(cx - 26, 355);
  ctx.lineTo(cx - 42, 358);
  ctx.moveTo(cx + 18, 265);
  ctx.lineTo(cx + 26, 355);
  ctx.lineTo(cx + 42, 358);
  ctx.stroke();

  // Arms
  ctx.beginPath();
  ctx.moveTo(cx - 34, 195);
  ctx.lineTo(cx - 72, 235 + armAngle * 45);
  ctx.moveTo(cx + 34, 195);
  ctx.lineTo(cx + 72, 215 - armAngle * 55);
  ctx.stroke();

  // Torso (colored shirt/vest with thick cartoon black outline)
  const shirtColor = role === 'exec' ? '#D97706' : role === 'worker' ? '#0D9488' : '#4F46E5';
  ctx.fillStyle = shirtColor;
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.roundRect(cx - 38, 172, 76, 98, 22);
  ctx.fill();
  ctx.stroke();

  // Tie / Vest detail
  if (role === 'exec') {
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.moveTo(cx - 14, 174);
    ctx.lineTo(cx + 14, 174);
    ctx.lineTo(cx, 204);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(cx - 4, 184, 8, 42);
  } else if (role === 'worker') {
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(cx - 34, 188, 18, 76);
    ctx.fillRect(cx + 16, 188, 18, 76);
  }

  // Big round white cartoon head
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(cx, 114, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Eyes
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.arc(cx - 18, 112, 7, 0, Math.PI * 2);
  ctx.arc(cx + 18, 112, 7, 0, Math.PI * 2);
  ctx.fill();

  // Expressive eyebrows & mouth
  ctx.lineWidth = 6;
  if (mood === 'smug') {
    ctx.beginPath();
    ctx.moveTo(cx - 32, 92);
    ctx.lineTo(cx - 8, 98);
    ctx.moveTo(cx + 8, 95);
    ctx.lineTo(cx + 32, 90);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, 130, 14, 0.15, Math.PI - 0.15);
    ctx.stroke();
  } else if (mood === 'panicked') {
    ctx.beginPath();
    ctx.moveTo(cx - 32, 96);
    ctx.lineTo(cx - 8, 86);
    ctx.moveTo(cx + 8, 86);
    ctx.lineTo(cx + 32, 96);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx, 138, 14, 16, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // worried / sad
    ctx.beginPath();
    ctx.moveTo(cx - 32, 95);
    ctx.lineTo(cx - 8, 89);
    ctx.moveTo(cx + 8, 89);
    ctx.lineTo(cx + 32, 95);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, 146, 15, Math.PI + 0.3, -0.3);
    ctx.stroke();
  }

  // Hat / Hardhat
  if (role === 'exec') {
    ctx.fillStyle = '#1F2937';
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(cx, 62, 62, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(cx - 36, 28, 72, 36, 16);
    ctx.fill();
    ctx.stroke();
  } else if (role === 'worker') {
    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(cx, 66, 52, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(cx - 60, 62, 120, 10);
    ctx.strokeRect(cx - 60, 62, 120, 10);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export const StickCharacter: React.FC<StickCharacterProps> = ({
  position,
  scale = 1.0,
  mood = 'worried',
  role = 'worker',
  wavePhase = 0,
  rotationY = 0,
}) => {
  const bucket = Math.floor(wavePhase) % 16;
  const tex = useMemo(() => drawStickCharacterTexture(mood, role, bucket), [mood, role, bucket]);

  return (
    <mesh position={position} rotation={[0, rotationY, 0]} scale={[scale * 1.4, scale * 2.1, 1]}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={tex} transparent alphaTest={0.08} side={THREE.DoubleSide} />
    </mesh>
  );
};

export function createSignTexture(title: string, subtitle: string, bg: string = '#991B1B', accent: string = '#FACC15'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#F8FAFC';
  ctx.lineWidth = 12;
  ctx.strokeRect(10, 10, 492, 236);

  ctx.fillStyle = accent;
  ctx.font = 'bold 54px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 98);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(subtitle, 256, 174);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
