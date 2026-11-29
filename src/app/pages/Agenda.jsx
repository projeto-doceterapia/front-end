import { useEffect, useState } from 'react'
import CabecalhoAgenda from '../../components/agenda/CabecalhoAgenda'
import Calendario from '../../components/agenda/Calendario'
import ListaPedidos from '../../components/agenda/ListaPedidos'
import ResumoAgenda from '../../components/agenda/ResumoAgenda'
import ConfiguracaoFarol from '../../components/agenda/ConfiguracaoFarol'
import useSessao from '../../components/sessao/useSessao'
import api from '../../services/api'
import FiltroPeriodoPedidos from '../../components/pedidos/FiltroPeriodoPedidos'
import PainelPedido from '../../components/pedidos/PainelPedido'
import { substituirPedido } from '../../components/pedidos/pedidoUtils'
import useRecortePedidos from '../../components/pedidos/useRecortePedidos'
import { dataISO, filtroAberturaAgenda, filtroDoMes, formatarDataCompleta, periodoCobreMes } from '../../components/pedidos/filtrosUtils'

export default function Agenda({ onNewOrder }) {
  const hoje = new Date()
  const { ehDona } = useSessao()
  const recorte = useRecortePedidos(filtroAberturaAgenda)
  const { pedidos, setPedidos, itens, pagamentos, carregando, erro } = recorte
  const [produtos, setProdutos] = useState([])
  const [clientes, setClientes] = useState([])
  const [idPedidoAberto, setIdPedidoAberto] = useState(null)
  const [farol, setFarol] = useState(null)
  const [mostrarFarol, setMostrarFarol] = useState(false)
  const [dadosFarol, setDadosFarol] = useState({ limiteVerde: '', limiteAmarelo: '', limiteVermelho: '' })
  const [salvandoFarol, setSalvandoFarol] = useState(false)
  const [erroFarol, setErroFarol] = useState('')
  const [mesExibido, setMesExibido] = useState(new Date(hoje.getFullYear(), hoje.getMonth(), 1))
  const [dataSelecionada, setDataSelecionada] = useState(dataISO(hoje))

  useEffect(() => {
    api.get('/produtos')
      .then((resposta) => setProdutos(resposta.data || []))
      .catch((falha) => console.error('Não foi possível carregar os produtos:', falha))
    // The order detail names the client and offers the client list when editing.
    api.get('/clientes')
      .then((resposta) => setClientes(resposta.data || []))
      .catch((falha) => console.error('Não foi possível carregar os clientes:', falha))
    api.get('/configuracao-farol')
      .then((resposta) => setFarol(resposta.data))
      .catch(() => setFarol(null))
  }, [])

  function mudarMes(variacao) {
    const novoMes = new Date(mesExibido.getFullYear(), mesExibido.getMonth() + variacao, 1)
    setMesExibido(novoMes)
    setDataSelecionada(dataISO(novoMes))
  }

  function irParaHoje() {
    const agora = new Date()
    setMesExibido(new Date(agora.getFullYear(), agora.getMonth(), 1))
    setDataSelecionada(dataISO(agora))
  }

  function abrirConfiguracaoFarol() {
    setDadosFarol({
      limiteVerde: farol?.limiteVerde ?? '',
      limiteAmarelo: farol?.limiteAmarelo ?? '',
      limiteVermelho: farol?.limiteVermelho ?? '',
    })
    setErroFarol('')
    setMostrarFarol(true)
  }

  function alterarFarol(evento) {
    setDadosFarol({ ...dadosFarol, [evento.target.name]: evento.target.value })
  }

  async function salvarFarol(evento) {
    evento.preventDefault()
    const configuracao = {
      limiteVerde: Number(dadosFarol.limiteVerde),
      limiteAmarelo: Number(dadosFarol.limiteAmarelo),
      limiteVermelho: Number(dadosFarol.limiteVermelho),
    }

    if (Object.values(dadosFarol).some((valor) => valor === '') || configuracao.limiteVerde >= configuracao.limiteAmarelo || configuracao.limiteAmarelo >= configuracao.limiteVermelho) {
      setErroFarol('Use limites crescentes: verde menor que amarelo e amarelo menor que vermelho.')
      return
    }

    setSalvandoFarol(true)
    setErroFarol('')
    try {
      const resposta = farol
        ? await api.put('/configuracao-farol', configuracao)
        : await api.post('/configuracao-farol', configuracao)
      setFarol(resposta.data)
      setMostrarFarol(false)
    } catch (erro) {
      setErroFarol('Não foi possível salvar a configuração. Tente novamente.')
      console.error(erro)
    } finally {
      setSalvandoFarol(false)
    }
  }

  const pedidosDoMes = pedidos.filter((pedido) => {
    const data = pedido.dataEntrega || ''
    return data.startsWith(`${mesExibido.getFullYear()}-${String(mesExibido.getMonth() + 1).padStart(2, '0')}`)
  })

  const mesCoberto = periodoCobreMes(recorte.filtro, mesExibido)
  const pedidoAberto = pedidos.find((pedido) => pedido.idPedido === idPedidoAberto)

  function atualizarNaLista(atualizado) {
    setPedidos((atuais) => substituirPedido(atuais, atualizado))
  }

  return (
    <main className="agenda-page">
      <CabecalhoAgenda aoCriarPedido={onNewOrder} />
      <ResumoAgenda pedidos={pedidosDoMes} aoConfigurarFarol={abrirConfiguracaoFarol} />
      <FiltroPeriodoPedidos
        filtro={recorte.filtro}
        opcaoCancelados
        carregando={carregando}
        onAplicar={recorte.carregar}
        onRestaurar={() => recorte.carregar(filtroAberturaAgenda())}
      />
      {!mesCoberto && (
        <p className="agenda-month-hint">
          O mês exibido não está todo no período carregado.
          <button type="button" className="outline-button" onClick={() => recorte.carregar(filtroDoMes(mesExibido, recorte.filtro.status))} disabled={carregando}>Carregar este mês</button>
        </p>
      )}
      {erro && <p className="orders-error" role="alert">{erro}</p>}
      {carregando && <p className="orders-empty orders-loading" role="status">Carregando pedidos...</p>}
      {!carregando && !erro && !pedidos.length && <p className="orders-empty">Nenhum pedido com entrega entre {formatarDataCompleta(recorte.filtro.de)} e {formatarDataCompleta(recorte.filtro.ate)}.</p>}

      <section className="agenda-layout" aria-busy={carregando}>
        <Calendario
          pedidos={pedidos}
          periodo={recorte.filtro}
          farol={farol}
          mesExibido={mesExibido}
          dataSelecionada={dataSelecionada}
          aoMudarMes={mudarMes}
          aoIrParaHoje={irParaHoje}
          aoSelecionarData={setDataSelecionada}
        />
        <ListaPedidos
          pedidos={pedidos}
          pagamentos={pagamentos}
          itens={itens}
          produtos={produtos}
          dataSelecionada={dataSelecionada}
          mostrarValores={ehDona}
          onVerPedido={(pedido) => setIdPedidoAberto(pedido.idPedido)}
        />
      </section>
      {pedidoAberto && (
        <PainelPedido
          pedido={pedidoAberto}
          modoInicial="detalhe"
          clientes={clientes}
          itens={itens}
          produtos={produtos}
          pagamentos={pagamentos}
          onFechar={() => setIdPedidoAberto(null)}
          onPedidoAtualizado={atualizarNaLista}
        />
      )}
      {mostrarFarol && <ConfiguracaoFarol dados={dadosFarol} aoAlterar={alterarFarol} aoSalvar={salvarFarol} aoFechar={() => setMostrarFarol(false)} salvando={salvandoFarol} erro={erroFarol} />}
    </main>
  )
}
