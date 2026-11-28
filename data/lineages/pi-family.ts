import { defineLineage } from '@/schema/define'

export default defineLineage({
  id: 'pi-family',
  name: 'π',
  label: 'π family',
  orgs: ['physical-intelligence'],
  spine: ['pi0', 'pi0-fast', 'pi05'],
})
