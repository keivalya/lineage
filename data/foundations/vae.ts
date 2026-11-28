import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'vae',
  name: 'VAE',
  aliases: ['Variational Autoencoder', 'AEVB'],
  org: ['university-of-amsterdam'],
  family: 'architecture',
  historical: true,
  summary: 'Introduces variational autoencoders and the reparameterization trick for scalable latent-variable generative modeling, underpinning CVAE action chunking and discrete latent codebooks.',
  date: reported('2013-12-20', src('kingma2013vae', 'arXiv v1')),
  parents: [
    { parent: 'backprop-1986', relation: 'built-on', sources: [src('kingma2013vae', '§2.4: The reparameterization trick')] },
  ],
  links: { paper: 'https://arxiv.org/abs/1312.6114' },
  lastVerified: '2026-11-28',
})
