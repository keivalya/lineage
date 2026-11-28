import { defineEmbodiment } from '@/schema/define'

export default defineEmbodiment({
  id: 'bimanual-agilex',
  name: 'Bimanual AgileX',
  aliases: ['Bi-AgileX'],
  category: 'bimanual',
  note: 'Two 6-DoF AgileX arms with two wrist cameras and one base camera; 14-dimensional configuration and action space. π0 groups it with Bimanual ARX (π0 paper, §V-C).',
})
