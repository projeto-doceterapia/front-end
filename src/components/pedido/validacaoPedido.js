function hojeISO(hoje) {
  return `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`
}

export function errosClienteEntrega({ cliente, dados }, hoje = new Date()) {
  const erros = {}
  if (!cliente) erros.cliente = 'Escolha um cliente.'
  if (!dados.dataEntrega) erros.dataEntrega = 'Escolha a data de entrega.'
  else if (dados.dataEntrega < hojeISO(hoje)) erros.dataEntrega = 'Escolha uma data de hoje em diante.'
  if (dados.formaEntrega === 'ENTREGA' && !dados.enderecoEntrega.trim()) erros.enderecoEntrega = 'Informe o endereço de entrega.'
  return erros
}
