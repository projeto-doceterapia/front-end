import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import App from './App'
import ToastProvider from './components/feedback/ToastProvider'
import SessaoProvider from './components/sessao/SessaoProvider'
import instalarApiFalsa from './test/apiFalsa'

vi.mock('./app/pages/Agenda', () => ({ default: () => <h1>Tela Agenda</h1> }))
vi.mock('./app/pages/Estoque', () => ({ default: () => <h1>Tela Estoque</h1> }))
vi.mock('./app/pages/VisaoGeral', () => ({ default: () => null }))
vi.mock('./app/pages/Produtos', async (importOriginal) => ({ ...(await importOriginal()), default: () => null }))
vi.mock('./app/pages/Producao', () => ({ default: () => null }))
vi.mock('./app/pages/HistoricoPedidos', () => ({ default: () => null }))

class FakeEventSource {
  addEventListener() {}
  close() {}
}

const CLIENTES = [
  { idCliente: 1, nome: 'Cliente Exemplo', telefone: '+55 11 90000-0001', endereco: 'Rua Exemplo, 10', cep: '01001000', tipoPessoa: 'FISICA', classificacaoCliente: 'PADRAO', status: 'ATIVO', totalPedidos: 3 },
]
const CRIADO = { ...CLIENTES[0], idCliente: 7, nome: 'Cliente Novo', telefone: '+55 11 90000-0007', totalPedidos: 0 }

function abrirApp() {
  const falsa = instalarApiFalsa({
    'GET /usuarios/me': { status: 200, data: { id: 1, nome: 'Dona Exemplo', email: 'dona@exemplo.com', perfil: 'DONA' } },
    'GET /notificacoes/nao-lidas': { status: 200, data: [] },
    'GET /produtos': { status: 200, data: [] },
    'GET /clientes/resumo': { status: 200, data: CLIENTES },
    'POST /clientes': { status: 201, data: CRIADO },
  })
  render(
    <ToastProvider>
      <SessaoProvider>
        <App />
      </SessaoProvider>
    </ToastProvider>,
  )
  return falsa
}

function menu() {
  return screen.getByRole('navigation', { name: 'Navegação principal' })
}

async function abrirRegistrarPedido() {
  fireEvent.click(within(menu()).getByRole('button', { name: 'Registrar Pedido' }))
  await screen.findByRole('heading', { name: 'Registrar Pedido' })
  await waitFor(() => expect(screen.queryByText('Carregando clientes...')).not.toBeInTheDocument())
}

async function entrarNoPedido() {
  await screen.findByRole('heading', { name: 'Tela Agenda' })
  await abrirRegistrarPedido()
}

function irParaEstoque() {
  fireEvent.click(within(menu()).getByRole('button', { name: 'Estoque' }))
}

const campoCliente = () => screen.getByRole('combobox', { name: /^Cliente/ })
const campoData = () => screen.getByLabelText(/^Data de entrega/)
const aviso = () => screen.queryByText('Pedido em andamento recuperado')

function informarData(valor = '2099-11-20') {
  fireEvent.change(campoData(), { target: { name: 'dataEntrega', value: valor } })
}

function pedirNovoCliente(texto) {
  fireEvent.change(campoCliente(), { target: { value: texto } })
  fireEvent.click(screen.getByRole('option', { name: 'Novo cliente' }))
}

function completarCliente(dialogo) {
  fireEvent.change(within(dialogo).getByLabelText(/^Telefone/), { target: { value: '+55 11 90000-0007' } })
  fireEvent.change(within(dialogo).getByLabelText(/^Endereço/), { target: { value: 'Rua Exemplo, 10' } })
  fireEvent.click(within(dialogo).getByRole('button', { name: 'Salvar cliente' }))
}

describe('App - rascunho do pedido', () => {
  beforeEach(() => {
    vi.stubGlobal('EventSource', FakeEventSource)
  })

  it('volta ao pedido com o cliente salvo escolhido e o rascunho mantido', async () => {
    const falsa = abrirApp()
    await entrarNoPedido()
    informarData()

    pedirNovoCliente('Cliente Novo')
    const dialogo = await screen.findByRole('dialog', { name: 'Novo cliente' })
    expect(within(dialogo).getByLabelText(/^Nome/)).toHaveValue('Cliente Novo')
    completarCliente(dialogo)

    await screen.findByRole('heading', { name: 'Registrar Pedido' })
    expect(campoCliente()).toHaveValue('Cliente Novo')
    expect(campoData()).toHaveValue('2099-11-20')
    expect(screen.getByRole('heading', { name: 'Cliente e entrega' })).toBeInTheDocument()
    expect(aviso()).not.toBeInTheDocument()
    expect(falsa.chamadasDe('POST /clientes')).toHaveLength(1)
    await waitFor(() => expect(falsa.chamadasDe('GET /clientes/resumo').length).toBeGreaterThanOrEqual(3))
  })

  it('cancelar o novo cliente volta ao pedido sem cliente escolhido', async () => {
    abrirApp()
    await entrarNoPedido()
    informarData()

    pedirNovoCliente('11900000007')
    const dialogo = await screen.findByRole('dialog', { name: 'Novo cliente' })
    expect(within(dialogo).getByLabelText(/^Telefone/)).toHaveValue('(11) 90000-0007')
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Fechar' }))

    await screen.findByRole('heading', { name: 'Registrar Pedido' })
    expect(campoData()).toHaveValue('2099-11-20')
    expect(aviso()).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Continuar: escolher itens' }))
    expect(campoCliente()).toHaveAccessibleDescription('Escolha um cliente.')
  })

  it('clientes pelo menu não volta ao pedido depois de salvar', async () => {
    abrirApp()
    await entrarNoPedido()
    pedirNovoCliente('Cliente Novo')
    await screen.findByRole('dialog', { name: 'Novo cliente' })

    fireEvent.click(within(menu()).getByRole('button', { name: 'Clientes' }))
    completarCliente(screen.getByRole('dialog', { name: 'Novo cliente' }))

    expect(await screen.findByText('Cliente salvo.')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Clientes' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Registrar Pedido' })).not.toBeInTheDocument()
  })

  it('recupera o rascunho ao voltar pelo menu e começa do zero', async () => {
    abrirApp()
    await entrarNoPedido()
    expect(aviso()).not.toBeInTheDocument()
    informarData()

    irParaEstoque()
    await abrirRegistrarPedido()

    expect(campoData()).toHaveValue('2099-11-20')
    expect(aviso()).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Limpar formulário e começar do zero' }))

    expect(campoData()).toHaveValue('')
    expect(aviso()).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Limpar formulário e começar do zero' })).not.toBeInTheDocument()
  })

  it('o aviso some ao editar e não aparece para rascunho vazio', async () => {
    abrirApp()
    await entrarNoPedido()
    irParaEstoque()
    await abrirRegistrarPedido()
    expect(aviso()).not.toBeInTheDocument()

    informarData()
    irParaEstoque()
    await abrirRegistrarPedido()
    expect(aviso()).toBeInTheDocument()

    informarData('2099-11-21')

    expect(aviso()).not.toBeInTheDocument()
    expect(campoData()).toHaveValue('2099-11-21')
  })
})
