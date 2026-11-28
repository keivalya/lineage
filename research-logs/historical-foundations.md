# Historical context for the foundation timeline

Fourteen context nodes trace selected antecedents from back-propagation (1986) through convolutional and recurrent networks to self-supervised vision and diffusion Transformers (2022). The landing view emphasizes 2019 onward; older work is available by panning backward. These are a curated set of antecedents rather than a complete history. Architectural work is identified separately from pretrained language and vision models; historical markers remain smaller than the main robotics nodes.

Dates use the first arXiv submission, except AlexNet, which uses the December 2012 proceedings month (conference dates: https://neurips.cc/Conferences/2012). Each record links to its paper. New source records contain complete author lists.

Evidence for the connecting edges:

- ResNet introduction: prior deep convolutional classification work, including AlexNet. Marked `inspired-by`.
- Transformer introduction and model architecture: earlier sequence-to-sequence and attention work. Encoder and decoder stacks explicitly cite residual connections from He and colleagues. These edges are `inspired-by`, not pretrained-weight inheritance.
- BERT model architecture and ViT method: architectural use of Transformer. Marked `built-on`.
- T5 model section: Transformer architecture; its objective study explicitly simplifies the BERT denoising objective. The latter is `inspired-by`, not initialization from BERT weights.
- CLIP model selection and MAE approach: use of ViT architectures. Marked `built-on`.

Undated backbones are positioned just before their earliest dated direct or transitive use. This is a layout convention only: catalog dates remain absent, and no inferred release dates are presented. This removes the artificial pileup at the earliest point of the timeline.

The braid's width and strand opacity grow with a smooth cumulative release-density profile. Edge endpoints fade into the braid instead of abruptly adding bright bundles. The same width profile is used in the canvas fallback.

## Default focus and deeper context

The landing domain begins at 2019. Earlier work extends left of the landing canvas; the modern density mapping and camera focus use only 2019 onward, so extending the history cannot compress the main timeline. The opening camera starts at the modern foundation braid and ends at the same modern overview. Panning and keyboard selection still reach earlier work; Space restores the modern overview.

Added context: back-propagation (1986), convolutional digit recognition (NIPS 1989), LSTM (1997), denoising diffusion (2020), latent diffusion (2021), DINO (2021), and Diffusion Transformers (2022). Stable Video Diffusion is now a sourced, dated first-class backbone, connecting the latent-diffusion history to existing robotics models.

- The convolutional digit paper cites the 1986 Parallel Distributed Processing chapter by Rumelhart, Hinton and Williams for shared weights and back-propagation. The Backpropagation node represents that technical work; its primary link is their companion Nature paper, not a claim that the digit paper cites that Nature article specifically. This is a contextual influence edge, not model initialization.
- Its NIPS conference month comes from the official poster: https://media.neurips.cc/Conferences/1989/Poster/NIPS-1989-Poster.pdf (November 27–30). The proceedings book was published in 1990; the node uses the conference date.
- Sequence-to-sequence explicitly uses LSTM encoders and decoders.
- DINOv2 section 4 uses the DINO image-level objective; no inheritance of DINO weights is asserted.
- Latent diffusion uses the diffusion formulation of Ho and colleagues; DiT section 3 uses latent diffusion and ViT-style latent patch processing.
- Wan's introduction explicitly describes DiT as architectural inspiration.
- Stable Video Diffusion section 4.1 starts from Stable Diffusion 2.1; its link to the latent-diffusion work describes the framework, not direct initialization from a generic 2021 checkpoint.

These are selected antecedents with explicit connections, not a complete history of neural networks or generative modeling.
