import { expect, test } from '@playwright/test'
import { simularApi } from './support/apiFalsa'

test.use({ viewport: { width: 1440, height: 900 } })

async function capturar(page, nome) {
  if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/${nome}.png` })
}

test('novo cliente pelo pedido volta com o cliente escolhido e o rascunho mantido', async ({ page }) => {
  await simularApi(page, { logado: true, dados: 'exemplo' })
  await page.goto('/')
  const menu = page.getByRole('navigation', { name: 'Navegação principal' })
  await menu.getByRole('button', { name: 'Registrar Pedido', exact: true }).click()

  const cliente = page.getByRole('combobox', { name: /^Cliente/ })
  await page.getByLabel(/^Data de entrega/).fill('2099-11-20')
  await cliente.focus()
  const opcoes = page.getByRole('listbox', { name: 'Clientes' }).getByRole('option')
  await expect(opcoes.first()).toContainText('Café Modelo Ltda.')
  await expect(opcoes).toHaveCount(5)
  await expect(opcoes.filter({ hasText: 'Diego Inativo' })).toHaveCount(0)
  await expect(opcoes.last()).toHaveText('Novo cliente')
  await capturar(page, '1-foco-vazio')

  await cliente.fill('90000-0002')
  await expect(opcoes).toHaveCount(2)
  await capturar(page, '2-filtrado')

  await cliente.fill('Joana Fictícia')
  await expect(opcoes).toHaveCount(1)
  await capturar(page, '3-sem-resultado')
  await cliente.press('ArrowDown')
  await cliente.press('Enter')

  const dialogo = page.getByRole('dialog', { name: 'Novo cliente' })
  await expect(dialogo.getByLabel('Nome')).toHaveValue('Joana Fictícia')
  await capturar(page, '4-dialogo-preenchido')
  await dialogo.getByLabel('Telefone').fill('+55 11 90000-0099')
  await dialogo.getByLabel(/^Endereço/).fill('Rua Exemplo, 99, Centro, São Paulo - SP')
  await dialogo.getByRole('button', { name: 'Salvar cliente' }).click()

  await expect(page.getByRole('heading', { name: 'Registrar Pedido' })).toBeVisible()
  await expect(cliente).toHaveValue('Joana Fictícia')
  await expect(page.getByLabel(/^Data de entrega/)).toHaveValue('2099-11-20')
  await expect(page.getByText('Pedido em andamento recuperado')).toHaveCount(0)
  await capturar(page, '5-volta-com-cliente')

  await menu.getByRole('button', { name: 'Estoque', exact: true }).click()
  await menu.getByRole('button', { name: 'Registrar Pedido', exact: true }).click()
  await expect(page.getByText('Pedido em andamento recuperado')).toBeVisible()
  await expect(cliente).toHaveValue('Joana Fictícia')
  const limpar = page.getByRole('button', { name: 'Limpar formulário e começar do zero' })
  await expect(limpar).toBeVisible()
  await capturar(page, '6-rascunho-recuperado')
  await limpar.hover()
  await capturar(page, '7-limpar-dica')
  await limpar.click()
  await expect(cliente).toHaveValue('')
  await expect(page.getByText('Pedido em andamento recuperado')).toHaveCount(0)
})
