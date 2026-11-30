import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: "bert",
  name: "BERT",
  aliases: ["Bidirectional Encoder Representations from Transformers"],
  org: ["google"],
  family: "llm",
  historical: true,
  summary: "Bidirectional Transformer encoder pretrained with masked language modeling; its denoising objective informed the T5 pretraining study.",
  date: reported("2018-10-11", src("devlin2018bert", "arXiv v1")),
  parents: [
    { parent: "transformer-2017", relation: "built-on", sources: [src("devlin2018bert", "Section 3: BERT; Model Architecture")] }
  ],
  links: {
    paper: "https://arxiv.org/abs/1810.04805",
    video: {
      url: "https://www.youtube.com/watch?v=u91645MFytY",
      title: "Kaggle Coffee Chat: Jacob Devlin (Google Researcher, BERT author) | Kaggle",
      channel: "Kaggle",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
