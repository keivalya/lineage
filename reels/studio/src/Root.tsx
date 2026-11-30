import React from 'react'
import { CalculateMetadataFunction, Composition, staticFile, Still } from 'remotion'
import { StyleA, StyleB, StyleC } from '../../library/diffusion-policy/studio/styleframes'
import { reels } from './generated/reels'
import { FPS, H, W } from './lineage/layout'
import { ProbeBloom, ProbeNoBloom, ProbePlain } from './Probe'

/**
 * Props come from the pipeline: render with `--public-dir library/<id>/out`, and the composition
 * reads out/props.json (timing, events, captions, header, chart) and out/mix.wav from there.
 */
const fromPublicDir: CalculateMetadataFunction<Record<string, unknown>> = async ({ props }) => {
  // Keep the composition's own props (e.g. poster: true) on top of the pipeline's props.json.
  const loaded = (props as { timing?: unknown }).timing ? props : { ...(await (await fetch(staticFile('props.json'))).json()), ...props }
  const duration = (loaded as { timing: { duration: number } }).timing.duration
  return { props: loaded, durationInFrames: Math.round(duration * FPS) }
}

export const Root: React.FC = () => (
  <>
    {reels.map(({ id, component }) => (
      <Composition key={id} id={id} component={component} width={W} height={H} fps={FPS} durationInFrames={FPS} defaultProps={{}} calculateMetadata={fromPublicDir} />
    ))}
    {reels.map(({ id, component }) => (
      <Still key={`${id}-poster`} id={`${id}-poster`} component={component} width={W} height={H} defaultProps={{ poster: true }} calculateMetadata={fromPublicDir} />
    ))}
    <Still id="dp-style-a" component={StyleA} width={W} height={H} />
    <Still id="dp-style-b" component={StyleB} width={W} height={H} />
    <Still id="dp-style-c" component={StyleC} width={W} height={H} />
    <Still id="probe-plain" component={ProbePlain} width={W} height={H} />
    <Still id="probe-nobloom" component={ProbeNoBloom} width={W} height={H} />
    <Still id="probe-bloom" component={ProbeBloom} width={W} height={H} />
  </>
)
