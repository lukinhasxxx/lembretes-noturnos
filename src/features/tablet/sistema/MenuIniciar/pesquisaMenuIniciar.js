import { APPS, appsVisiveis } from '../../apps.config'
import { CENA_APAGADA_DISPONIVEL } from '../../../cena/LuzesDaCasa/LuzesDaCasa'

// Pesquisa do menu iniciar: só os títulos das telas (os apps, as categorias do Config e as abas do Sobre), cada
// um com umas palavras a mais para achar pelo assunto ("rádio" acha a Cena, "benchmark" acha o Desempenho).
// destino: o que abrir (abrirDestino, na barra de tarefas): { app } ou, no Config, { categoria, aba?, secao?, destacar? }
// (secao: o título da seção, o Config rola até ela; destacar: 'temas' | 'wallpaper' | 'idioma', os destaques que o
// Config já tem)
const PALAVRAS_DOS_APPS = {
    app_lembretes: 'anotacoes notas tarefas sobre mim reminders notes',
    app_config: 'configuracoes ajustes opcoes preferencias settings',
    app_sudoku: 'jogo numeros game',
    app_xadrez: 'jogo chess stockfish partida game',
    app_doom: 'jogo tiro fps id software game',
    app_navegador: 'internet sites web browser wikipedia chrome edge pesquisar youtube',
    app_loja: 'store instalar baixar jogos apps temas download install',
    app_gerenciador: 'processos finalizar tarefa desempenho cpu memoria task manager',
    app_arquivos: 'pastas explorador musicas imagens jogos temas files explorer folders music pictures',
    app_terminal: 'prompt de comando cmd console linha de comandos shell bash powershell command line'
}

const NO_CONFIG = [
    { id: 'temas', titulo: 'Temas', onde: 'Config › Personalização', palavras: 'tema nightos pixelos noturno pixel aparencia visual theme themes', destino: { categoria: 'personalizacao', destacar: 'temas' } },
    { id: 'wallpaper', titulo: 'Wallpaper', onde: 'Config › Personalização', palavras: 'papel de parede fundo imagem foto galeria background', destino: { categoria: 'personalizacao', destacar: 'wallpaper' } },
    { id: 'personalizacao', titulo: 'Personalização', onde: 'Config', palavras: 'aparencia personalize appearance', destino: { categoria: 'personalizacao' } },
    { id: 'cena', titulo: 'Cena', onde: 'Config', palavras: 'radio musica volume luz led neon cor varanda som scene music light', destino: { categoria: 'cena', secao: 'Luz do rádio' } },
    { id: 'tela', titulo: 'Tela e resolução', onde: 'Config › Sistema', palavras: 'resolucao tamanho escala zoom maior menor screen resolution size', destino: { categoria: 'sistema' } },
    ...(CENA_APAGADA_DISPONIVEL ? [{ id: 'brilho', titulo: 'Brilho da tela', onde: 'Config › Sistema', palavras: 'brilho luminosidade claridade claro escuro escurecer clarear tela brightness screen', destino: { categoria: 'sistema', secao: 'Brilho da tela' } }] : []),
    { id: 'data', titulo: 'Data e hora', onde: 'Config › Sistema', palavras: 'relogio horario calendario dia date time clock calendar', destino: { categoria: 'sistema', secao: 'Data e hora' } },
    { id: 'idioma', titulo: 'Idioma', onde: 'Config › Sistema', palavras: 'language ingles english portugues lingua', destino: { categoria: 'sistema', destacar: 'idioma' } },
    { id: 'formatar', titulo: 'Formatar', onde: 'Config › Sistema', palavras: 'resetar restaurar apagar tudo limpar reset format', destino: { categoria: 'sistema', secao: 'Formatar' } },
    { id: 'sobre', titulo: 'Sobre', onde: 'Config', palavras: 'versao informacoes sistema about system', destino: { categoria: 'sobre' } },
    { id: 'aparelho', titulo: 'Seu aparelho', onde: 'Config › Sobre', palavras: 'hardware cpu processador memoria ram placa de video gpu device', destino: { categoria: 'sobre', aba: 'aparelho' } },
    { id: 'desempenho', titulo: 'Desempenho', onde: 'Config › Sobre', palavras: 'benchmark teste velocidade nota performance test score', destino: { categoria: 'sobre', aba: 'desempenho' } },
    { id: 'tecnologias', titulo: 'Tecnologias', onde: 'Config › Sobre', palavras: 'feito com react bibliotecas stack technologies built', destino: { categoria: 'sobre', aba: 'feito' } },
]

// sem acento e em minúsculas ("Resolução" acha com "resolucao")
const normalizar = (texto) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

// montada a cada pesquisa: os apps da Loja entram depois de instalados
const montarItens = () => [
    ...appsVisiveis().map((app) => ({
        id: app.id,
        titulo: app.nome,
        onde: 'App',
        icone: app.icone,
        palavras: PALAVRAS_DOS_APPS[app.id] ?? '',
        destino: { app: app.id },
    })),
    ...NO_CONFIG.map((item) => ({ ...item, icone: APPS.app_config.icone })),
].map((item) => ({ ...item, tituloNormal: normalizar(item.titulo), palavrasNormais: normalizar(item.palavras).split(' ') }))

// cada palavra pesquisada tem que bater com o começo de uma palavra do título ou das palavras extras. Os que
// batem pelo título vêm antes (e, entre eles, os que começam com o que foi digitado). Com uma letra só, vale só o
// título: "z" achando "Tela e resolução" (por causa de "zoom") mais confunde do que ajuda
const MINIMO_PARA_PALAVRAS_EXTRAS = 2
export const pesquisar = (consulta) => {
    const termos = normalizar(consulta).split(/\s+/).filter(Boolean)
    if (!termos.length) return []
    return montarItens()
        .map((item) => {
            const palavrasDoTitulo = item.tituloNormal.split(/\s+/)
            let pontos = 0
            for (const termo of termos) {
                if (palavrasDoTitulo.some((palavra) => palavra.startsWith(termo))) pontos += 2
                else if (termo.length >= MINIMO_PARA_PALAVRAS_EXTRAS && item.palavrasNormais.some((palavra) => palavra.startsWith(termo))) pontos += 1
                else return null
            }
            if (item.tituloNormal.startsWith(termos[0])) pontos += 1
            return { item, pontos }
        })
        .filter(Boolean)
        .sort((a, b) => b.pontos - a.pontos)
        .map(({ item }) => item)
}
