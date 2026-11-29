import { useCallback, useEffect, useRef, useState } from 'react'
import { Bell, CheckCheck, LogOut, Minus, Plus, Settings, Users } from 'lucide-react'
import {
  assinarStream,
  listarNaoLidas,
  marcarComoLida,
} from '../services/notificacoes'
import ConfiguracaoNotificacao from './notificacoes/ConfiguracaoNotificacao'
import GerenciarUsuarios from './usuarios/GerenciarUsuarios'
import { ROTULOS_PERFIL } from './usuarios/perfis'
import useSessao from './sessao/useSessao'
import { dataCurta, dataLonga } from './dataTopbar'

const CHAVE_FONTE = 'doceterapia-font-scale'


function formatarData(data) {
  if (!data) return ''
  const [ano, mes, dia] = String(data).slice(0, 10).split('-')
  return ano && mes && dia ? `${dia}/${mes}` : ''
}

export default function AppTopbar() {
  const { usuario, perfil, ehDona, sair } = useSessao()
  const [saindo, setSaindo] = useState(false)
  const [notificacoes, setNotificacoes] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [notificacoesAbertas, setNotificacoesAbertas] = useState(false)
  const [configAberta, setConfigAberta] = useState(false)
  const [usuariosAbertos, setUsuariosAbertos] = useState(false)
  const botaoSino = useRef(null)
  const [escalaFonte, setEscalaFonte] = useState(() => {
    const salvo = Number(localStorage.getItem(CHAVE_FONTE))
    return Number.isFinite(salvo) && salvo >= 1 && salvo <= 1.8 ? salvo : 1
  })

  const buscar = useCallback(() => (
    listarNaoLidas()
      .then((lista) => setNotificacoes(lista))
      .catch(() => setErro('Não foi possível carregar as notificações.'))
      .finally(() => setCarregando(false))
  ), [])

  const carregar = useCallback(() => {
    setCarregando(true)
    setErro('')
    return buscar()
  }, [buscar])

  const removerNotificacao = useCallback((id) => {
    setNotificacoes((atuais) => atuais.filter((item) => item.idNotificacao !== id))
  }, [])

  useEffect(() => {
    buscar()
  }, [buscar])

  useEffect(() => {
    const encerrar = assinarStream({
      aoNotificar: (notificacao) => setNotificacoes((atuais) => (
        atuais.some((item) => item.idNotificacao === notificacao.idNotificacao)
          ? atuais
          : [notificacao, ...atuais]
      )),
      aoMarcarLida: (id) => removerNotificacao(id),
      aoReconectar: carregar,
    })
    return encerrar
  }, [carregar, removerNotificacao])

  useEffect(() => {
    function aoFocar() {
      if (document.visibilityState === 'visible') {
        carregar()
      }
    }
    document.addEventListener('visibilitychange', aoFocar)
    return () => document.removeEventListener('visibilitychange', aoFocar)
  }, [carregar])

  useEffect(() => {
    document.documentElement.style.setProperty('--app-zoom', escalaFonte)
    localStorage.setItem(CHAVE_FONTE, String(escalaFonte))
  }, [escalaFonte])

  const naoLidas = notificacoes.length

  function alterarEscala(variacao) {
    setEscalaFonte((atual) => Math.min(1.8, Math.max(1, Math.round((atual + variacao) * 100) / 100)))
  }

  function marcar(id) {
    removerNotificacao(id)
    marcarComoLida(id).catch(() => carregar())
  }

  function marcarTodasComoLidas() {
    const ids = notificacoes.map((item) => item.idNotificacao)
    setNotificacoes([])
    Promise.allSettled(ids.map((id) => marcarComoLida(id))).then((resultados) => {
      if (resultados.some((resultado) => resultado.status === 'rejected')) {
        carregar()
      }
    })
  }

  // The gear lives in the popover, which closes when the window opens, so the bell takes the focus back.
  function fecharConfiguracao() {
    setConfigAberta(false)
    botaoSino.current?.focus()
  }

  async function encerrarSessao() {
    setSaindo(true)
    await sair()
    setSaindo(false)
  }

  const rotuloPerfil = ROTULOS_PERFIL[perfil] ?? perfil

  return (
    <header className="app-topbar">
      <span className="topbar-date"><span className="topbar-date-longa">Hoje, {dataLonga(new Date())}</span><span className="topbar-date-curta">{dataCurta(new Date())}</span></span>
      <div className="topbar-actions">
        <div className="notification-wrap">
          <button
            ref={botaoSino}
            className="topbar-icon-button notification-button"
            type="button"
            aria-label={naoLidas ? `${naoLidas} notificações não lidas` : 'Notificações'}
            aria-expanded={notificacoesAbertas}
            onClick={() => setNotificacoesAbertas((abertas) => !abertas)}
          >
            <Bell size={19} />
            {naoLidas > 0 && <span className="notification-count">{naoLidas > 9 ? '9+' : naoLidas}</span>}
          </button>
          {notificacoesAbertas && (
            <section className="notification-popover" aria-label="Notificações">
              <header>
                <div><strong>Notificações</strong><span>{naoLidas} não lidas</span></div>
                <div className="notification-popover-actions">
                  {ehDona && (
                    <button
                      type="button"
                      onClick={() => { setConfigAberta(true); setNotificacoesAbertas(false) }}
                      title="Configurar notificações"
                      aria-label="Configurar notificações"
                    >
                      <Settings size={17} />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={marcarTodasComoLidas}
                    disabled={!naoLidas}
                    title="Marcar todas como lidas"
                    aria-label="Marcar todas como lidas"
                  >
                    <CheckCheck size={17} />
                  </button>
                </div>
              </header>
              <div className="notification-list">
                {carregando && <p className="notification-empty" role="status">Carregando notificações...</p>}
                {!carregando && erro && <p className="notification-empty notification-error" role="alert">{erro}</p>}
                {!carregando && !erro && notificacoes.map((notificacao) => (
                  <button
                    className="notification-item"
                    type="button"
                    key={notificacao.idNotificacao}
                    onClick={() => marcar(notificacao.idNotificacao)}
                    aria-label={`Marcar "${notificacao.titulo}" como lida`}
                  >
                    <span className="notification-dot" />
                    <span>
                      <strong>{notificacao.titulo}</strong>
                      <small>
                        {notificacao.mensagem}
                        {notificacao.dataCriacao ? ` · ${formatarData(notificacao.dataCriacao)}` : ''}
                      </small>
                    </span>
                  </button>
                ))}
                {!carregando && !erro && !notificacoes.length && (
                  <p className="notification-empty">Nenhuma notificação não lida.</p>
                )}
              </div>
            </section>
          )}
        </div>
        <div className="font-size-controls" role="group" aria-label="Tamanho do texto">
          <button type="button" onClick={() => alterarEscala(-0.2)} disabled={escalaFonte <= 1} aria-label="Diminuir o texto" title="Diminuir o texto"><Minus size={16} aria-hidden="true" /></button>
          <span><span aria-hidden="true">Aa </span><small>Texto {Math.round(escalaFonte * 100)}%</small></span>
          <button type="button" onClick={() => alterarEscala(0.2)} disabled={escalaFonte >= 1.8} aria-label="Aumentar o texto" title="Aumentar o texto"><Plus size={16} aria-hidden="true" /></button>
        </div>
        <div className="topbar-user" aria-label={`${usuario.nome}, ${rotuloPerfil}`}>
          <b>{usuario.nome.charAt(0).toUpperCase()}</b>
          <span className="topbar-user-texto" title={`${usuario.nome} (${rotuloPerfil})`}><strong>{usuario.nome}</strong> <small>({rotuloPerfil})</small></span>
        </div>
        {ehDona && (
          <button className="topbar-logout" type="button" onClick={() => setUsuariosAbertos(true)} aria-label="Usuários" title="Usuários">
            <Users size={15} aria-hidden="true" />
            <span>Usuários</span>
          </button>
        )}
        <button className="topbar-logout" type="button" onClick={encerrarSessao} disabled={saindo} aria-label="Sair" title="Sair">
          <LogOut size={15} aria-hidden="true" />
          <span>Sair</span>
        </button>
      </div>
      {ehDona && configAberta && <ConfiguracaoNotificacao aoFechar={fecharConfiguracao} />}
      {ehDona && usuariosAbertos && <GerenciarUsuarios aoFechar={() => setUsuariosAbertos(false)} />}
    </header>
  )
}
