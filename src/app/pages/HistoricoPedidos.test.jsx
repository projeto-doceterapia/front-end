import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import ToastProvider from '../../components/feedback/ToastProvider'
import useSessao from '../../components/sessao/useSessao'
import HistoricoPedidos from './HistoricoPedidos'
import api from '../../services/api'

vi.mock('../../services/api', () => ({ default: { get: vi.fn(), put: vi.fn() } }))
vi.mock('../../components/sessao/useSessao', () => ({ default: vi.fn() }))

const PEDIDOS = [
  { idPedido: 41, nomeCliente: 'Cliente Exemplo', telefoneCliente: '+55 11 90000-0001', clienteId: 3, tipoPedido: 'PEDIDO_CONFIRMADO', statusPedido: 'ESPERANDO_FAZER', dataEntrega: '2026-11-10', formaEntrega: 'RETIRADA' },
  { idPedido: 42, nomeCliente: 'Cliente Teste', clienteId: 4, tipoPedido: 'PEDIDO_CONFIRMADO', statusPedido: 'ENTREGUE', dataEntrega: '2026-11-05', formaEntrega: 'RETIRADA' },
]
const PAGAMENTOS = [{ pedidoId: 42, statusPagamento: 'PAGO_INTEGRAL', valorTotal: 80, formaPagamentoRestante: 'PIX' }]
const CLIENTES = [{ idCliente: 3, nome: 'Cliente Exemplo' }, { idCliente: 4, nome: 'Cliente Teste' }]

function responder() {
  api.get.mockImplementation((url) => {
    if (url === '/pedidos') return Promise.resolve({ data: PEDIDOS })
    if (url === '/pagamentos') return Promise.resolve({ data: PAGAMENTOS })
    if (url === '/clientes') return Promise.resolve({ data: CLIENTES })
    return Promise.resolve({ data: [] })
  })
}

function renderizar() {
  useSessao.mockReturnValue({ ehDona: true })
  render(<ToastProvider><HistoricoPedidos onNewOrder={vi.fn()} /></ToastProvider>)
}

describe('HistoricoPedidos', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 10, 16, 10))
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.clearAllMocks()
  })

  it('não mostra o atalho do WhatsApp na tabela', async () => {
    responder()
    renderizar()
    await screen.findByRole('button', { name: 'Ver pedido #0041' })
    expect(screen.queryByRole('link', { name: /WhatsApp/ })).not.toBeInTheDocument()
  })

  it('abre dos últimos 90 dias até os próximos 60', async () => {
    responder()
    renderizar()
    await screen.findByRole('button', { name: 'Ver pedido #0041' })
    expect(api.get).toHaveBeenCalledWith('/pedidos', expect.objectContaining({ params: { de: '2026-08-18', ate: '2027-01-15' } }))
    expect(api.get).toHaveBeenCalledWith('/pagamentos', expect.objectContaining({ params: { pedidoId: '41,42' } }))
  })

  it('amplia o período e volta à página 1', async () => {
    const pedidos = Array.from({ length: 10 }, (_, indice) => ({ ...PEDIDOS[0], idPedido: indice + 1 }))
    api.get.mockImplementation((url) => Promise.resolve({ data: url === '/pedidos' ? pedidos : [] }))
    renderizar()
    fireEvent.click(await screen.findByRole('button', { name: 'Próxima página' }))
    expect(screen.getByText('9-10 de 10 pedidos')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('De'), { target: { value: '2026-01-01' } })
    fireEvent.change(screen.getByLabelText('Até'), { target: { value: '2026-12-31' } })
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }))
    expect(await screen.findByText('1-8 de 10 pedidos')).toBeInTheDocument()
    expect(api.get).toHaveBeenCalledWith('/pedidos', expect.objectContaining({ params: { de: '2026-01-01', ate: '2026-12-31' } }))
    expect(screen.getByText('Mostrando entregas de 01/01/2026 a 31/12/2026')).toBeInTheDocument()
  })

  it('mostra a mensagem de erro do servidor', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    api.get.mockImplementation((url) => url === '/pedidos'
      ? Promise.reject({ response: { status: 400, data: { message: 'O período máximo por consulta é de 366 dias.' } } })
      : Promise.resolve({ data: [] }))
    renderizar()
    expect(await screen.findByText('O período máximo por consulta é de 366 dias.')).toHaveAttribute('role', 'alert')
    expect(screen.queryByText(/Nenhum pedido/)).not.toBeInTheDocument()
  })

  it('mostra estado vazio com o período', async () => {
    api.get.mockResolvedValue({ data: [] })
    renderizar()
    expect(await screen.findByText('Nenhum pedido com entrega entre 18/08/2026 e 15/01/2027.')).toBeInTheDocument()
  })

  it('estados de carga', async () => {
    api.get.mockReturnValue(new Promise(() => {}))
    renderizar()
    expect(screen.getByText('Carregando pedidos...')).toHaveAttribute('role', 'status')
    expect(screen.queryByText('Nenhum pedido encontrado com esses filtros.')).not.toBeInTheDocument()
  })

  it('linha abre o detalhe', async () => {
    responder()
    renderizar()
    const linha = (await screen.findByRole('button', { name: 'Ver pedido #0041' })).closest('tr')
    expect(within(linha).queryByRole('button', { name: 'Iniciar produção' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Ver pedido #0042' }))
    const dialogo = screen.getByRole('dialog', { name: 'Pedido #0042' })
    expect(dialogo).toHaveTextContent('Entregue')
    expect(dialogo).toHaveTextContent('Pago')
  })

  it('filtro por ESPERANDO_FAZER', async () => {
    responder()
    renderizar()
    await screen.findByRole('button', { name: 'Ver pedido #0041' })
    fireEvent.click(screen.getByRole('button', { name: /^Aguardando produção/ }))
    expect(screen.getByRole('button', { name: 'Ver pedido #0041' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Ver pedido #0042' })).not.toBeInTheDocument()
  })

  it('selo de pagamento e forma do pagamento', async () => {
    responder()
    renderizar()
    const linha = (await screen.findByRole('button', { name: 'Ver pedido #0042' })).closest('tr')
    expect(within(linha).getByText('Pago integralmente')).toBeInTheDocument()
    expect(within(linha).getByText('Pago R$ 80,00 de R$ 80,00')).toBeInTheDocument()
    expect(linha.querySelector('.payment-progress')).toHaveClass('completo')
  })

  it('editar pela linha atualiza a tabela', async () => {
    responder()
    api.put.mockResolvedValue({ data: { ...PEDIDOS[0], dataEntrega: '2026-11-12' } })
    renderizar()
    fireEvent.click(await screen.findByRole('button', { name: 'Editar pedido #0041' }))
    fireEvent.change(screen.getByLabelText('Data de entrega'), { target: { value: '2026-11-12' } })
    fireEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(within(screen.getByRole('button', { name: 'Ver pedido #0041' }).closest('tr')).getAllByText('12/11').length).toBeGreaterThan(0)
    expect(screen.queryByRole('button', { name: 'Editar pedido #0042' })).not.toBeInTheDocument()
  })

  it('a FUNCIONARIA vê valor e pagamento', async () => {
    responder()
    useSessao.mockReturnValue({ ehDona: false })
    render(<ToastProvider><HistoricoPedidos onNewOrder={vi.fn()} /></ToastProvider>)
    const linha = (await screen.findByRole('button', { name: 'Ver pedido #0042' })).closest('tr')

    expect(screen.getByRole('columnheader', { name: 'Valor' })).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Pagamento' })).toBeInTheDocument()
    expect(linha).toHaveTextContent('R$')
  })

  it('indicadores seguem a ordem pedida e filtram a tabela', async () => {
    responder()
    renderizar()
    await screen.findByRole('button', { name: 'Ver pedido #0041' })
    const resumo = screen.getByLabelText('Resumo dos pedidos')
    expect(within(resumo).getAllByRole('button').map((botao) => botao.textContent)).toEqual([
      'Total de pedidos2',
      'Pedidos entregues1',
      'Pedidos cancelados0',
      'Orçamentos0',
    ])
    const entregues = within(resumo).getByRole('button', { name: /Pedidos entregues/ })
    fireEvent.click(entregues)
    expect(entregues).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByRole('button', { name: 'Ver pedido #0041' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ver pedido #0042' })).toBeInTheDocument()
    fireEvent.click(entregues)
    expect(screen.getByRole('button', { name: 'Ver pedido #0041' })).toBeInTheDocument()
  })

  it('sem a linha de período e com o breadcrumb de pedidos', async () => {
    responder()
    renderizar()
    await screen.findByRole('button', { name: 'Ver pedido #0041' })
    expect(screen.queryByText('Período:')).not.toBeInTheDocument()
    expect(document.querySelector('.breadcrumb')).toHaveTextContent('Pedidos › Histórico')
  })

  it('abre o detalhe do pedido recém-registrado, mesmo fora do período', async () => {
    api.get.mockImplementation((url) => {
      if (url === '/pedidos') return Promise.resolve({ data: PEDIDOS })
      if (url === '/pedidos/77') return Promise.resolve({ data: { ...PEDIDOS[0], idPedido: 77, statusPedido: 'ORCAMENTO', dataEntrega: '2027-06-01' } })
      return Promise.resolve({ data: [] })
    })
    useSessao.mockReturnValue({ ehDona: true })
    render(<ToastProvider><HistoricoPedidos pedidoInicial={77} onNewOrder={vi.fn()} /></ToastProvider>)
    expect(await screen.findByRole('dialog', { name: 'Pedido #0077' })).toBeInTheDocument()
  })
})
