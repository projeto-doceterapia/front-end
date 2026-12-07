import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import ResumoAgenda from './ResumoAgenda'
import useSessao from '../sessao/useSessao'

vi.mock('../sessao/useSessao', () => ({ default: vi.fn() }))

const PEDIDOS = [
  { idPedido: 1, statusPedido: 'AGUARDANDO_SINAL' },
  { idPedido: 2, statusPedido: 'EM_PRODUCAO' },
  { idPedido: 3, statusPedido: 'ESPERANDO_FAZER' },
  { idPedido: 4, statusPedido: 'ESPERANDO_FAZER' },
]

describe('ResumoAgenda por perfil', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('mostra Limites de lotação para a DONA', () => {
    useSessao.mockReturnValue({ perfil: 'DONA', ehDona: true })
    const aoConfigurarFarol = vi.fn()
    render(<ResumoAgenda pedidos={PEDIDOS} aoConfigurarFarol={aoConfigurarFarol} />)

    fireEvent.click(screen.getByRole('button', { name: /Limites de lotação/ }))
    expect(aoConfigurarFarol).toHaveBeenCalled()
  })

  it('oculta Limites de lotação para a FUNCIONARIA e mantém os números', () => {
    useSessao.mockReturnValue({ perfil: 'FUNCIONARIA', ehDona: false })
    render(<ResumoAgenda pedidos={PEDIDOS} aoConfigurarFarol={vi.fn()} />)

    expect(screen.queryByRole('button', { name: /Limites de lotação/ })).not.toBeInTheDocument()
    expect(screen.getByText('no mês')).toBeInTheDocument()
  })

  it('separa pedidos e dias com a unidade em cada valor', () => {
    useSessao.mockReturnValue({ perfil: 'DONA', ehDona: true })
    const pedidos = [...PEDIDOS, { idPedido: 5, statusPedido: 'ENTREGUE' }]
    const niveis = { a: 'livre', b: 'pouca', c: 'quase', d: 'sobrecarregado', e: null }
    render(<ResumoAgenda pedidos={pedidos} niveis={niveis} aoConfigurarFarol={vi.fn()} />)

    expect(screen.getByRole('region', { name: 'Pedidos do mês' })).toHaveTextContent('5 pedidos no mês')
    expect(screen.getByRole('region', { name: 'Pedidos do mês' })).toHaveTextContent('1/5 pedidos entregues')
    const dias = screen.getByRole('region', { name: 'Dias do mês' })
    expect(dias).toHaveTextContent('2 dias livres ou com pouca demanda')
    expect(dias).toHaveTextContent('1 dia quase cheio')
    expect(dias).toHaveTextContent('1 dia sobrecarregado')
  })
})
