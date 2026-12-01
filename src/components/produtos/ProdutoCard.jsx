import { useState } from 'react'
import { ChevronDown, CookingPot, Pencil, Tag } from 'lucide-react'
import useSessao from '../sessao/useSessao'
import FichaTecnica from './FichaTecnica'
import useFichaTecnica from './useFichaTecnica'
import PrecificacaoEstimada from './PrecificacaoEstimada'
import { formatarMoeda, precoAbaixoDoSugerido } from './precificacaoUtils'
import '../../styles/produtos.css'

function resumoDaFicha({ carregando, erro, linhas }) {
  if (carregando) return 'Carregando insumos...'
  if (erro) return 'Insumos indisponíveis'
  return `${linhas.length} ${linhas.length === 1 ? 'insumo' : 'insumos'}`
}

export default function ProdutoCard({ produto, aoEditar, onFichaAlterada }) {
  const { ehDona } = useSessao()
  const [expandido, setExpandido] = useState(false)
  const ficha = useFichaTecnica(produto.idProduto)

  const preco = Number(produto.precoAtual || 0)
  const abaixoDoSugerido = ehDona && precoAbaixoDoSugerido(produto)
  const semFicha = !ficha.carregando && !ficha.erro && ficha.linhas.length === 0
  const painelId = `produto-detalhes-${produto.idProduto}`

  return (
    <article className="expandable-card">
      <div className="catalog-row">
        <span className="catalog-icon">
          <CookingPot size={21} />
        </span>
        <div className="catalog-info">
          <strong>{produto.nome}</strong>
          <div>
            <span className="category-tag">
              <Tag size={11} />
              {produto.categoriaNome || 'Sem categoria'}
            </span>
            <small>{resumoDaFicha(ficha)}</small>
            {semFicha && <span className="badge-aviso">Sem ficha técnica</span>}
            {abaixoDoSugerido && (
              <span className="badge-aviso alerta">Preço abaixo do sugerido</span>
            )}
          </div>
        </div>
        <div className="product-price">
          <small>Preço</small>
          <b>{formatarMoeda(preco)}</b>
        </div>
        <button
          type="button"
          className="icon-action expand-action"
          aria-label={`${expandido ? 'Recolher' : 'Expandir'} ${produto.nome}`}
          title={`${expandido ? 'Recolher' : 'Expandir'} ${produto.nome}`}
          aria-expanded={expandido}
          aria-controls={painelId}
          onClick={() => setExpandido(!expandido)}
        >
          <ChevronDown size={17} className={expandido ? 'rotated' : ''} />
        </button>
        {ehDona && (
          <button
            type="button"
            className="icon-action"
            aria-label={`Editar ${produto.nome}`}
            title={`Editar ${produto.nome}`}
            onClick={aoEditar}
          >
            <Pencil size={17} />
          </button>
        )}
      </div>
      {expandido && (
        <div id={painelId} className="card-details product-details">
          <p className="detail-description">
            {produto.descricao || 'Produto sem descrição cadastrada.'}
          </p>
          <FichaTecnica
            produto={produto}
            ficha={ficha}
            podeEditar={ehDona}
            onFichaAlterada={onFichaAlterada}
          />
          {ehDona && <PrecificacaoEstimada produto={produto} />}
        </div>
      )}
    </article>
  )
}
