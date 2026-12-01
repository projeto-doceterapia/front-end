import { useEffect, useMemo, useState } from 'react'
import { Pencil, Plus, Search, Settings2 } from 'lucide-react'
import Modal from '../../components/Modal'
import ProdutoCard from '../../components/produtos/ProdutoCard'
import ProdutoForm from '../../components/produtos/ProdutoForm'
import NovoProdutoCard from '../../components/produtos/NovoProdutoCard'
import CategoriaProdutoForm from '../../components/produtos/CategoriaProdutoForm'
import ConfiguracaoPrecificacao from '../../components/produtos/ConfiguracaoPrecificacao'
import useSessao from '../../components/sessao/useSessao'
import useToast from '../../components/feedback/useToast'
import { mensagemErroProduto, precoAbaixoDoSugerido } from '../../components/produtos/precificacaoUtils'
import { formularioDe, payloadDoProduto, validarProduto } from '../../components/produtos/produtoFormUtils'
import {
  listarCategorias,
  listarProdutos,
  salvarProduto,
} from '../../services/produtos'
import '../../styles/produtos.css'

const ERRO_CARGA = 'Não foi possível carregar os produtos. Verifique a conexão com o servidor.'

export default function Produtos() {
  const { ehDona } = useSessao()
  const toast = useToast()
  const [produtos, setProdutos] = useState([])
  const [categorias, setCategorias] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [busca, setBusca] = useState('')
  const [categoriaAtiva, setCategoriaAtiva] = useState('todas')
  const [edicao, setEdicao] = useState(null)
  const [criando, setCriando] = useState(false)
  const [idEmCriacao, setIdEmCriacao] = useState(null)
  const [form, setForm] = useState(null)
  const [erro, setErro] = useState('')
  const [errosForm, setErrosForm] = useState({})
  const [salvando, setSalvando] = useState(false)
  const [precificacaoAberta, setPrecificacaoAberta] = useState(false)
  const [soAbaixoDoSugerido, setSoAbaixoDoSugerido] = useState(false)
  const [categoriaEmEdicao, setCategoriaEmEdicao] = useState(null)

  function carregar() {
    return Promise.all([listarProdutos(), listarCategorias()])
      .then(([dadosProdutos, dadosCategorias]) => {
        setProdutos(dadosProdutos)
        setCategorias(dadosCategorias)
        setErro('')
      })
      .catch(() => setErro(ERRO_CARGA))
      .finally(() => setCarregando(false))
  }

  useEffect(() => {
    carregar()
  }, [])

  const categoriaSelecionada = categorias.find(
    (c) => String(c.idCategoriaProduto) === categoriaAtiva
  )
  const totalAbaixoDoSugerido = ehDona ? produtos.filter(precoAbaixoDoSugerido).length : 0
  const filtrarAbaixoDoSugerido = soAbaixoDoSugerido && totalAbaixoDoSugerido > 0

  const visiveis = useMemo(
    () =>
      produtos.filter((produto) => {
        const texto = `${produto.nome} ${produto.categoriaNome || ''}`.toLowerCase()
        return (
          texto.includes(busca.toLowerCase()) &&
          (categoriaAtiva === 'todas' || String(produto.categoriaId) === categoriaAtiva) &&
          (!filtrarAbaixoDoSugerido || precoAbaixoDoSugerido(produto)) &&
          // The product being created shows only in its own card until it is finished.
          produto.idProduto !== idEmCriacao
        )
      }),
    [produtos, busca, categoriaAtiva, filtrarAbaixoDoSugerido, idEmCriacao]
  )

  function editar(produto) {
    setEdicao(produto)
    setForm(formularioDe(produto))
    setErrosForm({})
  }

  function fechar() {
    setEdicao(null)
  }

  async function salvar(event) {
    event.preventDefault()
    if (salvando) return

    const erros = validarProduto(form)
    setErrosForm(erros)
    if (Object.keys(erros).length) return

    setSalvando(true)
    try {
      await salvarProduto(edicao.idProduto, payloadDoProduto(form))
      toast.sucesso('Produto salvo.')
      fechar()
      await carregar()
    } catch (falha) {
      toast.erro(mensagemErroProduto(falha, 'Não foi possível salvar. Confira os campos obrigatórios.'))
    } finally {
      setSalvando(false)
    }
  }

  return (
    <main className="catalog-page">
      <PageTop
        titulo="Produtos"
        subtitulo="Gerencie o catálogo de produtos da confeitaria"
        acao={ehDona ? 'Novo Produto' : undefined}
        aoClicar={() => setCriando(true)}
      >
        {ehDona && (
          <button type="button" className="outline-button" onClick={() => setPrecificacaoAberta(true)}>
            <Settings2 size={16} /> Precificação
          </button>
        )}
      </PageTop>
      <section className="catalog-body">
        <div className="filter-chips">
          <button
            className={categoriaAtiva === 'todas' ? 'selected' : ''}
            onClick={() => setCategoriaAtiva('todas')}
          >
            Todas
          </button>
          {categorias.map((c) => (
            <button
              className={
                categoriaAtiva === String(c.idCategoriaProduto) ? 'selected' : ''
              }
              onClick={() => setCategoriaAtiva(String(c.idCategoriaProduto))}
              key={c.idCategoriaProduto}
            >
              {c.nome}
            </button>
          ))}
          <button className="add-chip" onClick={() => setCategoriaEmEdicao({})}>
            <Plus size={13} /> Categoria
          </button>
          {categoriaSelecionada && (
            <button className="add-chip" onClick={() => setCategoriaEmEdicao(categoriaSelecionada)}>
              <Pencil size={13} /> Editar categoria
            </button>
          )}
        </div>
        <label className="catalog-search">
          <Search size={18} />
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar produto..."
          />
        </label>
        {totalAbaixoDoSugerido > 0 && (
          <p className="catalog-aviso">
            <span>
              {totalAbaixoDoSugerido}{' '}
              {totalAbaixoDoSugerido === 1 ? 'produto com preço abaixo do sugerido' : 'produtos com preço abaixo do sugerido'}
            </span>
            <button
              type="button"
              className="outline-button"
              aria-pressed={filtrarAbaixoDoSugerido}
              onClick={() => setSoAbaixoDoSugerido(!filtrarAbaixoDoSugerido)}
            >
              {filtrarAbaixoDoSugerido ? 'Mostrar todos' : 'Mostrar só esses'}
            </button>
          </p>
        )}
        {carregando && (
          <p className="empty-catalog" role="status">Carregando produtos...</p>
        )}
        {erro && !carregando && (
          <p className="catalog-error" role="alert">{erro}</p>
        )}
        <div className="catalog-list">
          {criando && (
            <NovoProdutoCard
              categorias={categorias}
              produtos={produtos}
              aoCriado={(produto) => {
                setIdEmCriacao(produto?.idProduto ?? null)
                carregar()
              }}
              aoRecarregar={carregar}
              aoFechar={() => {
                setCriando(false)
                setIdEmCriacao(null)
              }}
            />
          )}
          {visiveis.map((produto) => (
            <ProdutoCard
              key={produto.idProduto}
              produto={produto}
              aoEditar={() => editar(produto)}
              onFichaAlterada={carregar}
            />
          ))}
        </div>
        {!carregando && !erro && visiveis.length === 0 && (
          <p className="empty-catalog">Nenhum produto encontrado.</p>
        )}
      </section>
      {categoriaEmEdicao && (
        <CategoriaProdutoForm
          categoria={categoriaEmEdicao.idCategoriaProduto ? categoriaEmEdicao : null}
          aoFechar={() => setCategoriaEmEdicao(null)}
          aoSalva={() => {
            setCategoriaEmEdicao(null)
            carregar()
          }}
        />
      )}
      {precificacaoAberta && (
        <ConfiguracaoPrecificacao
          aoFechar={() => setPrecificacaoAberta(false)}
          aoSalvar={() => {
            setPrecificacaoAberta(false)
            carregar()
          }}
        />
      )}
      {edicao && (
        <Modal titulo="Editar produto" aoFechar={fechar}>
          <ProdutoForm form={form} aoAlterar={setForm} categorias={categorias} erros={errosForm} aoSalvar={salvar}>
            <button className="primary-button" disabled={salvando}>
              {salvando ? 'Salvando...' : 'Salvar produto'}
            </button>
          </ProdutoForm>
        </Modal>
      )}
    </main>
  )
}

export function PageTop({ titulo, subtitulo, acao, aoClicar, children }) {
  return (
    <>
      <div className="catalog-heading">
        <div className="titulo-linha">
          <h1>{titulo}</h1>
          <p>{subtitulo}</p>
        </div>
        {(acao || children) && (
          <div className="catalog-actions">
            {children}
            {acao && (
              <button className="primary-button" onClick={aoClicar}>
                <Plus size={18} /> {acao}
              </button>
            )}
          </div>
        )}
      </div>
    </>
  )
}
