const PREFIXOS_ENDERECO = /^(rua|av\.|avenida|travessa|alameda|praça|estrada|rodovia)(\s|$)/i
const SEPARADORES_NUMERO = /[\s.\-()]/g

function normalizar(texto) {
  return (texto || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

function digitos(texto) {
  return (texto || '').replace(/\D/g, '')
}

export function ordenarClientes(clientes) {
  return [...clientes].sort((a, b) => {
    const inativoA = a.status === 'INATIVO' ? 1 : 0
    const inativoB = b.status === 'INATIVO' ? 1 : 0
    if (inativoA !== inativoB) return inativoA - inativoB
    const pedidos = (b.totalPedidos ?? 0) - (a.totalPedidos ?? 0)
    if (pedidos) return pedidos
    return (a.nome || '').localeCompare(b.nome || '', 'pt-BR')
  })
}

export function filtrarClientes(clientes, termo) {
  const texto = normalizar(termo.trim())
  if (!texto) return clientes
  const numeros = digitos(termo)
  return clientes.filter((cliente) =>
    normalizar(cliente.nome).includes(texto) ||
    normalizar(cliente.endereco).includes(texto) ||
    (numeros && (digitos(cliente.telefone).includes(numeros) || digitos(cliente.cep).includes(numeros))))
}

// Owner decision: digit strings shorter than a phone that are not a CEP are treated as a name.
export function detectarCampoCliente(texto) {
  const valor = (texto || '').trim()
  const compacto = valor.replace(SEPARADORES_NUMERO, '')
  if (/^\d+$/.test(compacto)) {
    if (compacto.length === 8) return { campo: 'cep', valor: compacto }
    if (compacto.length >= 10 && compacto.length <= 13) return { campo: 'telefone', valor }
    return { campo: 'nome', valor }
  }
  if (/\d/.test(valor) || PREFIXOS_ENDERECO.test(valor)) return { campo: 'endereco', valor }
  return { campo: 'nome', valor }
}
