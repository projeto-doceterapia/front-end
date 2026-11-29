import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import BotaoWhatsAppPedido, { JANELA_WHATSAPP } from './BotaoWhatsAppPedido'

describe('BotaoWhatsAppPedido', () => {
  it('links to the client WhatsApp in the shared window', () => {
    render(<BotaoWhatsAppPedido nomeCliente="Cliente Exemplo" telefoneCliente="+55 11 90000-0001" />)

    const link = screen.getByRole('link', { name: 'Conversar no WhatsApp com Cliente Exemplo' })
    expect(link).toHaveAttribute('href', 'https://wa.me/5511900000001')
    expect(link).toHaveAttribute('target', JANELA_WHATSAPP)
    expect(JANELA_WHATSAPP).toBe('doceterapia-whatsapp')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    expect(link).toHaveAttribute('title', 'Conversar no WhatsApp com Cliente Exemplo')
  })

  it.each([null, '', '   '])('renders nothing without phone (%s)', (telefone) => {
    const { container } = render(<BotaoWhatsAppPedido nomeCliente="Cliente Exemplo" telefoneCliente={telefone} />)

    expect(container).toBeEmptyDOMElement()
  })

  it('does not propagate the click to the parent', () => {
    const aoClicarPai = vi.fn()
    render(<div onClick={aoClicarPai}><BotaoWhatsAppPedido nomeCliente="Cliente Exemplo" telefoneCliente="11900000001" /></div>)

    fireEvent.click(screen.getByRole('link'))

    expect(aoClicarPai).not.toHaveBeenCalled()
  })
})
