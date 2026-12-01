import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import ToastProvider from '../../components/feedback/ToastProvider'
import useSessao from '../../components/sessao/useSessao'
import Producao from './Producao'
import api from '../../services/api'

vi.mock('../../services/api', () => ({ default: { get: vi.fn(), patch: vi.fn() } }))
vi.mock('../../components/sessao/useSessao', () => ({ default: vi.fn() }))

const PEDIDOS = [
  { idPedido: 42, nomeCliente: 'Cliente Exemplo', statusPedido: 'EM_PRODUCAO', dataEntrega: '2026-11-20', formaEntrega: 'RETIRADA' },
]

function responder(pedidos = PEDIDOS) {
  api.get.mockImplementation((url) => Promise.resolve({ data: url === '/pedidos' ? pedidos : [] }))
}

function renderizar() {
  useSessao.mockReturnValue({ ehDona: true })
  render(<ToastProvider><Producao onNewOrder={vi.fn()} /></ToastProvider>)
}

describe('Producao', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 10, 16, 10))
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.clearAllMocks()
  })

  it('estados de carga: carregando', () => {
    api.get.mockReturnValue(new Promise(() => {}))
    renderizar()
    expect(screen.getByText('Carregando pedidos...')).toHaveAttribute('role', 'status')
    expect(screen.queryByText('Nenhum pedido corresponde a este filtro.')).not.toBeInTheDocument()
  })

  it('mostra estado vazio com o período', async () => {
    responder([])
    renderizar()
    expect(await screen.findByText('Nenhum pedido com entrega entre 17/10/2026 e 23/11/2026.')).toBeInTheDocument()
    expect(screen.queryByText('Carregando pedidos...')).not.toBeInTheDocument()
    expect(api.get).not.toHaveBeenCalledWith('/itens-pedido', expect.anything())
    expect(api.get).not.toHaveBeenCalledWith('/pagamentos', expect.anything())
  })

  it('abre com as etapas ativas e as entregues de hoje − 30 a hoje + 7', async () => {
    responder()
    renderizar()
    await screen.findByRole('button', { name: 'Ver pedido #0042' })
    expect(api.get).toHaveBeenCalledWith('/pedidos', expect.objectContaining({
      params: { de: '2026-10-17', ate: '2026-11-23', status: 'AGUARDANDO_SINAL,ESPERANDO_FAZER,EM_PRODUCAO,AGUARDANDO_ENTREGA,ENTREGUE' },
    }))
    expect(api.get).toHaveBeenCalledWith('/itens-pedido', expect.objectContaining({ params: { pedidoId: '42' } }))
  })

  it('pagina localmente o recorte', async () => {
    const pedidos = Array.from({ length: 9 }, (_, indice) => ({ ...PEDIDOS[0], idPedido: indice + 1, dataEntrega: `2026-11-${String(indice + 10).padStart(2, '0')}` }))
    responder(pedidos)
    renderizar()
    expect(await screen.findByText('1-6 de 9 pedidos')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Próxima página' }))
    expect(screen.getByText('7-9 de 9 pedidos')).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /^Ver pedido/ })).toHaveLength(3)
  })

  it('indicadores seguem a ordem pedida e entregas de hoje mostram concluídas/total', async () => {
    responder([
      { ...PEDIDOS[0], idPedido: 1, statusPedido: 'ENTREGUE', dataEntrega: '2026-11-16' },
      { ...PEDIDOS[0], idPedido: 2, statusPedido: 'AGUARDANDO_ENTREGA', dataEntrega: '2026-11-16' },
      { ...PEDIDOS[0], idPedido: 3, statusPedido: 'ESPERANDO_FAZER', dataEntrega: '2026-11-18' },
    ])
    renderizar()
    await screen.findByRole('button', { name: 'Ver pedido #0002' })
    const indicadores = screen.getAllByRole('button', { pressed: false }).filter((botao) => botao.classList.contains('orders-summary-filter'))
    expect(indicadores.map((botao) => botao.textContent)).toEqual([
      'Entregas hoje (concluídas/total)1/2',
      'Prontos para entrega1',
      'Em produção0',
      'Aguardando produção1',
    ])
    expect(screen.queryByRole('button', { name: 'Ver pedido #0001' })).not.toBeInTheDocument()
  })

  it('indicador filtra a fila e um novo clique limpa o filtro', async () => {
    responder([
      { ...PEDIDOS[0], idPedido: 1, statusPedido: 'ENTREGUE', dataEntrega: '2026-11-16' },
      { ...PEDIDOS[0], idPedido: 2, statusPedido: 'AGUARDANDO_ENTREGA', dataEntrega: '2026-11-16' },
      { ...PEDIDOS[0], idPedido: 3, statusPedido: 'ESPERANDO_FAZER', dataEntrega: '2026-11-18' },
    ])
    renderizar()
    await screen.findByRole('button', { name: 'Ver pedido #0002' })
    const aguardando = screen.getByRole('button', { name: /Aguardando produção/ })
    fireEvent.click(aguardando)
    expect(aguardando).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getAllByRole('button', { name: /^Ver pedido/ }).map((botao) => botao.getAttribute('aria-label'))).toEqual(['Ver pedido #0003'])
    fireEvent.click(screen.getByRole('button', { name: /Entregas hoje/ }))
    expect(screen.getAllByRole('button', { name: /^Ver pedido/ })).toHaveLength(2)
    fireEvent.click(screen.getByRole('button', { name: /Entregas hoje/ }))
    expect(screen.getAllByRole('button', { name: /^Ver pedido/ })).toHaveLength(2)
    expect(screen.queryByLabelText('Aguardando sinal')).not.toBeInTheDocument()
  })

  it('estados de carga: erro', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    api.get.mockRejectedValue(new Error('Network Error'))
    renderizar()
    expect(await screen.findByText(/Não foi possível carregar os pedidos/)).toHaveAttribute('role', 'alert')
    expect(screen.queryByText('Nenhum pedido corresponde a este filtro.')).not.toBeInTheDocument()
  })

  it('seta abre o detalhe', async () => {
    responder()
    renderizar()
    const seta = await screen.findByRole('button', { name: 'Ver pedido #0042' })
    seta.focus()
    fireEvent.click(seta)

    const dialogo = screen.getByRole('dialog', { name: 'Pedido #0042' })
    expect(dialogo).toHaveTextContent('Cliente Exemplo')
    fireEvent.keyDown(dialogo, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(seta).toHaveFocus()
  })

  it('cartão reflete o avanço de fase', async () => {
    responder()
    api.patch.mockResolvedValue({ data: { ...PEDIDOS[0], statusPedido: 'AGUARDANDO_ENTREGA' } })
    renderizar()
    fireEvent.click(await screen.findByRole('button', { name: 'Marcar como pronto' }))
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Marcar como pronto?' })).getByRole('button', { name: 'Marcar como pronto' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Marcar como entregue' })).toBeInTheDocument())
    expect(screen.getAllByText('Aguardando entrega').length).toBeGreaterThan(0)
  })
})
