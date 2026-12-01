import { numeroDecimal } from '../estoque/estoqueUtils'
import { margemParaEnvio } from './precificacaoUtils'

export const PRODUTO_INICIAL = {
  nome: '',
  fkCategoriaProduto: '',
  precoAtual: '',
  margemLucro: '',
  unidadeProducao: 'UNIDADE',
  status: 'ATIVO',
  quantidadeProduzida: 0,
  descricao: '',
}

function decimalParaCampo(valor) {
  return valor == null ? '' : String(valor).replace('.', ',')
}

export function formularioDe(produto) {
  return {
    nome: produto.nome,
    fkCategoriaProduto: produto.categoriaId,
    precoAtual: decimalParaCampo(produto.precoAtual),
    margemLucro: decimalParaCampo(produto.margemLucro),
    unidadeProducao: produto.unidadeProducao || 'UNIDADE',
    status: produto.status || 'ATIVO',
    quantidadeProduzida: produto.quantidadeProduzida ?? 0,
    descricao: produto.descricao || '',
  }
}

// The price accepts a comma or a dot as the decimal separator, like the margin field.
export function validarProduto(form) {
  const erros = {}
  if (!String(form.nome).trim()) erros.nome = 'Informe o nome do produto.'
  if (!form.fkCategoriaProduto) erros.fkCategoriaProduto = 'Escolha a categoria.'
  const preco = numeroDecimal(form.precoAtual)
  if (String(form.precoAtual).trim() === '' || !Number.isFinite(preco) || preco < 0) {
    erros.precoAtual = 'Informe o preço, por exemplo 4,50.'
  }
  const margem = margemParaEnvio(form.margemLucro)
  if (margem !== null && (!Number.isFinite(margem) || margem < 0)) {
    erros.margemLucro = 'Informe uma margem maior ou igual a zero.'
  }
  return erros
}

export function payloadDoProduto(form) {
  return {
    nome: form.nome,
    fkCategoriaProduto: Number(form.fkCategoriaProduto),
    precoAtual: numeroDecimal(form.precoAtual),
    margemLucro: margemParaEnvio(form.margemLucro),
    unidadeProducao: form.unidadeProducao,
    status: form.status,
    quantidadeProduzida: Number(form.quantidadeProduzida),
    descricao: form.descricao,
  }
}
