import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Building2, ClipboardList, Search, UsersRound } from 'lucide-react'
import api from '../../services/api'
import Modal from '../../components/Modal'
import { PageTop } from './Produtos'
import ClienteCard from '../../components/clientes/ClienteCard'
import { formatarTelefone, telefoneCompleto } from '../../components/clientes/contatoUtils'
import CampoCep from '../../components/endereco/CampoCep'
import { montarEndereco } from '../../components/endereco/enderecoUtils'
import { mensagemErro } from '../../components/estoque/estoqueUtils'
import ConfirmDialog from '../../components/feedback/ConfirmDialog'
import useToast from '../../components/feedback/useToast'
import useSessao from '../../components/sessao/useSessao'

const ESPERA_BUSCA_MS = 300
const clienteInicial = {
  nome: '',
  telefone: '',
  endereco: '',
  cep: '',
  tipoPessoa: 'FISICA',
  classificacaoCliente: 'PADRAO',
  status: 'ATIVO',
  observacao: '',
}

function formularioDe(cliente) {
  return {
    nome: cliente.nome,
    telefone: formatarTelefone(cliente.telefone),
    endereco: cliente.endereco,
    cep: cliente.cep ?? '',
    tipoPessoa: cliente.tipoPessoa,
    classificacaoCliente: cliente.classificacaoCliente,
    status: cliente.status ?? 'ATIVO',
    observacao: cliente.observacao ?? '',
  }
}

function validarCliente(form) {
  const erros = {}
  if (!form.nome.trim()) erros.nome = 'Informe o nome do cliente.'
  if (!form.telefone.trim()) erros.telefone = 'Informe o telefone.'
  else if (!telefoneCompleto(form.telefone)) erros.telefone = 'Informe o DDD e o número completo.'
  if (!form.endereco.trim()) erros.endereco = 'Informe o endereço.'
  return erros
}

export default function Clientes({ novoClientePedido, onClienteCriado, onCancelarNovoCliente }) {
  const { sucesso, erro: avisarErro } = useToast()
  const { ehDona } = useSessao()
  const [clientes, setClientes] = useState([])
  const [produtos, setProdutos] = useState([])
  const [busca, setBusca] = useState('')
  const [filtro, setFiltro] = useState('todos')
  const [carregando, setCarregando] = useState(true)
  const [mostrarInativos, setMostrarInativos] = useState(false)
  const [alvoInativacao, setAlvoInativacao] = useState(null)
  const [inativando, setInativando] = useState(false)
  const [modal, setModal] = useState(Boolean(novoClientePedido))
  const [doPedido, setDoPedido] = useState(Boolean(novoClientePedido))
  const [edicao, setEdicao] = useState(null)
  const [form, setForm] = useState(() =>
    novoClientePedido ? { ...clienteInicial, [novoClientePedido.campo]: novoClientePedido.campo === 'telefone' ? formatarTelefone(novoClientePedido.valor) : novoClientePedido.valor } : clienteInicial)
  const [errosCampos, setErrosCampos] = useState({})
  const [ajudaEndereco, setAjudaEndereco] = useState(false)
  const [erro, setErro] = useState('')
  const requisicaoAtual = useRef(0)
  const campoEndereco = useRef(null)

  const carregarClientes = useCallback(async (termo, incluirInativos) => {
    const requisicao = ++requisicaoAtual.current
    setCarregando(true)
    setErro('')
    try {
      const params = {}
      if (termo) params.busca = termo
      if (incluirInativos) params.incluirInativos = true
      const resposta = await api.get('/clientes/resumo', {
        params: Object.keys(params).length ? params : undefined,
      })
      if (requisicao === requisicaoAtual.current) setClientes(resposta.data || [])
    } catch {
      if (requisicao === requisicaoAtual.current) {
        setErro('Não foi possível carregar os clientes. Verifique a conexão com o servidor.')
      }
    } finally {
      if (requisicao === requisicaoAtual.current) setCarregando(false)
    }
  }, [])

  useEffect(() => {
    api
      .get('/produtos')
      .then((resposta) => setProdutos(resposta.data || []))
      .catch(() => setProdutos([]))
  }, [])

  const termoBusca = busca.trim()
  useEffect(() => {
    if (termoBusca.length === 1) return undefined

    const espera = setTimeout(
      () => carregarClientes(termoBusca, mostrarInativos),
      termoBusca ? ESPERA_BUSCA_MS : 0
    )
    return () => clearTimeout(espera)
  }, [termoBusca, mostrarInativos, carregarClientes])

  const visiveis = useMemo(
    () =>
      clientes.filter(
        (cliente) =>
          filtro === 'todos' ||
          (filtro === 'empresa' && cliente.tipoPessoa === 'JURIDICA') ||
          (filtro === 'frequente' && cliente.classificacaoCliente === 'FREQUENTE') ||
          (filtro === 'volume' && cliente.classificacaoCliente === 'ALTO_VOLUME')
      ),
    [clientes, filtro]
  )

  function abrir(cliente = null) {
    setEdicao(cliente)
    setDoPedido(false)
    setForm(cliente ? formularioDe(cliente) : clienteInicial)
    setAjudaEndereco(false)
    setErrosCampos({})
    setModal(true)
  }

  function fecharModal() {
    setModal(false)
    if (doPedido) onCancelarNovoCliente?.()
  }

  function preencherEndereco(endereco) {
    setForm((atual) => ({ ...atual, endereco: montarEndereco(endereco) }))
    setAjudaEndereco(true)
    campoEndereco.current?.focus()
  }

  async function salvar(evento) {
    evento.preventDefault()

    const erros = validarCliente(form)
    setErrosCampos(erros)
    if (Object.keys(erros).length) return

    if (form.cep && form.cep.length !== 8) {
      avisarErro('Informe os 8 dígitos do CEP ou deixe o campo vazio.')
      return
    }

    let salvo
    try {
      const corpo = { ...form, cep: form.cep || null }
      const resposta = edicao
        ? await api.put(`/clientes/${edicao.idCliente}`, corpo)
        : await api.post('/clientes', corpo)
      salvo = resposta?.data
    } catch (falha) {
      avisarErro(mensagemErro(falha, 'Não foi possível salvar o cliente.'))
      return
    }

    sucesso('Cliente salvo.')
    setModal(false)
    if (doPedido && onClienteCriado && salvo?.idCliente) {
      onClienteCriado(salvo)
      return
    }
    carregarClientes(termoBusca.length === 1 ? '' : termoBusca, mostrarInativos)
  }

  function recarregar() {
    return carregarClientes(termoBusca.length === 1 ? '' : termoBusca, mostrarInativos)
  }

  async function inativar() {
    setInativando(true)
    try {
      await api.delete(`/clientes/${alvoInativacao.idCliente}`)
      sucesso('Cliente inativado.')
      setAlvoInativacao(null)
      recarregar()
    } catch (falha) {
      avisarErro(mensagemErro(falha, 'Não foi possível inativar o cliente.'))
    } finally {
      setInativando(false)
    }
  }

  async function reativar(cliente) {
    try {
      await api.patch(`/clientes/${cliente.idCliente}/reativar`)
      sucesso('Cliente reativado.')
      recarregar()
    } catch (falha) {
      avisarErro(mensagemErro(falha, 'Não foi possível reativar o cliente.'))
    }
  }

  const altoVolume = clientes.filter(
    (cliente) => cliente.classificacaoCliente === 'ALTO_VOLUME'
  ).length
  const pedidosTotais = clientes.reduce((total, cliente) => total + (cliente.totalPedidos ?? 0), 0)

  return (
    <main className="catalog-page clients-page">
      <PageTop
        titulo="Clientes"
        subtitulo="Gerencie os clientes e acompanhe seu histórico de pedidos"
        acao="Novo Cliente"
        aoClicar={() => abrir()}
      />
      <section className="catalog-body">
        <div className="client-stats">
          <Stat icon={<UsersRound />} titulo="Total de clientes" tituloCurto="Clientes" valor={clientes.length} />
          <Stat icon={<Building2 />} titulo="Alto volume" valor={altoVolume} amarelo />
          <Stat icon={<ClipboardList />} titulo="Pedidos totais" valor={pedidosTotais} />
        </div>
        {erro && (
          <p className="catalog-error" role="alert">
            {erro}
          </p>
        )}
        <div className="client-filters">
          <label className="catalog-search">
            <Search size={18} />
            <input
              type="search"
              aria-label="Buscar cliente por nome ou telefone"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Nome ou telefone..."
            />
          </label>
          <div className="filter-chips">
            <button
              className={filtro === 'todos' ? 'selected' : ''}
              onClick={() => setFiltro('todos')}
            >
              Todos
            </button>
            <button
              className={filtro === 'empresa' ? 'selected' : ''}
              onClick={() => setFiltro('empresa')}
            >
              Empresa
            </button>
            <button
              className={filtro === 'frequente' ? 'selected' : ''}
              onClick={() => setFiltro('frequente')}
            >
              Cliente frequente
            </button>
            <button
              className={filtro === 'volume' ? 'selected' : ''}
              onClick={() => setFiltro('volume')}
            >
              Alto volume
            </button>
            {ehDona && (
              <button
                aria-pressed={mostrarInativos}
                className={mostrarInativos ? 'selected' : ''}
                onClick={() => setMostrarInativos(!mostrarInativos)}
              >
                Mostrar inativos
              </button>
            )}
          </div>
        </div>
        {carregando && (
          <p className="empty-catalog" role="status">
            Carregando clientes...
          </p>
        )}
        <div className="clients-list">
          {visiveis.map((cliente) => (
            <ClienteCard
              key={cliente.idCliente}
              cliente={cliente}
              produtos={produtos}
              aoEditar={() => abrir(cliente)}
              onInativar={() => setAlvoInativacao(cliente)}
              onReativar={() => reativar(cliente)}
            />
          ))}
        </div>
        {!carregando && !erro && visiveis.length === 0 && (
          <p className="empty-catalog">Nenhum cliente encontrado.</p>
        )}
      </section>
      <ConfirmDialog
        aberto={Boolean(alvoInativacao)}
        titulo="Inativar cliente"
        mensagem={`Inativar ${alvoInativacao?.nome}? O cliente some da lista e do pedido, mas o histórico é mantido.`}
        textoConfirmar="Inativar"
        perigoso
        ocupado={inativando}
        onConfirm={inativar}
        onCancel={() => setAlvoInativacao(null)}
      />
      {modal && (
        <Modal
          titulo={edicao ? 'Editar cliente' : 'Novo cliente'}
          aoFechar={fecharModal}
        >
          <form className="catalog-form" onSubmit={salvar} noValidate>
            <label>
              <span>Nome <span className="campo-obrigatorio">(obrigatório)</span></span>
              <input
                required
                value={form.nome}
                aria-invalid={errosCampos.nome ? true : undefined}
                aria-describedby={errosCampos.nome ? 'nome-cliente-erro' : undefined}
                onChange={(e) => setForm({ ...form, nome: e.target.value })}
              />
              {errosCampos.nome && <small id="nome-cliente-erro" className="campo-erro">{errosCampos.nome}</small>}
            </label>
            <label>
              <span>Telefone <span className="campo-obrigatorio">(obrigatório)</span></span>
              <input
                required
                type="tel"
                inputMode="tel"
                placeholder="(11) 90000-0000"
                value={form.telefone}
                aria-invalid={errosCampos.telefone ? true : undefined}
                aria-describedby={errosCampos.telefone ? 'telefone-cliente-erro' : undefined}
                onChange={(e) => setForm({ ...form, telefone: formatarTelefone(e.target.value) })}
              />
              {errosCampos.telefone && <small id="telefone-cliente-erro" className="campo-erro">{errosCampos.telefone}</small>}
            </label>
            <CampoCep
              id="cep-cliente"
              valor={form.cep}
              onChange={(cep) => setForm({ ...form, cep })}
              onEnderecoEncontrado={preencherEndereco}
            />
            <label>
              <span>Endereço <span className="campo-obrigatorio">(obrigatório)</span></span>
              <input
                ref={campoEndereco}
                required
                maxLength={255}
                value={form.endereco}
                aria-invalid={errosCampos.endereco ? true : undefined}
                aria-describedby={[ajudaEndereco && 'endereco-cliente-ajuda', errosCampos.endereco && 'endereco-cliente-erro'].filter(Boolean).join(' ') || undefined}
                onChange={(e) => setForm({ ...form, endereco: e.target.value })}
              />
              {ajudaEndereco && (
                <small id="endereco-cliente-ajuda">Complete com o número e o complemento.</small>
              )}
              {errosCampos.endereco && <small id="endereco-cliente-erro" className="campo-erro">{errosCampos.endereco}</small>}
            </label>
            <label>
              Tipo
              <select
                value={form.tipoPessoa}
                onChange={(e) => setForm({ ...form, tipoPessoa: e.target.value })}
              >
                <option value="FISICA">Pessoa física</option>
                <option value="JURIDICA">Empresa</option>
              </select>
            </label>
            <label>
              Classificação
              <select
                value={form.classificacaoCliente}
                onChange={(e) =>
                  setForm({ ...form, classificacaoCliente: e.target.value })
                }
              >
                <option value="PADRAO">Padrão</option>
                <option value="FREQUENTE">Cliente frequente</option>
                <option value="ALTO_VOLUME">Alto volume</option>
              </select>
            </label>
            <div className="catalog-modal-rodape">
              <button className="primary-button">Salvar cliente</button>
            </div>
          </form>
        </Modal>
      )}
    </main>
  )
}
function Stat({ icon, titulo, tituloCurto, valor, amarelo }) {
  return (
    <article className={`client-stat ${amarelo ? 'yellow' : ''}`}>
      <span>{icon}</span>
      {tituloCurto ? (
        <small>
          <em className="client-stat-rotulo">{titulo}</em>
          <em className="client-stat-rotulo-curto">{tituloCurto}</em>
        </small>
      ) : <small>{titulo}</small>}
      <b>{valor}</b>
    </article>
  )
}
