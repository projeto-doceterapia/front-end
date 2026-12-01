import { ClipboardList, Minus, Plus, Trash2 } from 'lucide-react'

export default function Carrinho({ itens, total, dinheiro, aoRemover, aoAlterarQuantidade, aoContinuar }) {
  return (
    <aside className="cart-panel order-panel">
      <header><span className="panel-icon"><ClipboardList size={17} /></span><h2>Itens do pedido</h2><b className="cart-count">{itens.length}</b></header>
      <div className="cart-items">
        {itens.map((item) => <Item item={item} dinheiro={dinheiro} aoRemover={() => aoRemover(item.produto.idProduto)} aoAlterarQuantidade={aoAlterarQuantidade} key={item.produto.idProduto} />)}
      </div>
      <footer>
        <p className="cart-subtotal">Subtotal <strong>{dinheiro(total)}</strong></p>
        {aoContinuar && <button type="button" className="primary-button cart-continue" onClick={aoContinuar}>Continuar: pagamento</button>}
      </footer>
    </aside>
  )
}

function Item({ item, dinheiro, aoRemover, aoAlterarQuantidade }) {
  const totalItem = Number(item.produto.precoAtual) * item.quantidade
  return (
    <article>
      <div className="cart-item-head">
        <strong>{item.produto.nome}</strong>
        <button type="button" className="cart-remove" aria-label={`Remover ${item.produto.nome}`} title={`Remover ${item.produto.nome}`} onClick={aoRemover}><Trash2 size={16} aria-hidden="true" /></button>
      </div>
      <div className="quantity">
        <button type="button" aria-label={`Diminuir quantidade de ${item.produto.nome}`} title={`Diminuir quantidade de ${item.produto.nome}`} onClick={() => aoAlterarQuantidade(item.produto.idProduto, -1)}><Minus size={13} aria-hidden="true" /></button>
        {item.quantidade}
        <button type="button" aria-label={`Aumentar quantidade de ${item.produto.nome}`} title={`Aumentar quantidade de ${item.produto.nome}`} onClick={() => aoAlterarQuantidade(item.produto.idProduto, 1)}><Plus size={13} aria-hidden="true" /></button>
        <p>{dinheiro(item.produto.precoAtual)}<b>{dinheiro(totalItem)}</b></p>
      </div>
    </article>
  )
}
