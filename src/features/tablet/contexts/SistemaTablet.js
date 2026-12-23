import { createContext, useContext, useState } from 'react'
import { useEstadoSistema } from '../hooks/useEstadoSistema'
import { useAreaDeTrabalho } from '../hooks/useAreaDeTrabalho'
import { useWallpaperSistema } from '../hooks/useWallpaperSistema'
import { TEMAS, useTemaSistema } from '../hooks/useTemaSistema'
import { useNotificacoesSistema } from '../hooks/useNotificacoesSistema'
import { useRelogioSistema } from '../hooks/useRelogioSistema'
import { useResolucaoTablet } from '../hooks/useResolucaoTablet'
import { useIdiomaSistema } from '../hooks/useIdiomaSistema'
import { DURACAO_FECHAR_PIXEL_MS, DURACAO_JANELA_PIXEL_MS } from '../sistema/PixelarJanela/PixelarJanela'

// Tudo que o sistema do tablet "é" num lugar só: estado (ligado, boot, bloqueado...), área de trabalho
// (tela na frente, apps abertos), wallpaper, tema, notificações, relógio, resolução (tamanho do modal) e idioma do sistema. O modal e o tablet da mesa (espelho) leem daqui,
// então os dois mostram sempre a mesma coisa.
const SistemaTabletContext = createContext(null)

// animação das janelas por tema (o CSS de cada uma fica no ModalTablet.css):
// original — encolhe até o ícone (minimizar/restaurar); noturno — abre e fecha em círculo, inclusive ao abrir um app
// PixelOS — pixela e despixela no lugar, e vira pó ao fechar
const ANIMACAO_JANELA_POR_TEMA = {
    [TEMAS.padrao]: {},
    [TEMAS.noturno]: { duracaoAnimacaoMs: 340, animarAoAbrir: true },
    // PixelOS: a janela pixela/despixela (PixelarJanela), também ao abrir, e pulveriza ao fechar
    [TEMAS.pixel]: { duracaoAnimacaoMs: DURACAO_JANELA_PIXEL_MS, animarAoAbrir: true, animarAoFechar: true, duracaoFecharMs: DURACAO_FECHAR_PIXEL_MS },
    // TTY: os apps abrem em tela cheia por cima do terminal, sem animação
    [TEMAS.terminal]: {},
    // Personalizado: como o original
    [TEMAS.personalizado]: {},
}

export const SistemaTabletProvider = ({ children }) => {
    const tema = useTemaSistema()
    const estado = useEstadoSistema(tema.tema, tema.passagemPixel, tema.consumirPassagem)
    // o jeito de abrir/minimizar as janelas muda com o tema (no noturno: em círculo, como uma lua)
    const areaDeTrabalho = useAreaDeTrabalho(estado.estadoSistema, ANIMACAO_JANELA_POR_TEMA[tema.tema])
    // no TTY (sem interface) o wallpaper escolhido fica guardado no tema de antes, para quando voltar
    const wallpaper = useWallpaperSistema(tema.tema === TEMAS.terminal ? tema.temaAntesDoTerminal : tema.tema)
    const notificacoes = useNotificacoesSistema(estado.estadoSistema, tema.tema, areaDeTrabalho.telaAtiva)
    const relogio = useRelogioSistema()
    const resolucao = useResolucaoTablet()
    const idiomaSistema = useIdiomaSistema()
    // elemento da tela do modal (.tablet-tela): o espelho da mesa copia o HTML dele.
    // Fica em state (e não em ref) para o espelho começar assim que o modal aparece pela primeira vez.
    const [telaDoModal, registrarTelaDoModal] = useState(null)
    // onde o Config abre na próxima vez (pesquisa do menu iniciar e notificações): { categoria, aba?, secao? } ou null.
    // O Config lê e limpa
    const [destinoConfig, setDestinoConfig] = useState(null)
    // a pasta em que o Arquivos abre na próxima vez (ex.: ['jogos'], pela pasta Jogos da área de trabalho). Ele lê e limpa
    const [destinoArquivos, setDestinoArquivos] = useState(null)

    return (
        <SistemaTabletContext.Provider
            value={{ ...estado, ...areaDeTrabalho, ...wallpaper, ...tema, ...notificacoes, ...relogio, ...resolucao, ...idiomaSistema, telaDoModal, registrarTelaDoModal, destinoConfig, setDestinoConfig, destinoArquivos, setDestinoArquivos }}
        >
            {children}
        </SistemaTabletContext.Provider>
    )
}

export const useSistemaTablet = () => useContext(SistemaTabletContext)
