import { Settings2 } from 'lucide-react'
import useSessao from '../sessao/useSessao'

export default function ResumoAgenda({ pedidos, aoConfigurarFarol }) {
  const { ehDona } = useSessao()
  const quantidade = (status) => pedidos.filter((pedido) => pedido.statusPedido === status).length

  return (
    <div className="agenda-stats">
      <strong>{pedidos.length} <span>Pedidos no período</span></strong>
      <i />
      <strong className="orange">{quantidade('AGUARDANDO_SINAL')} <span>Aguardando sinal</span></strong>
      <i />
      <strong className="amber">{quantidade('ESPERANDO_FAZER')} <span>Aguardando produção</span></strong>
      <i />
      <strong className="blue">{quantidade('EM_PRODUCAO')} <span>Em produção</span></strong>
      <i />
      <strong className="purple">{quantidade('AGUARDANDO_ENTREGA')} <span>Aguardando entrega</span></strong>

      {ehDona && (
        <button className="outline-button" onClick={aoConfigurarFarol}>
          <Settings2 size={13} />
          Limites de lotação
        </button>
      )}
    </div>
  )
}
