import { useEffect, useRef, useState } from 'react'
import { RotateCcw, X } from 'lucide-react'
import CampoCep from '../../components/endereco/CampoCep'
import { montarEndereco } from '../../components/endereco/enderecoUtils'
import AcoesPedido from '../../components/pedido/AcoesPedido'
import CabecalhoPedido from '../../components/pedido/CabecalhoPedido'
import Carrinho from '../../components/pedido/Carrinho'
import CatalogoProdutos from '../../components/pedido/CatalogoProdutos'
import EtapasPedido from '../../components/pedido/EtapasPedido'
import Pagamento from '../../components/pedido/Pagamento'
import ResumoPedido from '../../components/pedido/ResumoPedido'
import api from '../../services/api'
import { avancarStatus } from '../../services/pedidos'
import useToast from '../../components/feedback/useToast'
import useConfirmacaoComFalta from '../../components/pedido/useConfirmacaoComFalta'
import { codigoPedido } from '../../components/pedidos/pedidoUtils'
import CampoPedido from '../../components/pedido/CampoPedido'
import ComboCliente from '../../components/pedidos/ComboCliente'
import { errosClienteEntrega } from '../../components/pedido/validacaoPedido'
import { rascunhoVazio } from '../../components/pedido/rascunhoPedido'
import { dataPorExtenso, dinheiro } from '../../components/formatos'

const LIMITE_ENDERECO = 255
const AJUDA_CLIENTES = {
  carregando: 'Carregando clientes...',
  erro: 'Não foi possível carregar os clientes.',
  vazio: 'Nenhum cliente cadastrado ainda.',
}

export default function Pedido({ rascunho, onRascunhoChange, avisoRecuperado, onFecharAviso, onComecarDoZero, onNovoCliente, onBack, onConcluido }) {
  const { etapa, cliente, textoCliente, itens, dados } = rascunho
  const [produtos, setProdutos] = useState([])
  const [clientes, setClientes] = useState([])
  const [estadoClientes, setEstadoClientes] = useState('carregando')
  const [salvando, setSalvando] = useState(null)
  const toast = useToast()
  const { executar, dialogo } = useConfirmacaoComFalta()
  const [erro, setErro] = useState('')
  const [errosCampos, setErrosCampos] = useState({})
  const [ajudaEndereco, setAjudaEndereco] = useState(false)
  const campoEndereco = useRef(null)
  const ultimaSugestao = useRef({ endereco: '', cep: '' })

  // Updates keep the same draft object when nothing changed, so the recovered-draft notice only hides on real edits.
  function alterar(chave, valor) {
    onRascunhoChange((atual) => {
      const novo = typeof valor === 'function' ? valor(atual[chave]) : valor
      return novo === atual[chave] ? atual : { ...atual, [chave]: novo }
    })
  }

  const setDados = (valor) => alterar('dados', valor)
  const setItens = (valor) => alterar('itens', valor)
  const setEtapa = (valor) => alterar('etapa', valor)

  useEffect(() => {
    async function buscarDados() {
      try {
        const respostas = await Promise.all([
          api.get('/produtos'),
          api.get('/clientes/resumo'),
        ])
        setProdutos(respostas[0].data || [])
        setClientes(respostas[1].data || [])
        setEstadoClientes('pronto')
      } catch (erro) {
        setEstadoClientes('erro')
        setErro('Não foi possível carregar clientes e produtos.')
        console.error(erro)
      }
    }

    buscarDados()
  }, [])

  const opcoesCliente = cliente && !clientes.some((item) => item.idCliente === cliente.idCliente)
    ? [...clientes, cliente]
    : clientes

  const total = itens.reduce((soma, item) => soma + Number(item.produto.precoAtual) * item.quantidade, 0)
  const entrega = dados.formaEntrega === 'ENTREGA'
  const enderecoSugerido = cliente?.endereco?.trim() || ''
  const cepSugerido = cliente?.cep || ''
  const usandoSugestao = Boolean(enderecoSugerido) && dados.enderecoEntrega === enderecoSugerido

  // The registered address is only a suggestion: text the user typed is never overwritten.
  useEffect(() => {
    if (!entrega) return
    const anterior = ultimaSugestao.current
    ultimaSugestao.current = { endereco: enderecoSugerido, cep: cepSugerido }
    onRascunhoChange((rascunhoAtual) => {
      const atual = rascunhoAtual.dados
      if (atual.enderecoEntrega && atual.enderecoEntrega !== anterior.endereco) return rascunhoAtual
      const cep = !atual.cep || atual.cep === anterior.cep ? cepSugerido : atual.cep
      if (atual.enderecoEntrega === enderecoSugerido && atual.cep === cep) return rascunhoAtual
      return { ...rascunhoAtual, dados: { ...atual, enderecoEntrega: enderecoSugerido, cep } }
    })
  }, [entrega, enderecoSugerido, cepSugerido, onRascunhoChange])

  function alterarDados(evento) {
    const { name, value } = evento.target
    setDados((atual) => ({ ...atual, [name]: value }))
  }

  function digitarCliente(texto) {
    onRascunhoChange((atual) => ({ ...atual, textoCliente: texto, cliente: null }))
  }

  function selecionarCliente(escolhido) {
    onRascunhoChange((atual) => ({ ...atual, textoCliente: escolhido.nome, cliente: escolhido }))
  }

  function preencherEnderecoEntrega(endereco) {
    setDados((atual) => ({ ...atual, enderecoEntrega: montarEndereco(endereco).slice(0, LIMITE_ENDERECO) }))
    setAjudaEndereco(true)
    campoEndereco.current?.focus()
  }

  function usarEnderecoDoCadastro() {
    setDados((atual) => ({ ...atual, enderecoEntrega: enderecoSugerido, cep: cepSugerido || atual.cep }))
  }

  function adicionar(produto) {
    const itemExistente = itens.find((item) => item.produto.idProduto === produto.idProduto)

    if (itemExistente) {
      alterarQuantidade(produto.idProduto, 1)
      return
    }

    setItens([...itens, { produto, quantidade: 1 }])
  }

  function alterarQuantidade(idProduto, variacao) {
    setItens(itens.map((item) => {
      if (item.produto.idProduto !== idProduto) return item
      return { ...item, quantidade: Math.max(1, item.quantidade + variacao) }
    }))
  }

  function remover(idProduto) {
    setItens(itens.filter((item) => item.produto.idProduto !== idProduto))
  }

  function avancar() {
    setErro('')

    if (etapa === 1) {
      const erros = errosClienteEntrega({ cliente, dados })
      setErrosCampos(erros)
      if (Object.keys(erros).length) {
        setErro('Revise os campos destacados para continuar.')
        return
      }
    }

    if (etapa === 2 && !itens.length) {
      setErro('Adicione pelo menos um produto ao pedido.')
      return
    }

    setEtapa(etapa + 1)
  }

  function voltar() {
    setErro('')
    if (etapa === 1) {
      onBack()
      return
    }
    setEtapa(etapa - 1)
  }

  async function criarOrcamento() {
    const pedido = {
      clienteId: cliente.idCliente,
      tipoPedido: 'ORCAMENTO',
      statusPedido: 'ORCAMENTO',
      formaEntrega: dados.formaEntrega,
      enderecoEntrega: entrega ? dados.enderecoEntrega : null,
      cep: entrega && dados.cep.length === 8 ? dados.cep : null,
      dataEntrega: dados.dataEntrega,
      anotacao: dados.anotacao,
    }

    const resposta = await api.post('/pedidos', pedido)

    await Promise.all(itens.map((item) => api.post('/itens-pedido', {
      fkProduto: item.produto.idProduto,
      fkPedido: resposta.data.idPedido,
      quantidade: item.quantidade,
      valorUnitario: item.produto.precoAtual,
      observacao: null,
    })))

    return resposta.data.idPedido
  }

  // The API always creates an order as a quote; registering confirms it right away through the status endpoint.
  async function salvar(confirmar) {
    if (salvando) return
    setSalvando(confirmar ? 'pedido' : 'orcamento')
    setErro('')

    let idPedido
    try {
      idPedido = await criarOrcamento()
    } catch (erro) {
      setErro('Não foi possível salvar o pedido. Confira os dados e tente novamente.')
      console.error(erro)
      setSalvando(null)
      return
    }

    const codigo = codigoPedido(idPedido)
    if (!confirmar) {
      toast.sucesso(`Orçamento ${codigo} salvo.`)
      onConcluido(idPedido)
      return
    }

    try {
      const resultado = await executar((confirmarComFalta) => avancarStatus(idPedido, 'AGUARDANDO_SINAL', confirmarComFalta))
      if (resultado.cancelado) toast.erro(`Pedido ${codigo} salvo como orçamento. Confirme-o no detalhe quando quiser.`)
      else if (!resultado.comFalta) toast.sucesso(`Pedido ${codigo} registrado. Aguardando o sinal.`)
    } catch (erro) {
      toast.erro(`Pedido ${codigo} salvo como orçamento, mas não foi confirmado. Confirme-o no detalhe.`)
      console.error(erro)
    }
    onConcluido(idPedido)
  }

  return (
    <main className="order-page">
      <CabecalhoPedido etapa={etapa} />
      {avisoRecuperado && (
        <p className="order-draft-notice" role="status">
          <span>Pedido em andamento recuperado</span>
          <button type="button" className="order-draft-close" aria-label="Fechar aviso" onClick={onFecharAviso}><X size={16} aria-hidden="true" /></button>
        </p>
      )}
      <div className="order-steps-row">
        <EtapasPedido etapa={etapa} />
        {!rascunhoVazio(rascunho) && (
          <button type="button" className="order-reset" aria-label="Limpar formulário e começar do zero" onClick={onComecarDoZero}>
            <RotateCcw size={20} aria-hidden="true" />
          </button>
        )}
      </div>
      {erro && <p className="form-error order-error" role="alert">{erro}</p>}

      {etapa === 1 && (
        <section className="order-data order-panel">
          <header><h2>Cliente e entrega</h2></header>
          <div className="order-data-body">
            <CampoPedido rotulo="Cliente" obrigatorio erro={errosCampos.cliente} ajuda={AJUDA_CLIENTES[estadoClientes === 'pronto' && !clientes.length ? 'vazio' : estadoClientes]} larguraTotal>
              {(campo) => (
                <ComboCliente
                  campo={campo}
                  clientes={opcoesCliente}
                  texto={textoCliente}
                  onTextoChange={digitarCliente}
                  onSelecionar={selecionarCliente}
                  onNovoCliente={onNovoCliente}
                />
              )}
            </CampoPedido>
            <CampoPedido rotulo="Data de entrega" obrigatorio erro={errosCampos.dataEntrega} ajuda={dataPorExtenso(dados.dataEntrega)}>
              {(campo) => <input {...campo} name="dataEntrega" type="date" value={dados.dataEntrega} onChange={alterarDados} />}
            </CampoPedido>
            <CampoPedido rotulo="Forma de entrega">
              {(campo) => (
                <select {...campo} name="formaEntrega" value={dados.formaEntrega} onChange={alterarDados}>
                  <option value="RETIRADA">Retirada</option>
                  <option value="ENTREGA">Entrega</option>
                </select>
              )}
            </CampoPedido>
            {entrega && <>
              <div className="order-data-field">
                <CampoCep id="cep-entrega" valor={dados.cep} onChange={(cep) => setDados((atual) => ({ ...atual, cep }))} onEnderecoEncontrado={preencherEnderecoEntrega} />
              </div>
              <CampoPedido rotulo="Endereço de entrega" obrigatorio erro={errosCampos.enderecoEntrega} ajuda={ajudaEndereco ? 'Complete com o número e o complemento.' : undefined} larguraTotal>
                {(campo) => <input {...campo} ref={campoEndereco} name="enderecoEntrega" value={dados.enderecoEntrega} onChange={alterarDados} maxLength={LIMITE_ENDERECO} />}
              </CampoPedido>
              {enderecoSugerido && (
                <p className="delivery-suggestion full-width" role="status">
                  {usandoSugestao
                    ? 'Endereço do cadastro do cliente. Alterar aqui vale só para este pedido.'
                    : <button type="button" onClick={usarEnderecoDoCadastro}>Usar endereço do cadastro</button>}
                </p>
              )}
            </>}
          </div>
        </section>
      )}

      {etapa === 2 && (
        <div className="order-content items-content">
          <CatalogoProdutos produtos={produtos} aoAdicionar={adicionar} dinheiro={dinheiro} />
          <Carrinho itens={itens} total={total} dinheiro={dinheiro} aoRemover={remover} aoAlterarQuantidade={alterarQuantidade} aoContinuar={avancar} />
        </div>
      )}

      {etapa === 3 && (
        <div className="order-content payment-content">
          <Pagamento total={total} dinheiro={dinheiro} dados={dados} aoAlterar={alterarDados} />
          <ResumoPedido itens={itens} total={total} dinheiro={dinheiro} cliente={cliente} dados={dados} aoSalvarOrcamento={() => salvar(false)} aoRegistrar={() => salvar(true)} salvando={salvando} />
        </div>
      )}

      <AcoesPedido etapa={etapa} aoVoltar={voltar} aoAvancar={avancar} />
      {dialogo}
    </main>
  )
}
