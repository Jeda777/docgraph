import { describe, expect, it } from 'vitest'
import { getResultPath, toResultGroups } from './search-results.helpers'

const project = { id: 'p1', name: 'Shop', isArchived: false }
const item = {
  id: 'i1',
  name: 'Orders',
  type: 'FLOWCHART' as const,
  projectId: 'p1',
  projectName: 'Shop',
  isArchived: false,
}

describe('toResultGroups', () => {
  it('lists projects before items', () => {
    expect(toResultGroups({ projects: [project], items: [item] })).toEqual([
      { label: 'Projects', items: [{ kind: 'project', ...project }] },
      { label: 'Items', items: [{ kind: 'item', ...item }] },
    ])
  })

  it('leaves out empty groups', () => {
    expect(toResultGroups({ projects: [], items: [item] }).map(({ label }) => label)).toEqual([
      'Items',
    ])
    expect(toResultGroups({ projects: [], items: [] })).toEqual([])
  })
})

describe('getResultPath', () => {
  it('points at the page of the result', () => {
    expect(getResultPath({ kind: 'project', ...project })).toBe('/projects/p1')
    expect(getResultPath({ kind: 'item', ...item })).toBe('/item/i1')
  })
})
