import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import ToastProvider from '../feedback/ToastProvider'
import useSessao from '../sessao/useSessao'
import DetalhePedido from './DetalhePedido'

vi.mock('../sessao/useSessao', () => ({ default: vi.fn() }))
vi.mock('../../services/api', () => ({ default: { patch: vi.fn() } }))

const PEDIDO = {
  idPedido: 42,
  clienteId: 3,
  nomeCliente: 'Cliente Exemplo',
  statusPedido: 'EM_PRODUCAO',
  formaEntrega: 'ENTREGA',
  enderecoEntrega: 'Rua Exemplo, 100',
  dataEntrega: '2026-11-20',
  anotacao: 'Sem lactose',
}
const ITENS = [{ idProdutoPedido: 1, fkPedido: 42, fkProduto: 9, quantidade: 2, valorTotal: 80 }]
const PRODUTOS = [{ idProduto: 9, nome: 'Bolo de cenoura' }]
const PAGAMENTO = { pedidoId: 42, statusPagamento: 'AGUARDANDO_PAGAMENTO', valorTotal: 80, valorSinal: 40, valorRestante: 40, formaPagamentoSinal: 'PIX', dataPagamentoSinal: '2026-11-10' }

function renderizar(pedido = PEDIDO, { ehDona = true, onFechar = vi.fn() } = {}) {
  useSessao.mockReturnValue({ ehDona })
  render(
    <ToastProvider>
      <DetalhePedido pedido={pedido} clientes={[]} itens={ITENS} produtos={PRODUTOS} pagamento={PAGAMENTO} onFechar={onFechar} onPedidoAtualizado={vi.fn()} onEditar={vi.fn()} onCancelar={vi.fn()} />
    </ToastProvider>,
  )
  return onFechar
}

describe('DetalhePedido', () => {
  afterEach(() => vi.clearAllMocks())

  it('mostra dados, itens, pagamento e fase', () => {
    renderizar()
    const dialogo = screen.getByRole('dialog', { name: 'Pedido #0042' })
    expect(dialogo).toHaveTextContent('Cliente Exemplo')
    expect(dialogo).toHaveTextContent('Rua Exemplo, 100')
    expect(dialogo).toHaveTextContent('Bolo de cenoura ×2')
    expect(dialogo).toHaveTextContent('Sinal pago, restante pendente')
    expect(dialogo).toHaveTextContent('Em produção')
    expect(screen.getByRole('button', { name: 'Marcar como pronto' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Pedido #0042' })).toHaveFocus()
  })

  it('mostra o contato com o atalho do WhatsApp quando há telefone', () => {
    renderizar({ ...PEDIDO, telefoneCliente: '+55 11 90000-0001' })
    expect(screen.getByRole('dialog', { name: 'Pedido #0042' })).toHaveTextContent('+55 11 90000-0001')
    expect(screen.getByRole('link', { name: 'Conversar no WhatsApp com Cliente Exemplo' })).toHaveAttribute('href', 'https://wa.me/5511900000001')
  })

  it('sem linha de contato quando não há telefone', () => {
    renderizar()
    expect(screen.queryByText('Contato')).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /WhatsApp/ })).not.toBeInTheDocument()
  })

  it('sem ações em pedido finalizado', () => {
    renderizar({ ...PEDIDO, statusPedido: 'ENTREGUE' })
    expect(screen.queryByRole('button', { name: 'Editar pedido' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Cancelar pedido' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Marcar|Iniciar|Confirmar/ })).not.toBeInTheDocument()
  })

  it('aguardando sinal aponta para o registro do sinal', () => {
    renderizar({ ...PEDIDO, statusPedido: 'AGUARDANDO_SINAL' })
    expect(screen.getByText('O pedido avança para a produção quando o sinal for registrado.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Marcar|Iniciar|Confirmar/ })).not.toBeInTheDocument()
  })

  it('cancelar oculto para a FUNCIONARIA', () => {
    renderizar(PEDIDO, { ehDona: false })
    expect(screen.queryByRole('button', { name: 'Cancelar pedido' })).not.toBeInTheDocument()
  })

  it('cancelar visível para a DONA', () => {
    renderizar(PEDIDO, { ehDona: true })
    expect(screen.getByRole('button', { name: 'Cancelar pedido' })).toBeInTheDocument()
  })

  it('mostra o indicador de falta e avisa itens sem ficha técnica', () => {
    useSessao.mockReturnValue({ ehDona: true })
    const itens = [...ITENS, { idProdutoPedido: 2, fkPedido: 42, fkProduto: 9, quantidade: 1, valorTotal: 40, semFichaTecnica: true }]
    render(
      <ToastProvider>
        <DetalhePedido pedido={{ ...PEDIDO, confirmadoComFaltaInsumo: true }} clientes={[]} itens={itens} produtos={PRODUTOS} pagamento={PAGAMENTO} onFechar={vi.fn()} onPedidoAtualizado={vi.fn()} onEditar={vi.fn()} onCancelar={vi.fn()} />
      </ToastProvider>,
    )
    const dialogo = screen.getByRole('dialog')
    expect(dialogo).toHaveTextContent('Confirmado com falta de insumo')
    expect(dialogo).toHaveTextContent('1 item sem ficha técnica: estoque não verificado.')
  })

  it('editar itens só nas fases que permitem', () => {
    renderizar({ ...PEDIDO, statusPedido: 'AGUARDANDO_SINAL' })
    expect(screen.getByRole('button', { name: 'Editar itens' })).toBeInTheDocument()
  })

  it('sem editar itens em produção', () => {
    renderizar()
    expect(screen.queryByRole('button', { name: 'Editar itens' })).not.toBeInTheDocument()
  })

  it('Esc fecha', () => {
    const onFechar = renderizar()
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    expect(onFechar).toHaveBeenCalled()
  })

  it('a FUNCIONARIA não vê valores dos itens nem o pagamento', () => {
    renderizar(PEDIDO, { ehDona: false })

    expect(screen.getByRole('dialog')).not.toHaveTextContent('R$')
    expect(screen.queryByRole('region', { name: 'Pagamento' })).not.toBeInTheDocument()
    expect(screen.getByText(/Bolo de cenoura/)).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Sinal' })).toHaveTextContent('Recebido em 10/11/2026 via Pix')
  })

  it('a DONA vê o pagamento completo e não a seção de sinal', () => {
    renderizar()

    expect(screen.getByRole('region', { name: 'Pagamento' })).toHaveTextContent('R$')
    expect(screen.queryByRole('region', { name: 'Sinal' })).not.toBeInTheDocument()
  })
})
