import { APPS } from '../../apps.config'
import { useSistemaTablet } from '../../contexts/SistemaTablet'
import { useTrocaDeTema } from '../BotaoTema/useTrocaDeTema'

// Abrir um arquivo das pastas do sistema (sistemaDeArquivos.js): o que os dois cliques do Arquivos e o "abrir" do
// Terminal fazem. Atalho abre o app, música toca no rádio da varanda, imagem vira o wallpaper, tema troca o tema.
// Pasta fica de fora: cada app anda nela do seu jeito (o Arquivos mostra, o Terminal faz cd).
// aoTocarFaixa: o rádio da varanda (vem do App).
// transicoes: as passagens dos temas e a caixa do TTY (ver useTrocaDeTema); quem usa o hook desenha elas na janela.
// sairDoTerminal: o startx do TTY (volta para a interface, reiniciando)
export const useAbrirArquivo = (aoTocarFaixa) => {
    const { abrirApp, selecionarPreset } = useSistemaTablet()
    const troca = useTrocaDeTema()

    // elemento: de onde sai o raio do NightOS (o ícone clicado, a linha do terminal)
    const abrirArquivo = (item, elemento) => {
        const { abrir: acao } = item
        if (acao.app) abrirApp(acao.app, APPS[acao.app].telaInicial)
        else if (acao.faixa !== undefined) aoTocarFaixa(acao.faixa)
        else if (acao.wallpaper) selecionarPreset(acao.wallpaper)
        else if (acao.tema) troca.aplicarTema(acao.tema, elemento)
    }

    return { abrirArquivo, transicoes: troca.transicoes, sairDoTerminal: troca.sairDoTerminal }
}
