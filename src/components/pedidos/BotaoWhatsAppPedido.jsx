import { MessageCircle } from 'lucide-react'
import { linkWhatsApp } from '../clientes/contatoUtils'

// A fixed window name makes every shortcut reuse the same WhatsApp tab.
export const JANELA_WHATSAPP = 'doceterapia-whatsapp'

export default function BotaoWhatsAppPedido({ nomeCliente, telefoneCliente }) {
  const link = linkWhatsApp(telefoneCliente)
  if (!link) return null
  const rotulo = `Conversar no WhatsApp com ${nomeCliente || 'cliente'}`

  return (
    <a
      className="order-whatsapp"
      href={link}
      target={JANELA_WHATSAPP}
      rel="noopener noreferrer"
      aria-label={rotulo}
      title={rotulo}
      onClick={(evento) => evento.stopPropagation()}
    >
      <MessageCircle size={18} aria-hidden="true" />
    </a>
  )
}
