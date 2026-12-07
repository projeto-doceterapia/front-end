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

for (const [largura, altura] of [[1440, 900], [1366, 768]]) {
  test.describe(`Agenda em ${largura} x ${altura}`, () => {
    test.use({ viewport: { width: largura, height: altura } })

    test('cabe na tela sem rolar e o calendário preenche o espaço', async ({ page }) => {
      await abrir(page, 'Agenda')
      await expect(page.getByRole('button', { name: /^Ver pedido/ }).first()).toBeVisible()

      const medidas = await page.evaluate(() => {
        const caixa = (seletor) => document.querySelector(seletor).getBoundingClientRect()
        return {
          sobra: document.documentElement.scrollHeight - window.innerHeight,
          calendario: caixa('.calendar-card').bottom,
          grade: caixa('.calendar-grid').bottom,
          rodape: caixa('.calendar-footer').top,
          lista: getComputedStyle(document.querySelector('.order-list')).overflowY,
        }
      })
      expect(medidas.sobra).toBeLessThanOrEqual(0)
      expect(medidas.calendario).toBeLessThanOrEqual(altura)
      expect(Math.abs(medidas.rodape - medidas.grade)).toBeLessThanOrEqual(1)
      expect(medidas.lista).toBe('auto')
      await expect(page.locator('.calendar-grid')).toContainText('Sobrecarregado · 3 pedidos')
      await expect(page.locator('.calendar-grid')).not.toContainText('Ana Exemplo')
    })
  })
}

test('o botão do cabeçalho fica alinhado e com a altura da linha do título', async ({ page }) => {
  await abrir(page, 'Clientes')
  const titulo = await page.getByRole('heading', { level: 1 }).boundingBox()
  const botao = await page.getByRole('button', { name: 'Novo Cliente' }).boundingBox()
  expect(Math.abs(botao.y - titulo.y)).toBeLessThanOrEqual(1)
  expect(Math.abs(botao.height - titulo.height)).toBeLessThanOrEqual(1)
})
