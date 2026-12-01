import { SEARCH_RESULTS_LIMIT, type SearchOutput } from '@docgraph/common/schemas'
import { beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../../app'
import {
  actorOf,
  addMember,
  createItem,
  createProject,
  createUser,
  migrateTestDb,
  resetTestDb,
  sessionCookieFor,
} from '../../test/db'
import { search } from './service'

const app = createApp()

const request = async (userId: string, query: string) =>
  app.request(`/api/search?${new URLSearchParams({ query })}`, {
    headers: await sessionCookieFor(userId),
  })

const searchAs = async (userId: string, query: string) => {
  const res = await request(userId, query)
  expect(res.status).toBe(200)
  return (await res.json()) as SearchOutput
}

const namesOf = (rows: { name: string }[]) => rows.map((row) => row.name)

beforeEach(async () => {
  await migrateTestDb()
  await resetTestDb()
})

describe('GET /api/search', () => {
  it('requires a session', async () => {
    const res = await app.request('/api/search?query=a')

    expect(res.status).toBe(401)
  })

  it.each([
    ['empty', ''],
    ['blank', '   '],
    ['too long', 'a'.repeat(256)],
  ])('rejects an %s query with 400', async (_, query) => {
    const user = await createUser()

    expect((await request(user.id, query)).status).toBe(400)
  })

  it('finds projects and items by a part of the name, ignoring case', async () => {
    const user = await createUser({ isAdmin: true })
    const project = await createProject({ name: 'Billing' })
    const item = await createItem(project.id, { name: 'Old BILLING flow', type: 'FLOWCHART' })
    await createItem(project.id, { name: 'Shipping' })

    expect(await searchAs(user.id, ' illin ')).toEqual({
      projects: [{ id: project.id, name: 'Billing', isArchived: false }],
      items: [
        {
          id: item.id,
          name: 'Old BILLING flow',
          type: 'FLOWCHART',
          projectId: project.id,
          projectName: 'Billing',
          isArchived: false,
        },
      ],
    })
  })

  it('matches every word of the query in any order', async () => {
    const user = await createUser({ isAdmin: true })
    const project = await createProject({ name: 'p' })
    await createItem(project.id, { name: 'User login flow' })
    await createItem(project.id, { name: 'User list' })

    expect(namesOf((await searchAs(user.id, 'flow  user')).items)).toEqual(['User login flow'])
  })

  it.each([
    ['%', '100% done'],
    ['_', 'snake_case'],
    ['\\', 'back\\slash'],
  ])('matches the LIKE special character %j literally', async (query, name) => {
    const user = await createUser({ isAdmin: true })
    await createProject({ name: 'plain' })
    await createProject({ name })

    expect(namesOf((await searchAs(user.id, query)).projects)).toEqual([name])
  })

  it('returns only what the user may see', async () => {
    const user = await createUser()
    for (const name of ['find hidden', 'find member', 'find shared']) {
      const project = await createProject({ name, isForAllUsers: name === 'find shared' })
      await createItem(project.id, { name: `${name} item` })
      // Another member must not make a project show up, or show up twice.
      await addMember(project.id, (await createUser()).id)
      if (name === 'find member') await addMember(project.id, user.id)
    }

    const { projects, items } = await searchAs(user.id, 'find')

    expect(namesOf(projects)).toEqual(['find member', 'find shared'])
    expect(namesOf(items)).toEqual(['find member item', 'find shared item'])
  })

  it('lists names starting with the query first and archived rows last', async () => {
    const user = await createUser({ isAdmin: true })
    const active = await createProject({ name: 'active' })
    const archived = await createProject({ name: 'map archived', isArchived: true })
    await createProject({ name: 'A map' })
    await createProject({ name: 'Map' })
    await createItem(active.id, { name: 'map archived', isArchived: true })
    await createItem(archived.id, { name: 'map in archived' })
    await createItem(active.id, { name: 'A map' })
    await createItem(active.id, { name: 'map' })

    const { projects, items } = await searchAs(user.id, 'map')

    expect(namesOf(projects)).toEqual(['Map', 'A map', 'map archived'])
    expect(items.map(({ name, isArchived }) => [name, isArchived])).toEqual([
      ['map', false],
      ['A map', false],
      ['map archived', true],
      ['map in archived', true],
    ])
  })

  it('limits the number of results of each kind', async () => {
    const user = await createUser({ isAdmin: true })
    for (let i = 0; i <= SEARCH_RESULTS_LIMIT; i++) {
      const project = await createProject({ name: `find ${i}` })
      await createItem(project.id, { name: `find ${i}` })
    }

    const { projects, items } = await searchAs(user.id, 'find')

    expect(projects).toHaveLength(SEARCH_RESULTS_LIMIT)
    expect(items).toHaveLength(SEARCH_RESULTS_LIMIT)
  })
})

describe('search', () => {
  it('stays within the scope of an API key', async () => {
    const user = await createUser({ isAdmin: true })
    const inScope = await createProject({ name: 'find in scope' })
    const outOfScope = await createProject({ name: 'find out of scope' })
    const item = await createItem(inScope.id, { name: 'find selected' })
    await createItem(inScope.id, { name: 'find other' })
    await createItem(outOfScope.id, { name: 'find outside' })

    const { projects, items } = await search(
      { query: 'find' },
      {
        ...actorOf(user),
        apiKeyRestrictions: {
          readOnly: true,
          projects: [{ projectId: inScope.id, itemIds: [item.id] }],
        },
      },
    )

    expect(namesOf(projects)).toEqual(['find in scope'])
    expect(namesOf(items)).toEqual(['find selected'])
  })
})
