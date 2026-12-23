import { IMPORTAR } from './catalogoDaLoja'
import { marcarDesinstalado, marcarInstalado } from './instalados'

// Instalar e desinstalar de verdade. Instalar baixa todos os arquivos do item contando os bytes que chegam (a
// barra da Loja é esse número), guarda uma cópia no Cache Storage do navegador ('loja-do-tablet') e carrega o
// código do app. Desinstalar apaga a cópia guardada e tira o app do sistema.
const CACHE = 'loja-do-tablet'
// a barra fica pelo menos isso na tela (em internet rápida o Sudoku chega num piscar)
// cada instalação leva um tempo mínimo sorteado (nem tudo igual, nem instantâneo)
const duracaoMinima = () => 1200 + Math.random() * 1000

const espera = (ms) => new Promise((pronto) => setTimeout(pronto, ms))
const publico = (caminho) => process.env.PUBLIC_URL + caminho

// os arquivos do código do app: o asset-manifest.json (o CRA gera, no dev e no build) diz o nome de verdade
// (no build ele tem um hash: loja-xadrez.3f2a1c.chunk.js)
const arquivosDoCodigo = async (chunk) => {
    try {
        const resposta = await fetch(publico('/asset-manifest.json'), { cache: 'no-store' })
        const { files } = await resposta.json()
        return Object.values(files).filter((arquivo) => !arquivo.endsWith('.map') && arquivo.split('/').pop().startsWith(`${chunk}.`))
    } catch {
        return []
    }
}

const enderecosDoItem = async (item) => [
    ...await arquivosDoCodigo(item.chunk),
    ...item.arquivos.map(publico),
]

// aoProgresso({ chegou, total }) a cada pedaço que chega. Devolve os bytes baixados
export const instalarItem = async (item, aoProgresso) => {
    const comeco = performance.now()
    const enderecos = await enderecosDoItem(item)
    const respostas = await Promise.all(enderecos.map(async (endereco) => {
        const resposta = await fetch(endereco, { cache: 'no-cache' })
        if (!resposta.ok) throw new Error(`${endereco.split('/').pop()}: o servidor respondeu ${resposta.status}`)
        return resposta
    }))

    // o total vem do tamanho que o servidor diz. Se algum vier comprimido (aí o tamanho não bate com o que sai
    // do leitor) ou sem tamanho, vale o tamanho do catálogo
    const tamanhos = respostas.map((resposta) => resposta.headers.get('content-encoding') ? 0 : Number(resposta.headers.get('content-length')) || 0)
    const totalConfiavel = tamanhos.every(Boolean)
    let total = totalConfiavel ? tamanhos.reduce((soma, tamanho) => soma + tamanho, 0) : item.tamanho
    let chegou = 0
    aoProgresso({ chegou, total })

    const cache = await caches.open(CACHE).catch(() => null)
    await Promise.all(respostas.map(async (resposta, indice) => {
        const leitor = resposta.body.getReader()
        const pedacos = []
        for (;;) {
            const { done, value } = await leitor.read()
            if (done) break
            pedacos.push(value)
            chegou += value.length
            total = Math.max(total, chegou)
            aoProgresso({ chegou, total })
        }
        const tipo = resposta.headers.get('content-type') ?? ''
        await cache?.put(enderecos[indice], new Response(new Blob(pedacos, { type: tipo }), { headers: { 'content-type': tipo } }))
    }))

    // o código do app de verdade (o arquivo já chegou; aqui ele roda)
    await IMPORTAR[item.id]?.()
    await espera(Math.max(0, duracaoMinima() - (performance.now() - comeco)))
    aoProgresso({ chegou, total: chegou })
    marcarInstalado(item.id, chegou)
    return chegou
}

export const desinstalarItem = async (item) => {
    const comeco = performance.now()
    const cache = await caches.open(CACHE).catch(() => null)
    if (cache) {
        const enderecos = await enderecosDoItem(item)
        await Promise.all(enderecos.map((endereco) => cache.delete(endereco)))
    }
    // apagar é instantâneo: segura um pouco o "Desinstalando…"
    await espera(Math.max(0, 900 - (performance.now() - comeco)))
    marcarDesinstalado(item.id)
}

// "6,8 MB" / "512 KB"
export const tamanhoLegivel = (bytes) => {
    if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB`
    return `${Math.max(1, Math.round(bytes / 1000))} KB`
}
