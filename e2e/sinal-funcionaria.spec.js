import { expect, test } from '@playwright/test'
import { simularApi } from './support/apiFalsa'

test.use({ viewport: { width: 1440, height: 900 } })

async function capturar(page, nome) {
  if (process.env.CAPTURAS) await page.screenshot({ path: `${process.env.CAPTURAS}/${nome}.png` })
}

function amanha() {
  const data = new Date()
  data.setDate(data.getDate() + 1)
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`
}

async function abrirPedidoAguardandoSinal(page, perfil) {
  await simularApi(page, { logado: true, dados: 'exemplo', perfil })
  await page.goto('/')
  await page.getByRole('navigation', { name: 'Navegação principal' }).getByRole('button', { name: 'Histórico', exact: true }).click()
  // The sample order waiting for the deposit is due tomorrow, past the default period.
  await page.getByLabel('Até').fill(amanha())
  await page.getByRole('button', { name: 'Aplicar' }).click()
  await page.getByRole('button', { name: 'Ver pedido #0104' }).click()
  return page.getByRole('dialog', { name: 'Pedido #0104' })
}

test('a FUNCIONARIA confirma o sinal sem ver valores', async ({ page }) => {
  const dialogo = await abrirPedidoAguardandoSinal(page, 'FUNCIONARIA')
  const sinal = dialogo.getByRole('region', { name: 'Sinal' })
  await expect(sinal).toContainText('Pendente')
  await expect(dialogo.getByRole('region', { name: 'Pagamento' })).toHaveCount(0)
  await expect(dialogo).not.toContainText('R$')
  await capturar(page, '1-funcionaria-antes')

  await sinal.getByRole('button', { name: 'Confirmar sinal recebido' }).click()
  await sinal.getByLabel('Forma de pagamento do sinal').selectOption('PIX')
  await expect(dialogo).not.toContainText('R$')
  await capturar(page, '2-funcionaria-confirmacao')

  const pedido = page.waitForRequest((requisicao) => requisicao.url().endsWith('/pagamentos/104/registrar-sinal'))
  await sinal.getByRole('button', { name: 'Confirmar', exact: true }).click()
  expect((await pedido).postDataJSON()).toEqual({ formaPagamento: 'PIX' })
  await expect(sinal).toContainText(/Recebido em \d{2}\/\d{2}\/\d{4} via Pix/)
  await expect(page.getByText('Sinal confirmado. Pedido aguardando produção.')).toBeVisible()
  await expect(dialogo).not.toContainText('R$')
  await capturar(page, '3-funcionaria-depois')
})

test('a DONA mantém o bloco de pagamento completo', async ({ page }) => {
  const dialogo = await abrirPedidoAguardandoSinal(page, 'DONA')
  await expect(dialogo.getByRole('region', { name: 'Pagamento' })).toContainText('R$')
  await expect(dialogo.getByRole('region', { name: 'Sinal' })).toHaveCount(0)
  await capturar(page, '4-dona')
})
