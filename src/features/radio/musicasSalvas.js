// Guarda as músicas que a pessoa põe na pasta Músicas do tablet (arrastando do computador) no IndexedDB do
// navegador, como o wallpaper enviado (tablet/utils/wallpaperSalvo.js). Tudo fica só no navegador da pessoa: nada
// sobe para lugar nenhum, então funciona igual no GitHub Pages. Banco próprio (não mexe no dos wallpapers).
// Se o IndexedDB não estiver disponível, as funções falham em silêncio: a música toca, só não volta depois do F5.

export const BANCO_DAS_MUSICAS = 'lembretes-noturnos-musicas'
const NOME_TABELA = 'musicas'

const abrirBanco = () => new Promise((resolver, rejeitar) => {
    const pedido = indexedDB.open(BANCO_DAS_MUSICAS, 1)
    pedido.onupgradeneeded = () => pedido.result.createObjectStore(NOME_TABELA, { keyPath: 'id' })
    pedido.onsuccess = () => resolver(pedido.result)
    pedido.onerror = () => rejeitar(pedido.error)
})

const naTabela = async (modo, operacao) => {
    const banco = await abrirBanco()
    return new Promise((resolver, rejeitar) => {
        const pedido = operacao(banco.transaction(NOME_TABELA, modo).objectStore(NOME_TABELA))
        pedido.onsuccess = () => resolver(pedido.result)
        pedido.onerror = () => rejeitar(pedido.error)
    })
}

// musica: { id, nomeDoArquivo, arquivo (o File), adicionadaEm }
export const salvarMusica = (musica) => naTabela('readwrite', (tabela) => tabela.put(musica)).catch(() => {})

// todas, na ordem em que entraram
export const lerMusicas = () => naTabela('readonly', (tabela) => tabela.getAll())
    .then((musicas) => musicas.sort((a, b) => a.adicionadaEm - b.adicionadaEm))
    .catch(() => [])

export const apagarMusica = (id) => naTabela('readwrite', (tabela) => tabela.delete(id)).catch(() => {})
