import { defineLineage } from '@/schema/define'

export default defineLineage({
  id: 'rt-family',
  name: 'RT',
  label: 'RT family',
  orgs: ['google', 'google-deepmind'],
  spine: ['rt-1', 'rt-2'],
})
