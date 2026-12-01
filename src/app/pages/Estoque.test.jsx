import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render as renderBase, screen, waitFor, fireEvent, within } from '@testing-library/react'
import Estoque from './Estoque'
import api from '../../services/api'
import ToastProvider from '../../components/feedback/ToastProvider'
import { SessaoContexto } from '../../components/sessao/sessaoContexto'

vi.mock('../../services/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}))

const INSUMO = {
  idInsumo: 7,
  nome: 'Farinha de Trigo',
  quantidadeAtual: 10,
  quantidadeMinima: 5,
  unidade: 'KG',
  categoriaId: 1,
  categoriaNome: 'Base',
  status: 'ATIVO',
}

const CATEGORIA = { idCategoriaInsumo: 1, nome: 'Base' }

const DONA = { usuario: { id: 1, nome: 'Dona Exemplo', perfil: 'DONA' } }

function render(elemento, sessao = DONA) {
  return renderBase(elemento, {
    wrapper: ({ children }) => <SessaoContexto.Provider value={sessao}><ToastProvider>{children}</ToastProvider></SessaoContexto.Provider>,
  })
}

// Server reply for DELETE /insumos/{id} when the supply has movements.
const CONFLITO_MOVIMENTOS = {
  response: {
    status: 409,
    data: { message: 'Insumo possui movimentações de estoque. Inative-o em vez de excluir.' },
  },
}

function respostaPadrao(url) {
  if (url === '/insumos') return Promise.resolve({ data: [INSUMO] })
  if (url === '/estoque/movimentos') return Promise.resolve({ data: [] })
  return Promise.resolve({ data: [CATEGORIA] })
}

async function abrirExclusao() {
  render(<Estoque />)
  fireEvent.click(await screen.findByRole('button', { name: 'Editar Farinha de Trigo' }))
  fireEvent.click(screen.getByRole('button', { name: 'Excluir insumo' }))
  fireEvent.click(screen.getByRole('button', { name: /Confirmar exclusão/ }))
}

describe('Estoque - exclusão com movimentações', () => {
  let dialogShowModalOriginal
  let dialogCloseOriginal

  beforeEach(() => {
    vi.clearAllMocks()
    // jsdom does not implement the native <dialog> methods used by ModalEstoque.
    // Toggle the open attribute so the dialog content is in the accessibility tree,
    // keeping the originals so afterEach can restore them.
    dialogShowModalOriginal = HTMLDialogElement.prototype.showModal
    dialogCloseOriginal = HTMLDialogElement.prototype.close
    HTMLDialogElement.prototype.showModal = function () { this.open = true }
    HTMLDialogElement.prototype.close = function () { this.open = false }
    api.get.mockImplementation(respostaPadrao)
  })

  afterEach(() => {
    HTMLDialogElement.prototype.showModal = dialogShowModalOriginal
    HTMLDialogElement.prototype.close = dialogCloseOriginal
  })

  it('mostra a mensagem PT-BR do servidor no padrão de erro acessível da página', async () => {
    api.delete.mockRejectedValueOnce(CONFLITO_MOVIMENTOS)
    await abrirExclusao()

    await waitFor(() => expect(api.delete).toHaveBeenCalledWith('/insumos/7'))
    const alerta = await screen.findByText(CONFLITO_MOVIMENTOS.response.data.message)
    expect(alerta).toHaveAttribute('role', 'alert')
  })

  it('sugere inativar quando a mensagem do servidor orienta isso', async () => {
    api.delete.mockRejectedValueOnce(CONFLITO_MOVIMENTOS)
    await abrirExclusao()

    expect(await screen.findByText(/Inative-o/)).toBeInTheDocument()
  })

  it('mantém o insumo na lista após o 409', async () => {
    api.delete.mockRejectedValueOnce(CONFLITO_MOVIMENTOS)
    await abrirExclusao()

    await screen.findByText(CONFLITO_MOVIMENTOS.response.data.message)
    expect(screen.getByRole('button', { name: 'Editar Farinha de Trigo' })).toBeInTheDocument()
  })
})

describe('Estoque - movimentações recentes', () => {
  const MOVIMENTO = {
    idMovimentacao: 58, insumoId: 7, tipo: 'ENTRADA_COMPRA', quantidade: 2, ocorridoEm: '2026-11-03T09:12:00',
  }

  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 10, 3, 10, 0) })
    api.get.mockImplementation((url) => (url === '/estoque/movimentos'
      ? Promise.resolve({ data: [MOVIMENTO] })
      : respostaPadrao(url)))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('abre com as movimentações dos últimos 30 dias', async () => {
    render(<Estoque />)

    expect(await screen.findByText('Entrada de compra')).toBeInTheDocument()
    expect(api.get).toHaveBeenCalledWith('/estoque/movimentos', { params: { de: '2026-10-04', ate: '2026-11-03' } })
  })

  it('amplia o período e filtra por insumo', async () => {
    render(<Estoque />)
    await screen.findByText('Entrada de compra')

    fireEvent.change(screen.getByLabelText('De'), { target: { value: '2026-08-01' } })
    await waitFor(() => expect(api.get).toHaveBeenCalledWith(
      '/estoque/movimentos', { params: { de: '2026-08-01', ate: '2026-11-03' } }))

    fireEvent.change(screen.getByLabelText('Insumo'), { target: { value: '7' } })
    await waitFor(() => expect(api.get).toHaveBeenCalledWith(
      '/estoque/movimentos', { params: { de: '2026-08-01', ate: '2026-11-03', insumoId: '7' } }))
  })

  it('mostra a mensagem de vazio e o erro com nova tentativa', async () => {
    api.get.mockImplementation((url) => (url === '/estoque/movimentos'
      ? Promise.resolve({ data: [] })
      : respostaPadrao(url)))
    const { unmount } = render(<Estoque />)
    expect(await screen.findByText('Nenhuma movimentação neste período.')).toBeInTheDocument()
    unmount()

    api.get.mockImplementation((url) => (url === '/estoque/movimentos'
      ? Promise.reject(new Error('falha'))
      : respostaPadrao(url)))
    render(<Estoque />)
    const alerta = await screen.findByText('Não foi possível carregar as movimentações.')
    expect(alerta.closest('[role="alert"]')).not.toBeNull()
    expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeInTheDocument()
  })
})

describe('Estoque - filtros, lista de compras e entrada', () => {
  const insumo = (idInsumo, nome, quantidadeAtual, quantidadeMinima, categoriaId) => ({
    idInsumo, nome, quantidadeAtual, quantidadeMinima, unidade: 'KG', categoriaId, categoriaNome: `Cat ${categoriaId}`, status: 'ATIVO',
  })
  const INSUMOS = [insumo(1, 'Açúcar', 0, 2, 1), insumo(2, 'Leite', 1, 4, 2), insumo(3, 'Cacau', 3, 4, 3), insumo(4, 'Farinha', 5, 4, 1)]
  const CATEGORIAS = [1, 2, 3].map((id) => ({ idCategoriaInsumo: id, nome: `Cat ${id}` }))
  let showModalOriginal

  beforeEach(() => {
    vi.clearAllMocks()
    showModalOriginal = HTMLDialogElement.prototype.showModal
    HTMLDialogElement.prototype.showModal = function () { this.open = true }
    api.get.mockImplementation((url) => {
      if (url === '/insumos') return Promise.resolve({ data: INSUMOS })
      if (url === '/estoque/movimentos') return Promise.resolve({ data: [] })
      return Promise.resolve({ data: CATEGORIAS })
    })
  })

  afterEach(() => {
    HTMLDialogElement.prototype.showModal = showModalOriginal
  })

  function linhas() {
    const tabela = document.querySelector('.stock-panel .stock-table tbody')
    return [...tabela.querySelectorAll('tr')].map((linha) => linha.querySelector('td').textContent)
  }

  it('categorias somam ao selecionar mais de uma e não há mais o select', async () => {
    render(<Estoque />)
    await screen.findByRole('button', { name: 'Editar Açúcar' })
    expect(screen.queryByLabelText('Filtrar por categoria')).not.toBeInTheDocument()

    const barra = document.querySelector('.stock-categories')
    fireEvent.click(within(barra).getByRole('button', { name: 'Cat 1' }))
    expect(linhas()).toEqual(['Açúcar', 'Farinha'])

    fireEvent.click(within(barra).getByRole('button', { name: 'Cat 2' }))
    expect(within(barra).getByRole('button', { name: 'Cat 2' })).toHaveAttribute('aria-pressed', 'true')
    expect(linhas().sort()).toEqual(['Açúcar', 'Farinha', 'Leite'])
  })

  it('os KPIs filtram pelo nível e desmarcam no segundo clique', async () => {
    render(<Estoque />)
    await screen.findByRole('button', { name: 'Editar Açúcar' })
    const resumo = screen.getByRole('region', { name: 'Resumo do estoque' })

    fireEvent.click(within(resumo).getByRole('button', { name: /Nível baixo/ }))
    expect(within(resumo).getByRole('button', { name: /Nível baixo/ })).toHaveAttribute('aria-pressed', 'true')
    expect(linhas()).toEqual(['Cacau'])

    fireEvent.click(within(resumo).getByRole('button', { name: /Nível baixo/ }))
    expect(linhas()).toHaveLength(4)
  })

  it('explica o status num ícone de informação na coluna', async () => {
    render(<Estoque />)
    await screen.findByRole('button', { name: 'Editar Açúcar' })

    const info = screen.getByRole('button', { name: 'Como o status é calculado' })
    expect(info).toHaveAccessibleDescription(/Crítico: até metade do mínimo/)
  })

  it('gera a lista de compras agrupada em falta, crítico e baixo', async () => {
    render(<Estoque />)
    await screen.findByRole('button', { name: 'Editar Açúcar' })

    fireEvent.click(screen.getByRole('button', { name: /Gerar lista de compras/ }))

    const folha = screen.getByRole('article', { name: 'Pré-visualização da lista de compras' })
    expect(within(folha).getAllByRole('heading', { level: 2 }).map((titulo) => titulo.textContent)).toEqual([
      'Em falta (1)', 'Crítico (1)', 'Baixo (1)',
    ])
    expect(within(folha).queryByText('Farinha')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Voltar ao Estoque' }))
    expect(screen.getByRole('heading', { name: 'Estoque' })).toBeInTheDocument()
  })

  it('registra uma entrada manual com chave de idempotência e soma ao saldo', async () => {
    api.post.mockResolvedValueOnce({ data: {} })
    render(<Estoque />)
    await screen.findByRole('button', { name: 'Editar Açúcar' })

    fireEvent.click(screen.getByRole('button', { name: /Registrar entrada/ }))
    const dialogo = screen.getByRole('dialog', { name: 'Registrar entrada' })
    fireEvent.change(within(dialogo).getByLabelText('Insumo'), { target: { value: '2' } })
    fireEvent.change(within(dialogo).getByLabelText(/Quantidade/), { target: { value: '2,5' } })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Registrar entrada' }))

    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/estoque/movimentos',
      { insumoId: 2, quantidadeInformada: 2.5, unidadeInformada: 'KG', valorLiquido: null, origem: 'MANUAL' },
      { headers: { 'Idempotency-Key': expect.any(String) } }))
    expect(await screen.findByText('Entrada de Leite registrada.')).toBeInTheDocument()
    expect(screen.getByText('3,5 kg')).toBeInTheDocument()
  })

  it('a equipe não vê o campo de valor pago', async () => {
    render(<Estoque />, { usuario: { id: 2, nome: 'Equipe Exemplo', perfil: 'FUNCIONARIA' } })
    await screen.findByRole('button', { name: 'Editar Açúcar' })

    fireEvent.click(screen.getByRole('button', { name: /Registrar entrada/ }))

    expect(screen.queryByLabelText(/Valor pago/)).not.toBeInTheDocument()
  })
})

describe('Estoque - paginação das movimentações', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const movimentos = Array.from({ length: 25 }, (_, i) => ({
      idMovimentacao: i + 1, insumoId: 7, tipo: 'AJUSTE', quantidade: 1, ocorridoEm: '2026-11-03T09:12:00',
    }))
    api.get.mockImplementation((url) => (url === '/estoque/movimentos' ? Promise.resolve({ data: movimentos }) : respostaPadrao(url)))
  })

  it('mostra 20 por página e avança para a próxima', async () => {
    render(<Estoque />)
    expect(await screen.findByText('Página 1 de 2 · 25 movimentações')).toBeInTheDocument()
    const tabela = screen.getByRole('region', { name: 'Movimentações de estoque' })
    expect(within(tabela).getAllByText('Ajuste')).toHaveLength(20)

    fireEvent.click(screen.getByRole('button', { name: 'Próxima' }))

    expect(within(tabela).getAllByText('Ajuste')).toHaveLength(5)
    expect(screen.getByRole('button', { name: 'Próxima' })).toBeDisabled()
  })
})
