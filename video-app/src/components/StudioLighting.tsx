import React from 'react';
import { useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';

interface StudioLightingProps {
  keyIntensity?: number;
  rimColor?: string;
  rimIntensity?: number;
  fogDensity?: number;
}

export const StudioLighting: React.FC<StudioLightingProps> = ({
  keyIntensity = 3.0,
  rimColor = '#F59E0B',
  rimIntensity = 2.6,
  fogDensity = 0.022,
}) => {
  return (
    <>
      <color attach="background" args={['#0A0D12']} />
      <fogExp2 attach="fog" args={['#0A0D12', fogDensity]} />
      <ambientLight intensity={0.65} color="#CBD5E1" />
      <hemisphereLight args={['#E2E8F0', '#1E293B', 1.0]} />
      <directionalLight position={[6, 10, 8]} intensity={keyIntensity} color="#F8FAFC" />
      <directionalLight position={[-5, 4, 9]} intensity={1.3} color="#94A3B8" />
      <directionalLight position={[-7, 6, -6]} intensity={rimIntensity} color={rimColor} />

      {/* Procedural HDRI Studio Softboxes for crisp metallic & glass reflections */}
      <Environment resolution={256}>
        <Lightformer form="rect" intensity={3.2} color="#E2E8F0" position={[4, 6, 4]} scale={[8, 4, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={2.4} color="#F59E0B" position={[-6, 3, -4]} scale={[6, 5, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={1.8} color="#38BDF8" position={[0, 8, -3]} scale={[10, 3, 1]} target={[0, 0, 0]} />
      </Environment>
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
