import { APPS, appsVisiveis } from '../../apps.config'
import { NOME_SISTEMA_POR_TEMA } from '../../tablet.config'
import { TEMAS } from '../../hooks/useTemaSistema'
import { pastasDoCaminho } from '../Arquivos/sistemaDeArquivos'
import { acharApp, acharCaminho, enderecoDaPasta, nomeParecido, normalizar } from './caminhos'
import { controlarLuz, OPCOES_DA_LUZ } from './comandoLuz'

// Registro dos comandos do Terminal: comando novo = uma entrada nova nesta lista. Ele aparece sozinho no "ajuda",
// no Tab e no "Você quis dizer...?".
// nomes: o primeiro é o principal; os outros são apelidos (do Windows, do Linux, em português). Tudo em minúsculas
// descricao: uma frase simples (vai no "ajuda"); exemplos: o primeiro vai no "ajuda", todos no "ajuda <comando>"
// completar: o que o Tab completa depois do nome: 'pasta' (só pastas), 'arquivo' (pastas e arquivos), 'app' (pastas,
//   arquivos e apps), 'comando' (os nomes desta lista), 'opcoes' (as palavras de "opcoes"); sem = nada
// executar(argumento, terminal): argumento é o que vem depois do nome (sem os espaços das pontas); terminal é o que o
//   comando pode usar: raiz, caminho, tema, semInterface (é o TTY), radio, luzes, escrever, limpar, irPara, abrirArquivo,
//   emUso, fechar, sairDoTerminal (ver Console.js)
export const COMANDOS = [
    {
        nomes: ['ajuda', 'help'],
        descricao: 'Mostra os comandos (ou como usar um deles).',
        exemplos: ['ajuda cd'],
        completar: 'comando',
        executar: (argumento, terminal) => {
            if (argumento) {
                const comando = acharComando(argumento)
                if (!comando) {
                    terminal.escrever(`Não tem nenhum comando chamado "${argumento}".`, 'erro')
                    const parecido = nomeParecido(argumento, COMANDOS.flatMap((outro) => outro.nomes))
                    if (parecido) terminal.escrever(`Você quis dizer: ajuda ${parecido}?`, 'dica')
                    return
                }
                terminal.escrever(comando.nomes.join(', '), 'titulo')
                terminal.escrever(comando.descricao)
                comando.exemplos.forEach((exemplo, indice) => terminal.escrever({ rotulo: indice === 0 ? 'ex.:' : '', texto: exemplo, tipo: 'suave' }))
                return
            }
            terminal.escrever('Comandos (maiúsculas ou minúsculas, tanto faz):', 'titulo')
            // os nomes numa coluna do mesmo tamanho (a descrição começa no mesmo lugar em todas as linhas)
            const largura = Math.max(...COMANDOS.map((comando) => comando.nomes.join(', ').length)) + 1
            COMANDOS.forEach((comando) => terminal.escrever({
                rotulo: comando.nomes.join(', ').padEnd(largura),
                texto: comando.descricao,
                exemplo: comando.exemplos[0],
            }))
            terminal.escrever('')
            if (terminal.semInterface) terminal.escrever('Para voltar para a interface: startx (ou toque no aviso de baixo).', 'dica')
            terminal.escrever('Digitar só o nome de um app também abre ele (ex.: Sudoku).', 'dica')
            terminal.escrever('Tab completa os nomes; ↑ e ↓ trazem os comandos de antes.', 'dica')
        },
    },
    {
        nomes: ['dir', 'ls'],
        descricao: 'Lista o que tem na pasta.',
        exemplos: ['dir', 'ls Jogos', 'dir C:\\Sistema\\Temas'],
        completar: 'pasta',
        executar: (argumento, terminal) => {
            const alvo = acharCaminho(terminal.raiz, terminal.caminho, argumento)
            if (!alvo.item) return naoAchou(terminal, alvo, 'O sistema não pode encontrar o caminho especificado.')
            const itens = alvo.item.tipo === 'pasta' ? alvo.item.filhos : [alvo.item]
            const pastas = itens.filter((item) => item.tipo === 'pasta').length
            terminal.escrever(` Pasta de ${enderecoDaPasta(terminal.raiz, alvo.caminho)}`, 'suave')
            terminal.escrever('')
            itens.forEach((item) => terminal.escrever({
                rotulo: (item.tipo === 'pasta' ? '<DIR>' : '').padEnd(7),
                texto: item.nome,
                tipo: item.tipo === 'pasta' ? 'pasta' : 'saida',
            }))
            terminal.escrever(`${itens.length - pastas} arquivo(s), ${pastas} pasta(s)`, 'suave')
        },
    },
    {
        nomes: ['cd', 'chdir'],
        descricao: 'Entra numa pasta (cd .. volta uma).',
        exemplos: ['cd Jogos', 'cd ..', 'cd \\', 'cd "Área de trabalho"', 'cd C:\\Sistema\\Temas'],
        completar: 'pasta',
        executar: (argumento, terminal) => {
            // sozinho, mostra onde está (como no Windows)
            if (!argumento) return terminal.escrever(enderecoDaPasta(terminal.raiz, terminal.caminho))
            const alvo = acharCaminho(terminal.raiz, terminal.caminho, argumento)
            if (!alvo.item) return naoAchou(terminal, alvo, 'O sistema não pode encontrar o caminho especificado.')
            if (alvo.item.tipo !== 'pasta') return terminal.escrever('O nome do diretório é inválido.', 'erro')
            terminal.irPara(alvo.caminho)
        },
    },
    {
        nomes: ['pwd'],
        descricao: 'Mostra em que pasta você está.',
        exemplos: ['pwd'],
        executar: (argumento, terminal) => terminal.escrever(enderecoDaPasta(terminal.raiz, terminal.caminho)),
    },
    {
        nomes: ['abrir', 'start', 'open'],
        descricao: 'Abre um app ou arquivo (como dois cliques).',
        exemplos: ['abrir Sudoku', 'start Imagens\\previa1.webp', 'abrir C:\\Sistema\\Temas\\PixelOS.tema'],
        completar: 'app',
        executar: (argumento, terminal) => {
            if (!argumento) return terminal.escrever('Diga o que abrir. Ex.: abrir Sudoku', 'dica')
            const alvo = acharCaminho(terminal.raiz, terminal.caminho, argumento)
            if (alvo.item?.tipo === 'pasta') return terminal.escrever(`Isso é uma pasta. Para entrar nela: cd ${argumento}`, 'dica')
            const item = alvo.item ?? acharApp(argumento)
            if (item) return abrirItem(item, terminal)
            const sistema = NOME_SISTEMA_POR_TEMA[terminal.tema] ?? NOME_SISTEMA_POR_TEMA.padrao
            naoAchou(terminal, alvo, `O ${sistema} não pode encontrar '${argumento}'. Verifique se o nome está certo e tente de novo.`)
        },
    },
    {
        nomes: ['type', 'cat'],
        descricao: 'Mostra as informações de um arquivo.',
        exemplos: ['type Jogos\\DOOM.exe', 'cat Imagens\\previa1.webp'],
        completar: 'arquivo',
        executar: (argumento, terminal) => {
            if (!argumento) {
                terminal.escrever('A sintaxe do comando está incorreta.', 'erro')
                return terminal.escrever('Diga qual arquivo. Ex.: type Jogos\\DOOM.exe', 'dica')
            }
            const alvo = acharCaminho(terminal.raiz, terminal.caminho, argumento)
            if (!alvo.item) return naoAchou(terminal, alvo, 'O sistema não pode encontrar o arquivo especificado.')
            if (alvo.item.tipo === 'pasta') {
                terminal.escrever('Acesso negado.', 'erro')
                return terminal.escrever(`Isso é uma pasta. Para ver o que tem nela: dir ${argumento}`, 'dica')
            }
            informacoes(alvo.item, terminal).forEach(([rotulo, texto]) => terminal.escrever({ rotulo: `${rotulo}:`.padEnd(9), texto }))
        },
    },
    {
        nomes: ['radio', 'musica'],
        descricao: 'Controla o rádio da varanda.',
        exemplos: ['radio', 'radio tocar', 'radio pausar', 'radio proxima', 'radio anterior', 'radio volume 50', 'radio desligar'],
        completar: 'opcoes',
        opcoes: ['tocar', 'pausar', 'proxima', 'anterior', 'volume', 'desligar'],
        executar: (argumento, terminal) => controlarRadio(argumento, terminal),
    },
    {
        nomes: ['luz', 'luzes'],
        descricao: 'Acende e apaga as luzes da varanda.',
        exemplos: ['luz', 'luz casa off', 'luz escada on', 'luz velas off', 'luz cor roxo', 'luz escada cor azul', 'luz cena neon', 'luz lista'],
        completar: 'opcoes',
        opcoes: OPCOES_DA_LUZ,
        executar: (argumento, terminal) => controlarLuz(argumento, terminal),
    },
    {
        nomes: ['echo'],
        descricao: 'Escreve o texto de volta na tela.',
        exemplos: ['echo Olá, mundo!'],
        executar: (argumento, terminal) => terminal.escrever(argumento || 'ECHO está ativado.'),
    },
    {
        nomes: ['cls', 'clear', 'limpar'],
        descricao: 'Limpa a tela.',
        exemplos: ['cls'],
        executar: (argumento, terminal) => terminal.limpar(),
    },
    {
        nomes: ['exit', 'sair'],
        descricao: 'Fecha o Terminal.',
        exemplos: ['exit'],
        // no TTY não tem janela para fechar: lembra do caminho de volta
        executar: (argumento, terminal) => (terminal.semInterface
            ? terminal.escrever('Aqui não tem janela para fechar. Para voltar para a interface, digite startx.', 'dica')
            : terminal.fechar()),
    },
    {
        nomes: ['startx'],
        descricao: 'Volta para a interface (o tablet reinicia).',
        exemplos: ['startx'],
        executar: (argumento, terminal) => {
            if (!terminal.semInterface) return terminal.escrever('Você já está na interface.', 'dica')
            terminal.escrever('Encerrando o TerminalOS...', 'suave')
            terminal.escrever('[ OK ] Ligando a interface gráfica. O tablet vai reiniciar.')
            terminal.sairDoTerminal()
        },
    },
]

// o comando por qualquer um dos nomes (sem diferenciar maiúsculas)
export const acharComando = (nome) => COMANDOS.find((comando) => comando.nomes.includes(normalizar(nome)))

// separa o comando do resto ("cd Jogos" → cd e "Jogos"). Como no cmd, colado num ponto ou numa barra também vale
// ("cd..", "cd\"). linha: sem espaços nas pontas. Não começa com um comando → undefined
export const separarComando = (linha) => {
    const [, nome, resto] = linha.match(/^(\S+)\s*(.*)$/)
    const comando = acharComando(nome)
    if (comando) return { comando, argumento: resto.trim() }
    const colado = linha.match(/^([a-z]+)([.\\/].*)$/i)
    const comandoColado = colado && acharComando(colado[1])
    return comandoColado ? { comando: comandoColado, argumento: colado[2].trim() } : undefined
}

// Uma linha digitada (sem espaços nas pontas): um comando; senão o nome de um app ou de um arquivo (abre, como no
// cmd); senão o erro do Windows, com o "Você quis dizer...?" e o lembrete do ajuda
export const rodarLinha = (linha, terminal) => {
    const separado = separarComando(linha)
    if (separado) return separado.comando.executar(separado.argumento, terminal)
    const app = acharApp(linha)
    if (app) return abrirItem(app, terminal)
    const alvo = acharCaminho(terminal.raiz, terminal.caminho, linha)
    if (alvo.item?.tipo === 'pasta') return terminal.escrever(`Isso é uma pasta. Para entrar nela: cd ${linha}`, 'dica')
    if (alvo.item) return abrirItem(alvo.item, terminal)

    const [palavra, ...resto] = linha.split(/\s+/)
    terminal.escrever(`'${palavra}' não é reconhecido como um comando interno\nou externo, um programa operável ou um arquivo em lotes.`, 'erro')
    const pastas = pastasDoCaminho(terminal.raiz, terminal.caminho)
    const parecido = nomeParecido(palavra, [
        ...COMANDOS.flatMap((comando) => comando.nomes),
        ...appsVisiveis().map((app) => app.nome),
        ...pastas[pastas.length - 1].filhos.map((item) => item.nome),
    ])
    // comando parecido: a linha inteira já corrigida ("dri Jogos" → "dir Jogos")
    if (parecido) terminal.escrever(`Você quis dizer: ${acharComando(parecido) ? [parecido, ...resto].join(' ') : parecido}?`, 'dica')
    terminal.escrever('Digite ajuda para ver os comandos.', 'dica')
}

// abre um arquivo (ou o atalho de um app) e conta o que aconteceu. O próprio Terminal não abre de novo
export const abrirItem = (item, terminal) => {
    terminal.escrever(recadoDeAbrir(item, terminal), 'suave')
    if (item.abrir.app !== 'app_terminal') terminal.abrirArquivo(item)
}

const recadoDeAbrir = (item, terminal) => {
    const nomeDoTema = NOME_SISTEMA_POR_TEMA[item.abrir.tema]
    if (item.abrir.app === 'app_terminal') return 'Você já está no Terminal.'
    // TTY: o app abre em tela cheia por cima; fechar (ou minimizar) volta para cá
    if (item.abrir.app && terminal.semInterface) return `Abrindo ${item.nome} em tela cheia. Feche ou minimize para voltar aqui.`
    if (item.tipo === 'tema' && terminal.emUso(item)) return `O ${nomeDoTema} já é o tema atual.`
    // entrar no TTY pergunta antes; sair dele (ou trocar de tema estando nele) reinicia
    if (item.abrir.tema === TEMAS.terminal) return 'Este tema não possui interface: confirme na caixa que abriu.'
    if (item.tipo === 'tema' && terminal.semInterface) return `Voltando para a interface no ${nomeDoTema}. O tablet vai reiniciar.`
    if (item.tipo === 'tema') return `Trocando o tema para o ${nomeDoTema}...`
    if (item.tipo === 'musica') return `Tocando no rádio da varanda: ${item.titulo}${item.artista ? ` - ${item.artista}` : ''}`
    if (item.tipo === 'imagem') return `Pronto: ${item.nome} virou o wallpaper.`
    return `Abrindo ${item.nome}...`
}

// caminho que não existe: o erro do Windows e, se tiver um nome parecido na pasta, a sugestão
const naoAchou = (terminal, alvo, erro) => {
    terminal.escrever(erro, 'erro')
    const parecido = alvo.faltou && nomeParecido(alvo.faltou, alvo.pasta.filhos.map((item) => item.nome))
    if (parecido) terminal.escrever(`Você quis dizer "${parecido}"?`, 'dica')
}

// "Good Night\nFFASounds" → "Good Night - FFASounds" (as da pessoa têm só o nome)
const nomeDaMusica = (musica) => musica.nome.replace('\n', ' - ')

// o comando radio: sem nada mostra como está; tocar, pausar, proxima, anterior, volume [0 a 100], desligar
const controlarRadio = (argumento, terminal) => {
    const { radio } = terminal
    const [acao = '', valor] = normalizar(argumento).split(/\s+/)
    const quantas = radio.musicas.length
    const agora = radio.musicas[radio.indiceAtual]
    const volume = `${Math.round(radio.volume * 100)}%`

    if (!acao) {
        const situacao = !radio.ligado ? 'desligado' : radio.tocando ? 'tocando' : 'pausado'
        terminal.escrever({ rotulo: 'Rádio:  ', texto: situacao })
        terminal.escrever({ rotulo: 'Música: ', texto: `${nomeDaMusica(agora)} (${radio.indiceAtual + 1} de ${quantas})` })
        terminal.escrever({ rotulo: 'Volume: ', texto: volume })
        return terminal.escrever('Para mexer: radio tocar | pausar | proxima | anterior | volume 50 | desligar', 'dica')
    }
    if (acao === 'tocar') {
        if (radio.tocando) return terminal.escrever(`Já está tocando: ${nomeDaMusica(agora)}`, 'suave')
        // desligado: liga já tocando a música da vez; ligado e pausado: continua de onde parou
        if (radio.ligado) radio.tocarOuPausar()
        else radio.tocarFaixa(radio.indiceAtual)
        return terminal.escrever(`Tocando no rádio da varanda: ${nomeDaMusica(agora)}`, 'suave')
    }
    if (acao === 'pausar') {
        if (!radio.tocando) return terminal.escrever('O rádio já está parado.', 'suave')
        radio.tocarOuPausar()
        return terminal.escrever('Rádio pausado. Para continuar: radio tocar', 'suave')
    }
    if (acao === 'proxima' || acao === 'anterior') {
        const indice = (radio.indiceAtual + (acao === 'proxima' ? 1 : -1) + quantas) % quantas
        if (acao === 'proxima') radio.proxima()
        else radio.anterior()
        const nome = nomeDaMusica(radio.musicas[indice])
        return terminal.escrever(radio.tocando ? `Tocando: ${nome}` : `Na vez: ${nome} (para ouvir: radio tocar)`, 'suave')
    }
    if (acao === 'volume') {
        if (valor === undefined) return terminal.escrever(`Volume: ${volume}`)
        const numero = Number(valor.replace('%', ''))
        if (!Number.isFinite(numero) || numero < 0 || numero > 100) return terminal.escrever('O volume vai de 0 a 100. Ex.: radio volume 50', 'erro')
        radio.mudarVolume(numero / 100)
        return terminal.escrever(`Volume: ${Math.round(numero)}%`, 'suave')
    }
    if (acao === 'desligar') {
        if (!radio.ligado) return terminal.escrever('O rádio já está desligado.', 'suave')
        radio.desligar()
        return terminal.escrever('Rádio desligado.', 'suave')
    }
    terminal.escrever(`O rádio não entende "${acao}".`, 'erro')
    const parecido = nomeParecido(acao, ['tocar', 'pausar', 'proxima', 'anterior', 'volume', 'desligar'])
    terminal.escrever(parecido ? `Você quis dizer: radio ${parecido}?` : 'Digite ajuda radio para ver como usar.', 'dica')
}

// o que o type mostra de um arquivo: [rótulo, valor]. Tipo novo de arquivo mostra pelo menos o nome e o tipo
const TIPOS = { atalho: 'atalho de app', musica: 'música', imagem: 'imagem', tema: 'tema do sistema' }
const EM_USO = { musica: 'tocando no rádio', imagem: 'é o wallpaper da tela', tema: 'é o tema atual' }
const informacoes = (item, terminal) => {
    const linhas = [['Nome', item.nome], ['Tipo', TIPOS[item.tipo] ?? item.tipo]]
    if (item.tipo === 'atalho') linhas.push(['Abre', `o app ${APPS[item.abrir.app].nome}`])
    if (item.tipo === 'musica') {
        linhas.push(['Título', item.titulo])
        if (item.artista) linhas.push(['Artista', item.artista])
        if (item.daPessoa) linhas.push(['Origem', 'você pôs (fica só neste navegador)'])
        linhas.push(['Abrir', 'toca no rádio da varanda'])
    }
    if (item.tipo === 'imagem') linhas.push(['Abrir', 'vira o wallpaper'])
    if (item.tipo === 'tema') linhas.push(['Abrir', `troca o tema para o ${NOME_SISTEMA_POR_TEMA[item.abrir.tema]}`])
    if (terminal.emUso(item)) linhas.push(['Agora', EM_USO[item.tipo]])
    return linhas
}
