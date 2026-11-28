import { defineEmbodiment } from '@/schema/define'

export default defineEmbodiment({
  id: 'mobile-fibocom',
  name: 'Mobile Fibocom',
  aliases: [],
  category: 'mobile-manipulator',
  note: 'Two 6-DoF ARX arms on a holonomic base; 14-dimensional configuration and 17-dimensional action space (π0 paper, §V-C).',
})
