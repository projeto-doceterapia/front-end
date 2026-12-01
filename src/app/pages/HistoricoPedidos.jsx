import { useEffect, useMemo, useRef, useState } from 'react'
import { CircleCheck, CircleX, FileText, Search, ShoppingBag } from 'lucide-react'
import { PageTop } from './Produtos'
import PaginacaoPedidos from '../../components/pedidos/PaginacaoPedidos'
import PainelPedido from '../../components/pedidos/PainelPedido'
import ResumoPedidos from '../../components/pedidos/ResumoPedidos'
import TabelaHistoricoPedidos from '../../components/pedidos/TabelaHistoricoPedidos'
import FiltroPeriodoPedidos from '../../components/pedidos/FiltroPeriodoPedidos'
import useRecortePedidos from '../../components/pedidos/useRecortePedidos'
import api from '../../services/api'
import { buscarPedido } from '../../services/pedidos'
import { listarItensDosPedidos, listarPagamentosDosPedidos } from '../../services/pedidosConsulta'
import { STATUS_PEDIDO, dataPedido, substituirPedido } from '../../components/pedidos/pedidoUtils'
import { filtroAberturaHistorico, formatarDataCompleta } from '../../components/pedidos/filtrosUtils'

const ITENS_POR_PAGINA = 8
const ETAPAS = [['todos', 'Todos'], ...Object.entries(STATUS_PEDIDO)]

export default function HistoricoPedidos({ pedidoInicial = null, onNewOrder }) {
  const recorte = useRecortePedidos(filtroAberturaHistorico)
  const { pedidos, setPedidos, itens, pagamentos, carregando, erro, incluir } = recorte
  const [clientes, setClientes] = useState([])
  const [produtos, setProdutos] = useState([])
  const [etapa, setEtapa] = useState('todos')
  const [busca, setBusca] = useState('')
  const [pagina, setPagina] = useState(1)
  const [aberto, setAberto] = useState(pedidoInicial ? { id: pedidoInicial, modo: 'detalhe' } : null)
  const buscouInicial = useRef(false)

  useEffect(() => {
    // The edit dialog still offers the client list; rows use nomeCliente from the order.
    Promise.all([api.get('/clientes'), api.get('/produtos')])
      .then(([respostaClientes, respostaProdutos]) => {
        setClientes(respostaClientes.data || [])
        setProdutos(respostaProdutos.data || [])
      })
      .catch((falha) => console.error(falha))
  }, [])

  // A just-registered order may fall outside the loaded range; fetch it so its detail still opens.
  useEffect(() => {
    if (!pedidoInicial || carregando || buscouInicial.current) return
    buscouInicial.current = true
    if (pedidos.some((pedido) => Number(pedido.idPedido) === Number(pedidoInicial))) return
    Promise.all([buscarPedido(pedidoInicial), listarItensDosPedidos([pedidoInicial]), listarPagamentosDosPedidos([pedidoInicial])])
      .then(([pedido, itensPedido, pagamentosPedido]) => incluir({ pedidos: [pedido], itens: itensPedido, pagamentos: pagamentosPedido }))
      .catch((falha) => console.error(falha))
  }, [pedidoInicial, carregando, pedidos, incluir])

  const visiveis = useMemo(() => {
    const consulta = busca.trim().toLocaleLowerCase('pt-BR')
    return pedidos.filter((pedido) => {
      const produtoNomes = itens.filter((item) => Number(item.fkPedido) === Number(pedido.idPedido))
        .map((item) => produtos.find((produto) => Number(produto.idProduto) === Number(item.fkProduto))?.nome || '')
        .join(' ')
      const cliente = pedido.nomeCliente || pedido.clienteNome || clientes.find((registro) => Number(registro.idCliente) === Number(pedido.clienteId ?? pedido.fkCliente))?.nome || ''
      const texto = `${pedido.idPedido} ${cliente} ${produtoNomes}`.toLocaleLowerCase('pt-BR')
      return (etapa === 'todos' || pedido.statusPedido === etapa) && texto.includes(consulta)
    }).sort((a, b) => dataPedido(b).localeCompare(dataPedido(a)) || Number(b.idPedido) - Number(a.idPedido))
  }, [pedidos, clientes, itens, produtos, etapa, busca])

  const totalPaginas = Math.max(1, Math.ceil(visiveis.length / ITENS_POR_PAGINA))
  const pedidosPagina = visiveis.slice((pagina - 1) * ITENS_POR_PAGINA, pagina * ITENS_POR_PAGINA)
  const contar = (status) => pedidos.filter((pedido) => pedido.statusPedido === status).length
  const resumo = [
    { titulo: 'Total de pedidos', valor: pedidos.length, icone: ShoppingBag, cor: 'summary-rose', filtro: 'todos' },
    { titulo: 'Pedidos entregues', valor: contar('ENTREGUE'), icone: CircleCheck, cor: 'summary-green', filtro: 'ENTREGUE' },
    { titulo: 'Pedidos cancelados', valor: contar('CANCELADO'), icone: CircleX, cor: 'summary-red', filtro: 'CANCELADO' },
    { titulo: 'Orçamentos', valor: contar('ORCAMENTO'), icone: FileText, cor: 'summary-gray', filtro: 'ORCAMENTO' },
  ]

  const pedidoAberto = aberto && pedidos.find((pedido) => Number(pedido.idPedido) === Number(aberto.id))

  function atualizarNaLista(atualizado) {
    setPedidos((atuais) => substituirPedido(atuais, atualizado))
  }

  function alterarFiltro(setter, valor) {
    setter(valor)
    setPagina(1)
  }

  function carregarRecorte(novoFiltro) {
    setPagina(1)
    recorte.carregar(novoFiltro)
  }

  return (
    <main className="orders-page history-page">
      <div className="breadcrumb">Pedidos <span>›</span> Histórico</div>
      <PageTop titulo="Histórico de Pedidos" subtitulo="Consulte, filtre e acompanhe pedidos registrados" acao="Novo Pedido" aoClicar={onNewOrder} />
      <ResumoPedidos itens={resumo} selecionado={etapa} onSelecionar={(filtro) => alterarFiltro(setEtapa, filtro || 'todos')} />
      <FiltroPeriodoPedidos
        filtro={recorte.filtro}
        carregando={carregando}
        onAplicar={carregarRecorte}
        onRestaurar={() => carregarRecorte(filtroAberturaHistorico())}
      />
      <section className="history-panel" aria-busy={carregando}>
        <div className="history-controls">
          <div className="history-stages"><span>Filtrar por etapa</span><div>{ETAPAS.map(([valor, texto]) => <button type="button" className={etapa === valor ? 'selected' : ''} aria-pressed={etapa === valor} key={valor} onClick={() => alterarFiltro(setEtapa, valor)}>{valor !== 'todos' && <i className={`chip-dot status-${valor.toLowerCase()}`} aria-hidden="true" />}{texto}<b>{valor === 'todos' ? pedidos.length : pedidos.filter((pedido) => pedido.statusPedido === valor).length}</b></button>)}</div></div>
          <label className="history-search"><Search size={17} /><input value={busca} onChange={(evento) => alterarFiltro(setBusca, evento.target.value)} placeholder="Buscar por cliente, código ou produto..." /></label>
        </div>
        {erro && <p className="orders-error" role="alert">{erro}</p>}
        {carregando && <p className="orders-empty orders-loading" role="status">Carregando pedidos...</p>}
        {!carregando && !erro && !pedidos.length && <p className="orders-empty">Nenhum pedido com entrega entre {formatarDataCompleta(recorte.filtro.de)} e {formatarDataCompleta(recorte.filtro.ate)}.</p>}
        {!carregando && !erro && pedidos.length > 0 && (
          <TabelaHistoricoPedidos
            pedidos={pedidosPagina}
            clientes={clientes}
            itens={itens}
            produtos={produtos}
            pagamentos={pagamentos}
            onAbrir={(pedido) => setAberto({ id: pedido.idPedido, modo: 'detalhe' })}
            onEditar={(pedido) => setAberto({ id: pedido.idPedido, modo: 'editar' })}
          />
        )}
        {!carregando && !erro && visiveis.length > 0 && <PaginacaoPedidos totalItens={visiveis.length} porPagina={ITENS_POR_PAGINA} pagina={Math.min(pagina, totalPaginas)} aoMudar={setPagina} />}
      </section>
      {pedidoAberto && (
        <PainelPedido
          pedido={pedidoAberto}
          modoInicial={aberto.modo}
          clientes={clientes}
          itens={itens}
          produtos={produtos}
          pagamentos={pagamentos}
          onFechar={() => setAberto(null)}
          onPedidoAtualizado={atualizarNaLista}
        />
      )}
    </main>
  )
}
