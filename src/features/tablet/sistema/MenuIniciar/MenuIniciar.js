import './MenuIniciar.css'
import { useRef, useState } from 'react'
import { useIdioma } from '../../../../shared/i18n/Idioma'
import { APPS, appsVisiveis } from '../../apps.config'
import { useInstalados } from '../../componentes/Loja/instalados'
import { SISTEMA } from '../../tablet.config'
import { pesquisar } from './pesquisaMenuIniciar'

// apps em ordem alfabética, agrupados pela primeira letra (como a lista do Windows 10)
const agruparAppsPorLetra = () => {
    const appsEmOrdem = appsVisiveis().sort((a, b) => a.nome.localeCompare(b.nome))
    return appsEmOrdem.reduce((grupos, app) => {
        const letra = app.nome[0].toUpperCase()
        grupos[letra] = [...(grupos[letra] ?? []), app]
        return grupos
    }, {})
}

// ícones em SVG (traço branco); mesmo desenho de pessoa da tela de boas-vindas
const IconeUsuario = () => (
    <svg viewBox='0 0 24 24' aria-hidden='true'>
        <circle cx='12' cy='8' r='4' />
        <path d='M4 21c1-4.5 4.5-7 8-7s7 2.5 8 7' />
    </svg>
)

const IconeEnergia = () => (
    <svg viewBox='0 0 24 24' aria-hidden='true'>
        <path d='M12 3v9' />
        <path d='M6.3 6.3a8 8 0 1 0 11.4 0' />
    </svg>
)

const IconePesquisa = () => (
    <svg viewBox='0 0 24 24' aria-hidden='true'>
        <circle cx='10.5' cy='10.5' r='6' />
        <path d='M15 15l5 5' />
    </svg>
)

// com mouse, o campo de pesquisa já abre com o cursor (é só digitar, como no Windows); no toque não, senão o
// teclado do celular sobe toda vez que o menu abre
const temMouse = () => typeof window !== 'undefined' && window.matchMedia?.('(pointer: fine)').matches

const IconeMenu = () => (
    <svg viewBox='0 0 24 24' aria-hidden='true'>
        <path d='M4 6h16M4 12h16M4 18h16' />
    </svg>
)

// Menu iniciar no estilo do Windows 10 com a pele do CyberOS:
// coluna de atalhos à esquerda, lista de apps no meio e blocos fixados à direita.
// aoAbrirApp(idDoApp): abre um app do apps.config.js; aoAbrirDestino(destino): abre um resultado da pesquisa
// (um app ou um lugar do Config); aoBloquear / aoDesligar / aoReiniciar: ações do sistema; aoFechar: fecha o menu.
// Pesquisa: o campo fica em cima da lista de apps e os resultados aparecem no lugar dos fixados.
// fechando: toca a animação de fechar; aoTerminarDeFechar: fim dela (aí a barra desmonta o menu).
const MenuIniciar = ({ aoAbrirApp, aoAbrirDestino, aoBloquear, aoDesligar, aoReiniciar, aoFechar, fechando, aoTerminarDeFechar }) => {
    const { t } = useIdioma()
    // popup aberto na coluna da esquerda: 'usuario', 'energia' ou null
    const [popupAberto, setPopupAberto] = useState(null)
    // ☰: coluna da esquerda expandida (ícones + nomes, por cima da lista de apps)
    const [colunaExpandida, setColunaExpandida] = useState(false)
    const colunaRef = useRef(null)
    // instalar ou desinstalar pela Loja redesenha a lista
    useInstalados()
    const appsPorLetra = agruparAppsPorLetra()
    const [consulta, setConsulta] = useState('')
    const pesquisando = consulta.trim() !== ''
    const resultados = pesquisando ? pesquisar(consulta) : []

    // clicar em qualquer lugar do menu fora da coluna recolhe ela (como no Windows 10)
    const recolherColunaAoClicarFora = (evento) => {
        if (colunaExpandida && !colunaRef.current.contains(evento.target)) setColunaExpandida(false)
    }

    const alternarPopup = (nomeDoPopup) =>
        setPopupAberto(popupAtual => (popupAtual === nomeDoPopup ? null : nomeDoPopup))

    const abrirApp = (idDoApp) => {
        aoAbrirApp(idDoApp)
        aoFechar()
    }

    const abrirResultado = (resultado) => {
        aoAbrirDestino(resultado.destino)
        aoFechar()
    }

    // Enter abre o primeiro resultado; Esc limpa o que foi digitado (vazio, deixa o Esc fechar o menu)
    const teclaNaPesquisa = (evento) => {
        if (evento.key === 'Enter' && resultados.length) abrirResultado(resultados[0])
        if (evento.key === 'Escape' && consulta) {
            evento.stopPropagation()
            setConsulta('')
        }
    }

    // Bloquear, Desligar, Reiniciar: executa a ação do sistema e fecha o menu
    const executarAcaoDoSistema = (acao) => {
        acao()
        aoFechar()
    }

    return (
        <div
            className={`menu-iniciar ${fechando ? 'fechando' : ''}`}
            onAnimationEnd={(evento) => evento.animationName === 'menu-iniciar-descendo' && aoTerminarDeFechar()}
            onPointerDown={recolherColunaAoClicarFora}
        >
            {/* a coluna ocupa sempre 44px no layout; o painel dentro dela é que expande, por cima da lista */}
            <div className='menu-iniciar-coluna'>
                <nav ref={colunaRef} className={`menu-iniciar-coluna-painel ${colunaExpandida ? 'expandida' : ''}`}>
                    <button
                        type='button'
                        className='menu-iniciar-atalho'
                        title={t('menuIniciar.abrir')}
                        onClick={() => setColunaExpandida(expandida => !expandida)}
                    >
                        <span className='menu-iniciar-atalho-icone'><IconeMenu /></span>
                        <span className='menu-iniciar-atalho-nome menu-iniciar-atalho-nome-titulo'>{t('menuIniciar.abrir')}</span>
                    </button>

                    <div className='menu-iniciar-coluna-base'>
                        <div className='menu-iniciar-com-popup'>
                            <button
                                type='button'
                                className='menu-iniciar-atalho'
                                title={SISTEMA.usuario}
                                onClick={() => alternarPopup('usuario')}
                            >
                                <span className='menu-iniciar-atalho-icone'><IconeUsuario /></span>
                                <span className='menu-iniciar-atalho-nome'>{SISTEMA.usuario}</span>
                            </button>
                            {popupAberto === 'usuario' && (
                                <div className='menu-iniciar-popup'>
                                    <span className='menu-iniciar-popup-titulo'>{SISTEMA.usuario}</span>
                                    <button type='button' onClick={() => executarAcaoDoSistema(aoBloquear)}>{t('menuIniciar.bloquear')}</button>
                                </div>
                            )}
                        </div>

                        <button
                            type='button'
                            className='menu-iniciar-atalho'
                            title={t('menuIniciar.configuracoes')}
                            onClick={() => abrirApp('app_config')}
                        >
                            <span className='menu-iniciar-atalho-icone'>
                                <img src={process.env.PUBLIC_URL + APPS.app_config.icone} alt='' draggable={false} />
                            </span>
                            <span className='menu-iniciar-atalho-nome'>{t('menuIniciar.configuracoes')}</span>
                        </button>

                        <div className='menu-iniciar-com-popup'>
                            <button
                                type='button'
                                className='menu-iniciar-atalho'
                                title={t('menuIniciar.energia')}
                                onClick={() => alternarPopup('energia')}
                            >
                                <span className='menu-iniciar-atalho-icone'><IconeEnergia /></span>
                                <span className='menu-iniciar-atalho-nome'>{t('menuIniciar.energia')}</span>
                            </button>
                            {popupAberto === 'energia' && (
                                <div className='menu-iniciar-popup'>
                                    <button type='button' onClick={() => executarAcaoDoSistema(aoDesligar)}>{t('menuIniciar.desligar')}</button>
                                    <button type='button' onClick={() => executarAcaoDoSistema(aoReiniciar)}>{t('menuIniciar.reiniciar')}</button>
                                </div>
                            )}
                        </div>
                    </div>
                </nav>
            </div>

            <section className='menu-iniciar-lista'>
                <label className='menu-iniciar-pesquisa'>
                    <IconePesquisa />
                    <input
                        type='search'
                        value={consulta}
                        onChange={(evento) => setConsulta(evento.target.value)}
                        onKeyDown={teclaNaPesquisa}
                        placeholder={t('menuIniciar.pesquisar')}
                        aria-label={t('menuIniciar.pesquisar')}
                        autoFocus={temMouse()}
                        spellCheck={false}
                        autoComplete='off'
                    />
                </label>
                <span className='menu-iniciar-titulo-secao'>{t('menuIniciar.apps')}</span>
                {Object.entries(appsPorLetra).map(([letra, apps]) => (
                    <div key={letra}>
                        <span className='menu-iniciar-letra'>{letra}</span>
                        {apps.map(app => (
                            <button
                                key={app.id}
                                type='button'
                                className='menu-iniciar-item'
                                onClick={() => abrirApp(app.id)}
                            >
                                <img src={process.env.PUBLIC_URL + app.icone} alt='' draggable={false} />
                                <span>{app.nome}</span>
                            </button>
                        ))}
                    </div>
                ))}
            </section>

            {pesquisando ? (
                <section className='menu-iniciar-blocos menu-iniciar-resultados' aria-live='polite'>
                    <span className='menu-iniciar-titulo-secao'>{t('menuIniciar.resultados')}</span>
                    {resultados.length ? resultados.map((resultado, indice) => (
                        <button
                            key={resultado.id}
                            type='button'
                            className={`menu-iniciar-resultado${indice === 0 ? ' primeiro' : ''}`}
                            onClick={() => abrirResultado(resultado)}
                        >
                            <img src={process.env.PUBLIC_URL + resultado.icone} alt='' draggable={false} />
                            <span className='menu-iniciar-resultado-textos'>
                                <span className='menu-iniciar-resultado-titulo'>{resultado.titulo}</span>
                                <small>{resultado.onde}</small>
                            </span>
                        </button>
                    )) : (
                        <p className='menu-iniciar-sem-resultados'>{t('menuIniciar.semResultados')}</p>
                    )}
                </section>
            ) : (
                <section className='menu-iniciar-blocos'>
                    <span className='menu-iniciar-titulo-secao'>{t('menuIniciar.fixados')}</span>
                    <div className='menu-iniciar-grade-blocos'>
                        {/* o que vem da Loja (jogos, Personalizar) fica na lista e na pasta Jogos, não nos fixados: cabem sem rolar */}
                        {appsVisiveis().filter(app => app.fixado !== false && !app.daLoja).map(app => (
                            <button
                                key={app.id}
                                type='button'
                                className='menu-iniciar-bloco'
                                onClick={() => abrirApp(app.id)}
                            >
                                <img src={process.env.PUBLIC_URL + app.icone} alt='' draggable={false} />
                                <span>{app.nome}</span>
                            </button>
                        ))}
                    </div>
                </section>
            )}
        </div>
    )
}

export default MenuIniciar
