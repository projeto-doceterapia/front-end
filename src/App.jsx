import './App.css'
import { useState } from 'react'
import Login from './app/pages/Login.jsx'
import Agenda from './app/pages/Agenda'
import Pedido from './app/pages/Pedido'
import VisaoGeral from './app/pages/VisaoGeral'
import Produtos from './app/pages/Produtos'
import Clientes from './app/pages/Clientes'
import Estoque from './app/pages/Estoque'
import Producao from './app/pages/Producao'
import HistoricoPedidos from './app/pages/HistoricoPedidos'
import AppTopbar from './components/AppTopbar'
import Sidebar from './components/Sidebar'
import useSessao from './components/sessao/useSessao'
import { RASCUNHO_VAZIO, rascunhoVazio } from './components/pedido/rascunhoPedido'
import { detectarCampoCliente } from './components/pedidos/clientePickerUtils'

function App() {
  const { usuario, carregando } = useSessao()
  const [tela, setTela] = useState('agenda')
  const [origemPedido, setOrigemPedido] = useState('agenda')
  const [rascunho, setRascunho] = useState(RASCUNHO_VAZIO)
  const [rascunhoRecuperado, setRascunhoRecuperado] = useState(null)
  const [retornoPedido, setRetornoPedido] = useState(null)
  const [pedidoRegistrado, setPedidoRegistrado] = useState(null)

  // The order draft lives only in memory, so logging out discards it.
  if (!usuario && (tela !== 'agenda' || rascunho !== RASCUNHO_VAZIO || retornoPedido)) {
    setTela('agenda')
    setRascunho(RASCUNHO_VAZIO)
    setRascunhoRecuperado(null)
    setRetornoPedido(null)
  }

  if (carregando) {
    return <main className="login-page" role="status">Verificando sessão...</main>
  }

  if (!usuario) {
    return <Login />
  }

  function abrirPedido(origem, dataEntrega) {
    if (tela !== 'pedido') setRascunhoRecuperado(rascunhoVazio(rascunho) ? null : rascunho)
    // A day picked in the agenda becomes the delivery date of the order being drafted.
    if (dataEntrega) setRascunho((atual) => ({ ...atual, dados: { ...atual.dados, dataEntrega } }))
    setOrigemPedido(origem)
    setTela('pedido')
  }

  function navegar(id) {
    setRetornoPedido(null)
    setPedidoRegistrado(null)
    if (id === 'pedidos' || id === 'registrar-pedido') {
      abrirPedido('agenda')
      return
    }
    setTela(id)
  }

  function pedirNovoCliente(texto) {
    setRetornoPedido({ prefill: detectarCampoCliente(texto) })
    setTela('clientes')
  }

  function voltarAoPedido(cliente) {
    setRetornoPedido(null)
    setRascunhoRecuperado(null)
    setRascunho((atual) => ({ ...atual, cliente, textoCliente: cliente ? cliente.nome : atual.textoCliente }))
    setTela('pedido')
  }

  function descartarRascunho() {
    setRascunho(RASCUNHO_VAZIO)
    setRascunhoRecuperado(null)
  }

  // A saved order opens in the history with its detail, so payment and phase can follow right away.
  function concluirPedido(idPedido) {
    descartarRascunho()
    setPedidoRegistrado(idPedido ?? null)
    setTela('historico-pedidos')
  }

  function renderizarTela() {
    if (tela === 'agenda') {
      return <Agenda onNewOrder={(dataEntrega) => abrirPedido('agenda', dataEntrega)} />
    }

    if (tela === 'pedido') {
      return (
        <Pedido
          rascunho={rascunho}
          onRascunhoChange={setRascunho}
          avisoRecuperado={rascunhoRecuperado !== null && rascunhoRecuperado === rascunho}
          onFecharAviso={() => setRascunhoRecuperado(null)}
          onComecarDoZero={descartarRascunho}
          onNovoCliente={pedirNovoCliente}
          onBack={() => setTela(origemPedido)}
          onConcluido={concluirPedido}
        />
      )
    }

    if (tela === 'producao') return <Producao onNewOrder={() => abrirPedido('producao')} />
    if (tela === 'historico-pedidos') return <HistoricoPedidos key={pedidoRegistrado ?? 'historico'} pedidoInicial={pedidoRegistrado} onNewOrder={() => abrirPedido('historico-pedidos')} />

    if (tela === 'visao-geral') {
      return <VisaoGeral />
    }

    if (tela === 'produtos') return <Produtos />
    if (tela === 'clientes') {
      return retornoPedido
        ? <Clientes novoClientePedido={retornoPedido.prefill} onClienteCriado={voltarAoPedido} onCancelarNovoCliente={() => voltarAoPedido(null)} />
        : <Clientes />
    }
    if (tela === 'estoque') return <Estoque />

    return <Agenda onNewOrder={(dataEntrega) => abrirPedido('agenda', dataEntrega)} />
  }

  return (
    <div className="app-shell">
      <Sidebar telaAtual={tela} aoNavegar={navegar} />
      <div className="app-content">
        <AppTopbar />
        {renderizarTela()}
      </div>
    </div>
  )
}

export default App
