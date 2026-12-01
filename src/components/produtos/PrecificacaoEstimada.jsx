import { DollarSign, TrendingUp } from 'lucide-react'
import { formatarMoeda, formatarPercentual } from './precificacaoUtils'

function rotuloDaMargem(lucro) {
  if (lucro === null) return 'Custo indisponível'
  if (lucro > 0) return 'Margem positiva'
  if (lucro < 0) return 'Margem negativa'
  return 'Sem margem'
}

export default function PrecificacaoEstimada({ produto }) {
  const preco = Number(produto.precoAtual || 0)
  const custoDisponivel = produto.custoEstimado != null
  const lucro = custoDisponivel ? preco - Number(produto.custoEstimado) : null
  const margem = custoDisponivel && preco > 0 ? (lucro / preco) * 100 : 0

  return (
    <section
      className={`pricing-panel ${lucro !== null && lucro < 0 ? 'negative' : ''}`}
      aria-label="Precificação estimada"
    >
      <header>
        <span>
          <DollarSign size={14} /> Precificação estimada
        </span>
        <span className="margin-badge">{rotuloDaMargem(lucro)}</span>
      </header>
      <div className="pricing-grid">
        <div>
          <small>Custo estimado</small>
          <span>{formatarMoeda(produto.custoEstimado)}</span>
        </div>
        <div>
          <small>Preço sugerido</small>
          <span className="suggested-price">{formatarMoeda(produto.precoSugerido)}</span>
        </div>
        <div>
          <small>Preço atual</small>
          <span>{formatarMoeda(preco)}</span>
        </div>
        <div>
          <small>Lucro estimado</small>
          <span className="profit-value">
            {lucro === null ? formatarMoeda(null) : `${lucro > 0 ? '+' : ''}${formatarMoeda(lucro)}`}
          </span>
        </div>
      </div>
      <p className="margem-origem">
        {produto.margemLucro == null
          ? 'Margem padrão'
          : `Margem própria: ${formatarPercentual(produto.margemLucro)}`}
      </p>
      {custoDisponivel ? (
        <div className="margin-progress">
          <div className="margin-track">
            <span style={{ width: `${Math.min(100, Math.max(0, margem))}%` }} />
          </div>
          <span>{Math.round(margem)}%</span>
          <TrendingUp size={13} />
        </div>
      ) : (
        <p className="margem-origem">
          O custo depende da ficha técnica e do preço de compra dos insumos.
        </p>
      )}
    </section>
  )
}
