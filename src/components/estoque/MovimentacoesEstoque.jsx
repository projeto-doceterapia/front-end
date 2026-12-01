import { useEffect, useState } from 'react'
import Filtros from '../visao-geral/Filtros'
import { ultimosDias } from '../visao-geral/periodoUtils'
import { buscarMovimentacoes } from '../../services/movimentacoes'
import { paginar, sentidoMovimento } from './estoqueUtils'
import { quantidade } from '../formatos'

const TIPOS = {
  SALDO_INICIAL: 'Saldo inicial',
  ENTRADA_COMPRA: 'Entrada de compra',
  AJUSTE: 'Ajuste',
  SAIDA_PRODUCAO: 'Saída para produção',
}

export default function MovimentacoesEstoque({ insumos }) {
  const [periodo, setPeriodo] = useState(() => ultimosDias(new Date(), 30))
  const [insumoId, setInsumoId] = useState('')
  const [tentativa, setTentativa] = useState(0)
  const [estado, setEstado] = useState({ carregando: true, erro: false, movimentos: [] })
  const [pagina, setPagina] = useState(1)

  useEffect(() => {
    let ativo = true
    buscarMovimentacoes({ ...periodo, insumoId })
      .then((movimentos) => { if (ativo) setEstado({ carregando: false, erro: false, movimentos: movimentos || [] }) })
      .catch(() => { if (ativo) setEstado({ carregando: false, erro: true, movimentos: [] }) })
    return () => { ativo = false }
  }, [periodo, insumoId, tentativa])

  function recarregar(alteracao) {
    setEstado((atual) => ({ ...atual, carregando: true, erro: false }))
    setPagina(1)
    alteracao()
  }

  const { carregando, erro, movimentos } = estado
  const paginaAtual = paginar(movimentos, pagina)
  const nomes = new Map(insumos.map((insumo) => [insumo.idInsumo, insumo]))

  return (
    <section className="stock-panel stock-movements" aria-label="Movimentações de estoque" aria-busy={carregando}>
      <div className="stock-movements-toolbar">
        <h2>Movimentações</h2>
        <Filtros idPrefixo="movimentos" de={periodo.de} ate={periodo.ate}
          onChange={(novo) => recarregar(() => setPeriodo(novo))} />
        <label>Insumo{' '}
          <select value={insumoId} onChange={(evento) => recarregar(() => setInsumoId(evento.target.value))}>
            <option value="">Todos os insumos</option>
            {insumos.map((insumo) => <option key={insumo.idInsumo} value={insumo.idInsumo}>{insumo.nome}</option>)}
          </select>
        </label>
      </div>
      {!carregando && !erro && movimentos.length > 0 && (
        <div className="stock-table-scroll"><table className="stock-table">
          <thead><tr><th>Data</th><th>Insumo</th><th>Tipo</th><th>Quantidade</th></tr></thead>
          <tbody>{paginaAtual.itens.map((movimento) => {
            const insumo = nomes.get(movimento.insumoId)
            const sentido = sentidoMovimento(movimento.quantidade)
            return <tr key={movimento.idMovimentacao} className={`movimento-${sentido.rotulo === 'Saída' ? 'saida' : 'entrada'}`}>
              <td>{new Date(movimento.ocorridoEm).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</td>
              <td>{insumo?.nome ?? `Insumo ${movimento.insumoId}`}</td>
              <td><span aria-hidden="true">{sentido.seta} </span><span>{TIPOS[movimento.tipo] ?? movimento.tipo}</span></td>
              <td>{sentido.sinal}{quantidade(Math.abs(Number(movimento.quantidade)), insumo?.unidade)}</td>
            </tr>
          })}</tbody>
        </table></div>
      )}
      {!carregando && !erro && paginaAtual.totalPaginas > 1 && (
        <nav className="stock-paginacao" aria-label="Páginas de movimentações">
          <button type="button" className="stock-secondary" disabled={paginaAtual.pagina === 1} onClick={() => setPagina(paginaAtual.pagina - 1)}>Anterior</button>
          <span aria-live="polite">Página {paginaAtual.pagina} de {paginaAtual.totalPaginas} · {movimentos.length} movimentações</span>
          <button type="button" className="stock-secondary" disabled={paginaAtual.pagina === paginaAtual.totalPaginas} onClick={() => setPagina(paginaAtual.pagina + 1)}>Próxima</button>
        </nav>
      )}
      {carregando && <p className="stock-empty" role="status">Carregando movimentações...</p>}
      {erro && <div className="stock-empty" role="alert"><p>Não foi possível carregar as movimentações.</p><button type="button" className="stock-secondary" onClick={() => recarregar(() => setTentativa((valor) => valor + 1))}>Tentar novamente</button></div>}
      {!carregando && !erro && !movimentos.length && <p className="stock-empty">Nenhuma movimentação neste período.</p>}
    </section>
  )
}
