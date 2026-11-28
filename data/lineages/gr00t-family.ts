import { defineLineage } from '@/schema/define'

export default defineLineage({
  id: 'gr00t-family',
  name: 'GR00T',
  label: 'GR00T family',
  orgs: ['nvidia'],
  spine: ['gr00t-n1'],
})
