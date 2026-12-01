import { useId } from 'react'

function Erro({ id, mensagem }) {
  return mensagem ? <small id={id} className="campo-erro">{mensagem}</small> : null
}

export default function ProdutoForm({ form, aoAlterar, categorias, erros = {}, aoSalvar, children }) {
  const id = useId()
  const campo = (nome) => ({
    'aria-invalid': erros[nome] ? 'true' : undefined,
    'aria-describedby': erros[nome] ? `${id}-${nome}-erro` : undefined,
  })
  const alterar = (nome) => (evento) => aoAlterar({ ...form, [nome]: evento.target.value })

  return (
    <form className="catalog-form" onSubmit={aoSalvar} noValidate>
      <label>
        Nome
        <input autoFocus value={form.nome} onChange={alterar('nome')} {...campo('nome')} />
        <Erro id={`${id}-nome-erro`} mensagem={erros.nome} />
      </label>
      <label>
        Categoria
        <select value={form.fkCategoriaProduto} onChange={alterar('fkCategoriaProduto')} {...campo('fkCategoriaProduto')}>
          <option value="">Selecione</option>
          {categorias.map((c) => (
            <option value={c.idCategoriaProduto} key={c.idCategoriaProduto}>
              {c.nome}
            </option>
          ))}
        </select>
        <Erro id={`${id}-fkCategoriaProduto-erro`} mensagem={erros.fkCategoriaProduto} />
      </label>
      <label>
        Preço atual
        <input inputMode="decimal" placeholder="0,00" value={form.precoAtual} onChange={alterar('precoAtual')} {...campo('precoAtual')} />
        <Erro id={`${id}-precoAtual-erro`} mensagem={erros.precoAtual} />
      </label>
      <div className="campo">
        <label htmlFor={`${id}-margem`}>Margem própria (%)</label>
        <input
          id={`${id}-margem`}
          inputMode="decimal"
          value={form.margemLucro}
          aria-describedby={`${id}-margem-ajuda${erros.margemLucro ? ` ${id}-margemLucro-erro` : ''}`}
          aria-invalid={erros.margemLucro ? 'true' : undefined}
          onChange={alterar('margemLucro')}
        />
        <small id={`${id}-margem-ajuda`}>
          Opcional. Percentual somado ao custo. Ex.: custo R$ 10,00 com 40% → sugerido R$ 14,00.
          Vazio usa a margem padrão.
        </small>
        <Erro id={`${id}-margemLucro-erro`} mensagem={erros.margemLucro} />
      </div>
      <label>
        Descrição
        <textarea value={form.descricao} onChange={alterar('descricao')} />
      </label>
      <div className="catalog-modal-rodape">{children}</div>
    </form>
  )
}
