import { describe, it, expect } from 'vitest'
import { formatarTelefone, linkTelefone, linkWhatsApp, telefoneCompleto } from './contatoUtils'

describe('contatoUtils', () => {
  it('monta os links a partir do telefone com o código do país', () => {
    expect(linkTelefone('+55 11 90000-0001')).toBe('tel:+5511900000001')
    expect(linkWhatsApp('+55 11 90000-0001')).toBe('https://wa.me/5511900000001')
  })

  it('acrescenta o código do Brasil quando falta', () => {
    expect(linkWhatsApp('(11) 90000-0002')).toBe('https://wa.me/5511900000002')
  })

  it('não monta link sem telefone', () => {
    expect(linkTelefone('')).toBeNull()
    expect(linkWhatsApp(null)).toBeNull()
  })

  it('aplica a máscara de telefone enquanto digita', () => {
    expect(formatarTelefone('')).toBe('')
    expect(formatarTelefone('1')).toBe('(1')
    expect(formatarTelefone('11900')).toBe('(11) 900')
    expect(formatarTelefone('11900000001')).toBe('(11) 90000-0001')
    expect(formatarTelefone('1130000000')).toBe('(11) 3000-0000')
    expect(formatarTelefone('+55 11 90000-0002')).toBe('(11) 90000-0002')
    expect(formatarTelefone('119000000019')).toBe('(11) 90000-0001')
  })

  it('aceita só telefone fixo ou celular completo', () => {
    expect(telefoneCompleto('(11) 90000-0001')).toBe(true)
    expect(telefoneCompleto('(11) 3000-0000')).toBe(true)
    expect(telefoneCompleto('(11) 9000')).toBe(false)
  })
})
