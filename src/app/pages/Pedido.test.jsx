import { afterEach, describe, expect, it, vi } from 'vitest'
import { useState } from 'react'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import renderComToast from '../../test/renderComToast'
import Pedido from './Pedido'
import { RASCUNHO_VAZIO } from '../../components/pedido/rascunhoPedido'
import api from '../../services/api'
import { buscarEndereco, ERRO_CEP } from '../../services/cep'

vi.mock('../../services/api', () => ({ default: { get: vi.fn(), post: vi.fn(), patch: vi.fn() } }))
vi.mock('../../services/cep', () => ({
  buscarEndereco: vi.fn(),
  ERRO_CEP: { INVALIDO: 'INVALIDO', NAO_ENCONTRADO: 'NAO_ENCONTRADO', INDISPONIVEL: 'INDISPONIVEL' },
}))

const CLIENTES = [
  { idCliente: 1, nome: 'Cliente Exemplo', status: 'ATIVO', telefone: '+55 11 90000-0001', endereco: 'Rua Exemplo, 10, Centro, São Paulo - SP', cep: '01001000' },
  { idCliente: 3, nome: 'Outra Cliente', status: 'ATIVO', endereco: 'Avenida Teste, 20', totalPedidos: 4 },
]
const PRODUTOS = [{ idProduto: 9, nome: 'Bolo de cenoura', precoAtual: 40, status: 'ATIVO', categoriaNome: 'Bolos' }]
const SE = { rua: 'Praça da Sé', bairro: 'Sé', cidade: 'São Paulo', uf: 'SP' }

function prepararApi() {
  api.get.mockImplementation((url) => Promise.resolve({ data: url === '/clientes/resumo' ? CLIENTES : PRODUTOS }))
  api.post.mockImplementation((url) => Promise.resolve({ data: url === '/pedidos' ? { idPedido: 42 } : {} }))
}

function PedidoComRascunho({ inicial = RASCUNHO_VAZIO, ...props }) {
  const [rascunho, setRascunho] = useState(inicial)
  return <Pedido rascunho={rascunho} onRascunhoChange={setRascunho} onBack={vi.fn()} onConcluido={vi.fn()} onNovoCliente={vi.fn()} {...props} />
}

async function renderizar(props) {
  renderComToast(<PedidoComRascunho {...props} />)
  await waitFor(() => expect(screen.queryByText('Carregando clientes...')).not.toBeInTheDocument())
}

function campoCliente() {
  return screen.getByRole('combobox', { name: /^Cliente/ })
}

function escolherCliente(nome) {
  fireEvent.change(campoCliente(), { target: { value: nome } })
  fireEvent.click(screen.getByRole('option', { name: new RegExp(`^${nome}`) }))
}

function escolherEntrega() {
  fireEvent.change(screen.getByLabelText('Forma de entrega'), { target: { name: 'formaEntrega', value: 'ENTREGA' } })
}

function informarData() {
  fireEvent.change(screen.getByLabelText(/^Data de entrega/), { target: { name: 'dataEntrega', value: '2099-11-20' } })
}

async function salvarComUmItem(botao = 'Salvar como orçamento') {
  fireEvent.click(screen.getByRole('button', { name: 'Continuar: escolher itens' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Adicionar' }))
  fireEvent.click(screen.getByRole('button', { name: 'Continuar: pagamento' }))
  fireEvent.click(screen.getByRole('button', { name: botao }))
}

function enderecoEntrega() {
  return screen.getByLabelText(/^Endereço de entrega/)
}

describe('Pedido', () => {
  afterEach(() => {
    vi.clearAllMocks()
    vi.useRealTimers()
  })

  it('carrega só os clientes ativos e mostra o carregamento', async () => {
    prepararApi()
    renderComToast(<PedidoComRascunho />)

    expect(screen.getByText('Carregando clientes...')).toBeInTheDocument()
    await waitFor(() => expect(api.get).toHaveBeenCalledWith('/clientes/resumo'))
    expect(screen.queryByRole('button', { name: 'Cliente cadastrado' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Novo cliente' })).not.toBeInTheDocument()
  })

  it('avisa quando os clientes não carregam ou não existem', async () => {
    api.get.mockRejectedValueOnce(new Error('rede'))
    renderComToast(<PedidoComRascunho />)
    expect(await screen.findByText('Não foi possível carregar os clientes.')).toBeInTheDocument()
  })

  it('avisa quando ainda não há clientes', async () => {
    api.get.mockResolvedValue({ data: [] })
    renderComToast(<PedidoComRascunho />)
    expect(await screen.findByText('Nenhum cliente cadastrado ainda.')).toBeInTheDocument()
  })

  it('envia o texto digitado ao pedir novo cliente', async () => {
    prepararApi()
    const onNovoCliente = vi.fn()
    await renderizar({ onNovoCliente })
    fireEvent.change(campoCliente(), { target: { value: 'Cliente Novo' } })

    fireEvent.click(screen.getByRole('option', { name: 'Novo cliente' }))

    expect(onNovoCliente).toHaveBeenCalledWith('Cliente Novo')
  })

  it('digitar depois de escolher desfaz a escolha', async () => {
    prepararApi()
    await renderizar()
    escolherCliente('Cliente Exemplo')
    fireEvent.change(campoCliente(), { target: { value: 'Cliente Exem' } })

    fireEvent.click(screen.getByRole('button', { name: 'Continuar: escolher itens' }))

    expect(campoCliente()).toHaveAccessibleDescription('Escolha um cliente.')
  })

  it('mostra o aviso de rascunho recuperado e começa do zero', async () => {
    prepararApi()
    const onComecarDoZero = vi.fn()
    const onFecharAviso = vi.fn()
    const inicial = { ...RASCUNHO_VAZIO, dados: { ...RASCUNHO_VAZIO.dados, dataEntrega: '2099-11-20' } }
    await renderizar({ inicial, avisoRecuperado: true, onComecarDoZero, onFecharAviso })

    expect(screen.getByText('Pedido em andamento recuperado')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Limpar formulário e começar do zero' }))
    fireEvent.click(screen.getByRole('button', { name: 'Fechar aviso' }))

    expect(onComecarDoZero).toHaveBeenCalled()
    expect(onFecharAviso).toHaveBeenCalled()
  })

  it('restaura o rascunho recebido', async () => {
    prepararApi()
    const inicial = { ...RASCUNHO_VAZIO, cliente: CLIENTES[0], textoCliente: 'Cliente Exemplo', dados: { ...RASCUNHO_VAZIO.dados, dataEntrega: '2099-11-20' } }
    await renderizar({ inicial })

    expect(campoCliente()).toHaveValue('Cliente Exemplo')
    expect(screen.getByLabelText(/^Data de entrega/)).toHaveValue('2099-11-20')
  })

  it('explica cada campo inválido e liga a mensagem ao campo', async () => {
    api.get.mockResolvedValue({ data: [] })
    renderComToast(<PedidoComRascunho />)

    fireEvent.click(screen.getByRole('button', { name: 'Continuar: escolher itens' }))

    const cliente = campoCliente()
    expect(cliente).toHaveAttribute('aria-invalid', 'true')
    expect(cliente).toHaveAccessibleDescription(/^Escolha um cliente\./)
    expect(screen.getByLabelText(/Data de entrega/)).toHaveAccessibleDescription('Escolha a data de entrega.')
    expect(screen.getByText('Revise os campos destacados para continuar.')).toBeInTheDocument()
  })

  it('mostra a data escolhida por extenso', async () => {
    api.get.mockResolvedValue({ data: [] })
    renderComToast(<PedidoComRascunho />)

    fireEvent.change(screen.getByLabelText(/Data de entrega/), { target: { value: '2099-11-29' } })

    expect(screen.getByText('domingo, 29 de novembro de 2099')).toBeInTheDocument()
  })

  it('CEP preenche o endereço de entrega', async () => {
    prepararApi()
    buscarEndereco.mockResolvedValue(SE)
    await renderizar()
    escolherEntrega()

    fireEvent.change(screen.getByLabelText('CEP'), { target: { value: '01001-000' } })

    await waitFor(() => expect(enderecoEntrega()).toHaveValue('Praça da Sé, Sé, São Paulo - SP'))
    expect(buscarEndereco).toHaveBeenCalledWith('01001000')
    expect(enderecoEntrega()).toHaveFocus()
    expect(enderecoEntrega()).toHaveAccessibleDescription('Complete com o número e o complemento.')
  })

  it('falha do CEP mantém preenchimento manual', async () => {
    prepararApi()
    buscarEndereco.mockRejectedValue(Object.assign(new Error('cep'), { codigo: ERRO_CEP.NAO_ENCONTRADO }))
    await renderizar()
    escolherCliente('Outra Cliente')
    informarData()
    escolherEntrega()
    fireEvent.change(enderecoEntrega(), { target: { name: 'enderecoEntrega', value: 'Rua Digitada, 5' } })

    fireEvent.change(screen.getByLabelText('CEP'), { target: { value: '99999999' } })

    expect(await screen.findByText('CEP não encontrado. Digite o endereço manualmente.')).toBeInTheDocument()
    expect(enderecoEntrega()).toHaveValue('Rua Digitada, 5')
    expect(enderecoEntrega()).not.toBeDisabled()
    await salvarComUmItem()
    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/pedidos', expect.objectContaining({ enderecoEntrega: 'Rua Digitada, 5' })))
  })

  it('envia o cep do pedido', async () => {
    prepararApi()
    buscarEndereco.mockResolvedValue(SE)
    await renderizar()
    escolherCliente('Outra Cliente')
    informarData()
    escolherEntrega()
    fireEvent.change(screen.getByLabelText('CEP'), { target: { value: '01001000' } })
    await waitFor(() => expect(enderecoEntrega()).toHaveValue('Praça da Sé, Sé, São Paulo - SP'))
    fireEvent.change(enderecoEntrega(), { target: { name: 'enderecoEntrega', value: 'Praça da Sé, 100, Sé, São Paulo - SP' } })

    await salvarComUmItem()

    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/pedidos', expect.objectContaining({
      formaEntrega: 'ENTREGA',
      enderecoEntrega: 'Praça da Sé, 100, Sé, São Paulo - SP',
      cep: '01001000',
    })))
  })

  it('retirada envia cep e endereço nulos', async () => {
    prepararApi()
    await renderizar()
    escolherCliente('Cliente Exemplo')
    informarData()

    await salvarComUmItem()

    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/pedidos', expect.objectContaining({ formaEntrega: 'RETIRADA', enderecoEntrega: null, cep: null })))
  })

  it('sugere o endereço do cliente', async () => {
    prepararApi()
    await renderizar()
    escolherCliente('Cliente Exemplo')
    escolherEntrega()

    expect(enderecoEntrega()).toHaveValue('Rua Exemplo, 10, Centro, São Paulo - SP')
    expect(screen.getByLabelText('CEP')).toHaveValue('01001-000')
    expect(screen.getByText('Endereço do cadastro do cliente. Alterar aqui vale só para este pedido.')).toBeInTheDocument()

    escolherCliente('Outra Cliente')
    expect(enderecoEntrega()).toHaveValue('Avenida Teste, 20')
    expect(api.post).not.toHaveBeenCalled()
  })

  it('não sobrescreve endereço editado', async () => {
    prepararApi()
    await renderizar()
    escolherCliente('Cliente Exemplo')
    escolherEntrega()
    fireEvent.change(enderecoEntrega(), { target: { name: 'enderecoEntrega', value: 'Rua Editada, 1' } })

    escolherCliente('Outra Cliente')

    expect(enderecoEntrega()).toHaveValue('Rua Editada, 1')
    fireEvent.click(screen.getByRole('button', { name: 'Usar endereço do cadastro' }))
    expect(enderecoEntrega()).toHaveValue('Avenida Teste, 20')
  })

  it('registrar pedido confirma o orçamento e abre o pedido salvo', async () => {
    prepararApi()
    api.patch.mockResolvedValue({ data: { idPedido: 42, statusPedido: 'AGUARDANDO_SINAL' } })
    const onConcluido = vi.fn()
    await renderizar({ onConcluido })
    escolherCliente('Cliente Exemplo')
    informarData()
    await salvarComUmItem('Registrar pedido')
    await waitFor(() => expect(onConcluido).toHaveBeenCalledWith(42))
    expect(api.patch).toHaveBeenCalledWith('/pedidos/42/status', null, { params: { statusPedido: 'AGUARDANDO_SINAL' } })
    expect(await screen.findByText('Pedido #0042 registrado. Aguardando o sinal.')).toBeInTheDocument()
  })

  it('salvar como orçamento não confirma e abre o pedido salvo', async () => {
    prepararApi()
    const onConcluido = vi.fn()
    await renderizar({ onConcluido })
    escolherCliente('Cliente Exemplo')
    informarData()
    await salvarComUmItem()
    await waitFor(() => expect(onConcluido).toHaveBeenCalledWith(42))
    expect(api.patch).not.toHaveBeenCalled()
  })

  it('o botão de continuar fica logo abaixo dos itens', async () => {
    prepararApi()
    await renderizar()
    escolherCliente('Cliente Exemplo')
    informarData()
    fireEvent.click(screen.getByRole('button', { name: 'Continuar: escolher itens' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Adicionar' }))
    const carrinho = screen.getByRole('heading', { name: 'Itens do pedido' }).closest('aside')
    expect(carrinho).toContainElement(screen.getByRole('button', { name: 'Continuar: pagamento' }))
    fireEvent.click(screen.getByRole('button', { name: 'Remover Bolo de cenoura' }))
    expect(screen.queryByText('Bolo de cenoura', { selector: '.cart-item-head strong' })).not.toBeInTheDocument()
  })
})
