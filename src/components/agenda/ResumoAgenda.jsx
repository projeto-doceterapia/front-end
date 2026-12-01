import { Settings2 } from 'lucide-react'
import useSessao from '../sessao/useSessao'
import { plural } from '../formatos'
import { contarDiasPorNivel } from './farolUtils'

// Order counts and day counts sit in separate labelled groups, each value carrying its unit.
export default function ResumoAgenda({ pedidos, niveis = {}, aoConfigurarFarol }) {
  const { ehDona } = useSessao()
  const entregues = pedidos.filter((pedido) => pedido.statusPedido === 'ENTREGUE').length
  const dias = contarDiasPorNivel(Object.values(niveis))

  return (
    <div className="agenda-stats">
      <section className="agenda-stats-grupo" aria-label="Pedidos do mês">
        <small>Pedidos</small>
        <strong>{plural(pedidos.length, 'pedido', 'pedidos')} <span>no mês</span></strong>
        <i />
        <strong className="green">{entregues}/{plural(pedidos.length, 'pedido', 'pedidos')} <span>entregues</span></strong>
      </section>
      <section className="agenda-stats-grupo" aria-label="Dias do mês">
        <small>Dias</small>
        <strong className="green">{plural(dias.livreOuPouca, 'dia', 'dias')} <span>{dias.livreOuPouca === 1 ? 'livre ou com pouca demanda' : 'livres ou com pouca demanda'}</span></strong>
        <i />
        <strong className="amber">{plural(dias.quase, 'dia', 'dias')} <span>{dias.quase === 1 ? 'quase cheio' : 'quase cheios'}</span></strong>
        <i />
        <strong className="red">{plural(dias.sobrecarregado, 'dia', 'dias')} <span>{dias.sobrecarregado === 1 ? 'sobrecarregado' : 'sobrecarregados'}</span></strong>
      </section>

      {ehDona && (
        <button className="outline-button" onClick={aoConfigurarFarol}>
          <Settings2 size={13} />
          Limites de lotação
        </button>
      )}
    </div>
  )
}
