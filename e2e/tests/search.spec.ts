import type { Page } from '@playwright/test'
import { createItem, createProject, uniqueName } from '../lib/api'
import { addFromPalette, canvasNode, editNodeText, waitForEditor } from '../lib/canvas'
import { expect, test } from '../lib/test'

const searchInput = (page: Page) =>
  page.getByRole('combobox', { name: 'Search projects and items' })

const result = (page: Page, name: string) =>
  page.getByRole('dialog', { name: 'Search' }).getByRole('option', { name })

const openWithShortcut = async (page: Page) => {
  await page.keyboard.press('Control+k')
  await expect(searchInput(page)).toBeFocused()
}

test('projects and items are found and opened from the search', async ({ page }) => {
  const project = await createProject(page.request)
  const first = await createItem(page.request, project.id, 'FLOWCHART')
  const second = await createItem(page.request, project.id, 'FLOWCHART')

  // From the sidebar to a project
  await page.goto('/')
  await page.getByRole('button', { name: 'Search' }).click()
  await expect(searchInput(page)).toBeFocused()
  await searchInput(page).fill(project.name)
  await result(page, project.name).click()
  await expect(page).toHaveURL(`/projects/${project.id}`)
  await expect(searchInput(page)).toBeHidden()

  // With the keyboard alone to an item
  await openWithShortcut(page)
  await expect(searchInput(page)).toHaveValue('')
  await searchInput(page).fill(first.name)
  await expect(result(page, first.name)).toBeVisible()
  await page.keyboard.press('Enter')
  await waitForEditor(page)
  await expect(page).toHaveURL(`/item/${first.id}`)
  await addFromPalette(page, 'Process')
  await editNodeText(page, 'Process', 'Only in the first')

  // Straight to another item, which must not show or take over the content of the first
  await openWithShortcut(page)
  await searchInput(page).fill(second.name)
  await result(page, second.name).click()
  await expect(page).toHaveURL(`/item/${second.id}`)
  await waitForEditor(page)
  await expect(canvasNode(page, 'Process: Only in the first')).toHaveCount(0)
  await addFromPalette(page, 'Decision')
  await editNodeText(page, 'Decision', 'Only in the second')

  await openWithShortcut(page)
  await searchInput(page).fill(first.name)
  await result(page, first.name).click()
  await expect(page).toHaveURL(`/item/${first.id}`)
  await expect(canvasNode(page, 'Process: Only in the first')).toBeVisible()
  await expect(canvasNode(page, 'Decision: Only in the second')).toHaveCount(0)

  // Back leads to the project, not through the items visited before
  await page.getByRole('link', { name: 'Back to project' }).click()
  await expect(page).toHaveURL(`/projects/${project.id}`)
})

test('the search closes with Escape and says when nothing matches', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Search' })).toBeVisible()
  await openWithShortcut(page)
  await searchInput(page).fill(uniqueName('Missing'))
  await expect(page.getByText('No results for')).toBeVisible()

  await page.keyboard.press('Escape')
  await expect(searchInput(page)).toBeHidden()
})

test('a private project and its items are not found by outsiders', async ({
  page,
  collaborator,
}) => {
  const name = uniqueName('Secret')
  const project = await createProject(page.request, { name, isForAllUsers: false })
  await createItem(page.request, project.id, 'DOCUMENT', `${name} notes`)

  await page.goto('/')
  await page.getByRole('button', { name: 'Search' }).click()
  await searchInput(page).fill(name)
  await expect(result(page, `${name} notes`)).toBeVisible()

  await collaborator.goto('/')
  await collaborator.getByRole('button', { name: 'Search' }).click()
  await searchInput(collaborator).fill(name)
  await expect(collaborator.getByText('No results for')).toBeVisible()
})
