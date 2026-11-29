import { useEffect, useMemo, useRef, useState } from 'react'
import { Plus } from 'lucide-react'
import { filtrarClientes, ordenarClientes } from './clientePickerUtils'

const NOVO_CLIENTE = 'novo-cliente'

export default function ComboCliente({ campo, clientes, texto, onTextoChange, onSelecionar, onNovoCliente }) {
  const [aberto, setAberto] = useState(false)
  const [ativo, setAtivo] = useState(-1)
  const lista = useRef(null)
  const idLista = `${campo.id}-lista`

  const opcoes = useMemo(
    () => [...filtrarClientes(ordenarClientes(clientes), texto), NOVO_CLIENTE],
    [clientes, texto],
  )
  const idOpcao = (indice) => `${campo.id}-opcao-${indice}`

  useEffect(() => {
    if (aberto && ativo >= 0) lista.current?.children[ativo]?.scrollIntoView?.({ block: 'nearest' })
  }, [aberto, ativo])

  function abrir() {
    setAberto(true)
  }

  function fechar() {
    setAberto(false)
    setAtivo(-1)
  }

  function escolher(opcao) {
    fechar()
    if (opcao === NOVO_CLIENTE) onNovoCliente(texto)
    else onSelecionar(opcao)
  }

  function aoDigitar(evento) {
    onTextoChange(evento.target.value)
    setAberto(true)
    setAtivo(-1)
  }

  function aoPressionar(evento) {
    if (evento.key === 'ArrowDown') {
      evento.preventDefault()
      setAberto(true)
      setAtivo((atual) => Math.min(atual + 1, opcoes.length - 1))
    } else if (evento.key === 'ArrowUp') {
      evento.preventDefault()
      setAberto(true)
      setAtivo((atual) => Math.max(atual - 1, 0))
    } else if (evento.key === 'Enter' && aberto && ativo >= 0) {
      evento.preventDefault()
      escolher(opcoes[ativo])
    } else if (evento.key === 'Escape' && aberto) {
      evento.preventDefault()
      fechar()
    }
  }

  return (
    <div className="client-combo">
      <input
        {...campo}
        type="text"
        role="combobox"
        autoComplete="off"
        aria-autocomplete="list"
        aria-expanded={aberto}
        aria-controls={idLista}
        aria-activedescendant={aberto && ativo >= 0 ? idOpcao(ativo) : undefined}
        placeholder="Nome, telefone, CEP ou endereço"
        value={texto}
        onChange={aoDigitar}
        onFocus={abrir}
        onClick={abrir}
        onBlur={fechar}
        onKeyDown={aoPressionar}
      />
      <ul ref={lista} id={idLista} role="listbox" aria-label="Clientes" className="client-combo-list" hidden={!aberto}>
        {opcoes.map((opcao, indice) => (
          <li
            key={opcao === NOVO_CLIENTE ? NOVO_CLIENTE : opcao.idCliente}
            id={idOpcao(indice)}
            role="option"
            aria-selected={indice === ativo}
            className={`client-combo-option${opcao === NOVO_CLIENTE ? ' new' : ''}${indice === ativo ? ' active' : ''}`}
            onMouseDown={(evento) => evento.preventDefault()}
            onClick={() => escolher(opcao)}
          >
            {opcao === NOVO_CLIENTE
              ? <><Plus size={16} aria-hidden="true" /> Novo cliente</>
              : <>
                <span className="client-combo-name">{opcao.nome}</span>
                {opcao.telefone && <small>{opcao.telefone}</small>}
                {opcao.status === 'INATIVO' && <span className="client-combo-badge">Inativo</span>}
              </>}
          </li>
        ))}
      </ul>
    </div>
  )
}
