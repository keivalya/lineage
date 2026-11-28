import { defineEmbodiment } from '@/schema/define'

export default defineEmbodiment({
  id: 'mobile-arx',
  name: 'Mobile ARX',
  aliases: [],
  category: 'mobile-manipulator',
  note: 'Mobile ALOHA-style platform: two 6-DoF ARX arms on a nonholonomic base; 14-dimensional configuration, 16-dimensional action space. π0 groups it with Mobile Trossen (π0 paper, §V-C).',
})
