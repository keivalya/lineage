import { ThreeCanvas } from '@remotion/three'
import React from 'react'
import { AbsoluteFill } from 'remotion'
import { FlatStage } from './lineage/three'

export const ProbePlain: React.FC = () => (
  <AbsoluteFill style={{ background: '#06080F' }}>
    <ThreeCanvas width={1080} height={1920} orthographic camera={{ zoom: 120, position: [0, 0, 50] }}>
      <mesh><boxGeometry args={[2, 2, 2]} /><meshBasicMaterial color="#5FD3FF" /></mesh>
    </ThreeCanvas>
  </AbsoluteFill>
)
export const ProbeNoBloom: React.FC = () => (
  <AbsoluteFill style={{ background: '#06080F' }}>
    <FlatStage bloom={0}><mesh><boxGeometry args={[2, 2, 2]} /><meshBasicMaterial color="#5FD3FF" /></mesh></FlatStage>
  </AbsoluteFill>
)
export const ProbeBloom: React.FC = () => (
  <AbsoluteFill style={{ background: '#06080F' }}>
    <FlatStage bloom={1}><mesh><boxGeometry args={[2, 2, 2]} /><meshBasicMaterial color="#5FD3FF" /></mesh></FlatStage>
  </AbsoluteFill>
)
