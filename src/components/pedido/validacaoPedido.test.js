import { describe, it, expect } from 'vitest'
import { errosClienteEntrega } from './validacaoPedido'

const HOJE = new Date(2026, 10, 25)
const CLIENTE = { idCliente: 1, nome: 'Cliente Exemplo' }
const DADOS = { dataEntrega: '2026-11-26', formaEntrega: 'RETIRADA', enderecoEntrega: '' }

describe('errosClienteEntrega', () => {
  it('aceita cliente escolhido com data futura', () => {
    expect(errosClienteEntrega({ cliente: CLIENTE, dados: DADOS }, HOJE)).toEqual({})
  })

  it('explica cada campo que falta', () => {
    const erros = errosClienteEntrega({ cliente: null, dados: { ...DADOS, dataEntrega: '', formaEntrega: 'ENTREGA' } }, HOJE)

    expect(Object.keys(erros)).toEqual(['cliente', 'dataEntrega', 'enderecoEntrega'])
  })

  it('recusa data no passado e aceita hoje', () => {
    const passado = errosClienteEntrega({ cliente: CLIENTE, dados: { ...DADOS, dataEntrega: '2026-11-24' } }, HOJE)
    const hoje = errosClienteEntrega({ cliente: CLIENTE, dados: { ...DADOS, dataEntrega: '2026-11-25' } }, HOJE)

    expect(passado.dataEntrega).toBe('Escolha uma data de hoje em diante.')
    expect(hoje).toEqual({})
  })
})
