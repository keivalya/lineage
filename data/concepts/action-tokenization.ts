import { defineConcept, src } from '@/schema/define'

export default defineConcept({
  id: 'action-tokenization',
  name: 'Action tokenization',
  aliases: ['action tokenizer', 'action bins', 'binning', 'FAST tokenization', 'binning vs FAST'],
  definition:
    'Action tokenization turns continuous robot actions into discrete tokens a language model can predict, by binning each step or compressing whole chunks as FAST does.',
  explainer: 'action-tokenization',
  related: ['fast', 'action-chunking'],
  sources: [
    src('pertsch2025fast', '§III', 'The goal of action tokenization is to define a mapping'),
    src('pertsch2025fast', '§III', 'The most commonly used approach for action tokenization is a simple binning'),
    src('pertsch2025fast', '§V-B', 'We use the discrete cosine transform to design FAST'),
  ],
})
