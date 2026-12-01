// On the items step the continue button sits under the cart, right after the last item.
export default function AcoesPedido({ etapa, aoVoltar, aoAvancar }) {
  return (
    <footer className="order-actions">
      <button type="button" className="outline-button order-back" onClick={aoVoltar}>Voltar</button>
      {etapa === 1 && <button type="button" className="primary-button botao-preenche" onClick={aoAvancar}>Continuar: escolher itens</button>}
    </footer>
  )
}
