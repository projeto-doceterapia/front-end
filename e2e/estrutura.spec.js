import { expect, test } from '@playwright/test'
import { simularApi } from './support/apiFalsa'

test.use({ viewport: { width: 1440, height: 900 } })

async function abrir(page, tela) {
  await simularApi(page, { logado: true, dados: 'exemplo' })
  await page.goto('/')
  await page.getByRole('navigation', { name: 'Navegação principal' }).getByRole('button', { name: tela, exact: true }).click()
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
}

test('o menu lateral fica fixo enquanto a página rola', async ({ page }) => {
  await abrir(page, 'Histórico')
  await page.mouse.wheel(0, 600)
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0)

  const menu = await page.locator('.sidebar').boundingBox()
  expect(menu.y).toBe(0)
  expect(menu.height).toBeLessThanOrEqual(900)
  await expect(page.getByRole('button', { name: 'Recolher menu' })).toBeInViewport()
})

test('o calendário do mês cabe inteiro na tela em 1440 x 900', async ({ page }) => {
  await abrir(page, 'Agenda')
  await expect(page.getByRole('button', { name: /^Ver pedido/ }).first()).toBeVisible()
  const calendario = page.locator('.calendar-card')

  const caixa = await calendario.boundingBox()
  expect(caixa.y + caixa.height).toBeLessThanOrEqual(900)
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
})
