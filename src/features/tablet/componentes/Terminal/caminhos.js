import { appsVisiveis } from '../../apps.config'
import { atalhoDoApp, enderecoDoCaminho, pastasDoCaminho } from '../Arquivos/sistemaDeArquivos'

// Nomes e caminhos do Terminal: achar a pasta, o arquivo ou o app que a pessoa digitou. Tudo sai da mesma árvore
// do app Arquivos (montarRaiz) e do registro de apps (apps.config.js): o que entrar lá aparece aqui sozinho.

// sem acento e em minúsculas: "cd musicas" acha "Músicas" (o mesmo jeito da pesquisa do menu iniciar)
export const normalizar = (texto) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

// as aspas só juntam nomes com espaço: "Área de trabalho" e Área de trabalho dão no mesmo
export const tirarAspas = (texto) => texto.replace(/"/g, '').trim()

const semExtensao = (nome) => nome.replace(/\.[^.]+$/, '')

// "C:\Jogos" (no C: mesmo, "C:\", como no prompt do Windows)
export const enderecoDaPasta = (raiz, caminho) => (caminho.length ? enderecoDoCaminho(raiz, caminho) : 'C:\\')

// um item da pasta pelo nome; sem a extensão também vale ("sudoku" acha "Sudoku.exe")
export const acharNaPasta = (pasta, nome) => {
    const procurado = normalizar(nome)
    return pasta.filhos.find((item) => normalizar(item.nome) === procurado)
        ?? pasta.filhos.find((item) => normalizar(semExtensao(item.nome)) === procurado)
}

// O que um caminho digitado aponta, a partir da pasta atual (caminhoAtual: ids, como no Arquivos). Vale do jeito do
// Windows e do Linux: "..", ".", "\" ou "/" no começo (volta para o C:), "C:\...", "~" (o C:) e as duas barras.
// Achou: { item, caminho }: item é a pasta ou o arquivo; caminho são os ids até a pasta (a do arquivo, se for arquivo).
// Não achou: { item: null, pasta, faltou }: a pasta onde parou e o pedaço que não existe nela
export const acharCaminho = (raiz, caminhoAtual, texto) => {
    let resto = tirarAspas(texto)
    let caminho = caminhoAtual
    if (/^c:/i.test(resto)) {
        caminho = []
        resto = resto.slice(2)
    } else if (/^([\\/]|~([\\/]|$))/.test(resto)) {
        caminho = []
        resto = resto.replace(/^~/, '')
    }

    const pedacos = resto.split(/[\\/]+/).filter(Boolean)
    for (const [indice, pedaco] of pedacos.entries()) {
        if (pedaco === '.') continue
        if (pedaco === '..') {
            caminho = caminho.slice(0, -1)
            continue
        }
        const pastas = pastasDoCaminho(raiz, caminho)
        const pasta = pastas[pastas.length - 1]
        const item = acharNaPasta(pasta, pedaco)
        if (item?.tipo === 'pasta') caminho = [...caminho, item.id]
        // arquivo só no fim ("Jogos\Sudoku.exe\algo" não existe)
        else if (item && indice === pedacos.length - 1) return { item, caminho }
        else return { item: null, pasta, faltou: pedaco }
    }
    const pastas = pastasDoCaminho(raiz, caminho)
    return { item: pastas[pastas.length - 1], caminho }
}

// O atalho de um app pelo nome, com ou sem ".exe" ("sudoku", "DOOM.exe") ou só a primeira palavra ("gerenciador").
// Os apps são os do registro: app novo já abre pelo nome
export const acharApp = (texto) => {
    const procurado = normalizar(tirarAspas(texto).replace(/\.exe$/i, ''))
    if (!procurado) return undefined
    const apps = appsVisiveis()
    const app = apps.find((app) => normalizar(app.nome) === procurado)
        ?? apps.find((app) => normalizar(app.nome).split(' ')[0] === procurado)
    return app && atalhoDoApp(app)
}

// quantas letras trocar, pôr, tirar ou inverter de lugar para ir de uma palavra à outra ("dri" → "dir" é 1)
const distancia = (a, b) => {
    let anteAnterior = []
    let anterior = Array.from({ length: b.length + 1 }, (_, j) => j)
    for (let i = 1; i <= a.length; i++) {
        const atual = [i]
        for (let j = 1; j <= b.length; j++) {
            atual[j] = Math.min(anterior[j] + 1, atual[j - 1] + 1, anterior[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
            if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) atual[j] = Math.min(atual[j], anteAnterior[j - 2] + 1)
        }
        anteAnterior = anterior
        anterior = atual
    }
    return anterior[b.length]
}

// o "Você quis dizer...?": o nome mais parecido com o digitado, ou undefined se nenhum chega perto. Palavra curta
// aceita 1 letra errada; a partir de 5 letras, 2. Começo de um nome também vale ("gerenc" → "Gerenciador")
const MINIMO_PARA_COMECO = 3
export const nomeParecido = (digitado, nomes) => {
    const procurado = normalizar(digitado)
    if (procurado.length < 2) return undefined
    const limite = procurado.length >= 5 ? 2 : 1
    let melhor
    let menor = Infinity
    for (const nome of nomes) {
        const normal = normalizar(nome)
        if (normal === procurado) continue
        const pontos = procurado.length >= MINIMO_PARA_COMECO && normal.startsWith(procurado) ? 1 : distancia(procurado, normal)
        if (pontos <= limite && pontos < menor) {
            melhor = nome
            menor = pontos
        }
    }
    return melhor
}
