import { useState } from 'react'
import { CookingPot } from 'lucide-react'
import useToast from '../feedback/useToast'
import { salvarProduto } from '../../services/produtos'
import FichaTecnica from './FichaTecnica'
import PrecificacaoEstimada from './PrecificacaoEstimada'
import ProdutoForm from './ProdutoForm'
import useFichaTecnica from './useFichaTecnica'
import { mensagemErroProduto } from './precificacaoUtils'
import { PRODUTO_INICIAL, payloadDoProduto, validarProduto } from './produtoFormUtils'

// New products are created inline: the basic data first, then the recipe and the estimated pricing in the same card.
export default function NovoProdutoCard({ categorias, produtos, aoCriado, aoRecarregar, aoFechar }) {
  const toast = useToast()
  const [form, setForm] = useState(PRODUTO_INICIAL)
  const [erros, setErros] = useState({})
  const [salvando, setSalvando] = useState(false)
  const [criado, setCriado] = useState(null)

  async function salvar(evento) {
    evento.preventDefault()
    if (salvando) return
    const errosForm = validarProduto(form)
    setErros(errosForm)
    if (Object.keys(errosForm).length) return

    setSalvando(true)
    try {
      const resposta = await salvarProduto(null, payloadDoProduto(form))
      setCriado(resposta.data)
      toast.sucesso('Produto salvo. Agora monte a ficha técnica.')
      aoCriado(resposta.data)
    } catch (falha) {
      toast.erro(mensagemErroProduto(falha, 'Não foi possível salvar. Confira os campos obrigatórios.'))
    } finally {
      setSalvando(false)
    }
  }

  const produtoAtual = criado && (produtos.find((produto) => produto.idProduto === criado.idProduto) ?? criado)

  return (
    <article className="expandable-card novo-produto-card" aria-label="Novo produto">
      <header className="novo-produto-cabecalho">
        <span className="catalog-icon"><CookingPot size={21} /></span>
        <div>
          <strong>{produtoAtual ? produtoAtual.nome : 'Novo produto'}</strong>
          <small>{produtoAtual ? 'Passo 2 de 2: ficha técnica e precificação' : 'Passo 1 de 2: dados do produto'}</small>
        </div>
      </header>
      {produtoAtual ? (
        <EtapaFicha produto={produtoAtual} aoFichaAlterada={aoRecarregar} aoConcluir={aoFechar} />
      ) : (
        <ProdutoForm form={form} aoAlterar={setForm} categorias={categorias} erros={erros} aoSalvar={salvar}>
          <button type="button" className="outline-button" onClick={aoFechar}>Cancelar</button>
          <button className="primary-button" disabled={salvando}>
            {salvando ? 'Salvando...' : 'Salvar e continuar'}
          </button>
        </ProdutoForm>
      )}
    </article>
  )
}

function EtapaFicha({ produto, aoFichaAlterada, aoConcluir }) {
  const ficha = useFichaTecnica(produto.idProduto)

  return (
    <div className="card-details product-details">
      <FichaTecnica produto={produto} ficha={ficha} podeEditar onFichaAlterada={aoFichaAlterada} />
      <PrecificacaoEstimada produto={produto} />
      <div className="catalog-modal-rodape">
        <button type="button" className="primary-button" onClick={aoConcluir}>Concluir</button>
      </div>
    </div>
  )
}
