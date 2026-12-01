import { Check, FileText } from 'lucide-react'

export default function ResumoPedido({ itens, total, dinheiro, cliente, dados, aoSalvarOrcamento, aoRegistrar, salvando }) {
  return (
    <section className="summary-panel order-panel">
      <header><span className="panel-icon">$</span><h2>Resumo do pedido</h2></header>
      <div className="summary-body">
        <small>Cliente</small><p>{cliente?.nome || 'Não selecionado'}</p>
        <small>Entrega</small><p>{dados.formaEntrega === 'ENTREGA' ? dados.enderecoEntrega : 'Retirada'}</p>
        <small>Data</small><p>{formatarData(dados.dataEntrega)}</p>
        <hr /><small>Itens</small>
        {itens.map((item) => <p className="summary-item" key={item.produto.idProduto}>{item.produto.nome} x {item.quantidade}<b>{dinheiro(Number(item.produto.precoAtual) * item.quantidade)}</b></p>)}
        <hr /><p className="summary-total">Valor total <b>{dinheiro(total)}</b></p>
        <div className="summary-actions">
          <button type="button" className="outline-button" onClick={aoSalvarOrcamento} disabled={Boolean(salvando)}><FileText size={16} aria-hidden="true" />{salvando === 'orcamento' ? 'Salvando...' : 'Salvar como orçamento'}</button>
          <button type="button" className="primary-button botao-preenche" onClick={aoRegistrar} disabled={Boolean(salvando)}><Check size={16} aria-hidden="true" />{salvando === 'pedido' ? 'Registrando...' : 'Registrar pedido'}</button>
        </div>
        <p className="summary-actions-hint">O orçamento fica salvo para confirmar depois. Ao registrar, o pedido já fica aguardando o sinal.</p>
      </div>
    </section>
  )
}

function formatarData(data) {
  if (!data) return 'Data não informada'
  return new Date(`${data}T00:00:00`).toLocaleDateString('pt-BR')
}
