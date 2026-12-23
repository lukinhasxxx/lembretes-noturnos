import './Arquivos.css'
import { useEffect, useRef, useState } from 'react'
import WindowBar from '../../sistema/WindowBar/WindowBar'
import LogoSistema from '../../sistema/LogoSistema/LogoSistema'
import LuaIniciar from '../../sistema/LuaIniciar/LuaIniciar'
import SolIniciar from '../../sistema/SolIniciar/SolIniciar'
import { APPS } from '../../apps.config'
import { TEMAS } from '../../hooks/useTemaSistema'
import { useSistemaTablet } from '../../contexts/SistemaTablet'
import { useJanelaFlutuante } from '../../hooks/useJanelaFlutuante'
import { enderecoDoCaminho, montarRaiz, pastasDoCaminho } from './sistemaDeArquivos'
import { useInstalados } from '../Loja/instalados'
import { useAbrirArquivo } from './useAbrirArquivo'

// quanto o recado da barra de baixo fica (depois de soltar ou tirar uma música)
const DURACAO_AVISO_MS = 4000

// pasta desenhada (a cor vem do tema: --arquivos-pasta e --arquivos-pasta-aba)
const IconePasta = () => (
    <svg className='arquivos-icone-pasta' viewBox='0 0 40 32' aria-hidden='true'>
        <path className='aba' d='M2 6a3 3 0 0 1 3-3h9l3 3h18a3 3 0 0 1 3 3v18a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3z' />
        <path className='frente' d='M2 12a3 3 0 0 1 3-3h30a3 3 0 0 1 3 3v15a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3z' />
    </svg>
)

// folha com a nota musical; tocando agora, as barrinhas do equalizador sobem e descem no lugar da nota
const IconeMusica = ({ tocando }) => (
    <span className={`arquivos-icone-musica${tocando ? ' tocando' : ''}`} aria-hidden='true'>
        {tocando
            ? <span className='arquivos-equalizador'><i /><i /><i /></span>
            : <svg viewBox='0 0 24 24'><path d='M9 17.5V6l10-2v11.5' /><circle cx='6.5' cy='17.5' r='2.5' /><circle cx='16.5' cy='15.5' r='2.5' /></svg>}
    </span>
)

// o ícone de cada tema é o logo do botão iniciar dele (o TTY, sem botão iniciar, é o prompt ">_")
const LOGO_DO_TEMA = {
    [TEMAS.noturno]: <LuaIniciar cheia />,
    [TEMAS.pixel]: <SolIniciar />,
    [TEMAS.terminal]: <span className='arquivos-icone-prompt'>&gt;_</span>,
}
const IconeTema = ({ tema }) => (
    <span className={`arquivos-icone-tema ${tema}`} aria-hidden='true'>
        {LOGO_DO_TEMA[tema] ?? <LogoSistema />}
    </span>
)

// o que aparece na barra de baixo com um arquivo escolhido
const descricaoDoItem = (item) => {
    if (item.tipo === 'pasta') return `Pasta · ${item.filhos.length} ${item.filhos.length === 1 ? 'item' : 'itens'}`
    if (item.tipo === 'atalho') return 'Atalho · abre o app'
    if (item.tipo === 'musica') return `${item.artista} · abrir toca no rádio da varanda`
    if (item.tipo === 'imagem') return 'Imagem · abrir vira o wallpaper'
    return 'Tema do sistema · abrir aplica'
}

// Arquivos: o explorador do tablet (janela flutuante). Na esquerda as pastas, em cima o endereço com voltar e
// subir, no meio o conteúdo da pasta. Um clique escolhe, dois cliques (ou Enter) abrem; no toque, um toque abre.
// As pastas e o que cada arquivo faz ficam no sistemaDeArquivos.js.
// indiceMusicaAtual / musicaTocando / aoTocarFaixa / musicas: o rádio da varanda (vem do App).
// aoAdicionarMusicas(arquivos) / aoRemoverMusica(id): as músicas que a pessoa arrasta para a pasta Músicas (ficam
// salvas no navegador dela, ver radio/useMusicasDaPessoa.js)
const Arquivos = ({
    fecharApp, minimizarApp, classeAnimacao, indiceMusicaAtual, musicaTocando, aoTocarFaixa, musicas, aoAdicionarMusicas, aoRemoverMusica,
}) => {
    const { tema, wallpaperAtual, destinoArquivos, setDestinoArquivos } = useSistemaTablet()
    // abrir um arquivo (app, música, wallpaper, tema): o mesmo do Terminal
    const { abrirArquivo, transicoes } = useAbrirArquivo(aoTocarFaixa)
    // maximizada: ocupa a tela toda acima da barra de tarefas (não arrasta); restaurar volta para onde estava
    const [maximizada, setMaximizada] = useState(false)
    const alternarMaximizada = () => setMaximizada((atual) => !atual)
    const { janelaRef, estilo, eventosDaAlca } = useJanelaFlutuante(maximizada)
    // pasta aberta (ids a partir do C:) e as de antes, para o "voltar"
    const [caminho, setCaminho] = useState(() => destinoArquivos ?? [])
    const [anteriores, setAnteriores] = useState([])
    const [selecionado, setSelecionado] = useState(null)
    // o último toque foi de dedo: aí um toque já abre (não tem duplo clique confortável no celular)
    const ultimoPonteiroRef = useRef('mouse')
    // arrastando um arquivo do computador por cima da pasta Músicas
    const [arrastando, setArrastando] = useState(false)
    // recado na barra de baixo depois de soltar (ex.: "2 músicas adicionadas"), some sozinho
    const [aviso, setAviso] = useState(null)
    const seletorDeArquivoRef = useRef(null)

    useEffect(() => {
        if (!aviso) return
        const timer = setTimeout(() => setAviso(null), DURACAO_AVISO_MS)
        return () => clearTimeout(timer)
    }, [aviso])

    // o escolhido sempre à vista (setas do teclado, música que acabou de entrar no fim da lista)
    const conteudoRef = useRef(null)
    useEffect(() => {
        if (selecionado) conteudoRef.current?.querySelector(`[data-item="${CSS.escape(selecionado)}"]`)?.scrollIntoView({ block: 'nearest' })
    }, [selecionado, musicas])

    // a árvore muda quando entra ou sai uma música da pessoa (ou um jogo da Loja)
    useInstalados()
    const raiz = montarRaiz(musicas)
    const pastas = pastasDoCaminho(raiz, caminho)
    const pastaAtual = pastas[pastas.length - 1]
    const escolhido = pastaAtual.filhos.find((item) => item.id === selecionado)

    const irPara = (novoCaminho) => {
        setAnteriores((lista) => [...lista, caminho])
        setCaminho(novoCaminho)
        setSelecionado(null)
    }

    // pedido de pasta (ex.: a pasta Jogos da área de trabalho): vale uma vez. Já aberto, vai até ela; abrindo agora,
    // ele já começou nela (o useState de cima)
    useEffect(() => {
        if (!destinoArquivos) return
        if (destinoArquivos.join('/') !== caminho.join('/')) irPara(destinoArquivos)
        setDestinoArquivos(null)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [destinoArquivos])
    const voltar = () => {
        if (!anteriores.length) return
        setCaminho(anteriores[anteriores.length - 1])
        setAnteriores((lista) => lista.slice(0, -1))
        setSelecionado(null)
    }
    const subir = () => caminho.length && irPara(caminho.slice(0, -1))
    const naPastaMusicas = caminho.length === 1 && caminho[0] === 'musicas'

    // músicas que chegaram (soltas na pasta ou escolhidas no "Escolher arquivo"): entram no rádio, e o recado diz
    // quantas entraram e o que ficou de fora (e por quê)
    const receberMusicas = (arquivos) => {
        if (!arquivos?.length) return
        const { adicionadas, recusadas } = aoAdicionarMusicas(arquivos)
        const partes = []
        if (adicionadas.length) {
            partes.push(`${adicionadas.length} ${adicionadas.length === 1 ? 'música adicionada' : 'músicas adicionadas'}`)
            // a última que entrou fica escolhida (e a lista rola até ela)
            setSelecionado(`musica-${adicionadas[adicionadas.length - 1]}`)
        }
        if (recusadas.length) partes.push(`${recusadas[0].nome}: ${recusadas[0].motivo}${recusadas.length > 1 ? ` (+${recusadas.length - 1})` : ''}`)
        setAviso(partes.join(' · '))
    }

    // só aceita arrasto de arquivo, e só na pasta Músicas (em outro lugar da janela, o navegador nem abre o arquivo)
    const temArquivo = (evento) => Array.from(evento.dataTransfer?.types ?? []).includes('Files')
    const aoArrastarPorCima = (evento) => {
        if (!temArquivo(evento)) return
        evento.preventDefault()
        evento.dataTransfer.dropEffect = naPastaMusicas ? 'copy' : 'none'
        if (naPastaMusicas && !arrastando) setArrastando(true)
    }
    const aoSairDoArrasto = (evento) => {
        if (!evento.currentTarget.contains(evento.relatedTarget)) setArrastando(false)
    }
    const aoSoltar = (evento) => {
        if (!temArquivo(evento)) return
        evento.preventDefault()
        setArrastando(false)
        if (naPastaMusicas) receberMusicas(evento.dataTransfer.files)
    }

    // tirar da pasta (só as da pessoa): some do rádio e do navegador
    const tirarDaPasta = (item) => {
        aoRemoverMusica(item.idDaMusica)
        setSelecionado(null)
        setAviso(`${item.nome} saiu da pasta`)
    }

    // o que está "em uso" ganha a marca: a música tocando no rádio, o wallpaper da tela e o tema atual
    const emUso = (item) => (
        (item.tipo === 'musica' && musicaTocando && item.abrir.faixa === indiceMusicaAtual)
        || (item.tipo === 'imagem' && wallpaperAtual === process.env.PUBLIC_URL + item.abrir.wallpaper)
        || (item.tipo === 'tema' && item.abrir.tema === tema)
    )

    // elemento: o ícone clicado (o raio do NightOS sai dele)
    const abrir = (item, elemento) => {
        if (item.tipo === 'pasta') irPara([...caminho, item.id])
        else abrirArquivo(item, elemento)
    }

    const aoClicarNoItem = (item, evento) => {
        setSelecionado(item.id)
        if (ultimoPonteiroRef.current === 'touch') abrir(item, evento.currentTarget)
    }

    // teclado: Enter abre o escolhido, Backspace volta, setas andam pela pasta
    const aoTeclar = (evento) => {
        const itens = pastaAtual.filhos
        const indice = itens.findIndex((item) => item.id === selecionado)
        if (evento.key === 'Enter' && escolhido) {
            abrir(escolhido, evento.currentTarget.querySelector(`[data-item="${CSS.escape(escolhido.id)}"]`))
        } else if (evento.key === 'Backspace') {
            voltar()
        } else if (evento.key === 'Delete' && escolhido?.daPessoa) {
            tirarDaPasta(escolhido)
        } else if (evento.key === 'ArrowRight' || evento.key === 'ArrowDown') {
            setSelecionado(itens[Math.min(itens.length - 1, indice + 1)]?.id ?? null)
        } else if (evento.key === 'ArrowLeft' || evento.key === 'ArrowUp') {
            setSelecionado(itens[Math.max(0, indice - 1)]?.id ?? null)
        } else {
            return
        }
        evento.preventDefault()
    }

    const iconeDoItem = (item) => {
        if (item.tipo === 'pasta') return <IconePasta />
        if (item.tipo === 'atalho') return <img className='arquivos-icone-app' src={process.env.PUBLIC_URL + item.icone} alt='' draggable={false} />
        if (item.tipo === 'musica') return <IconeMusica tocando={emUso(item)} />
        if (item.tipo === 'imagem') return <img className='arquivos-miniatura' src={process.env.PUBLIC_URL + item.miniatura} alt='' draggable={false} />
        return <IconeTema tema={item.abrir.tema} />
    }

    return (
        <div
            ref={janelaRef}
            className={`janela-arquivos janela-flutuante${maximizada ? ' maximizada' : ''} ${classeAnimacao}`}
            style={maximizada ? undefined : estilo}
        >
            {/* dois cliques na barra também maximizam/restauram, como no Windows */}
            <div
                className='arquivos-alca'
                {...eventosDaAlca}
                onDoubleClick={(evento) => !evento.target.closest('.window-bar-botoes') && alternarMaximizada()}
            >
                <WindowBar
                    fecharApp={fecharApp}
                    minimizarApp={minimizarApp}
                    maximizarApp={alternarMaximizada}
                    maximizada={maximizada}
                    idDoAppPraFechar='app_arquivos'
                    escura={tema === TEMAS.noturno}
                >
                    <div className='arquivos-titulo-janela'>
                        <img src={process.env.PUBLIC_URL + APPS.app_arquivos.icone} alt='' />
                        <p>{pastas.length === 1 ? 'Este tablet' : pastaAtual.nome}</p>
                    </div>
                </WindowBar>
            </div>

            <div
                className='arquivos-corpo'
                onPointerDownCapture={(evento) => { ultimoPonteiroRef.current = evento.pointerType }}
                onDragOver={aoArrastarPorCima}
                onDragLeave={aoSairDoArrasto}
                onDrop={aoSoltar}
            >
                {/* voltar, subir e o endereço (cada pedaço leva para aquela pasta) */}
                <div className='arquivos-navegacao'>
                    <button type='button' className='arquivos-botao-nav' onClick={voltar} disabled={!anteriores.length} aria-label='Voltar'>←</button>
                    <button type='button' className='arquivos-botao-nav' onClick={subir} disabled={!caminho.length} aria-label='Subir uma pasta'>↑</button>
                    <div className='arquivos-endereco' title={enderecoDoCaminho(raiz, caminho)}>
                        {pastas.map((pasta, indice) => (
                            <span key={pasta.id}>
                                {indice > 0 && <i className='arquivos-separador'>›</i>}
                                <button type='button' onClick={() => indice < pastas.length - 1 && irPara(caminho.slice(0, indice))}>
                                    {indice === 0 ? 'Este tablet' : pasta.nome}
                                </button>
                            </span>
                        ))}
                    </div>
                </div>

                <div className={`arquivos-meio${arrastando ? ' soltando' : ''}`}>
                    {/* atalhos para as pastas de cima */}
                    <nav className='arquivos-lateral' aria-label='Pastas'>
                        <button type='button' className={caminho.length === 0 ? 'ativa' : ''} onClick={() => caminho.length && irPara([])}>
                            <IconePasta />Este tablet
                        </button>
                        {raiz.filhos.map((pasta) => (
                            <button
                                key={pasta.id}
                                type='button'
                                className={caminho[0] === pasta.id ? 'ativa' : ''}
                                onClick={() => (caminho.length !== 1 || caminho[0] !== pasta.id) && irPara([pasta.id])}
                            >
                                <IconePasta />{pasta.nome}
                            </button>
                        ))}
                    </nav>

                    <div
                        ref={conteudoRef}
                        className={`arquivos-conteudo${caminho[0] === 'musicas' ? ' em-lista' : ''}`}
                        role='listbox'
                        aria-label={pastaAtual.nome}
                        tabIndex={0}
                        onKeyDown={aoTeclar}
                        // clicar no vazio desmarca
                        onClick={(evento) => evento.target === evento.currentTarget && setSelecionado(null)}
                    >
                        {/* Músicas: a dica de que dá para trazer as suas, em cima de tudo (e o botão para quem não tem
                            como arrastar, ex.: no celular) */}
                        {naPastaMusicas && (
                            <div className='arquivos-dica'>
                                <span>
                                    <b>Dica:</b> arraste músicas do seu computador para cá e elas tocam no rádio da varanda
                                    (ficam só neste navegador).
                                </span>
                                <button type='button' onClick={() => seletorDeArquivoRef.current?.click()}>Escolher arquivo…</button>
                                <input
                                    ref={seletorDeArquivoRef}
                                    type='file'
                                    accept='audio/*'
                                    multiple
                                    hidden
                                    onChange={(evento) => {
                                        receberMusicas(evento.target.files)
                                        evento.target.value = ''
                                    }}
                                />
                            </div>
                        )}

                        {pastaAtual.filhos.map((item) => (
                            <button
                                key={item.id}
                                type='button'
                                role='option'
                                aria-selected={selecionado === item.id}
                                data-item={item.id}
                                className={`arquivos-item ${item.tipo}${selecionado === item.id ? ' selecionado' : ''}${emUso(item) ? ' em-uso' : ''}`}
                                onClick={(evento) => aoClicarNoItem(item, evento)}
                                onDoubleClick={(evento) => abrir(item, evento.currentTarget)}
                                title={item.nome}
                            >
                                <span className='arquivos-item-icone'>{iconeDoItem(item)}</span>
                                <span className='arquivos-item-nome'>{item.nome}</span>
                                {emUso(item) && <span className='arquivos-em-uso'>{item.tipo === 'musica' ? 'tocando' : 'em uso'}</span>}
                            </button>
                        ))}
                    </div>

                    {/* por cima do conteúdo enquanto arrasta um arquivo para a pasta Músicas */}
                    {arrastando && <div className='arquivos-soltar-aqui' aria-hidden='true'>Solte para pôr na pasta Músicas</div>}
                </div>

                <div className='arquivos-rodape'>
                    <span>{pastaAtual.filhos.length} {pastaAtual.filhos.length === 1 ? 'item' : 'itens'}</span>
                    <span className='arquivos-rodape-dica'>
                        {aviso ?? (escolhido ? descricaoDoItem(escolhido) : 'Dois cliques abrem')}
                        {!aviso && escolhido?.daPessoa && (
                            <button type='button' className='arquivos-tirar' onClick={() => tirarDaPasta(escolhido)}>Tirar da pasta</button>
                        )}
                    </span>
                </div>
            </div>

            {/* as passagens dos temas (os arquivos .tema trocam o tema com a animação de cada um) */}
            {transicoes}
        </div>
    )
}

export default Arquivos
