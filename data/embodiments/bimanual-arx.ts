import { defineEmbodiment } from '@/schema/define'

export default defineEmbodiment({
  id: 'bimanual-arx',
  name: 'Bimanual ARX',
  aliases: ['Bi-ARX'],
  category: 'bimanual',
  note: 'Two 6-DoF ARX arms with two wrist cameras and one base camera; 14-dimensional configuration and action space (π0 paper, §V-C).',
})
