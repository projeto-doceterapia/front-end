function digitosComPais(telefone) {
  const digitos = String(telefone || '').replace(/\D/g, '')
  if (!digitos) return ''
  return digitos.startsWith('55') && digitos.length >= 12 ? digitos : `55${digitos}`
}

export function linkTelefone(telefone) {
  const digitos = digitosComPais(telefone)
  return digitos ? `tel:+${digitos}` : null
}

export function linkWhatsApp(telefone) {
  const digitos = digitosComPais(telefone)
  return digitos ? `https://wa.me/${digitos}` : null
}

// Masks as the user types: (11) 90000-0000 for mobiles, (11) 3000-0000 for landlines; a leading 55 country code is dropped.
export function formatarTelefone(valor) {
  let digitos = String(valor || '').replace(/\D/g, '')
  if (digitos.length > 11 && digitos.startsWith('55')) digitos = digitos.slice(2)
  digitos = digitos.slice(0, 11)
  if (digitos.length <= 2) return digitos ? `(${digitos}` : ''
  const ddd = digitos.slice(0, 2)
  const numero = digitos.slice(2)
  const corte = digitos.length === 11 ? 5 : 4
  if (numero.length <= corte) return `(${ddd}) ${numero}`
  return `(${ddd}) ${numero.slice(0, corte)}-${numero.slice(corte)}`
}

export function telefoneCompleto(telefone) {
  const digitos = String(telefone || '').replace(/\D/g, '').length
  return digitos === 10 || digitos === 11
}
