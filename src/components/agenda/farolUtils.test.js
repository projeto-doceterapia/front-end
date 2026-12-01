import { describe, it, expect } from 'vitest'
import { contarDiasPorNivel, faixasFarol, farolConfigurado, nivelDoDia, nivelFarol, niveisDoMes } from './farolUtils'

const FAROL = { limiteAmarelo: 3, limiteVermelho: 5 }

describe('farolUtils', () => {
  it('reconhece só farol com limites', () => {
    expect(farolConfigurado(null)).toBe(false)
    expect(farolConfigurado({})).toBe(false)
    expect(farolConfigurado(FAROL)).toBe(true)
  })

  it('classifica a quantidade de pedidos do dia', () => {
    expect(nivelFarol(0, FAROL)).toBeNull()
    expect(nivelFarol(2, FAROL)).toBe('pouca')
    expect(nivelFarol(3, FAROL)).toBe('quase')
    expect(nivelFarol(5, FAROL)).toBe('sobrecarregado')
    expect(nivelFarol(2, null)).toBeNull()
  })

  it('marca como livre só o dia de expediente sem pedidos a partir de hoje', () => {
    const base = { quantidade: 0, farol: FAROL, hojeISO: '2026-12-01', expediente: ['MONDAY', 'TUESDAY'] }
    expect(nivelDoDia({ ...base, data: '2026-12-07' })).toBe('livre')
    expect(nivelDoDia({ ...base, data: '2026-12-06' })).toBeNull()
    expect(nivelDoDia({ ...base, data: '2026-11-30' })).toBeNull()
    expect(nivelDoDia({ ...base, data: '2026-11-30', quantidade: 3 })).toBe('quase')
    expect(nivelDoDia({ ...base, data: '2026-12-07', farol: null })).toBeNull()
  })

  it('usa segunda a sábado quando o expediente não foi informado', () => {
    expect(nivelDoDia({ quantidade: 0, farol: FAROL, hojeISO: '2026-12-01', data: '2026-12-05' })).toBe('livre')
    expect(nivelDoDia({ quantidade: 0, farol: FAROL, hojeISO: '2026-12-01', data: '2026-12-06' })).toBeNull()
  })

  it('classifica todos os dias do mês exibido', () => {
    const niveis = niveisDoMes({ mesExibido: new Date(2026, 11, 1), pedidos: [{ dataEntrega: '2026-12-02' }], farol: FAROL, expediente: undefined, hoje: '2026-12-01' })
    expect(Object.keys(niveis)).toHaveLength(31)
    expect(niveis['2026-12-02']).toBe('pouca')
    expect(niveis['2026-12-03']).toBe('livre')
    expect(niveis['2026-12-06']).toBeNull()
  })

  it('conta os dias por nível juntando livre e pouca demanda', () => {
    expect(contarDiasPorNivel(['livre', 'pouca', null, 'quase', 'sobrecarregado', 'sobrecarregado']))
      .toEqual({ livreOuPouca: 2, quase: 1, sobrecarregado: 2 })
  })

  it('descreve as faixas da legenda com a mesma regra', () => {
    expect(faixasFarol(FAROL)).toEqual([
      { nivel: 'livre', texto: '0 pedidos' },
      { nivel: 'pouca', texto: '1 a 2 pedidos' },
      { nivel: 'quase', texto: '3 a 4 pedidos' },
      { nivel: 'sobrecarregado', texto: '5 ou mais' },
    ])
  })
})
