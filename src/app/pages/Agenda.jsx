import { useEffect, useMemo, useState } from 'react'
import CabecalhoAgenda from '../../components/agenda/CabecalhoAgenda'
import Calendario from '../../components/agenda/Calendario'
import ListaPedidos from '../../components/agenda/ListaPedidos'
import ResumoAgenda from '../../components/agenda/ResumoAgenda'
import ConfiguracaoFarol from '../../components/agenda/ConfiguracaoFarol'
import { EXPEDIENTE_PADRAO, niveisDoMes } from '../../components/agenda/farolUtils'
import useSessao from '../../components/sessao/useSessao'
import api from '../../services/api'
import PainelPedido from '../../components/pedidos/PainelPedido'
import { substituirPedido } from '../../components/pedidos/pedidoUtils'
import useRecortePedidos from '../../components/pedidos/useRecortePedidos'
import { dataISO, filtroDoMes, STATUS_AGENDA } from '../../components/pedidos/filtrosUtils'

const mesAtual = () => {
  const hoje = new Date()
  return new Date(hoje.getFullYear(), hoje.getMonth(), 1)
}

export default function Agenda({ onNewOrder }) {
  const { ehDona } = useSessao()
  // The agenda always loads exactly the month the calendar shows.
  const recorte = useRecortePedidos(() => filtroDoMes(mesAtual(), STATUS_AGENDA))
  const { pedidos, setPedidos, itens, pagamentos, carregando, erro } = recorte
  const [produtos, setProdutos] = useState([])
  const [clientes, setClientes] = useState([])
  const [idPedidoAberto, setIdPedidoAberto] = useState(null)
  const [farol, setFarol] = useState(null)
  const [mostrarFarol, setMostrarFarol] = useState(false)
  const [dadosFarol, setDadosFarol] = useState({ limiteVerde: '', limiteAmarelo: '', limiteVermelho: '' })
  const [salvandoFarol, setSalvandoFarol] = useState(false)
  const [erroFarol, setErroFarol] = useState('')
  const [mesExibido, setMesExibido] = useState(mesAtual)
  const [dataSelecionada, setDataSelecionada] = useState(() => dataISO(new Date()))
  const [expediente, setExpediente] = useState(EXPEDIENTE_PADRAO)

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
    // Work days come from the notification settings; without them the agenda assumes Monday to Saturday.
    api.get('/configuracao-notificacao')
      .then((resposta) => {
        if (resposta.data?.diasExpediente?.length) setExpediente(resposta.data.diasExpediente)
      })
      .catch(() => setExpediente(EXPEDIENTE_PADRAO))
  }, [])

  function exibirMes(novoMes) {
    setMesExibido(novoMes)
    if (novoMes.getTime() !== mesExibido.getTime()) recorte.carregar(filtroDoMes(novoMes, STATUS_AGENDA))
  }

  function mudarMes(variacao) {
    const novoMes = new Date(mesExibido.getFullYear(), mesExibido.getMonth() + variacao, 1)
    exibirMes(novoMes)
    setDataSelecionada(dataISO(novoMes))
  }

  function irParaHoje() {
    exibirMes(mesAtual())
    setDataSelecionada(dataISO(new Date()))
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

  const niveis = useMemo(() => niveisDoMes({ mesExibido, pedidos, farol, expediente }), [mesExibido, pedidos, farol, expediente])

  const pedidoAberto = pedidos.find((pedido) => pedido.idPedido === idPedidoAberto)

  function atualizarNaLista(atualizado) {
    setPedidos((atuais) => substituirPedido(atuais, atualizado))
  }

  return (
    <main className="agenda-page">
      <CabecalhoAgenda aoCriarPedido={() => onNewOrder()} />
      <ResumoAgenda pedidos={pedidos} niveis={niveis} aoConfigurarFarol={abrirConfiguracaoFarol} />
      {erro && <p className="orders-error" role="alert">{erro}</p>}
      {carregando && <p className="orders-empty orders-loading" role="status">Carregando pedidos...</p>}

      <section className="agenda-layout" aria-busy={carregando}>
        <Calendario
          pedidos={pedidos}
          farol={farol}
          niveis={niveis}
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
          mostrarTotalDia={ehDona}
          onVerPedido={(pedido) => setIdPedidoAberto(pedido.idPedido)}
          onNovoPedido={onNewOrder}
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
