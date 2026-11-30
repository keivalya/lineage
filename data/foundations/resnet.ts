import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: "resnet",
  name: "ResNet",
  aliases: ["Residual networks", "Deep Residual Learning"],
  org: ["microsoft"],
  family: "vision-encoder",
  historical: true,
  summary: "Residual connections make deeper visual networks easier to optimize; the residual design is also used inside Transformer layers.",
  date: reported("2015-12-10", src("he2015resnet", "arXiv v1")),
  parents: [
    { parent: "alexnet", relation: "inspired-by", sources: [src("he2015resnet", "Section 1: Introduction")] }
  ],
  links: {
    paper: "https://arxiv.org/abs/1512.03385",
    video: {
      url: "https://www.youtube.com/watch?v=C6tLw-rPQ2o",
      title: "Deep Residual Learning for Image Recognition",
      channel: "ComputerVisionFoundation Videos",
      kind: "spotlight",
    },
  },
  lastVerified: '2026-11-28',
})
