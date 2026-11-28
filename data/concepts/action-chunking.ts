import { defineConcept, src } from '@/schema/define'

export default defineConcept({
  id: 'action-chunking',
  name: 'Action chunking',
  aliases: ['action chunk', 'chunking', 'temporal ensembling', 'temporal ensemble'],
  definition:
    "Action chunking predicts a sequence of future actions from one observation and executes it in order, reducing the task's effective horizon; temporal ensembling averages overlapping chunks.",
  explainer: 'action-chunking',
  related: ['action-tokenization', 'flow-matching'],
  sources: [
    src('zhao2023learning', '§IV-A', 'the agent receives an observation'),
    src('zhao2023learning', '§IV-A', 'executes the actions in sequence'),
    src('zhao2023learning', '§IV-A', 'propose a temporal ensemble to combine these predictions'),
  ],
})
