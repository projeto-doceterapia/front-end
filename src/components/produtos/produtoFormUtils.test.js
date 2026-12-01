import { describe, expect, it } from 'vitest'
import { PRODUTO_INICIAL, formularioDe, payloadDoProduto, validarProduto } from './produtoFormUtils'

const VALIDO = { ...PRODUTO_INICIAL, nome: 'Bolo Exemplo', fkCategoriaProduto: '1', precoAtual: '4,50' }

describe('produtoFormUtils', () => {
  it('aceita preço com vírgula ou ponto', () => {
    expect(validarProduto(VALIDO)).toEqual({})
    expect(validarProduto({ ...VALIDO, precoAtual: '4.5' })).toEqual({})
    expect(payloadDoProduto(VALIDO).precoAtual).toBe(4.5)
  })

  it('recusa preço vazio, negativo ou inválido', () => {
    expect(validarProduto({ ...VALIDO, precoAtual: '' }).precoAtual).toBeDefined()
    expect(validarProduto({ ...VALIDO, precoAtual: '-1' }).precoAtual).toBeDefined()
    expect(validarProduto({ ...VALIDO, precoAtual: 'abc' }).precoAtual).toBeDefined()
  })

  it('mostra o preço salvo com vírgula ao editar', () => {
    expect(formularioDe({ nome: 'Bolo', categoriaId: 1, precoAtual: 15.5, margemLucro: 40 }).precoAtual).toBe('15,5')
  })
})
