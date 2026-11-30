import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'vqgan',
  name: 'VQGAN',
  aliases: ['VQ-GAN', 'Taming Transformers'],
  org: ['heidelberg'],
  date: reported('2020-12-17', src('esser2021vqgan', 'arXiv v1')),
  family: 'architecture',
  historical: true,
  summary: 'Discrete visual tokenizer pairing a convolutional autoencoder with adversarial and perceptual losses, used by Latent Diffusion, Chameleon, LWM, and GR-2.',
  parents: [
    { parent: 'vq-vae', relation: 'built-on', sources: [src('esser2021vqgan', 'Section 3.1: Learning an Effective Codebook of Image Constituents')] },
    { parent: 'transformer-2017', relation: 'built-on', sources: [src('esser2021vqgan', 'Section 3.2: Learning the Composition of Images with Transformers')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2012.09841',
    video: {
      url: "https://www.youtube.com/watch?v=fy153-yXSQk",
      title: "TL#006 Robin Rombach Taming Transformers for High Resolution Image Synthesis",
      channel: "Transfer Learning",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
