import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import ToastProvider from '../feedback/ToastProvider'
import PedidoProducaoCard from './PedidoProducaoCard'

vi.mock('../sessao/useSessao', () => ({ default: () => ({ ehDona: true }) }))
vi.mock('../../services/api', () => ({ default: { get: vi.fn(), patch: vi.fn(), put: vi.fn(), post: vi.fn() } }))

const PEDIDO = { idPedido: 101, statusPedido: 'EM_PRODUCAO', dataEntrega: '2026-11-20', nomeCliente: 'Ana Exemplo', telefoneCliente: '+55 11 90000-0001' }

function renderizar() {
  const onAbrir = vi.fn()
  render(
    <ToastProvider>
      <PedidoProducaoCard pedido={PEDIDO} clientes={[]} itens={[]} produtos={[]} pagamento={{ statusPagamento: 'SINAL_PAGO' }} onAbrir={onAbrir} onPedidoAtualizado={vi.fn()} />
    </ToastProvider>,
  )
  return onAbrir
}

describe('PedidoProducaoCard', () => {
  it('abre o detalhe pelo cartão e pelo código do pedido', () => {
    const onAbrir = renderizar()

    fireEvent.click(screen.getByRole('article'))
    fireEvent.click(screen.getByRole('button', { name: 'Ver pedido #0101' }))

    expect(onAbrir).toHaveBeenCalledTimes(2)
  })

  it('mostra o telefone com o atalho do WhatsApp na linha do cliente, sem texto de pagamento', () => {
    renderizar()
    const contato = screen.getByText('+55 11 90000-0001')

    expect(within(contato).getByRole('link', { name: /WhatsApp com Ana Exemplo/ })).toBeInTheDocument()
    expect(screen.queryByText(/Sinal pago/)).not.toBeInTheDocument()
  })

  it('avançar a fase e usar o diálogo não abrem o detalhe', () => {
    const onAbrir = renderizar()

    fireEvent.click(screen.getByRole('button', { name: 'Marcar como pronto' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Voltar' }))

    expect(onAbrir).not.toHaveBeenCalled()
  })
})
