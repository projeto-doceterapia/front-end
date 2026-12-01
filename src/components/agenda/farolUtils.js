import { plural } from '../formatos'

export const NIVEIS_FAROL = {
  livre: { rotulo: 'Livre', classe: 'free' },
  pouca: { rotulo: 'Pouca demanda', classe: 'free' },
  quase: { rotulo: 'Quase cheio', classe: 'warning' },
  sobrecarregado: { rotulo: 'Sobrecarregado', classe: 'full' },
}

// Used when the work days cannot be read from the notification settings.
export const EXPEDIENTE_PADRAO = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY']

const DIAS_DA_SEMANA = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY']

export function farolConfigurado(farol) {
  return Boolean(farol?.limiteAmarelo && farol?.limiteVermelho)
}

// One rule feeds the day color, the day label, the legend and the KPIs so they never disagree.
export function nivelFarol(quantidade, farol) {
  if (!farolConfigurado(farol) || !quantidade) return null
  if (quantidade >= farol.limiteVermelho) return 'sobrecarregado'
  if (quantidade >= farol.limiteAmarelo) return 'quase'
  return 'pouca'
}

// An empty day is only free when it is a current or future work day; days off and past days stay neutral.
export function nivelDoDia({ quantidade, farol, data, hojeISO, expediente = EXPEDIENTE_PADRAO }) {
  if (quantidade || !farolConfigurado(farol)) return nivelFarol(quantidade, farol)
  const diaDaSemana = DIAS_DA_SEMANA[new Date(`${data}T12:00:00`).getDay()]
  if (data < hojeISO || !expediente.includes(diaDaSemana)) return null
  return 'livre'
}

export function dataISODoDia(ano, mes, dia) {
  return `${ano}-${String(mes + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`
}

export function hojeISO() {
  const hoje = new Date()
  return dataISODoDia(hoje.getFullYear(), hoje.getMonth(), hoje.getDate())
}

// Maps every day of the shown month to its level, the single source for the calendar and the day KPIs.
export function niveisDoMes({ mesExibido, pedidos, farol, expediente, hoje = hojeISO() }) {
  const ano = mesExibido.getFullYear()
  const mes = mesExibido.getMonth()
  const totalDias = new Date(ano, mes + 1, 0).getDate()
  const niveis = {}
  for (let dia = 1; dia <= totalDias; dia += 1) {
    const data = dataISODoDia(ano, mes, dia)
    const quantidade = pedidos.filter((pedido) => pedido.dataEntrega === data).length
    niveis[data] = nivelDoDia({ quantidade, farol, data, hojeISO: hoje, expediente })
  }
  return niveis
}

export function contarDiasPorNivel(niveis) {
  const contagem = { livreOuPouca: 0, quase: 0, sobrecarregado: 0 }
  niveis.forEach((nivel) => {
    if (nivel === 'livre' || nivel === 'pouca') contagem.livreOuPouca += 1
    if (nivel === 'quase') contagem.quase += 1
    if (nivel === 'sobrecarregado') contagem.sobrecarregado += 1
  })
  return contagem
}

function faixa(minimo, maximo) {
  if (minimo === maximo) return plural(minimo, 'pedido', 'pedidos')
  return `${minimo} a ${plural(maximo, 'pedido', 'pedidos')}`
}

export function faixasFarol(farol) {
  if (!farolConfigurado(farol)) return []
  const amarelo = Number(farol.limiteAmarelo)
  const vermelho = Number(farol.limiteVermelho)
  return [
    { nivel: 'livre', texto: '0 pedidos' },
    amarelo > 1 && { nivel: 'pouca', texto: faixa(1, amarelo - 1) },
    vermelho > amarelo && { nivel: 'quase', texto: faixa(amarelo, vermelho - 1) },
    { nivel: 'sobrecarregado', texto: `${vermelho} ou mais` },
  ].filter(Boolean)
}
