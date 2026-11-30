import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: "convnet-1989",
  name: "Convolutional digit recognition",
  aliases: ["Early convolutional networks", "LeCun 1989"],
  org: ["att-bell-labs"],
  family: "vision-encoder",
  historical: true,
  summary: "Early learned convolutional features with shared weights and subsampling for handwritten digit recognition, trained using back-propagation.",
  date: reported("1989-11", src("lecun1989digits", "Conference month; NIPS 1989 was held November 27–30")),
  parents: [
    { parent: "backprop-1986", relation: "inspired-by", sources: [src("lecun1989digits", "Section 4: The Network; back-propagation and shared weights; cites the 1986 Parallel Distributed Processing chapter by Rumelhart, Hinton and Williams")] },
  ],
  links: {
    paper: "https://papers.neurips.cc/paper/1989/hash/53c3bce66e43be4f209556518c2fcb54-Abstract.html",
    video: {
      url: "https://www.youtube.com/watch?v=FwFduRA_L6Q",
      title: "Convolutional Network Demo from 1989",
      channel: "Yann LeCun",
      kind: "spotlight",
    },
  },
  lastVerified: '2026-11-28',
})
