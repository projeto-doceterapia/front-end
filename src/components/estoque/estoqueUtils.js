export const unidades = { KG: 'kg', G: 'g', L: 'L', ML: 'ml', UNIDADE: 'un.' }

export function nivelEstoque(insumo) {
  const minimo = Number(insumo.quantidadeMinima)
  const proporcao = minimo > 0 ? Number(insumo.quantidadeAtual) / minimo : 1
  return {
    proporcao,
    percentual: Math.round(Math.max(0, Math.min(1, proporcao)) * 100),
    status: proporcao <= 0.5 ? 'critico' : proporcao < 1 ? 'baixo' : 'normal',
  }
}

export const ROTULOS_NIVEL = { normal: 'Normal', baixo: 'Baixo', critico: 'Crítico' }

export function faltaParaMinimo(insumo) {
  return Math.max(0, Number(insumo.quantidadeMinima) - Number(insumo.quantidadeAtual))
}

export function sentidoMovimento(quantidadeMovida) {
  return Number(quantidadeMovida) < 0 ? { seta: '↓', rotulo: 'Saída', sinal: '−' } : { seta: '↑', rotulo: 'Entrada', sinal: '+' }
}

export function mensagemErro(erro, padrao) {
  const dados = erro.response?.data
  return typeof dados === 'string' && dados.length < 250 ? dados : dados?.message || dados?.mensagem || padrao
}

export function numeroDecimal(valor) {
  return Number(String(valor).replace(',', '.'))
}

export const GRUPOS_LISTA_COMPRAS = [
  { id: 'falta', titulo: 'Em falta' },
  { id: 'critico', titulo: 'Crítico' },
  { id: 'baixo', titulo: 'Baixo' },
]

// "Em falta" splits the critical level so items already at zero come first on the list.
export function grupoDeCompra(insumo) {
  if (Number(insumo.quantidadeAtual) <= 0) return 'falta'
  const { status } = nivelEstoque(insumo)
  return status === 'normal' ? null : status
}

export function montarListaCompras(insumos) {
  return GRUPOS_LISTA_COMPRAS.map((grupo) => ({
    ...grupo,
    itens: insumos
      .filter((insumo) => grupoDeCompra(insumo) === grupo.id)
      .map((insumo) => ({ ...insumo, comprar: faltaParaMinimo(insumo) }))
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
  })).filter((grupo) => grupo.itens.length > 0)
}

export const ITENS_POR_PAGINA = 20

export function paginar(itens, pagina, porPagina = ITENS_POR_PAGINA) {
  const totalPaginas = Math.max(1, Math.ceil(itens.length / porPagina))
  const atual = Math.min(Math.max(1, pagina), totalPaginas)
  return { itens: itens.slice((atual - 1) * porPagina, atual * porPagina), pagina: atual, totalPaginas }
}
