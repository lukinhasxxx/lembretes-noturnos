// Pacotes de tema REAIS (só valem no tema Personalizado, que vem da Loja). Cada um é um esquema de cores de verdade, baixado na hora do maior repositório
// de esquemas de terminal do GitHub (mbadolato/iTerm2-Color-Schemes, no formato do Windows Terminal), pelo jsDelivr.
// Instalar = baixar o arquivo original e guardar no navegador; usar = pintar o tablet inteiro com as cores dele
// (janelas, barra, destaque, terminal) quando o tema Personalizado está em uso. Desinstalar apaga.
const ORIGEM = 'https://cdn.jsdelivr.net/gh/mbadolato/iTerm2-Color-Schemes@master/windowsterminal/'

export const PACOTES_DE_TEMA = [
    { id: 'Dracula', nome: 'Dracula', autor: 'Dracula Theme' },
    { id: 'Nord', nome: 'Nord', autor: 'Arctic Ice Studio' },
    { id: 'Catppuccin Mocha', nome: 'Catppuccin Mocha', autor: 'Catppuccin' },
    { id: 'Gruvbox Dark', nome: 'Gruvbox Dark', autor: 'morhetz' },
    { id: 'TokyoNight', nome: 'Tokyo Night', autor: 'enkia' },
    { id: 'One Half Dark', nome: 'One Half Dark', autor: 'sonph' },
]

export const enderecoDoPacote = (id) => ORIGEM + encodeURIComponent(id) + '.json'

const CHAVE_INSTALADOS = 'pacotes-de-tema-instalados'
const CHAVE_EM_USO = 'pacote-de-tema-em-uso'
const EVENTO = 'pacote-de-tema-mudou'

const ler = (chave, padrao) => {
    try { return JSON.parse(localStorage.getItem(chave)) ?? padrao } catch { return padrao }
}

export const lerInstalados = () => ler(CHAVE_INSTALADOS, {})
export const lerEmUso = () => ler(CHAVE_EM_USO, null)

const avisar = () => window.dispatchEvent(new Event(EVENTO))
export const aoMudarPacote = (funcao) => {
    window.addEventListener(EVENTO, funcao)
    return () => window.removeEventListener(EVENTO, funcao)
}

// baixa o arquivo original, contando os bytes que chegam (aoProgresso recebe 0..1 e os bytes)
export const baixarPacote = async (id, aoProgresso) => {
    const resposta = await fetch(enderecoDoPacote(id), { cache: 'no-store' })
    if (!resposta.ok) throw new Error(`O servidor respondeu ${resposta.status}`)
    const total = Number(resposta.headers.get('content-length')) || 0
    const leitor = resposta.body.getReader()
    const pedacos = []
    let chegou = 0
    for (;;) {
        const { done, value } = await leitor.read()
        if (done) break
        pedacos.push(value)
        chegou += value.length
        aoProgresso(total ? chegou / total : 0, chegou)
    }
    const texto = new TextDecoder().decode(await new Blob(pedacos).arrayBuffer())
    const esquema = JSON.parse(texto)
    return { esquema, bytes: chegou }
}

export const guardarPacote = (id, esquema, bytes) => {
    localStorage.setItem(CHAVE_INSTALADOS, JSON.stringify({ ...lerInstalados(), [id]: { esquema, bytes } }))
    avisar()
}

export const desinstalarPacote = (id) => {
    const instalados = lerInstalados()
    delete instalados[id]
    localStorage.setItem(CHAVE_INSTALADOS, JSON.stringify(instalados))
    if (lerEmUso() === id) localStorage.removeItem(CHAVE_EM_USO)
    avisar()
}

export const usarPacote = (id) => {
    if (id) localStorage.setItem(CHAVE_EM_USO, JSON.stringify(id))
    else localStorage.removeItem(CHAVE_EM_USO)
    avisar()
}

// as 16 cores do esquema, na ordem do terminal (para a amostra)
export const CORES_DO_ESQUEMA = [
    'black', 'red', 'green', 'yellow', 'blue', 'purple', 'cyan', 'white',
    'brightBlack', 'brightRed', 'brightGreen', 'brightYellow', 'brightBlue', 'brightPurple', 'brightCyan', 'brightWhite',
]

const misturar = (cor, quanto) => `color-mix(in srgb, ${cor} ${quanto}%, transparent)`

// o CSS que pinta o tablet com o esquema: troca as variáveis de cor de todos os apps e os fundos principais
export const cssDoEsquema = (e) => {
    const fundo = e.background
    const texto = e.foreground
    const destaque = e.purple
    const destaque2 = e.cyan
    const barra = e.selectionBackground || e.black
    const suave = e.brightBlack
    const variaveis = `
        --cor-destaque-sistema: ${destaque2};
        --cor-destaque-secundaria-sistema: ${destaque};
        --cor-borda-neon-sistema: ${misturar(destaque2, 40)};
        --cor-fundo-menu-iniciar: ${misturar(fundo, 95)};
        --config-destaque: ${destaque}; --config-texto-suave: ${suave}; --config-cartao: ${misturar(texto, 7)};
        --config-borda: ${misturar(destaque, 40)}; --config-icone: ${texto}; --config-icone-ativo: ${destaque};
        --config-menu-fundo: ${barra};
        --arquivos-destaque: ${destaque}; --arquivos-fundo: ${fundo}; --arquivos-lateral: ${barra}; --arquivos-borda: ${misturar(destaque, 40)};
        --varanda-fundo: ${fundo}; --varanda-texto: ${texto}; --varanda-texto-suave: ${suave}; --varanda-destaque: ${destaque};
        --varanda-cartao: ${misturar(texto, 7)}; --varanda-cartao-hover: ${misturar(texto, 13)}; --varanda-borda: ${misturar(destaque, 40)};
        --resolucao-destaque: ${destaque}; --desempenho-linha: ${destaque2};
        --pixel-destaque: ${e.yellow}; --pixel-papel: ${fundo}; --pixel-texto: ${texto}; --pixel-texto-suave: ${suave};
        --pixel-cartao: ${misturar(texto, 7)}; --pixel-menu: ${barra}; --pixel-barra: ${barra}; --pixel-borda: ${destaque};
        --terminal-texto: ${texto}; --terminal-prompt: ${e.green}; --terminal-pasta: ${e.blue}; --terminal-erro: ${e.red};
        --terminal-dica: ${e.yellow}; --terminal-cursor: ${e.cursorColor || texto}; --terminal-suave: ${suave};
        --terminal-titulo: ${destaque}; --terminal-brilho: none;
        --loja-destaque: ${destaque}; --loja-texto-destaque: ${fundo}; --loja-texto-suave: ${suave}; --loja-cartao: ${misturar(texto, 7)};
        --loja-borda: ${misturar(destaque, 40)}; --loja-trilho: ${misturar(texto, 12)};`
    return `
.tablet-tela[data-tema='personalizado'], .tablet-tela[data-tema='personalizado'] * { ${variaveis.replace(/;/g, ' !important;')} }
.tablet-tela[data-tema='personalizado'] :is(.config-corpo, .arquivos-corpo, .gerenciador-corpo, .varanda-corpo, .terminal-tela, .pacotes-corpo, .loja-corpo) {
    background: ${fundo} !important; color: ${texto} !important;
}
.tablet-tela[data-tema='personalizado'] :is(.config-corpo, .gerenciador-corpo) :is(h1, h2, h3, h4, p, span, label, td, th) { color: ${texto} !important; }
.tablet-tela[data-tema='personalizado'] .window-bar { background: ${barra} !important; color: ${texto} !important; }
.tablet-tela[data-tema='personalizado'] .barra-de-tarefas { background: ${misturar(fundo, 88)} !important; }
`
}
