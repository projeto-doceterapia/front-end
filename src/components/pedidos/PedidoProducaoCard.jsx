import { CalendarDays, MessageSquare, UserRound } from 'lucide-react'
import BotaoWhatsAppPedido from './BotaoWhatsAppPedido'
import AcaoAvancarFase from './AcaoAvancarFase'
import IndicadorFaltaInsumo from './IndicadorFaltaInsumo'
import { codigoPedido, dataPedido, formatarData, nomeCliente, produtosDoPedido, textoStatus } from './pedidoUtils'
import { destaquePrazo } from './producaoUtils'

export default function PedidoProducaoCard({ pedido, clientes, itens, produtos, pagamento, onAbrir, onPedidoAtualizado }) {
  const dataEntrega = dataPedido(pedido)
  const hoje = new Date()
  hoje.setHours(0, 0, 0, 0)
  const data = dataEntrega ? new Date(`${dataEntrega}T00:00:00`) : null
  const dias = data ? Math.ceil((data - hoje) / 86400000) : null
  const classePrazo = dias === 0 ? 'due-today' : dias != null && dias < 0 ? 'due-late' : 'due-soon'
  const linhasProduto = produtosDoPedido(pedido, itens, produtos)
  const status = pedido.statusPedido
  const destaque = destaquePrazo(status, dias)
  const telefone = pedido.telefoneCliente?.trim()

  // The whole card opens the detail; its own buttons, links and dialogs keep their clicks.
  function abrirPeloCartao(evento) {
    if (evento.target.closest('button, a, input, select, textarea, [role="dialog"], .confirm-overlay')) return
    onAbrir()
  }

  return (
    <article className="production-order" onClick={abrirPeloCartao}>
      <div className={`production-deadline ${classePrazo}`}>
        <strong>{dias == null ? '—' : dias < 0 ? Math.abs(dias) : dias === 0 ? '!' : dias}</strong>
        <span>{dias == null ? 'prazo' : dias < 0 ? 'atraso' : dias === 0 ? 'hoje' : dias === 1 ? 'dia' : 'dias'}</span>
      </div>
      <div className="production-order-main">
        <div className="production-tags">
          <button type="button" className="order-code order-open" aria-label={`Ver pedido ${codigoPedido(pedido.idPedido)}`} onClick={onAbrir}>{codigoPedido(pedido.idPedido)}</button>
          <span className={`order-status status-${String(status || '').toLowerCase()}`}>{status === 'AGUARDANDO_SINAL' ? 'Aguardando sinal — não produzir' : textoStatus(status)}</span>
          {destaque && <span className="order-highlight">{destaque}</span>}
          {pagamento?.statusPagamento === 'PAGO_INTEGRAL' && <span className="order-highlight paid-tag">Pago</span>}
          <IndicadorFaltaInsumo pedido={pedido} />
        </div>
        <h2>{linhasProduto.join(', ') || pedido.tipoPedido || 'Pedido sem produtos'}</h2>
        <div className="production-order-meta">
          <span><UserRound size={13} />{nomeCliente(pedido, clientes)}</span>
          {telefone && <span className="production-contato">{telefone}<BotaoWhatsAppPedido nomeCliente={nomeCliente(pedido, clientes)} telefoneCliente={telefone} /></span>}
          <span><CalendarDays size={13} />{formatarData(dataEntrega)}</span>
          {pedido.anotacao && <span className="production-note" title={pedido.anotacao}><MessageSquare size={13} /> {pedido.anotacao}</span>}
        </div>
      </div>
      <div className="production-order-actions">
        <AcaoAvancarFase pedido={pedido} onPedidoAtualizado={onPedidoAtualizado} compacto />
      </div>
    </article>
  )
}