import { describe, expect, it } from 'vitest'
import { RASCUNHO_VAZIO, rascunhoVazio } from './rascunhoPedido'

describe('rascunhoVazio', () => {
  it('reconhece o rascunho inicial', () => {
    expect(rascunhoVazio(RASCUNHO_VAZIO)).toBe(true)
  })

  it.each([
    ['data', { dados: { ...RASCUNHO_VAZIO.dados, dataEntrega: '2099-01-10' } }],
    ['texto do cliente', { textoCliente: 'Cliente' }],
    ['itens', { itens: [{ produto: { idProduto: 1 }, quantidade: 1 }] }],
    ['etapa', { etapa: 2 }],
    ['campo de pagamento', { dados: { ...RASCUNHO_VAZIO.dados, formaPagamento: 'PIX' } }],
  ])('considera preenchido com %s', (_caso, mudanca) => {
    expect(rascunhoVazio({ ...RASCUNHO_VAZIO, ...mudanca })).toBe(false)
  })
})
