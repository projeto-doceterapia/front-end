import { expect, test } from '@playwright/test'
import { simularApi } from './support/apiFalsa'
import { textosSemContraste } from './support/contraste'

const TELAS = ['Agenda', 'Visão Geral', 'Produção', 'Clientes', 'Registrar Pedido', 'Histórico', 'Produtos', 'Estoque']

test.describe('Contraste mínimo dos textos', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  for (const tela of TELAS) {
    test(tela, async ({ page }) => {
      await simularApi(page, { logado: true, dados: 'exemplo' })
      await page.goto('/')
      await page.getByRole('navigation', { name: 'Navegação principal' }).getByRole('button', { name: tela, exact: true }).click()
      await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
      await page.waitForTimeout(300)

      expect(await textosSemContraste(page)).toEqual([])
    })
  }
})

// What staff must not see per screen; order and payment values stay visible to her.
const OCULTO_PARA_FUNCIONARIA = {
  'Agenda': [],
  'Visão Geral': [/Faturamento/, /Lucro/, /Margem/, /Ticket médio/, /Gastos/],
  'Produção': [/Custo/, /Margem/],
  'Clientes': [/Gasto total/],
  'Registrar Pedido': [/Custo/, /Margem/, /[Ss]ugerido/],
  'Histórico': [/Custo/, /Margem/],
  'Produtos': [/Custo/, /Margem/, /[Ss]ugerido/],
  'Estoque': [/R\$/, /Custo/],
}

const COM_VALORES_PARA_FUNCIONARIA = ['Agenda', 'Histórico', 'Produtos']

test.describe('Perfil FUNCIONARIA sem custos nem indicadores financeiros', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  for (const tela of TELAS) {
    test(tela, async ({ page }) => {
      await simularApi(page, { logado: true, dados: 'exemplo', perfil: 'FUNCIONARIA' })
      await page.goto('/')
      await page.getByRole('navigation', { name: 'Navegação principal' }).getByRole('button', { name: tela, exact: true }).click()
      await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
      await page.waitForTimeout(300)

      const conteudo = page.locator('main')
      for (const proibido of OCULTO_PARA_FUNCIONARIA[tela]) await expect(conteudo).not.toContainText(proibido)
      if (COM_VALORES_PARA_FUNCIONARIA.includes(tela)) await expect(conteudo).toContainText('R$')
      if (tela === 'Agenda') await expect(conteudo.locator('.orders-card footer')).not.toContainText('R$')
      expect(await textosSemContraste(page)).toEqual([])
    })
  }
})
