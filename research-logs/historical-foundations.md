# Historical context for the foundation timeline

Seven context nodes extend the visible history to AlexNet (December 2012): sequence-to-sequence learning, learned attention, residual networks, Transformer, BERT and ViT. These are a curated set of antecedents rather than a complete history. Architectural work is identified separately from pretrained language and vision models; historical markers remain smaller than the main robotics nodes.

Dates use the first arXiv submission, except AlexNet, which uses the December 2012 proceedings month (conference dates: https://neurips.cc/Conferences/2012). Each record links to its paper. New source records contain complete author lists.

Evidence for the connecting edges:

- ResNet introduction: prior deep convolutional classification work, including AlexNet. Marked `inspired-by`.
- Transformer introduction and model architecture: earlier sequence-to-sequence and attention work. Encoder and decoder stacks explicitly cite residual connections from He and colleagues. These edges are `inspired-by`, not pretrained-weight inheritance.
- BERT model architecture and ViT method: architectural use of Transformer. Marked `built-on`.
- T5 model section: Transformer architecture; its objective study explicitly simplifies the BERT denoising objective. The latter is `inspired-by`, not initialization from BERT weights.
- CLIP model selection and MAE approach: use of ViT architectures. Marked `built-on`.

Undated backbones are positioned just before their earliest dated direct or transitive use. This is a layout convention only: catalog dates remain absent, and no inferred release dates are presented. This removes the artificial pileup at the earliest point of the timeline.

The braid's width and strand opacity grow with a smooth cumulative release-density profile. Edge endpoints fade into the braid instead of abruptly adding bright bundles. The same width profile is used in the canvas fallback.
