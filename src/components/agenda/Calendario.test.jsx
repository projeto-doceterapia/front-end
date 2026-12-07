import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import Calendario from './Calendario'
import { niveisDoMes } from './farolUtils'

const FAROL = { limiteVerde: 1, limiteAmarelo: 2, limiteVermelho: 3 }

function pedido(idPedido, dataEntrega) {
  return { idPedido, dataEntrega, nomeCliente: 'Cliente Exemplo' }
}

function renderizar(farol, pedidos = []) {
  const niveis = niveisDoMes({ mesExibido: new Date(2026, 10, 1), pedidos, farol, hoje: '2026-11-01' })
  return render(
    <Calendario pedidos={pedidos} farol={farol} niveis={niveis} mesExibido={new Date(2026, 10, 1)} dataSelecionada="2026-11-24"
      aoMudarMes={vi.fn()} aoIrParaHoje={vi.fn()} aoSelecionarData={vi.fn()} />,
  )
}

describe('Calendario - lotação', () => {
  it('mostra a legenda com as mesmas faixas usadas nos dias', () => {
    const { container } = renderizar(FAROL)

    expect(container.querySelector('.calendar-footer')).toHaveTextContent('Livre: 0 pedidos')
    expect(container.querySelector('.calendar-footer')).toHaveTextContent('Pouca demanda: 1 pedido')
    expect(container.querySelector('.calendar-footer')).toHaveTextContent('Quase cheio: 2 pedidos')
    expect(container.querySelector('.calendar-footer')).toHaveTextContent('Sobrecarregado: 3 ou mais')
  })

  it('escreve o nível e a quantidade em cada dia com a mesma cor da legenda', () => {
    renderizar(FAROL, [pedido(1, '2026-11-10'), pedido(2, '2026-11-12'), pedido(3, '2026-11-12'), pedido(4, '2026-11-12')])

    const pouca = screen.getByText('10', { selector: '.day-number' }).closest('button')
    const sobrecarregado = screen.getByText('12', { selector: '.day-number' }).closest('button')
    expect(pouca).toHaveTextContent('Pouca demanda · 1 pedido')
    expect(sobrecarregado).toHaveTextContent('Sobrecarregado · 3 pedidos')
    expect(pouca).toHaveClass('free')
    expect(sobrecarregado).toHaveClass('full')
    // 2026-11-11 is a Wednesday without orders; 2026-11-15 is a Sunday, a day off.
    expect(screen.getByText('11', { selector: '.day-number' }).closest('button')).toHaveTextContent('Livre · 0 pedidos')
    expect(screen.getByText('15', { selector: '.day-number' }).closest('button')).toHaveClass('neutral')
    expect(screen.queryByText('Cliente Exemplo')).not.toBeInTheDocument()
  })

  it('marca o dia selecionado', () => {
    renderizar(FAROL)

    expect(screen.getByText('24', { selector: '.day-number' }).closest('button')).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('24', { selector: '.day-number' }).closest('button')).toHaveClass('selected')
  })

  it('pede os limites em vez de mostrar NaN quando faltam', () => {
    const { container } = renderizar([])

    expect(container.querySelector('.calendar-footer')).not.toHaveTextContent('NaN')
    expect(screen.getByText(/defina os limites/i)).toBeInTheDocument()
  })
})
