// With onSelecionar, each card also filters the list below it; clicking the active card clears the filter.
export default function ResumoPedidos({ itens, selecionado = null, onSelecionar }) {
  return (
    <section className="orders-summary" aria-label="Resumo dos pedidos">
      {itens.map(({ titulo, valor, icone: Icone, cor, filtro }) => {
        const conteudo = (
          <>
            <div className="orders-summary-label"><span><Icone size={16} aria-hidden="true" /></span>{titulo}</div>
            <strong>{valor}</strong>
          </>
        )
        if (!onSelecionar) return <article className={`orders-summary-card ${cor}`} key={titulo}>{conteudo}</article>
        const ativo = selecionado === filtro
        return (
          <button
            type="button"
            className={`orders-summary-card orders-summary-filter ${cor}${ativo ? ' selected' : ''}`}
            aria-pressed={ativo}
            title={ativo ? 'Mostrar todos' : `Filtrar: ${titulo}`}
            onClick={() => onSelecionar(ativo ? null : filtro)}
            key={titulo}
          >
            {conteudo}
          </button>
        )
      })}
    </section>
  )
}
