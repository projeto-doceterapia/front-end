import { expect, test } from '@playwright/test'
import { simularApi } from './support/apiFalsa'

for (const perfil of ['DONA', 'FUNCIONARIA']) {
  test(`atalho do WhatsApp na Produção para ${perfil}`, async ({ page }) => {
    await simularApi(page, { logado: true, dados: 'exemplo', perfil })
    await page.goto('/')
    await page.getByRole('navigation', { name: 'Navegação principal' }).getByRole('button', { name: 'Produção', exact: true }).click()

    const atalho = page.getByRole('link', { name: /^Conversar no WhatsApp com / }).first()
    await expect(atalho).toHaveAttribute('href', /^https:\/\/wa\.me\/55119000000\d{2}$/)
    await expect(atalho).toHaveAttribute('target', 'doceterapia-whatsapp')
  })
}
