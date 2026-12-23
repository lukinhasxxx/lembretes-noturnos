// O que a Loja tem. Cada item é instalado de verdade: o tablet baixa os arquivos dele (o código do app, que o
// webpack separa num arquivo próprio — o nome em webpackChunkName —, e os arquivos grandes em /public) e guarda
// no navegador. Antes de instalar, o código nem chega: o app não existe no sistema.
// importar: o mesmo import() que o ModalTablet usa para abrir o app (mesmo webpackChunkName = mesmo arquivo)
// tamanho: o tamanho mostrado antes de instalar (depois vale o que chegou de verdade)
export const IMPORTAR = {
    app_sudoku: () => import(/* webpackChunkName: "loja-sudoku" */ '../JogoSudoku/JogoSudoku'),
    app_xadrez: () => import(/* webpackChunkName: "loja-xadrez" */ '../JogoXadrez/JogoXadrez'),
    app_doom: () => import(/* webpackChunkName: "loja-doom" */ '../JogoDoom/JogoDoom'),
    tema_personalizado: () => import(/* webpackChunkName: "loja-personalizado" */ '../PacotesDeTema/PacotesDeTema'),
}

export const ITENS_DA_LOJA = [
    {
        id: 'app_xadrez',
        tipo: 'Jogo',
        nome: 'Xadrez',
        icone: '/imagens/windows/jogos/iconeXadrez.svg',
        autor: 'Stockfish 19 (GPL-3)',
        descricao: 'Xadrez contra o Stockfish de verdade, com níveis e análise da partida no fim.',
        chunk: 'loja-xadrez',
        arquivos: ['/stockfish/stockfish-19-lite-single.js', '/stockfish/stockfish-19-lite-single.wasm'],
        tamanho: 2_100_000,
    },
    {
        id: 'app_doom',
        tipo: 'Jogo',
        nome: 'DOOM',
        icone: '/imagens/windows/jogos/iconeDoom.svg',
        autor: 'id Software · Dwasm (GPL-2)',
        descricao: 'O DOOM original (episódio shareware), rodando em WebAssembly dentro do tablet.',
        chunk: 'loja-doom',
        arquivos: ['/doom/index.html', '/doom/index.js', '/doom/index.wasm', '/doom/index.data'],
        tamanho: 6_850_000,
    },
    {
        id: 'app_sudoku',
        tipo: 'Jogo',
        nome: 'Sudoku',
        icone: '/imagens/windows/jogos/iconeSudoku.svg',
        autor: 'Lembretes Noturnos',
        descricao: 'Sudoku com quatro níveis, modo desafio e partida salva.',
        chunk: 'loja-sudoku',
        arquivos: [],
        tamanho: 60_000,
    },
    {
        id: 'tema_personalizado',
        tipo: 'Tema',
        nome: 'Tema Personalizado',
        icone: '/imagens/windows/pacotesTemaIcone.svg',
        autor: 'Lembretes Noturnos',
        descricao: 'Um 5º tema que você pinta com pacotes de cores reais (Dracula, Nord…).',
        chunk: 'loja-personalizado',
        arquivos: [],
        tamanho: 30_000,
    },
]

export const itemDaLoja = (id) => ITENS_DA_LOJA.find((item) => item.id === id)
