const DADOS_INICIAIS = {
  formaEntrega: 'RETIRADA',
  enderecoEntrega: '',
  cep: '',
  dataEntrega: '',
  anotacao: '',
}

export const RASCUNHO_VAZIO = Object.freeze({
  etapa: 1,
  cliente: null,
  textoCliente: '',
  itens: [],
  dados: DADOS_INICIAIS,
})

export function rascunhoVazio(rascunho) {
  return rascunho.etapa === 1 &&
    !rascunho.cliente &&
    !rascunho.textoCliente.trim() &&
    !rascunho.itens.length &&
    Object.entries(rascunho.dados).every(([campo, valor]) => valor === (DADOS_INICIAIS[campo] ?? ''))
}
