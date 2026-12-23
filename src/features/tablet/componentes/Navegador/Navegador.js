import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import './Navegador.css'
import WindowBar from '../../sistema/WindowBar/WindowBar'
import { APPS } from '../../apps.config'
import { TEMAS } from '../../hooks/useTemaSistema'
import { useSistemaTablet } from '../../contexts/SistemaTablet'
import { useInstalados } from '../Loja/instalados'
import { FAVORITOS, chaveDoDestino, enderecoCurto, estacaoDoDestino, favoritoDoDestino, resolverEndereco, rotuloDoDestino } from './sitesDoNavegador'

// o Xadrez dentro do navegador (xadrez.lan) é o próprio app: só baixa quando alguém abre essa página
const JogoXadrez = lazy(() => import('../JogoXadrez/JogoXadrez'))

const imagem = (caminho) => process.env.PUBLIC_URL + caminho
const INICIO = { inicio: true }
// a barrinha de carregando fica no mínimo isso (sites rápidos não "piscam")
const CARREGANDO_MINIMO_MS = 450
// sem resposta do site nesse tempo (ou sem internet): mostra o "algo deu errado"
const DESISTIR_MS = 15000
// cada aba é um site vivo (um iframe aberto): até 4, para o tablet não pesar
const MAXIMO_DE_ABAS = 4

let proximoId = 1
const novaAba = (destino = INICIO) => ({ id: proximoId++, historico: [destino], posicao: 0, recarga: 0 })
const destinoDa = (aba) => aba.historico[aba.posicao]

// histórico: os últimos favoritos abertos, guardados no navegador da pessoa (só favoritos, nada do que ela digitou)
const CHAVE_HISTORICO = 'navegador-historico'
const MAXIMO_NO_HISTORICO = 5
const lerHistorico = () => {
    try { return JSON.parse(localStorage.getItem(CHAVE_HISTORICO)) || [] } catch { return [] }
}
const guardarNoHistorico = (url) => {
    const lista = [{ url, quando: Date.now() }, ...lerHistorico().filter((item) => item.url !== url)].slice(0, MAXIMO_NO_HISTORICO)
    localStorage.setItem(CHAVE_HISTORICO, JSON.stringify(lista))
}
const quandoFoi = (quando) => {
    const dias = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(quando).setHours(0, 0, 0, 0)) / 86400000)
    return dias <= 0 ? 'hoje' : dias === 1 ? 'ontem' : `há ${dias} dias`
}

// seções abertas da página inicial (começam todas fechadas; a pessoa abre as que quer e fica guardado)
const CHAVE_SECOES = 'navegador-secoes-abertas'
const lerSecoesAbertas = () => {
    try { return JSON.parse(localStorage.getItem(CHAVE_SECOES)) || [] } catch { return [] }
}

const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']
const saudacao = (hora) => (hora < 5 ? 'Boa madrugada' : hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite')

// Página inicial: um "guia de canais". Cada favorito é um canal numerado; os do "mundo agora" têm o selo AO VIVO
const PaginaInicial = ({ ir }) => {
    const [agora, setAgora] = useState(() => new Date())
    useEffect(() => {
        const timer = setInterval(() => setAgora(new Date()), 20000)
        return () => clearInterval(timer)
    }, [])
    const historico = lerHistorico().map((item) => ({ ...item, site: favoritoDoDestino(item) })).filter((item) => item.site)
    const [abertas, setAbertas] = useState(lerSecoesAbertas)
    const alternarSecao = (grupo) => setAbertas((lista) => {
        const nova = lista.includes(grupo) ? lista.filter((g) => g !== grupo) : [...lista, grupo]
        localStorage.setItem(CHAVE_SECOES, JSON.stringify(nova))
        return nova
    })
    let canal = 0
    return (
        <div className='navegador-inicio'>
            <header className='navegador-inicio-topo'>
                <div>
                    <span className='navegador-inicio-hora'>{agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>
                    <span className='navegador-inicio-data'>{DIAS[agora.getDay()]}, {agora.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })}</span>
                </div>
                <p>{saudacao(agora.getHours())}. Escolha um canal ou digite um site lá em cima.</p>
            </header>
            {historico.length > 0 && (
                <div className='navegador-historico'>
                    <span>Você viu</span>
                    {historico.map(({ url, quando, site }) => (
                        <button key={url} type='button' style={{ '--canal-cor': site.cor }} onClick={() => ir({ url })}>
                            {site.nome} <small>{quandoFoi(quando)}</small>
                        </button>
                    ))}
                </div>
            )}
            {FAVORITOS.map((secao) => {
                const aberta = abertas.includes(secao.grupo)
                return (
                    <section key={secao.grupo} className={`navegador-faixa ${aberta ? 'aberta' : ''}`} style={{ '--secao-cor': secao.cor }}>
                        <button type='button' className='navegador-faixa-topo' onClick={() => alternarSecao(secao.grupo)} aria-expanded={aberta}>
                            <h4>
                                {secao.grupo}
                                {secao.aoVivo && <span className='navegador-ao-vivo'>ao vivo</span>}
                                <small className='navegador-faixa-legenda'>{secao.legenda}</small>
                            </h4>
                            <span className='navegador-faixa-contagem'>{secao.sites.length} canais <span className='navegador-faixa-seta'>▸</span></span>
                        </button>
                        {/* o espaço abre rápido (grid 0fr → 1fr) e os canais entram um atrás do outro (--ordem atrasa cada um) */}
                        <div className='navegador-faixa-gaveta'>
                            <div className='navegador-canais'>
                                {secao.sites.map((site, ordem) => {
                                    canal += 1
                                    return (
                                        <button
                                            key={site.url}
                                            type='button'
                                            className='navegador-canal'
                                            style={{ '--canal-cor': site.cor, '--ordem': ordem }}
                                            tabIndex={aberta ? 0 : -1}
                                            onClick={() => ir(site.interno ? { interno: site.interno } : { url: site.url })}
                                        >
                                            <span className='navegador-canal-numero'>{String(canal).padStart(2, '0')}</span>
                                            <strong>{site.nome}</strong>
                                            <small>{site.descricao}</small>
                                        </button>
                                    )
                                })}
                            </div>
                        </div>
                    </section>
                )
            })}
            <p className='navegador-nota'>
                Google, YouTube, GitHub e redes sociais não deixam abrir dentro de outro site. Vídeo do YouTube abre: cole o link.
            </p>
        </div>
    )
}

// xadrez.lan: o app de Xadrez dentro da página (só se estiver instalado pela Loja, que é quem baixa o Stockfish)
const PaginaXadrez = ({ abrirLoja }) => {
    const instalados = useInstalados()
    if (!instalados.app_xadrez) {
        return (
            <div className='navegador-bloqueado'>
                <strong>xadrez.lan precisa do Xadrez instalado.</strong>
                <p>Este "site" é o nosso app de Xadrez. Instale ele na Loja e volte aqui.</p>
                <div className='navegador-falhou-botoes'>
                    <button type='button' className='navegador-botao-texto' onClick={abrirLoja}>Abrir a Loja</button>
                </div>
            </div>
        )
    }
    return (
        <div className='navegador-xadrez'>
            <Suspense fallback={<div className='navegador-xadrez-carregando'>Carregando o tabuleiro…</div>}>
                <JogoXadrez embutido fecharApp={() => {}} minimizarApp={() => {}} classeAnimacao='' />
            </Suspense>
        </div>
    )
}

// O conteúdo de uma aba. Todas as abas ficam montadas (o site de trás continua onde estava ao voltar para ele);
// só a da frente aparece
const ConteudoDaAba = ({ aba, visivel, ir, recarregar, abrirLoja }) => {
    const destino = destinoDa(aba)
    const [carregando, setCarregando] = useState(false)
    const [falhou, setFalhou] = useState(false)
    const comecoRef = useRef(0)
    const timerRef = useRef(null)
    const desistirRef = useRef(null)

    useEffect(() => {
        setFalhou(false)
        clearTimeout(desistirRef.current)
        if (destino.url) {
            comecoRef.current = performance.now()
            setCarregando(true)
            // o navegador não conta quando um site de outro domínio dá erro dentro do iframe: sem internet, falha na
            // hora; senão, se o site não responder em 15 s, desiste
            const desistir = () => { setCarregando(false); setFalhou(true) }
            if (!navigator.onLine) desistir()
            else desistirRef.current = setTimeout(desistir, DESISTIR_MS)
        } else setCarregando(false)
    }, [destino, aba.recarga])

    useEffect(() => () => { clearTimeout(timerRef.current); clearTimeout(desistirRef.current) }, [])

    const aoCarregarPagina = () => {
        clearTimeout(desistirRef.current)
        setFalhou(false)
        clearTimeout(timerRef.current)
        timerRef.current = setTimeout(() => setCarregando(false), Math.max(0, CARREGANDO_MINIMO_MS - (performance.now() - comecoRef.current)))
    }

    return (
        <div className={`navegador-pagina ${visivel ? '' : 'escondida'}`}>
            <div className={`navegador-carregando ${carregando ? 'ativo' : ''}`} aria-hidden='true'><span /></div>

            {destino.inicio && <PaginaInicial ir={ir} />}

            {destino.interno === 'xadrez' && <PaginaXadrez abrirLoja={abrirLoja} />}

            {destino.bloqueado && (
                <div className='navegador-bloqueado'>
                    <strong>Este site não deixa abrir aqui dentro.</strong>
                    <p>{enderecoCurto(destino.bloqueado)} bloqueia ser aberto dentro de outro site (é uma proteção dele).</p>
                    <a className='navegador-botao-texto' href={destino.bloqueado} target='_blank' rel='noreferrer'>Abrir numa aba de verdade ↗</a>
                </div>
            )}

            {destino.url && falhou && (
                <div className='navegador-bloqueado navegador-falhou'>
                    <strong>Algo deu errado ao abrir este site.</strong>
                    <p>{navigator.onLine ? `${enderecoCurto(destino.url)} não respondeu. Tente de novo daqui a pouco ou escolha outro.` : 'Parece que você está sem internet. Confira a conexão e tente de novo.'}</p>
                    <div className='navegador-falhou-botoes'>
                        <button type='button' className='navegador-botao-texto' onClick={recarregar}>Tentar de novo</button>
                        <button type='button' className='navegador-botao-texto secundario' onClick={() => ir(INICIO)}>Voltar ao início</button>
                    </div>
                </div>
            )}

            {destino.url && !falhou && (
                <iframe
                    key={`${aba.posicao}-${aba.recarga}`}
                    className='navegador-iframe'
                    src={destino.url}
                    title={enderecoCurto(destino.url)}
                    onLoad={aoCarregarPagina}
                    sandbox='allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-presentation'
                    allow='autoplay; fullscreen; encrypted-media'
                    referrerPolicy='no-referrer'
                />
            )}
        </div>
    )
}

// Mini navegador: abre de verdade os sites que deixam ser abertos dentro de outro (iframe), em até 4 abas. O mesmo
// site nunca abre em duas abas: pedir de novo só traz a aba dele para a frente. O iframe fica num sandbox: o site
// não consegue tirar a pessoa do tablet (sem allow-top-navigation).
const Navegador = ({ fecharApp, minimizarApp, classeAnimacao, radio }) => {
    const { tema, abrirApp } = useSistemaTablet()
    const [abas, setAbas] = useState(() => [novaAba()])
    const [idDaAtiva, setIdDaAtiva] = useState(() => abas[0].id)
    const [digitado, setDigitado] = useState('')
    // aviso curto ao lado das abas ("já estava aberto", "no máximo 4 abas")
    const [aviso, setAviso] = useState(null)
    const avisoRef = useRef(null)

    const ativa = abas.find((aba) => aba.id === idDaAtiva) || abas[0]
    const destinoAtivo = destinoDa(ativa)

    useEffect(() => {
        const d = destinoAtivo
        setDigitado(d.url ? enderecoCurto(d.url) : d.bloqueado ? enderecoCurto(d.bloqueado) : d.interno ? `${d.interno}.lan` : '')
    }, [destinoAtivo])

    useEffect(() => () => clearTimeout(avisoRef.current), [])

    // favorito aberto: entra no histórico da página inicial
    useEffect(() => {
        if (favoritoDoDestino(destinoAtivo)) guardarNoHistorico(destinoAtivo.url)
    }, [destinoAtivo])

    // RASCUNHO rádio: um site de música aberto em qualquer aba (as de trás continuam tocando) "sintoniza" o rádio
    // da varanda nele: o rádio da cena acende com a cor e o nome da estação. Fechou a aba ou o app, desliga
    const estacao = abas.map((aba) => estacaoDoDestino(destinoDa(aba))).find(Boolean) || null
    const sintonizar = radio?.sintonizarSite
    useEffect(() => {
        sintonizar?.(estacao && { nome: estacao.nome, cor: estacao.cor })
    }, [estacao, sintonizar])
    useEffect(() => () => sintonizar?.(null), [sintonizar])

    const avisar = (texto) => {
        setAviso(texto)
        clearTimeout(avisoRef.current)
        avisoRef.current = setTimeout(() => setAviso(null), 2200)
    }

    const mudarAba = (id, mudar) => setAbas((lista) => lista.map((aba) => (aba.id === id ? mudar(aba) : aba)))

    // abre o destino na aba da frente; se ele já está aberto em outra aba, só troca para ela
    const ir = (destino) => {
        if (!destino) return
        const chave = chaveDoDestino(destino)
        if (chave !== 'inicio') {
            const outra = abas.find((aba) => aba.id !== ativa.id && chaveDoDestino(destinoDa(aba)) === chave)
            if (outra) {
                setIdDaAtiva(outra.id)
                avisar(`${rotuloDoDestino(destino).nome} já estava aberto nesta aba`)
                return
            }
        }
        mudarAba(ativa.id, (aba) => ({ ...aba, historico: [...aba.historico.slice(0, aba.posicao + 1), destino], posicao: aba.posicao + 1 }))
    }

    const abrirNovaAba = () => {
        if (abas.length >= MAXIMO_DE_ABAS) {
            avisar(`No máximo ${MAXIMO_DE_ABAS} abas: feche uma para abrir outra`)
            return
        }
        const aba = novaAba()
        setAbas((lista) => [...lista, aba])
        setIdDaAtiva(aba.id)
    }

    const fecharAba = (id) => {
        const indice = abas.findIndex((aba) => aba.id === id)
        const resto = abas.filter((aba) => aba.id !== id)
        if (!resto.length) {
            const aba = novaAba()
            setAbas([aba])
            setIdDaAtiva(aba.id)
            return
        }
        setAbas(resto)
        if (id === ativa.id) setIdDaAtiva(resto[Math.max(0, indice - 1)].id)
    }

    const voltar = () => mudarAba(ativa.id, (aba) => ({ ...aba, posicao: Math.max(0, aba.posicao - 1) }))
    const avancar = () => mudarAba(ativa.id, (aba) => ({ ...aba, posicao: Math.min(aba.historico.length - 1, aba.posicao + 1) }))
    const recarregar = () => mudarAba(ativa.id, (aba) => ({ ...aba, recarga: aba.recarga + 1 }))
    const abrirLoja = () => abrirApp('app_loja', APPS.app_loja.telaInicial)

    // Enter na barra de endereço (div e não form: o tablet tem estilo global para form, o do app de lembretes)
    const aoTeclar = (evento) => {
        if (evento.key !== 'Enter') return
        evento.preventDefault()
        ir(resolverEndereco(digitado))
        evento.currentTarget.blur()
    }

    return (
        <div className={`janela-navegador ${classeAnimacao}`}>
            <WindowBar fecharApp={fecharApp} minimizarApp={minimizarApp} idDoAppPraFechar='app_navegador' escura={tema === TEMAS.noturno}>
                    <div className='navegador-abas' role='tablist'>
                        <img className='navegador-abas-icone' src={imagem(APPS.app_navegador.icone)} alt='' />
                        {abas.map((aba) => {
                            const rotulo = rotuloDoDestino(destinoDa(aba))
                            return (
                                <div key={aba.id} className={`navegador-aba ${aba.id === ativa.id ? 'ativa' : ''}`} role='tab' aria-selected={aba.id === ativa.id}>
                                    <button type='button' className='navegador-aba-nome' onClick={() => setIdDaAtiva(aba.id)}>
                                        <span className='navegador-aba-ponto' style={rotulo.cor ? { background: rotulo.cor } : undefined} />
                                        {rotulo.nome}
                                    </button>
                                    <button type='button' className='navegador-aba-fechar' onClick={() => fecharAba(aba.id)} aria-label={`Fechar ${rotulo.nome}`}>×</button>
                                </div>
                            )
                        })}
                        <button type='button' className='navegador-aba-nova' onClick={abrirNovaAba} disabled={abas.length >= MAXIMO_DE_ABAS} aria-label='Nova aba'>+</button>
                        {aviso && <span className='navegador-aviso'>{aviso}</span>}
                    </div>
            </WindowBar>

            <div className='navegador-corpo'>
                <div className='navegador-barra'>
                    <button type='button' className='navegador-voltar' onClick={voltar} disabled={ativa.posicao === 0}>
                        <span aria-hidden='true'>←</span> Voltar
                    </button>
                    <button type='button' className='navegador-botao' onClick={avancar} disabled={ativa.posicao >= ativa.historico.length - 1} aria-label='Avançar'>→</button>
                    <button type='button' className='navegador-botao' onClick={recarregar} disabled={!destinoAtivo.url} aria-label='Recarregar'>↻</button>
                    <button type='button' className='navegador-botao' onClick={() => !destinoAtivo.inicio && ir(INICIO)} aria-label='Página inicial'>⌂</button>
                    <input
                        className='navegador-endereco'
                        value={digitado}
                        onChange={(evento) => setDigitado(evento.target.value)}
                        onFocus={(evento) => evento.target.select()}
                        onKeyDown={aoTeclar}
                        placeholder='Digite um site, xadrez.lan, ou pesquise na Wikipédia'
                        spellCheck={false}
                        aria-label='Endereço'
                    />
                </div>

                <div className='navegador-paginas'>
                    {abas.map((aba) => (
                        <ConteudoDaAba
                            key={aba.id}
                            aba={aba}
                            visivel={aba.id === ativa.id}
                            ir={ir}
                            recarregar={recarregar}
                            abrirLoja={abrirLoja}
                        />
                    ))}
                </div>
            </div>
        </div>
    )
}

export default Navegador
