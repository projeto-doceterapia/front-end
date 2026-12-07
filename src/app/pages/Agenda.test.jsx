import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import renderComToast from '../../test/renderComToast'
import useSessao from '../../components/sessao/useSessao'
import Agenda from './Agenda'
import api from '../../services/api'

vi.mock('../../services/api', () => ({ default: { get: vi.fn(), post: vi.fn(), put: vi.fn() } }))
vi.mock('../../components/sessao/useSessao', () => ({ default: vi.fn() }))

const PEDIDOS = [
  { idPedido: 7, nomeCliente: 'Cliente Exemplo', tipoPedido: 'ENCOMENDA', statusPedido: 'EM_PRODUCAO', dataEntrega: '2026-11-18' },
]

function responder(pedidos = PEDIDOS) {
  api.get.mockImplementation((url) => Promise.resolve({ data: url === '/pedidos' ? pedidos : [] }))
}

function chamadasPedidos() {
  return api.get.mock.calls.filter(([url]) => url === '/pedidos').map(([, config]) => config.params)
}

function renderizar() {
  useSessao.mockReturnValue({ ehDona: true })
  renderComToast(<Agenda onNewOrder={vi.fn()} />)
}

describe('Agenda', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 10, 16, 10))
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.clearAllMocks()
  })

  it('abre com o mês atual sem cancelados', async () => {
    responder()
    renderizar()
    expect(await screen.findByText('1 pedido', { selector: '.day-order' })).toBeInTheDocument()
    expect(chamadasPedidos()).toEqual([{ de: '2026-11-01', ate: '2026-11-30', status: 'ORCAMENTO,AGUARDANDO_SINAL,ESPERANDO_FAZER,EM_PRODUCAO,AGUARDANDO_ENTREGA,ENTREGUE' }])
    expect(screen.getByRole('region', { name: 'Pedidos do mês' })).toHaveTextContent('1 pedido no mês')
    expect(screen.getByRole('button', { name: 'Novo Pedido' })).toBeInTheDocument()
  })

  it('abre o detalhe do pedido pelo cartão do dia', async () => {
    responder([{ ...PEDIDOS[0], dataEntrega: '2026-11-16' }])
    renderizar()
    fireEvent.click(await screen.findByRole('button', { name: 'Ver pedido #0007' }))

    const dialogo = screen.getByRole('dialog', { name: 'Pedido #0007' })
    expect(dialogo).toBeInTheDocument()
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Fechar' }))
    expect(screen.queryByRole('dialog', { name: 'Pedido #0007' })).not.toBeInTheDocument()
  })

  it('mostra carregamento', () => {
    api.get.mockReturnValue(new Promise(() => {}))
    renderizar()
    expect(screen.getByText('Carregando pedidos...')).toHaveAttribute('role', 'status')
    expect(document.querySelector('.agenda-layout')).toHaveAttribute('aria-busy', 'true')
  })

  it('mostra erro distinto do vazio', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    api.get.mockImplementation((url) => url === '/pedidos' ? Promise.reject(new Error('Network Error')) : Promise.resolve({ data: [] }))
    renderizar()
    expect(await screen.findByText(/^Não foi possível carregar os pedidos/)).toHaveAttribute('role', 'alert')
    expect(screen.queryByText(/Nenhum pedido com entrega/)).not.toBeInTheDocument()
  })

  it('carrega sozinho o mês exibido ao trocar de mês, sem filtro de período', async () => {
    responder()
    renderizar()
    await screen.findByText('1 pedido', { selector: '.day-order' })
    expect(screen.queryByRole('form', { name: 'Filtrar pedidos por período' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Carregar este mês' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Próximo mês' }))
    await waitFor(() => expect(chamadasPedidos()).toHaveLength(2))
    expect(chamadasPedidos()[1]).toEqual({ de: '2026-12-01', ate: '2026-12-31', status: 'ORCAMENTO,AGUARDANDO_SINAL,ESPERANDO_FAZER,EM_PRODUCAO,AGUARDANDO_ENTREGA,ENTREGUE' })

    fireEvent.click(screen.getByRole('button', { name: 'Hoje' }))
    await waitFor(() => expect(chamadasPedidos()).toHaveLength(3))
    expect(chamadasPedidos()[2]).toEqual({ de: '2026-11-01', ate: '2026-11-30', status: 'ORCAMENTO,AGUARDANDO_SINAL,ESPERANDO_FAZER,EM_PRODUCAO,AGUARDANDO_ENTREGA,ENTREGUE' })
  })

  it('descarta a resposta de um filtro antigo', async () => {
    let responderAntigo
    api.get.mockImplementation((url, config) => {
      if (url !== '/pedidos') return Promise.resolve({ data: [] })
      if (config.params.de === '2026-11-01') return new Promise((resolve) => { responderAntigo = resolve })
      return Promise.resolve({ data: [{ ...PEDIDOS[0], idPedido: 8, nomeCliente: 'Cliente Novo', dataEntrega: '2026-12-02' }] })
    })
    renderizar()
    fireEvent.click(screen.getByRole('button', { name: 'Próximo mês' }))
    fireEvent.click(screen.getByRole('button', { name: '2' }))
    expect(await screen.findByText('Cliente: Cliente Novo')).toBeInTheDocument()
    responderAntigo({ data: PEDIDOS })
    await Promise.resolve()
    expect(screen.queryByText('Cliente: Cliente Exemplo')).not.toBeInTheDocument()
  })
})
