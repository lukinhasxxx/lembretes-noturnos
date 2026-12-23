// Sites que deixam abrir dentro de outro site (iframe). Conferidos um por um em 22/12/2026 num Chrome de verdade:
// os que mandam "X-Frame-Options" / "frame-ancestors" ficam em branco ou com erro, e esses estão na lista de
// bloqueados lá embaixo. Se algum dos favoritos parar de abrir um dia, é porque o site mudou: só tirar daqui.
export const FAVORITOS = [
    {
        grupo: 'O mundo agora',
        cor: '#3fb8d6',
        legenda: 'acontecendo agora, no mundo todo',
        aoVivo: true,
        sites: [
            { nome: 'Vento', descricao: 'o vento da Terra', url: 'https://earth.nullschool.net/', cor: '#2f7d6b' },
            { nome: 'Chuva', descricao: 'radar do Brasil', url: 'https://embed.windy.com/embed2.html?lat=-15&lon=-50&zoom=4&overlay=rain&metricWind=km%2Fh&metricTemp=%C2%B0C', cor: '#c2453a' },
            { nome: 'Raios', descricao: 'caindo agora', url: 'https://map.blitzortung.org/#4/-15/-50', cor: '#d9b326' },
            { nome: 'Aviões', descricao: 'no ar agora', url: 'https://globe.adsbexchange.com/', cor: '#3e6fd8' },
            { nome: 'Céu', descricao: 'as estrelas de hoje', url: 'https://stellarium-web.org/', cor: '#26305e' },
            { nome: 'Mapa', descricao: 'OpenStreetMap', url: 'https://www.openstreetmap.org/export/embed.html?bbox=-46.75,-23.65,-46.55,-23.5&layer=mapnik', cor: '#7ebc6f' },
        ],
    },
    {
        grupo: 'Saber',
        cor: '#e0a84a',
        legenda: 'para ler sem pressa',
        sites: [
            { nome: 'Wikipédia', descricao: 'um artigo ao acaso', url: 'https://pt.wikipedia.org/wiki/Especial:Aleat%C3%B3ria', cor: '#3a3a3a' },
            { nome: 'Wikcionário', descricao: 'o dicionário livre', url: 'https://pt.wiktionary.org/wiki/noite', cor: '#36668a' },
            { nome: 'Open Library', descricao: 'milhões de livros', url: 'https://openlibrary.org/', cor: '#e1a23a' },
        ],
    },
    {
        grupo: 'Para ouvir',
        cor: '#e57ba8',
        legenda: 'abriu, o rádio da varanda acende',
        sites: [
            { nome: 'Lofi Café', descricao: 'lofi sem parar', url: 'https://lofi.cafe/', cor: '#6b4f8a', radio: true },
            { nome: 'A Soft Murmur', descricao: 'chuva, fogo, ondas', url: 'https://asoftmurmur.com/', cor: '#45505c', radio: true },
            { nome: 'Poolside FM', descricao: 'rádio de verão anos 80', url: 'https://poolside.fm/', cor: '#e57ba8', radio: true },
            { nome: 'Music Lab', descricao: 'brincar com som', url: 'https://musiclab.chromeexperiments.com/', cor: '#e8603c' },
        ],
    },
    {
        grupo: 'Outros',
        cor: '#8a8fa3',
        legenda: 'para rabiscar e conferir',
        sites: [
            { nome: 'Excalidraw', descricao: 'quadro para rabiscar', url: 'https://excalidraw.com/', cor: '#6965db' },
            { nome: 'Tempo', descricao: 'previsão em texto', url: 'https://wttr.in/Sao_Paulo?lang=pt', cor: '#1f2a36' },
            { nome: 'Google 1999', descricao: 'pelo Internet Archive', url: 'https://web.archive.org/web/19990117032727/http://www.google.com/', cor: '#4285f4' },
        ],
    },
    {
        grupo: 'Jogos',
        cor: '#59c36a',
        legenda: 'para passar o tempo',
        sites: [
            { nome: 'Sandspiel', descricao: 'areia, água e fogo', url: 'https://sandspiel.club/', cor: '#d8b46a' },
            { nome: 'Dino', descricao: 'o T-Rex do sem internet', url: 'https://chromedino.com/', cor: '#535353' },
            { nome: 'Flappy Bird', descricao: 'um toque, um pulo', url: 'https://flappybird.io/', cor: '#4ec0ca' },
            { nome: 'Pac-Man', descricao: 'o original', url: 'https://pacman.live/', cor: '#f2c500' },
            { nome: 'Campo minado', descricao: 'sem chutar', url: 'https://minesweeper.online/', cor: '#7b7b7b' },
        ],
    },
]

// todos os favoritos numa lista só, para achar o nome/cor de uma aba pelo endereço
const TODOS = FAVORITOS.flatMap((secao) => secao.sites)

// "sites" que são apps do próprio tablet (xadrez.lan): { interno: 'xadrez' }
const INTERNOS = { 'xadrez.lan': 'xadrez' }

// sites famosos que não deixam abrir dentro de outro (conferido): mostra o aviso em vez da página em branco
const BLOQUEADOS = [
    'google.com', 'github.com', 'facebook.com', 'instagram.com', 'x.com', 'twitter.com', 'reddit.com', 'linkedin.com',
    'tiktok.com', 'netflix.com', 'twitch.tv', 'chess.com', 'lichess.org', 'nasa.gov', 'developer.mozilla.org', 'radio.garden',
    'news.ycombinator.com', 'codepen.io', 'mynoise.net', 'neal.fun', 'flightradar24.com', 'zoom.earth', 'amazon.com',
    'mercadolivre.com.br', 'whatsapp.com', 'stackoverflow.com', 'globo.com', 'uol.com.br', 'chatgpt.com', 'claude.ai',
]

const doDominio = (host, dominio) => host === dominio || host.endsWith(`.${dominio}`)

// o que a pessoa digitou → { url } para abrir, ou { bloqueado: url } se o site não deixa
export const resolverEndereco = (digitado) => {
    const texto = digitado.trim()
    if (!texto) return null
    // sem ponto ou com espaço: pesquisa na Wikipédia
    if (/\s/.test(texto) || !texto.includes('.')) {
        return { url: `https://pt.wikipedia.org/w/index.php?search=${encodeURIComponent(texto)}` }
    }
    const interno = INTERNOS[texto.toLowerCase().replace(/^https?:\/\//, '').replace(/\/$/, '')]
    if (interno) return { interno }
    let url
    try {
        url = new URL(/^https?:\/\//i.test(texto) ? texto : `https://${texto}`)
    } catch {
        return { url: `https://pt.wikipedia.org/w/index.php?search=${encodeURIComponent(texto)}` }
    }
    const host = url.hostname.replace(/^www\./, '')
    // vídeo do YouTube: a página normal bloqueia, o player (embed) abre
    const idDoVideo = host === 'youtu.be' ? url.pathname.slice(1)
        : doDominio(host, 'youtube.com') ? (url.searchParams.get('v') || url.pathname.match(/^\/(?:embed|shorts)\/([\w-]+)/)?.[1])
            : null
    if (idDoVideo) return { url: `https://www.youtube-nocookie.com/embed/${idDoVideo}?autoplay=1` }
    if (doDominio(host, 'youtube.com')) return { bloqueado: url.href }
    if (BLOQUEADOS.some((dominio) => doDominio(host, dominio))) return { bloqueado: url.href }
    return { url: url.href }
}

// "pt.wikipedia.org/wiki/Noite" (sem https:// e sem a barra do fim), para a barra de endereço
export const enderecoCurto = (url) => url.replace(/^https?:\/\//, '').replace(/\/$/, '')

// o que identifica a página de uma aba (para não abrir o mesmo site em duas abas)
export const chaveDoDestino = (destino) => destino.url || destino.bloqueado || (destino.interno && `${destino.interno}.lan`) || 'inicio'

// nome, letra e cor da aba: o do favorito, se for um; senão o domínio
export const rotuloDoDestino = (destino) => {
    if (destino.inicio) return { nome: 'Início', cor: null }
    const chave = chaveDoDestino(destino)
    const favorito = TODOS.find((site) => site.url === chave || (site.interno && site.interno === destino.interno))
    if (favorito) return { nome: favorito.nome, cor: favorito.cor }
    try {
        return { nome: new URL(chave).hostname.replace(/^www\./, ''), cor: '#6b6890' }
    } catch {
        return { nome: chave, cor: '#6b6890' }
    }
}

// site de música aberto (o rádio da varanda "sintoniza" nele): o favorito com radio: true daquele endereço
export const estacaoDoDestino = (destino) => (destino.url && TODOS.find((site) => site.radio && site.url === destino.url)) || null

// favorito do endereço (para o histórico da página inicial guardar só os favoritos)
export const favoritoDoDestino = (destino) => (destino.url && TODOS.find((site) => site.url === destino.url)) || null
