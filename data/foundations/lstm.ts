import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: "lstm",
  name: "LSTM",
  aliases: ["Long Short-Term Memory"],
  org: ["tum", "idsia"],
  family: "architecture",
  historical: true,
  summary: "Gated recurrent memory architecture designed to preserve error flow across long intervals; later used in sequence-to-sequence encoder-decoders.",
  date: reported("1997-11-15", src("hochreiter1997lstm", "Journal publication date")),
  links: {
    paper: "https://doi.org/10.1162/neco.1997.9.8.1735",
    video: {
      url: "https://www.youtube.com/watch?v=YCzL96nL7j0",
      title: "Long Short-Term Memory (LSTM), Clearly Explained",
      channel: "StatQuest with Josh Starmer",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
