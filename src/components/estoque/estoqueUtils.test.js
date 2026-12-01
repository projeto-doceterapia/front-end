import { describe, it, expect } from 'vitest'
import { faltaParaMinimo, grupoDeCompra, montarListaCompras, nivelEstoque, paginar, sentidoMovimento } from './estoqueUtils'

describe('estoqueUtils', () => {
  it('classifica crítico até metade do mínimo e baixo abaixo do mínimo', () => {
    expect(nivelEstoque({ quantidadeAtual: 1.5, quantidadeMinima: 3 }).status).toBe('critico')
    expect(nivelEstoque({ quantidadeAtual: 2.5, quantidadeMinima: 3.5 }).status).toBe('baixo')
    expect(nivelEstoque({ quantidadeAtual: 5, quantidadeMinima: 5 }).status).toBe('normal')
  })

  it('calcula quanto falta para o mínimo', () => {
    expect(faltaParaMinimo({ quantidadeAtual: 1.2, quantidadeMinima: 3 })).toBeCloseTo(1.8)
    expect(faltaParaMinimo({ quantidadeAtual: 8, quantidadeMinima: 3 })).toBe(0)
  })

  it('indica entrada e saída pelo sinal da quantidade', () => {
    expect(sentidoMovimento(10)).toEqual({ seta: '↑', rotulo: 'Entrada', sinal: '+' })
    expect(sentidoMovimento(-0.6)).toEqual({ seta: '↓', rotulo: 'Saída', sinal: '−' })
  })
})

describe('lista de compras', () => {
  const insumo = (idInsumo, nome, quantidadeAtual, quantidadeMinima) => ({ idInsumo, nome, quantidadeAtual, quantidadeMinima, unidade: 'KG' })

  it('agrupa em falta, crítico e baixo e deixa o normal de fora', () => {
    const lista = montarListaCompras([
      insumo(1, 'Açúcar', 0, 2), insumo(2, 'Leite', 1, 4), insumo(3, 'Cacau', 3, 4), insumo(4, 'Farinha', 5, 4),
    ])
    expect(lista.map((grupo) => [grupo.id, grupo.itens.map((item) => [item.nome, item.comprar])])).toEqual([
      ['falta', [['Açúcar', 2]]], ['critico', [['Leite', 3]]], ['baixo', [['Cacau', 1]]],
    ])
  })

  it('saldo negativo também conta como em falta', () => {
    expect(grupoDeCompra(insumo(1, 'Pote', -27, 10))).toBe('falta')
  })
})

describe('paginar', () => {
  it('fatia a página pedida e limita ao intervalo válido', () => {
    const itens = Array.from({ length: 45 }, (_, i) => i)
    expect(paginar(itens, 3)).toEqual({ itens: [40, 41, 42, 43, 44], pagina: 3, totalPaginas: 3 })
    expect(paginar(itens, 9).pagina).toBe(3)
    expect(paginar([], 1)).toEqual({ itens: [], pagina: 1, totalPaginas: 1 })
  })
})
