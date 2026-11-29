import { describe, expect, it, vi } from 'vitest'
import { useState } from 'react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import ComboCliente from './ComboCliente'

const CLIENTES = [
  { idCliente: 1, nome: 'Cliente B', status: 'ATIVO', totalPedidos: 2, telefone: '+55 11 90000-0001' },
  { idCliente: 2, nome: 'Cliente Inativo', status: 'INATIVO', totalPedidos: 9 },
  { idCliente: 3, nome: 'Cliente A', status: 'ATIVO', totalPedidos: 5, endereco: 'Rua Exemplo, 10' },
]

function Combo({ onSelecionar = vi.fn(), onNovoCliente = vi.fn() }) {
  const [texto, setTexto] = useState('')
  return (
    <>
      <label htmlFor="cliente">Cliente</label>
      <ComboCliente
        campo={{ id: 'cliente' }}
        clientes={CLIENTES}
        texto={texto}
        onTextoChange={setTexto}
        onSelecionar={(cliente) => { setTexto(cliente.nome); onSelecionar(cliente) }}
        onNovoCliente={onNovoCliente}
      />
    </>
  )
}

function abrir(props) {
  render(<Combo {...props} />)
  const campo = screen.getByRole('combobox', { name: 'Cliente' })
  fireEvent.focus(campo)
  return campo
}

const opcoes = () => screen.getAllByRole('option').map((opcao) => opcao.textContent.trim())

describe('ComboCliente', () => {
  it('abre no foco com os mais frequentes primeiro, inativo e novo cliente no fim', () => {
    const campo = abrir()

    expect(campo).toHaveAttribute('aria-expanded', 'true')
    expect(opcoes()).toEqual(['Cliente A', 'Cliente B+55 11 90000-0001', 'Cliente InativoInativo', 'Novo cliente'])
    expect(within(screen.getAllByRole('option')[2]).getByText('Inativo')).toBeInTheDocument()
  })

  it('escolhe a segunda opção com duas setas e Enter', () => {
    const onSelecionar = vi.fn()
    const campo = abrir({ onSelecionar })

    fireEvent.keyDown(campo, { key: 'ArrowDown' })
    fireEvent.keyDown(campo, { key: 'ArrowDown' })
    expect(campo).toHaveAttribute('aria-activedescendant', 'cliente-opcao-1')
    fireEvent.keyDown(campo, { key: 'ArrowUp' })
    fireEvent.keyDown(campo, { key: 'ArrowDown' })
    fireEvent.keyDown(campo, { key: 'Enter' })

    expect(onSelecionar).toHaveBeenCalledWith(CLIENTES[0])
    expect(campo).toHaveValue('Cliente B')
    expect(campo).toHaveAttribute('aria-expanded', 'false')
  })

  it('Escape fecha e mantém o texto', () => {
    const campo = abrir()
    fireEvent.change(campo, { target: { value: 'Cli' } })

    fireEvent.keyDown(campo, { key: 'Escape' })

    expect(campo).toHaveAttribute('aria-expanded', 'false')
    expect(campo).toHaveValue('Cli')
  })

  it('filtra por telefone e por endereço', () => {
    const campo = abrir()

    fireEvent.change(campo, { target: { value: '90000-0001' } })
    expect(opcoes()).toEqual(['Cliente B+55 11 90000-0001', 'Novo cliente'])

    fireEvent.change(campo, { target: { value: 'rua exemplo' } })
    expect(opcoes()).toEqual(['Cliente A', 'Novo cliente'])
  })

  it('sem resultado mostra só novo cliente e envia o texto digitado', () => {
    const onNovoCliente = vi.fn()
    const campo = abrir({ onNovoCliente })
    fireEvent.change(campo, { target: { value: 'Ninguém Assim' } })

    expect(opcoes()).toEqual(['Novo cliente'])
    fireEvent.click(screen.getByRole('option', { name: 'Novo cliente' }))

    expect(onNovoCliente).toHaveBeenCalledWith('Ninguém Assim')
  })

  it('escolhe com o mouse e fecha ao sair do campo', () => {
    const onSelecionar = vi.fn()
    const campo = abrir({ onSelecionar })

    fireEvent.click(screen.getByRole('option', { name: 'Cliente A' }))
    expect(onSelecionar).toHaveBeenCalledWith(CLIENTES[2])

    fireEvent.keyDown(campo, { key: 'ArrowDown' })
    expect(campo).toHaveAttribute('aria-expanded', 'true')
    fireEvent.blur(campo)
    expect(campo).toHaveAttribute('aria-expanded', 'false')
  })
})
