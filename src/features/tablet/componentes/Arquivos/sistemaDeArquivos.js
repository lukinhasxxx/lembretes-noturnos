import { appsVisiveis } from '../../apps.config'
import { temAtalhoNaAreaDeTrabalho } from '../Loja/instalados'
import { WALLPAPERS_PRONTOS } from '../../wallpapers.config'
import { NOME_SISTEMA_POR_TEMA } from '../../tablet.config'
import { TEMAS } from '../../hooks/useTemaSistema'
import { PLAYLIST } from '../../../radio/playlist'

// As pastas do sistema do tablet. Tudo aqui dentro é coisa de verdade do projeto, e abrir faz algo de verdade:
// atalho abre o app, música toca no rádio da varanda, imagem vira o wallpaper, tema troca o tema.
// É uma árvore só de dados (sem funções): o app Arquivos desenha ela e o Terminal anda nela.
// Pasta: { id, nome, tipo: 'pasta', filhos }. Arquivo: { id, nome, tipo, abrir } — abrir diz o que acontece:
// { app } · { faixa: índice na lista do rádio } · { wallpaper: caminho em /public } · { tema }

// (o Terminal também usa: digitar o nome de um app abre o atalho dele)
export const atalhoDoApp = (app) => ({
    id: `atalho-${app.id}`,
    nome: `${app.nome}.exe`,
    tipo: 'atalho',
    icone: app.icone,
    abrir: { app: app.id },
})

// a lista do rádio (as do projeto + as que a pessoa pôs) → arquivos. "Good Night\nFFASounds" → "Good Night -
// FFASounds.mp3"; as da pessoa ficam com o nome do arquivo dela (daPessoa: dá para tirar da pasta)
const arquivosDeMusica = (musicas) => musicas.map((musica, indice) => {
    const [titulo, artista] = musica.nome.split('\n')
    return {
        id: musica.daPessoa ? `musica-${musica.id}` : `musica-${indice}`,
        nome: musica.daPessoa ? musica.nomeDoArquivo : `${titulo} - ${artista}.mp3`,
        tipo: 'musica',
        titulo,
        artista,
        daPessoa: Boolean(musica.daPessoa),
        idDaMusica: musica.id,
        abrir: { faixa: indice },
    }
})

// o nome é o do arquivo de verdade (previa1.webp...)
const IMAGENS = WALLPAPERS_PRONTOS.map((wallpaper) => ({
    id: `imagem-${wallpaper.id}`,
    nome: wallpaper.src.split('/').pop(),
    tipo: 'imagem',
    miniatura: wallpaper.miniatura ?? wallpaper.src,
    abrir: { wallpaper: wallpaper.src },
}))

// todos os temas do sistema (tema novo em TEMAS já ganha o arquivo .tema dele)
const ARQUIVOS_DE_TEMA = Object.values(TEMAS).map((tema) => ({
    id: `tema-${tema}`,
    nome: `${NOME_SISTEMA_POR_TEMA[tema]}.tema`,
    tipo: 'tema',
    abrir: { tema },
}))

// musicas: a lista do rádio (sem passar, só as do projeto)
// (os jogos vêm da Loja: a pasta fica vazia até instalar algum)
const pastaJogos = () => ({ id: 'jogos', nome: 'Jogos', tipo: 'pasta', filhos: appsVisiveis().filter((app) => app.jogo).map(atalhoDoApp) })

export const montarRaiz = (musicas = PLAYLIST) => ({
    id: 'raiz',
    nome: 'C:',
    tipo: 'pasta',
    filhos: [
        {
            id: 'area-de-trabalho',
            nome: 'Área de trabalho',
            tipo: 'pasta',
            // como a área de trabalho de verdade: os jogos ficam dentro da pasta Jogos
            filhos: [
                ...appsVisiveis().filter((app) => app.naAreaDeTrabalho !== false && !app.jogo).map(atalhoDoApp),
                pastaJogos(),
                ...appsVisiveis().filter((app) => app.jogo && temAtalhoNaAreaDeTrabalho(app.id)).map(atalhoDoApp),
            ],
        },
        pastaJogos(),
        { id: 'musicas', nome: 'Músicas', tipo: 'pasta', filhos: arquivosDeMusica(musicas) },
        { id: 'imagens', nome: 'Imagens', tipo: 'pasta', filhos: IMAGENS },
        {
            id: 'sistema',
            nome: 'Sistema',
            tipo: 'pasta',
            filhos: [{ id: 'temas', nome: 'Temas', tipo: 'pasta', filhos: ARQUIVOS_DE_TEMA }],
        },
    ],
})

// caminho = lista de ids de pastas a partir da raiz (sem ela): [] é o C:, ['sistema', 'temas'] é C:\Sistema\Temas.
// Devolve as pastas do caminho, da raiz até a última (caminho que não existe para onde der)
export const pastasDoCaminho = (raiz, caminho) => {
    const pastas = [raiz]
    for (const id of caminho) {
        const proxima = pastas[pastas.length - 1].filhos.find((filho) => filho.id === id && filho.tipo === 'pasta')
        if (!proxima) break
        pastas.push(proxima)
    }
    return pastas
}

// "C:\Sistema\Temas"
export const enderecoDoCaminho = (raiz, caminho) => pastasDoCaminho(raiz, caminho).map((pasta) => pasta.nome).join('\\')
