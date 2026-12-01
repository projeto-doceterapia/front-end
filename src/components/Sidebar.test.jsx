import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import estilos from '../index.css?raw'
import Sidebar from './Sidebar'

function itensPrincipais() {
  const nav = screen.getByRole('navigation', { name: 'Navegação principal' })
  return [...nav.querySelectorAll('.sidebar-item')]
}

describe('Sidebar', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('ordem do fluxo', () => {
    render(<Sidebar telaAtual="agenda" aoNavegar={vi.fn()} />)

    expect(itensPrincipais().map((item) => item.textContent)).toEqual([
      'Agenda', 'Visão Geral', 'Clientes', 'Pedidos', 'Produtos', 'Estoque',
    ])
    const submenu = screen.getByRole('navigation').querySelector('.sidebar-submenu')
    expect(within(submenu).getAllByRole('button').map((botao) => botao.textContent)).toEqual([
      'Produção', 'Registrar Pedido', 'Histórico',
    ])
  })

  it('todo item tem nome acessível', () => {
    render(<Sidebar telaAtual="agenda" aoNavegar={vi.fn()} />)

    for (const botao of within(screen.getByRole('navigation')).getAllByRole('button')) {
      if (botao.classList.contains('sidebar-chevron')) {
        expect(botao).toHaveAccessibleName('Recolher opções de Pedidos')
        continue
      }
      expect(botao.textContent.trim()).not.toBe('')
      expect(botao).toHaveAccessibleName(botao.textContent.trim())
    }
    expect(estilos).not.toMatch(/\.sidebar-rotulo[^{]*\{[^}]*display:\s*none/)
  })

  it('navega para Produção dentro de Pedidos e marca a página atual', () => {
    const aoNavegar = vi.fn()
    render(<Sidebar telaAtual="producao" aoNavegar={aoNavegar} />)

    const producao = screen.getByRole('button', { name: 'Produção' })
    expect(producao).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('button', { name: 'Pedidos' })).toHaveAttribute('aria-current', 'page')

    fireEvent.click(producao)
    expect(aoNavegar).toHaveBeenCalledWith('producao')
  })

  it('marca Pedidos quando o histórico está aberto', () => {
    render(<Sidebar telaAtual="historico-pedidos" aoNavegar={vi.fn()} />)

    expect(screen.getByRole('button', { name: 'Pedidos' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('button', { name: 'Histórico' })).toHaveAttribute('aria-current', 'page')
  })

  it('a seta recolhe e expande as opções de Pedidos', () => {
    render(<Sidebar telaAtual="agenda" aoNavegar={vi.fn()} />)
    const seta = screen.getByRole('button', { name: 'Recolher opções de Pedidos' })
    expect(seta).toHaveAttribute('aria-expanded', 'true')

    fireEvent.click(seta)

    expect(screen.queryByRole('button', { name: 'Histórico' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Expandir opções de Pedidos' })).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(screen.getByRole('button', { name: 'Expandir opções de Pedidos' }))
    expect(screen.getByRole('button', { name: 'Histórico' })).toBeInTheDocument()
  })

  it('com o menu recolhido mostra só o ícone de Pedidos, sem as opções', () => {
    render(<Sidebar telaAtual="agenda" aoNavegar={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Recolher menu' }))

    expect(screen.getByRole('button', { name: 'Pedidos' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Registrar Pedido' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Histórico' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /opções de Pedidos/ })).not.toBeInTheDocument()
  })

  it('com o menu recolhido o ícone de Pedidos abre as opções e fecha ao navegar', () => {
    const aoNavegar = vi.fn()
    render(<Sidebar telaAtual="agenda" aoNavegar={aoNavegar} />)
    fireEvent.click(screen.getByRole('button', { name: 'Recolher menu' }))
    const pedidos = screen.getByRole('button', { name: 'Pedidos' })

    fireEvent.click(pedidos)

    expect(aoNavegar).not.toHaveBeenCalled()
    expect(pedidos).toHaveAttribute('aria-expanded', 'true')
    fireEvent.click(screen.getByRole('button', { name: 'Histórico' }))
    expect(aoNavegar).toHaveBeenCalledWith('historico-pedidos')
    expect(screen.queryByRole('button', { name: 'Histórico' })).not.toBeInTheDocument()
  })

  describe('menu recolhível', () => {
    afterEach(() => {
      vi.unstubAllGlobals()
    })

    it('recolhe e expande pelo botão com estado anunciado', () => {
      const { container } = render(<Sidebar telaAtual="agenda" aoNavegar={vi.fn()} />)
      const alternar = screen.getByRole('button', { name: 'Recolher menu' })
      expect(alternar).toHaveAttribute('aria-expanded', 'true')
      expect(alternar).toHaveAttribute('aria-controls', 'sidebar-nav')

      fireEvent.click(alternar)

      const expandir = screen.getByRole('button', { name: 'Expandir menu' })
      expect(expandir).toHaveAttribute('aria-expanded', 'false')
      expect(container.querySelector('.sidebar')).toHaveClass('recolhida')
      expect(screen.getByRole('button', { name: 'Agenda' })).toHaveAttribute('title', 'Agenda')

      fireEvent.click(expandir)
      expect(container.querySelector('.sidebar')).not.toHaveClass('recolhida')
    })

    it('lembra a preferência neste navegador', () => {
      const { unmount } = render(<Sidebar telaAtual="agenda" aoNavegar={vi.fn()} />)
      fireEvent.click(screen.getByRole('button', { name: 'Recolher menu' }))
      unmount()

      render(<Sidebar telaAtual="agenda" aoNavegar={vi.fn()} />)

      expect(screen.getByRole('button', { name: 'Expandir menu' })).toBeInTheDocument()
    })

    it('funciona sem armazenamento disponível', () => {
      vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('bloqueado') })
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('bloqueado') })
      render(<Sidebar telaAtual="agenda" aoNavegar={vi.fn()} />)

      fireEvent.click(screen.getByRole('button', { name: 'Recolher menu' }))

      expect(screen.getByRole('button', { name: 'Expandir menu' })).toBeInTheDocument()
      vi.restoreAllMocks()
    })

    it('começa compacto em tela média, expande sem mudar a preferência salva', () => {
      vi.stubGlobal('matchMedia', (consulta) => ({ matches: consulta.includes('1023'), addEventListener: vi.fn(), removeEventListener: vi.fn() }))
      const { container } = render(<Sidebar telaAtual="agenda" aoNavegar={vi.fn()} />)
      expect(container.querySelector('.sidebar')).toHaveClass('recolhida')

      fireEvent.click(screen.getByRole('button', { name: 'Expandir menu' }))

      expect(container.querySelector('.sidebar')).not.toHaveClass('recolhida')
      expect(screen.getByRole('button', { name: 'Recolher menu' })).toHaveAttribute('aria-expanded', 'true')
      expect(localStorage.getItem('doceterapia-menu-recolhido')).toBeNull()
    })

    it('fica sempre compacto e sem botão em tela estreita', () => {
      vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
      const { container } = render(<Sidebar telaAtual="agenda" aoNavegar={vi.fn()} />)

      expect(container.querySelector('.sidebar')).toHaveClass('recolhida')
      expect(screen.queryByRole('button', { name: /menu$/ })).not.toBeInTheDocument()
    })
  })
})
