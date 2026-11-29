import { expect, test } from '@playwright/test'
import { simularApi } from './support/apiFalsa'

test.use({ viewport: { width: 1440, height: 900 } })

function amanha() {
  const data = new Date()
  data.setDate(data.getDate() + 1)
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`
}

async function abrirTela(page, tela) {
  await page.getByRole('navigation', { name: 'Navegação principal' }).getByRole('button', { name: tela, exact: true }).click()
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
}

test('a FUNCIONARIA vê o pagamento do pedido e registra o sinal', async ({ page }) => {
  await simularApi(page, { logado: true, dados: 'exemplo', perfil: 'FUNCIONARIA' })
  await page.goto('/')
  await abrirTela(page, 'Histórico')
  // The sample order waiting for the deposit is due tomorrow, past the default period.
  await page.getByLabel('Até').fill(amanha())
  await page.getByRole('button', { name: 'Aplicar' }).click()
  await page.getByRole('button', { name: 'Ver pedido #0104' }).click()

  const pagamento = page.getByRole('dialog', { name: 'Pedido #0104' }).getByRole('region', { name: 'Pagamento' })
  await expect(pagamento).toContainText('R$')
  await expect(pagamento).toContainText('Sinal (50%)')
  await pagamento.getByLabel('Forma de pagamento do sinal').selectOption('PIX')

  const requisicao = page.waitForRequest((pedido) => pedido.url().endsWith('/pagamentos/104/registrar-sinal'))
  await pagamento.getByRole('button', { name: 'Registrar sinal' }).click()
  expect((await requisicao).postDataJSON()).toEqual({ formaPagamento: 'PIX' })
  await expect(page.getByText('Sinal registrado. Pedido aguardando produção.')).toBeVisible()
  await expect(pagamento).toContainText(/Pago em \d{2}\/\d{2}\/\d{4} via Pix/)
})
