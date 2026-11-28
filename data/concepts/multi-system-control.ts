import { defineConcept, src } from '@/schema/define'

export default defineConcept({
  id: 'multi-system-control',
  name: 'Multi-system control',
  aliases: ['dual-system control', 'dual system', 'System 1 and System 2', 'multi-rate control'],
  definition:
    'Multi-system control splits a policy into a slow vision-language system that interprets the scene and a faster action system that generates motor commands from its output.',
  explainer: 'multi-system-control',
  related: ['action-chunking'],
  sources: [
    src('nvidia2025gr00t', '§1', 'The System 2 reasoning module is a pre-trained Vision-Language Model'),
    src('nvidia2025gr00t', '§1', 'It generates closed-loop motor actions at a higher frequency (120Hz)'),
  ],
})
