import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import api from '../../services/api'
import renderComToast from '../../test/renderComToast'
import SinalPedido from './SinalPedido'

vi.mock('../../services/api', () => ({ default: { get: vi.fn(), patch: vi.fn() } }))

const PENDENTE = {
  idPagamento: 9,
  pedidoId: 42,
  valorTotal: 250,
  valorSinal: 125,
  valorRestante: 125,
  formaPagamentoSinal: null,
  statusPagamento: 'AGUARDANDO_SINAL',
  dataPagamentoSinal: null,
}
const SINAL_PAGO = { ...PENDENTE, formaPagamentoSinal: 'PIX', dataPagamentoSinal: '2026-11-10', statusPagamento: 'AGUARDANDO_PAGAMENTO' }

function renderizar(statusPedido, pagamento, onPedidoAtualizado = vi.fn()) {
  renderComToast(<SinalPedido pedido={{ idPedido: 42, statusPedido }} pagamento={pagamento} onPedidoAtualizado={onPedidoAtualizado} />)
  return onPedidoAtualizado
}

function erroHttp(status, message) {
  return Object.assign(new Error('falha'), { response: { status, data: { message } } })
}

const secao = () => screen.getByRole('region', { name: 'Sinal' })

describe('SinalPedido', () => {
  afterEach(() => vi.resetAllMocks())

  it('mostra o sinal pendente sem valores', () => {
    renderizar('AGUARDANDO_SINAL', PENDENTE)
    expect(secao()).toHaveTextContent('Pendente')
    expect(secao()).not.toHaveTextContent('R$')
    expect(screen.getByRole('button', { name: 'Confirmar sinal recebido' })).toBeInTheDocument()
  })

  it('confirma o sinal só com a forma de pagamento', async () => {
    api.patch.mockResolvedValue({ data: SINAL_PAGO })
    const onPedidoAtualizado = renderizar('AGUARDANDO_SINAL', PENDENTE)
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar sinal recebido' }))
    expect(screen.getByRole('button', { name: 'Confirmar' })).toBeDisabled()
    fireEvent.change(screen.getByLabelText('Forma de pagamento do sinal'), { target: { value: 'PIX' } })
    expect(secao()).not.toHaveTextContent('R$')
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }))

    expect(await screen.findByText('Sinal confirmado. Pedido aguardando produção.')).toBeInTheDocument()
    expect(api.patch).toHaveBeenCalledWith('/pagamentos/9/registrar-sinal', { formaPagamento: 'PIX' })
    expect(onPedidoAtualizado).toHaveBeenCalledWith({ idPedido: 42, statusPedido: 'ESPERANDO_FAZER' })
    expect(secao()).toHaveTextContent('Recebido em 10/11/2026 via Pix')
    expect(screen.queryByRole('button', { name: 'Confirmar sinal recebido' })).not.toBeInTheDocument()
  })

  it('voltar desfaz a confirmação sem chamar a API', () => {
    renderizar('AGUARDANDO_SINAL', PENDENTE)
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar sinal recebido' }))
    fireEvent.click(screen.getByRole('button', { name: 'Voltar' }))
    expect(screen.getByRole('button', { name: 'Confirmar sinal recebido' })).toBeInTheDocument()
    expect(api.patch).not.toHaveBeenCalled()
  })

  it('mostra o erro e mantém o sinal pendente', async () => {
    api.patch.mockRejectedValue(erroHttp(409, 'Sinal já registrado'))
    const onPedidoAtualizado = renderizar('AGUARDANDO_SINAL', PENDENTE)
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar sinal recebido' }))
    fireEvent.change(screen.getByLabelText('Forma de pagamento do sinal'), { target: { value: 'PIX' } })
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }))

    expect(await screen.findByText('Sinal já registrado')).toBeInTheDocument()
    expect(onPedidoAtualizado).not.toHaveBeenCalled()
    expect(secao()).toHaveTextContent('Pendente')
  })

  it('sinal recebido não mostra o botão', () => {
    renderizar('ESPERANDO_FAZER', SINAL_PAGO)
    expect(secao()).toHaveTextContent('Recebido em 10/11/2026 via Pix')
    expect(screen.queryByRole('button', { name: 'Confirmar sinal recebido' })).not.toBeInTheDocument()
  })

  it('carrega o pagamento e permite tentar de novo após erro', async () => {
    api.get.mockRejectedValueOnce(erroHttp(500)).mockResolvedValueOnce({ data: PENDENTE })
    renderizar('AGUARDANDO_SINAL', undefined)
    expect(screen.getByText('Carregando sinal...')).toBeInTheDocument()
    fireEvent.click(await screen.findByRole('button', { name: 'Tentar novamente' }))
    await waitFor(() => expect(secao()).toHaveTextContent('Pendente'))
    expect(api.get).toHaveBeenCalledWith('/pagamentos/pedido/42')
  })

  it('pedido sem pagamento avisa que ainda não pode confirmar', async () => {
    api.get.mockRejectedValue(erroHttp(404))
    renderizar('ORCAMENTO', undefined)
    expect(await screen.findByText('O sinal pode ser confirmado depois que o pedido for confirmado.')).toBeInTheDocument()
  })
})
