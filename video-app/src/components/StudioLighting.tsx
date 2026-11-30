import React from 'react';
import { useThree } from '@react-three/fiber';

interface StudioLightingProps {
  keyIntensity?: number;
  rimColor?: string;
  rimIntensity?: number;
  fogDensity?: number;
}

/**
 * 100% synchronous 3-point + fill studio lighting (no async Environment cubemap
 * render target, preventing WebGL frame blinking in headless Chromium).
 */
export const StudioLighting: React.FC<StudioLightingProps> = ({
  keyIntensity = 3.4,
  rimColor = '#F59E0B',
  rimIntensity = 2.8,
  fogDensity = 0.022,
}) => {
  return (
    <>
      <color attach="background" args={['#0A0D12']} />
      <fogExp2 attach="fog" args={['#0A0D12', fogDensity]} />
      <ambientLight intensity={0.85} color="#CBD5E1" />
      <hemisphereLight args={['#E2E8F0', '#1E293B', 1.15]} />
      <directionalLight position={[6, 10, 8]} intensity={keyIntensity} color="#F8FAFC" />
      <directionalLight position={[-5, 4, 9]} intensity={1.6} color="#94A3B8" />
      <directionalLight position={[-7, 6, -6]} intensity={rimIntensity} color={rimColor} />
      <pointLight position={[0, -4, 5]} intensity={1.1} color="#64748B" distance={26} />
    </>
  );
};

interface CameraRigProps {
  position: [number, number, number];
  lookAt: [number, number, number];
}

export const CameraRig: React.FC<CameraRigProps> = ({ position, lookAt }) => {
  const { camera } = useThree();
  camera.position.set(position[0], position[1], position[2]);
  camera.lookAt(lookAt[0], lookAt[1], lookAt[2]);
  camera.updateMatrixWorld();
  return null;
};
