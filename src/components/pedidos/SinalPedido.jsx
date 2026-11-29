import { useEffect, useRef, useState } from 'react'
import useToast from '../feedback/useToast'
import { buscarPagamentoDoPedido, registrarSinal } from '../../services/pagamentos'
import { mensagemErro } from './fluxoPedido'
import { FORMA_PAGAMENTO, formatarDataCompleta } from './pedidoUtils'

function situacaoSinal(pagamento) {
  if (!pagamento.dataPagamentoSinal) return 'Pendente'
  const forma = FORMA_PAGAMENTO[pagamento.formaPagamentoSinal] || pagamento.formaPagamentoSinal || 'forma não informada'
  return `Recebido em ${formatarDataCompleta(pagamento.dataPagamentoSinal)} via ${forma}`
}

function ConfirmacaoSinal({ pagamento, onConfirmado }) {
  const toast = useToast()
  const [confirmando, setConfirmando] = useState(false)
  const [formaPagamento, setFormaPagamento] = useState('')
  const [enviando, setEnviando] = useState(false)
  // State updates land after the next click event, so a ref blocks the double submit synchronously.
  const emCurso = useRef(false)
  const idCampo = `sinal-${pagamento.idPagamento}-forma`

  function voltar() {
    setConfirmando(false)
    setFormaPagamento('')
  }

  async function confirmar(evento) {
    evento.preventDefault()
    if (!formaPagamento || emCurso.current) return
    emCurso.current = true
    setEnviando(true)
    try {
      const atualizado = await registrarSinal(pagamento.idPagamento, { formaPagamento })
      toast.sucesso('Sinal confirmado. Pedido aguardando produção.')
      onConfirmado(atualizado)
    } catch (erro) {
      toast.erro(mensagemErro(erro, 'Não foi possível confirmar o sinal. Tente novamente.'))
    } finally {
      emCurso.current = false
      setEnviando(false)
    }
  }

  if (!confirmando) {
    return <button type="button" className="order-action order-action-primary" onClick={() => setConfirmando(true)}>Confirmar sinal recebido</button>
  }

  return (
    <form className="pedido-form pagamento-registro" onSubmit={confirmar}>
      <fieldset>
        <legend>Confirmar sinal recebido</legend>
        <label htmlFor={idCampo}>Forma de pagamento do sinal</label>
        <select id={idCampo} value={formaPagamento} onChange={(evento) => setFormaPagamento(evento.target.value)} required>
          <option value="">Selecione</option>
          {Object.entries(FORMA_PAGAMENTO).map(([valor, rotulo]) => <option key={valor} value={valor}>{rotulo}</option>)}
        </select>
        <p className="pedido-aviso">O recebimento é registrado com a data de hoje.</p>
        <div className="pedido-dialogo-acoes">
          <button type="button" className="order-action" onClick={voltar} disabled={enviando}>Voltar</button>
          <button type="submit" className="order-action order-action-primary" disabled={!formaPagamento || enviando} aria-busy={enviando}>
            {enviando ? 'Confirmando...' : 'Confirmar'}
          </button>
        </div>
      </fieldset>
    </form>
  )
}

// Staff view of the deposit: status and confirmation only, never money amounts.
export default function SinalPedido({ pedido, pagamento: pagamentoInicial, onPedidoAtualizado }) {
  const [pagamento, setPagamento] = useState(pagamentoInicial || null)
  const [carga, setCarga] = useState(pagamentoInicial ? 'pronto' : 'carregando')
  const [tentativa, setTentativa] = useState(0)
  const statusPedido = pedido.statusPedido

  useEffect(() => {
    if (pagamentoInicial) return undefined
    let ativo = true
    buscarPagamentoDoPedido(pedido.idPedido)
      .then((resposta) => {
        if (!ativo) return
        setPagamento(resposta)
        setCarga('pronto')
      })
      .catch((erro) => {
        if (ativo) setCarga(erro?.response?.status === 404 ? 'sem-pagamento' : 'erro')
      })
    return () => {
      ativo = false
    }
  }, [pagamentoInicial, pedido.idPedido, tentativa])

  function tentarNovamente() {
    setCarga('carregando')
    setTentativa((atual) => atual + 1)
  }

  function confirmado(atualizado) {
    setPagamento(atualizado)
    // The server moves the order to production in the same transaction as the deposit.
    if (statusPedido === 'AGUARDANDO_SINAL') onPedidoAtualizado({ idPedido: pedido.idPedido, statusPedido: 'ESPERANDO_FAZER' })
  }

  let conteudo
  if (carga === 'carregando') conteudo = <p role="status">Carregando sinal...</p>
  else if (carga === 'sem-pagamento') conteudo = <p className="pedido-vazio">O sinal pode ser confirmado depois que o pedido for confirmado.</p>
  else if (carga === 'erro') {
    conteudo = (
      <div role="alert" className="pedido-vazio">
        <p>Não foi possível carregar o sinal.</p>
        <button type="button" className="order-action" onClick={tentarNovamente}>Tentar novamente</button>
      </div>
    )
  } else {
    const podeConfirmar = !pagamento.dataPagamentoSinal && statusPedido === 'AGUARDANDO_SINAL'
    conteudo = (
      <>
        <dl className="pedido-dados">
          <div><dt>Situação</dt><dd>{situacaoSinal(pagamento)}</dd></div>
        </dl>
        {podeConfirmar && <ConfirmacaoSinal pagamento={pagamento} onConfirmado={confirmado} />}
      </>
    )
  }

  return (
    <section className="pedido-secao" aria-label="Sinal">
      <h3>Sinal</h3>
      {conteudo}
    </section>
  )
}
