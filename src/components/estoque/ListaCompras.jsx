import { useEffect, useRef } from 'react'
import { Printer } from 'lucide-react'
import FolhaImpressao from '../FolhaImpressao'
import { NOME_NEGOCIO } from '../identidade'
import { quantidade } from '../formatos'
import { montarListaCompras } from './estoqueUtils'

export default function ListaCompras({ insumos, onBack }) {
  const titulo = useRef(null)
  const grupos = montarListaCompras(insumos)
  const geradaEm = new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })

  useEffect(() => { titulo.current?.focus() }, [])

  return (
    <main className="lista-compras">
      <div className="lista-compras-acoes" data-sem-impressao>
        <button type="button" className="stock-secondary" onClick={onBack}>Voltar ao Estoque</button>
        <button type="button" className="stock-primary botao-preenche" disabled={!grupos.length} onClick={() => window.print()}>
          <Printer size={16} aria-hidden="true" /> Imprimir ou salvar PDF
        </button>
      </div>
      <FolhaImpressao rotulo="Pré-visualização da lista de compras">
        <header className="lista-compras-cabecalho">
          <h1 ref={titulo} tabIndex={-1}>Lista de compras</h1>
          <p>{NOME_NEGOCIO} · gerada em {geradaEm}</p>
          <p className="lista-compras-nota">Quantidade sugerida: o que falta para voltar ao mínimo de cada insumo.</p>
        </header>
        {!grupos.length && <p>Nenhum insumo em falta, crítico ou baixo. Não há nada para comprar agora.</p>}
        {grupos.map((grupo) => (
          <section key={grupo.id} className={`lista-compras-grupo stock-${grupo.id === 'falta' ? 'critico' : grupo.id}`} aria-labelledby={`lista-${grupo.id}`}>
            <h2 id={`lista-${grupo.id}`}>{grupo.titulo} ({grupo.itens.length})</h2>
            <table className="lista-compras-tabela">
              <thead>
                <tr>
                  <th scope="col"><span className="stock-sr-only">Comprado</span></th>
                  <th scope="col">Insumo</th>
                  <th scope="col">Em estoque</th>
                  <th scope="col">Mínimo</th>
                  <th scope="col">Comprar</th>
                </tr>
              </thead>
              <tbody>
                {grupo.itens.map((item) => (
                  <tr key={item.idInsumo}>
                    <td><span className="lista-compras-caixa" aria-hidden="true" /></td>
                    <td>{item.nome}</td>
                    <td>{quantidade(item.quantidadeAtual, item.unidade)}</td>
                    <td>{quantidade(item.quantidadeMinima, item.unidade)}</td>
                    <td><strong>{quantidade(item.comprar, item.unidade)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        ))}
      </FolhaImpressao>
    </main>
  )
}
