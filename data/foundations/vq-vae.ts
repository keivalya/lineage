import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'vq-vae',
  name: 'VQ-VAE',
  aliases: ['Vector Quantised Variational AutoEncoder'],
  org: ['google-deepmind'],
  family: 'architecture',
  historical: true,
  summary: 'Replaces continuous Gaussian latents in VAEs with a learned discrete vector-quantized codebook, founding discrete visual and latent-action tokenization.',
  date: reported('2017-11-02', src('vandenoord2017vqvae', 'arXiv v1')),
  parents: [
    { parent: 'vae', relation: 'built-on', sources: [src('vandenoord2017vqvae', '§3: VQ-VAE')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/1711.00937',
    video: {
      url: "https://www.youtube.com/watch?v=HqaIkq3qH40",
      title: "SANE2017: Aäron van den Oord: Neural Discrete Representation Learning",
      channel: "Speech and Audio in the Northeast (SANE)",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
