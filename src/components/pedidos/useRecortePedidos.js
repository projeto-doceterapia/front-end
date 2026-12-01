import { useCallback, useEffect, useRef, useState } from 'react'
import { carregarPedidosComRelacionamentos } from '../../services/pedidosConsulta'
import { mensagemErroCarga } from './filtrosUtils'

export default function useRecortePedidos(criarFiltroAbertura) {
  const [abertura] = useState(criarFiltroAbertura)
  const [filtro, setFiltro] = useState(abertura)
  const [pedidos, setPedidos] = useState([])
  const [itens, setItens] = useState([])
  const [pagamentos, setPagamentos] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const requisicao = useRef(null)

  const buscar = useCallback((novoFiltro) => {
    requisicao.current?.abort()
    const controle = new AbortController()
    requisicao.current = controle
    return carregarPedidosComRelacionamentos(novoFiltro, { signal: controle.signal })
      .then((recorte) => {
        if (requisicao.current !== controle) return
        setPedidos(recorte.pedidos)
        setItens(recorte.itens)
        setPagamentos(recorte.pagamentos)
      })
      .catch((falha) => {
        // A newer filter already replaced this request, so its outcome is irrelevant.
        if (requisicao.current !== controle) return
        setPedidos([])
        setItens([])
        setPagamentos([])
        setErro(mensagemErroCarga(falha))
        console.error(falha)
      })
      .finally(() => {
        if (requisicao.current === controle) setCarregando(false)
      })
  }, [])

  const carregar = useCallback((novoFiltro) => {
    setFiltro(novoFiltro)
    setCarregando(true)
    setErro('')
    return buscar(novoFiltro)
  }, [buscar])

  // Adds orders fetched outside the current range (e.g. one just registered) without reloading the list.
  const incluir = useCallback((extra) => {
    const ids = new Set(extra.pedidos.map((pedido) => Number(pedido.idPedido)))
    const fora = (id) => !ids.has(Number(id))
    setPedidos((atuais) => [...atuais.filter((pedido) => fora(pedido.idPedido)), ...extra.pedidos])
    setItens((atuais) => [...atuais.filter((item) => fora(item.fkPedido)), ...extra.itens])
    setPagamentos((atuais) => [...atuais.filter((pagamento) => fora(pagamento.pedidoId ?? pagamento.fkPedido)), ...extra.pagamentos])
  }, [])

  useEffect(() => {
    buscar(abertura)
    return () => requisicao.current?.abort()
  }, [buscar, abertura])

  return { filtro, pedidos, setPedidos, itens, pagamentos, carregando, erro, carregar, incluir }
}
