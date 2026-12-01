import { useState } from 'react'
import api from '../../services/api'
import ModalEstoque from './ModalEstoque'
import { mensagemErro, numeroDecimal, unidades } from './estoqueUtils'

export default function EntradaEstoque({ insumos, ehDona, aoFechar, aoRegistrar }) {
  const [form, setForm] = useState({ insumoId: String(insumos[0]?.idInsumo ?? ''), quantidade: '', valor: '' })
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)
  // One key per open form: a double submit or a retry after a timeout cannot record the purchase twice.
  const [chave] = useState(() => crypto.randomUUID())
  const insumo = insumos.find((item) => String(item.idInsumo) === form.insumoId)

  function alterar(evento) { setForm({ ...form, [evento.target.name]: evento.target.value }) }

  async function registrar(evento) {
    evento.preventDefault()
    if (ocupado) return
    const quantidadeInformada = numeroDecimal(form.quantidade)
    const valorLiquido = form.valor.trim() ? numeroDecimal(form.valor) : null
    if (!insumo || !Number.isFinite(quantidadeInformada) || quantidadeInformada <= 0 || (valorLiquido !== null && !(valorLiquido >= 0))) {
      setErro('Escolha o insumo e informe uma quantidade maior que zero.')
      return
    }
    setOcupado(true)
    setErro('')
    try {
      await api.post('/estoque/movimentos', {
        insumoId: insumo.idInsumo, quantidadeInformada, unidadeInformada: insumo.unidade, valorLiquido, origem: 'MANUAL',
      }, { headers: { 'Idempotency-Key': chave } })
      aoRegistrar(insumo, quantidadeInformada)
    } catch (error) {
      setErro(mensagemErro(error, 'Não foi possível registrar a entrada. Confira os dados e tente novamente.'))
      setOcupado(false)
    }
  }

  return (
    <ModalEstoque titulo="Registrar entrada" subtitulo="Lance uma compra que chegou ao estoque" aoFechar={aoFechar} ocupado={ocupado}>
      <form className="stock-form" onSubmit={registrar}>
        <fieldset disabled={ocupado}>
          <label className="stock-full">Insumo
            <select autoFocus required name="insumoId" value={form.insumoId} onChange={alterar}>
              {insumos.map((item) => <option key={item.idInsumo} value={item.idInsumo}>{item.nome}</option>)}
            </select>
          </label>
          <label>Quantidade ({unidades[insumo?.unidade] ?? '—'})<input required inputMode="decimal" pattern="[0-9]+([.,][0-9]+)?" name="quantidade" value={form.quantidade} onChange={alterar} /></label>
          {ehDona && <label>Valor pago (R$, opcional)<input inputMode="decimal" pattern="[0-9]+([.,][0-9]{1,2})?" name="valor" value={form.valor} onChange={alterar} /></label>}
        </fieldset>
        {erro && <p className="stock-error" role="alert">{erro}</p>}
        <footer className="stock-form-actions">
          <button type="button" className="stock-secondary" disabled={ocupado} onClick={aoFechar}>Cancelar</button>
          <button type="submit" className="stock-primary" disabled={ocupado || !insumos.length}>{ocupado ? 'Aguarde...' : 'Registrar entrada'}</button>
        </footer>
      </form>
    </ModalEstoque>
  )
}
