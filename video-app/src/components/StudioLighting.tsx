import React from 'react';
import { useThree } from '@react-three/fiber';

interface StudioLightingProps {
  keyIntensity?: number;
  rimColor?: string;
  rimIntensity?: number;
  fogDensity?: number;
}

export const StudioLighting: React.FC<StudioLightingProps> = ({
  keyIntensity = 3.2,
  rimColor = '#E07A16',
  rimIntensity = 2.6,
  fogDensity = 0.022,
}) => {
  return (
    <>
      <color attach="background" args={['#0B0E14']} />
      <fogExp2 attach="fog" args={['#0B0E14', fogDensity]} />
      <ambientLight intensity={0.72} color="#CBD5E1" />
      <hemisphereLight args={['#E2E8F0', '#1E293B', 1.05]} />
      {/* Cool slate key light */}
      <directionalLight position={[6, 10, 8]} intensity={keyIntensity} color="#E2E8F0" />
      {/* Front-left soft fill so steel silhouettes never crush to black */}
      <directionalLight position={[-5, 4, 9]} intensity={1.35} color="#94A3B8" />
      {/* Warm tungsten rim light to separate dark steel from #0B0E14 */}
      <directionalLight position={[-7, 6, -6]} intensity={rimIntensity} color={rimColor} />
      {/* Subtle under-fill */}
      <pointLight position={[0, -4, 5]} intensity={1.0} color="#64748B" distance={26} />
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
