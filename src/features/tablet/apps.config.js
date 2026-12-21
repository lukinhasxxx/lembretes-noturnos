// Registro dos apps do sistema do tablet. Barra de tarefas, menu iniciar, pesquisa e área de trabalho
// desenham os apps a partir daqui: app novo = uma entrada nova nesta lista.
// telas: todas as telas que pertencem ao app (para saber qual app está na frente)
// telaInicial: tela que abre quando o app é aberto (menu iniciar, pesquisa ou ícone da área de trabalho)
// tamanhoIconeBarra: altura do ícone na barra de tarefas, em px (cada imagem tem uma margem interna diferente)
// fixado: false = fica de fora dos blocos "Fixados" do menu iniciar (continua na lista de apps e na pesquisa)
// naAreaDeTrabalho: false = sem ícone na área de trabalho (os outros aparecem lá sozinhos, na ordem desta lista)
// jogo: true = aparece na pasta Jogos do app Arquivos
// flutuante: true = janela menor, no meio da tela e arrastável, com a tela de antes atrás (ver useAreaDeTrabalho)
import { CENA_APAGADA_DISPONIVEL } from '../cena/LuzesDaCasa/LuzesDaCasa'

export const APPS = {
    app_lembretes: {
        id: 'app_lembretes',
        nome: 'Lembretes',
        icone: '/imagens/windows/lembretesIcone.png',
        telas: ['about.exe', 'lembretes.exe'],
        telaInicial: 'about.exe',
        tamanhoIconeBarra: 25,
    },
    app_config: {
        id: 'app_config',
        nome: 'Config',
        icone: '/imagens/windows/ledIcone.png',
        telas: ['config.exe'],
        telaInicial: 'config.exe',
        tamanhoIconeBarra: 30,
    },
    app_sudoku: {
        id: 'app_sudoku',
        nome: 'Sudoku',
        icone: '/imagens/windows/jogos/iconeSudoku.svg',
        telas: ['sudoku.exe'],
        telaInicial: 'sudoku.exe',
        tamanhoIconeBarra: 26,
        jogo: true,
    },
    app_xadrez: {
        id: 'app_xadrez',
        nome: 'Xadrez',
        icone: '/imagens/windows/jogos/iconeXadrez.svg',
        telas: ['xadrez.exe'],
        telaInicial: 'xadrez.exe',
        tamanhoIconeBarra: 26,
        jogo: true,
    },
    app_doom: {
        id: 'app_doom',
        nome: 'DOOM',
        icone: '/imagens/windows/jogos/iconeDoom.svg',
        telas: ['doom.exe'],
        telaInicial: 'doom.exe',
        tamanhoIconeBarra: 26,
        jogo: true,
    },
    // explorador: as pastas do sistema (Jogos, Músicas, Imagens, Sistema), com coisas de verdade dentro
    app_arquivos: {
        id: 'app_arquivos',
        nome: 'Arquivos',
        icone: '/imagens/windows/arquivosIcone.svg',
        telas: ['arquivos.exe'],
        telaInicial: 'arquivos.exe',
        tamanhoIconeBarra: 24,
        flutuante: true,
    },
    // prompt de comando: anda nas mesmas pastas do Arquivos e abre as coisas por comando (ver Terminal/comandos.js)
    app_terminal: {
        id: 'app_terminal',
        nome: 'Terminal',
        icone: '/imagens/windows/terminalIcone.svg',
        telas: ['terminal.exe'],
        telaInicial: 'terminal.exe',
        tamanhoIconeBarra: 24,
        flutuante: true,
    },
    // abre pelo botão direito (barra de tarefas ou área de trabalho) ou pelo menu iniciar
    app_gerenciador: {
        id: 'app_gerenciador',
        nome: 'Gerenciador de Tarefas',
        icone: '/imagens/windows/gerenciadorIcone.svg',
        telas: ['gerenciador.exe'],
        telaInicial: 'gerenciador.exe',
        tamanhoIconeBarra: 26,
        fixado: false,
        naAreaDeTrabalho: false,
        flutuante: true,
    },
    // as luzes da varanda (casa, velas, LEDs, cenas prontas). Por enquanto só no teste da cena apagada (?apagado)
    ...(CENA_APAGADA_DISPONIVEL ? {
        app_varanda: {
            id: 'app_varanda',
            nome: 'Varanda',
            icone: '/imagens/windows/varandaIcone.svg',
            telas: ['varanda.exe'],
            telaInicial: 'varanda.exe',
            tamanhoIconeBarra: 26,
        },
    } : {}),
}

// id do app dono de uma tela ('desktop' e telas do sistema não têm dono → undefined)
export const appDaTela = (tela) => Object.values(APPS).find(app => app.telas.includes(tela))?.id
