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
      url: "https://www.youtube.com/watch?v=1ZHzAOutcnw",
      title: "VQ-VAE | Everything you need to know about it | Explanation and Implementation",
      channel: "ExplainingAI",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
