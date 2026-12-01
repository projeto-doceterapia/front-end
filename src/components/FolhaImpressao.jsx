import '../styles/folha-impressao.css'

export default function FolhaImpressao({ rotulo, children }) {
  return (
    <div className="folha-fundo">
      <article className="folha-impressao" aria-label={rotulo}>
        {children}
      </article>
    </div>
  )
}
