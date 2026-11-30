import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: "alexnet",
  name: "AlexNet",
  aliases: ["AlexNet"],
  org: ["utoronto"],
  family: "vision-encoder",
  historical: true,
  summary: "Deep convolutional image classifier demonstrating large-scale GPU training and learned visual representations on ImageNet.",
  date: reported("2012-12", src("krizhevsky2012alexnet", "Proceedings month (NIPS 2012, December)")),
  parents: [
    { parent: "convnet-1989", relation: "inspired-by", sources: [src("krizhevsky2012alexnet", "Section 1 and reference 15: early convolutional digit recognition")] },
  ],
  links: {
    paper: "https://papers.nips.cc/paper_files/paper/2012/hash/c399862d3b9d6b76c8436e924a68c45b-Abstract.html",
    video: {
      url: "https://www.youtube.com/watch?v=Nq3auVtvd9Q",
      title: "[Classic] ImageNet Classification with Deep Convolutional Neural Networks (Paper Explained)",
      channel: "Yannic Kilcher",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
