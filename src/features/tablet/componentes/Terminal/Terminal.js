import './Terminal.css'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import WindowBar from '../../sistema/WindowBar/WindowBar'
import { APPS } from '../../apps.config'
import { NOME_SISTEMA_POR_TEMA } from '../../tablet.config'
import { TEMAS } from '../../hooks/useTemaSistema'
import { useSistemaTablet } from '../../contexts/SistemaTablet'
import { useJanelaFlutuante } from '../../hooks/useJanelaFlutuante'
import { montarRaiz } from '../Arquivos/sistemaDeArquivos'
import { useAbrirArquivo } from '../Arquivos/useAbrirArquivo'
import { enderecoDaPasta } from './caminhos'
import { rodarLinha } from './comandos'
import { opcoesDoTab } from './completar'

// quantas linhas a tela guarda (as mais velhas vão saindo, como no cmd)
const MAXIMO_DE_LINHAS = 500

// cada linha da tela: { id, tipo, texto } e, conforme o caso, prompt (eco do comando), rotulo (coluna da esquerda,
// ex.: <DIR>) e exemplo (no ajuda). tipo: saida | titulo | comando | pasta | erro | dica | suave (a cor de cada tema)
let ultimoId = 0
const novaLinha = (linha) => ({ id: ++ultimoId, tipo: 'saida', ...linha })

// o que aparece ao abrir
const boasVindas = (tema) => [
    novaLinha({ tipo: 'titulo', texto: `Terminal do ${NOME_SISTEMA_POR_TEMA[tema] ?? NOME_SISTEMA_POR_TEMA.padrao}` }),
    novaLinha({ tipo: 'dica', texto: 'Olá! Digite ajuda para ver os comandos.' }),
    novaLinha({ texto: '' }),
]

// Terminal: o prompt de comando do tablet (janela flutuante, como o Arquivos). Anda nas mesmas pastas do Arquivos
// (sistemaDeArquivos.js) e abre as coisas do mesmo jeito (useAbrirArquivo); os comandos ficam no comandos.js.
// A linha digitada é um input de verdade, mas invisível (assim o teclado do celular abre); o que aparece é o texto
// desenhado com o cursor de cada tema.
// indiceMusicaAtual / musicaTocando / aoTocarFaixa / musicas: o rádio da varanda (vem do App, como no Arquivos)
const Terminal = ({ fecharApp, minimizarApp, classeAnimacao, indiceMusicaAtual, musicaTocando, aoTocarFaixa, musicas }) => {
    const { tema, wallpaperAtual, telaAtiva } = useSistemaTablet()
    const { abrirArquivo, transicoes } = useAbrirArquivo(aoTocarFaixa)
    // maximizada: ocupa a tela toda acima da barra de tarefas (não arrasta), como o Arquivos
    const [maximizada, setMaximizada] = useState(false)
    const alternarMaximizada = () => setMaximizada((atual) => !atual)
    const { janelaRef, estilo, eventosDaAlca } = useJanelaFlutuante(maximizada)

    // pasta atual (ids a partir do C:, como no Arquivos)
    const [caminho, setCaminho] = useState([])
    const [linhas, setLinhas] = useState(() => boasVindas(tema))
    // a linha sendo digitada e onde está o cursor nela
    const [texto, setTexto] = useState('')
    const [cursor, setCursor] = useState(0)
    const [focado, setFocado] = useState(false)
    // comandos de antes (↑ e ↓). posicao null = na linha nova; rascunho = o que estava digitado antes de subir
    const historicoRef = useRef([])
    const posicaoRef = useRef(null)
    const rascunhoRef = useRef('')
    // Tab: as opções da última vez, qual delas está na linha e a linha que ficou (Tab de novo passa para a próxima)
    const tabRef = useRef(null)
    const corpoRef = useRef(null)
    const linhaAtualRef = useRef(null)
    const entradaRef = useRef(null)

    // a árvore muda quando entra ou sai uma música da pessoa
    const raiz = montarRaiz(musicas)
    const prompt = `${enderecoDaPasta(raiz, caminho)}>`
    const naFrente = telaAtiva === 'terminal.exe'

    // na frente: já pode digitar (depois do quadro: a janela só fica visível depois de medida)
    useEffect(() => {
        if (!naFrente) return
        const quadro = requestAnimationFrame(() => entradaRef.current?.focus({ preventScroll: true }))
        return () => cancelAnimationFrame(quadro)
    }, [naFrente])

    // depois de cada comando: se a resposta cabe, desce até o fim; se não cabe (ex.: ajuda), mostra a partir do
    // comando, para ler do começo
    useLayoutEffect(() => {
        const corpo = corpoRef.current
        const ecos = corpo.querySelectorAll('.terminal-linha.comando')
        const eco = ecos[ecos.length - 1]
        corpo.scrollTop = eco && corpo.scrollHeight - eco.offsetTop > corpo.clientHeight ? eco.offsetTop : corpo.scrollHeight
    }, [linhas])

    // o que está em uso agora (o mesmo do Arquivos): a música tocando no rádio, o wallpaper da tela e o tema atual
    const emUso = (item) => (
        (item.tipo === 'musica' && musicaTocando && item.abrir.faixa === indiceMusicaAtual)
        || (item.tipo === 'imagem' && wallpaperAtual === process.env.PUBLIC_URL + item.abrir.wallpaper)
        || (item.tipo === 'tema' && item.abrir.tema === tema)
    )

    // roda a linha e escreve o eco (prompt + o que foi digitado) e a resposta na tela
    const rodar = (digitado) => {
        let novas = [novaLinha({ tipo: 'comando', prompt, texto: digitado })]
        let limpou = false
        // o que os comandos podem usar (ver comandos.js)
        const terminal = {
            raiz,
            caminho,
            tema,
            // texto (pode ter \n) e o tipo, ou uma linha inteira: { texto, tipo, rotulo, exemplo }
            escrever: (conteudo, tipo = 'saida') => {
                if (typeof conteudo === 'object') novas.push(novaLinha(conteudo))
                else conteudo.split('\n').forEach((parte) => novas.push(novaLinha({ tipo, texto: parte })))
            },
            limpar: () => {
                novas = []
                limpou = true
            },
            irPara: setCaminho,
            // o raio do NightOS sai da linha do prompt
            abrirArquivo: (item) => abrirArquivo(item, linhaAtualRef.current),
            emUso,
            fechar: () => fecharApp('app_terminal'),
        }
        if (digitado.trim()) rodarLinha(digitado.trim(), terminal)
        setLinhas((antes) => (limpou ? novas : [...antes, ...novas]).slice(-MAXIMO_DE_LINHAS))
    }

    // troca a linha inteira (histórico, Tab) com o cursor no fim
    const trocarTexto = (novo) => {
        setTexto(novo)
        setCursor(novo.length)
        requestAnimationFrame(() => entradaRef.current?.setSelectionRange(novo.length, novo.length))
    }

    const enviar = () => {
        rodar(texto)
        const historico = historicoRef.current
        if (texto.trim() && historico[historico.length - 1] !== texto) historico.push(texto)
        posicaoRef.current = null
        trocarTexto('')
    }

    // ↑ (passo -1) volta nos comandos de antes; ↓ (+1) vem de volta até a linha que estava sendo digitada
    const andarNoHistorico = (passo) => {
        const historico = historicoRef.current
        let posicao = posicaoRef.current
        if (posicao === null) {
            if (passo > 0 || !historico.length) return
            rascunhoRef.current = texto
            posicao = historico.length
        }
        posicao = Math.max(0, posicao + passo)
        if (posicao >= historico.length) {
            posicaoRef.current = null
            trocarTexto(rascunhoRef.current)
            return
        }
        posicaoRef.current = posicao
        trocarTexto(historico[posicao])
    }

    // Tab completa; Tab de novo (sem mexer na linha) passa para a próxima opção, Shift+Tab volta
    const completar = (passo) => {
        const anterior = tabRef.current
        let opcoes
        let indice
        if (anterior && anterior.linha === texto) {
            opcoes = anterior.opcoes
            indice = (anterior.indice + passo + opcoes.length) % opcoes.length
        } else {
            opcoes = opcoesDoTab(texto, raiz, caminho)
            if (!opcoes.length) return
            indice = passo > 0 ? 0 : opcoes.length - 1
        }
        tabRef.current = { opcoes, indice, linha: opcoes[indice] }
        trocarTexto(opcoes[indice])
    }

    const aoTeclar = (evento) => {
        const { selectionStart, selectionEnd } = evento.currentTarget
        // Enter (menos o que só confirma a palavra do teclado do celular ou de um teclado de outra língua)
        if (evento.key === 'Enter' && !evento.nativeEvent.isComposing) enviar()
        else if (evento.key === 'ArrowUp') andarNoHistorico(-1)
        else if (evento.key === 'ArrowDown') andarNoHistorico(1)
        else if (evento.key === 'Tab') completar(evento.shiftKey ? -1 : 1)
        // Ctrl+C sem nada selecionado: desiste da linha (fica na tela com o ^C, como no terminal de verdade)
        else if (evento.key.toLowerCase() === 'c' && evento.ctrlKey && selectionStart === selectionEnd) {
            setLinhas((antes) => [...antes, novaLinha({ tipo: 'comando', prompt, texto: `${texto}^C` })].slice(-MAXIMO_DE_LINHAS))
            posicaoRef.current = null
            trocarTexto('')
        } else return
        evento.preventDefault()
    }

    const aoDigitar = (evento) => {
        setTexto(evento.target.value)
        setCursor(evento.target.selectionStart)
        // digitando: a tela desce até a linha (se a pessoa tinha subido para ler)
        corpoRef.current.scrollTop = corpoRef.current.scrollHeight
    }

    // clicar em qualquer lugar da tela volta para a linha (menos quando está selecionando texto para copiar)
    const focarNaLinha = () => {
        if (window.getSelection()?.toString()) return
        entradaRef.current?.focus({ preventScroll: true })
    }

    return (
        <div
            ref={janelaRef}
            className={`janela-terminal janela-flutuante${maximizada ? ' maximizada' : ''} ${classeAnimacao}`}
            style={maximizada ? undefined : estilo}
        >
            {/* dois cliques na barra também maximizam/restauram, como no Windows. Clicar na barra (arrastar,
                maximizar) não tira o foco da linha: dá para continuar digitando */}
            <div
                className='terminal-alca'
                {...eventosDaAlca}
                onMouseDown={(evento) => evento.preventDefault()}
                onDoubleClick={(evento) => !evento.target.closest('.window-bar-botoes') && alternarMaximizada()}
            >
                <WindowBar
                    fecharApp={fecharApp}
                    minimizarApp={minimizarApp}
                    maximizarApp={alternarMaximizada}
                    maximizada={maximizada}
                    idDoAppPraFechar='app_terminal'
                    escura={tema === TEMAS.noturno}
                >
                    <div className='terminal-titulo-janela'>
                        <img src={process.env.PUBLIC_URL + APPS.app_terminal.icone} alt='' />
                        <p>Terminal</p>
                    </div>
                </WindowBar>
            </div>

            {/* a tela (o fundo de cada tema, que não rola) e o corpo que rola por cima dela */}
            <div className='terminal-tela'>
                <div ref={corpoRef} className='terminal-corpo' onClick={focarNaLinha}>
                    {linhas.map((linha) => (
                        <div key={linha.id} className={`terminal-linha ${linha.tipo}${linha.rotulo !== undefined ? ' em-colunas' : ''}`}>
                            {linha.prompt && <span className='terminal-prompt'>{linha.prompt}</span>}
                            {linha.rotulo !== undefined && <span className='terminal-rotulo'>{linha.rotulo}</span>}
                            <span>
                                {linha.texto || (!linha.prompt && ' ')}
                                {linha.exemplo && <span className='terminal-exemplo'> ex.: {linha.exemplo}</span>}
                            </span>
                        </div>
                    ))}

                    {/* a linha de agora: o prompt, o texto desenhado com o cursor e o input invisível por cima
                        (div e não form: o form das janelas tem estilo próprio no ModalTablet.css) */}
                    <div ref={linhaAtualRef} className={`terminal-linha terminal-linha-atual${focado ? ' focado' : ''}`}>
                        <span className='terminal-prompt'>{prompt}</span>
                        <span className='terminal-digitado' aria-hidden='true'>
                            {texto.slice(0, cursor)}
                            {/* a key muda a cada tecla: o cursor para de piscar enquanto digita */}
                            <span key={`${cursor}:${texto}`} className='terminal-cursor'>{texto[cursor] ?? ' '}</span>
                            {texto.slice(cursor + 1)}
                        </span>
                        <input
                            ref={entradaRef}
                            className='terminal-entrada'
                            value={texto}
                            onChange={aoDigitar}
                            onKeyDown={aoTeclar}
                            onSelect={(evento) => setCursor(evento.target.selectionStart)}
                            onFocus={() => setFocado(true)}
                            onBlur={() => setFocado(false)}
                            aria-label='Comando'
                            autoComplete='off'
                            autoCapitalize='off'
                            autoCorrect='off'
                            spellCheck={false}
                            enterKeyHint='send'
                        />
                    </div>
                </div>
            </div>

            {/* as passagens dos temas (abrir um .tema troca o tema com a animação de cada um) */}
            {transicoes}
        </div>
    )
}

export default Terminal
