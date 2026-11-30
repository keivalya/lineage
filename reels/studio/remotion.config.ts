/**
 * Remotion config for Lineage reels. Reel scenes live next to their research in
 * reels/library/<id>/studio/*.tsx; these overrides make every import from there resolve to the
 * studio's single copy of React, Three.js and Remotion.
 */
import path from 'node:path'
import { Config } from '@remotion/cli/config'

const modules = path.resolve(process.cwd(), 'node_modules')

Config.setVideoImageFormat('jpeg')
Config.setJpegQuality(92)
Config.setChromiumOpenGlRenderer('angle')
Config.overrideWebpackConfig((config) => ({
  ...config,
  resolve: {
    ...config.resolve,
    modules: [modules, 'node_modules'],
    alias: {
      ...(config.resolve?.alias ?? {}),
      react: path.join(modules, 'react'),
      'react-dom': path.join(modules, 'react-dom'),
      three: path.join(modules, 'three'),
      remotion: path.join(modules, 'remotion'),
      '@react-three/fiber': path.join(modules, '@react-three/fiber'),
      '@lineage': path.resolve(process.cwd(), 'src/lineage'),
    },
  },
}))
