import { useEffect, useRef, useState } from 'react'
import { useEstadoPersistido } from '../../../shared/hooks/useEstadoPersistido'
import { ESTADOS_SISTEMA } from '../tablet.config'
import { TEMAS } from './useTemaSistema'
import { appDaTela } from '../apps.config'

// "instalação" dos temas na primeira vez que a pessoa chega na área de trabalho:
// espera um pouco e instala um tema de cada vez (a notificação vai mostrando qual), ~5 s cada; no fim, avisa que
// os dois estão prontos
const ESPERA_ANTES_DE_INSTALAR_MS = 3000
const DURACAO_INSTALACAO_POR_TEMA_MS = 5000
// cada tema instalado, na ordem: a notificação de "instalando" de cada um (chaves do i18n)
const PASSOS_DA_INSTALACAO = [
    { titulo: 'notificacoes.instalandoTema1', texto: 'notificacoes.instalandoNoturno' },
    { titulo: 'notificacoes.instalandoTema2', texto: 'notificacoes.instalandoPixel' },
]
// quanto tempo o balão (a notificação que sobe sozinha na bandeja) fica na tela
export const DURACAO_BALAO_MS = 7000

export const ID_NOTIFICACAO_TEMAS = 'temas'
export const ID_NOTIFICACAO_WALLPAPER = 'wallpaper'

// dica de wallpaper: depois que os temas já estão instalados, a pessoa fica um tempo na área de trabalho e
// recebe uma sugestão de trocar o wallpaper (só uma vez; fica salvo)
const ESPERA_DICA_WALLPAPER_MS = 30000

// dicas "de vez em quando": depois da dica de wallpaper, de tempos em tempos (sorteado entre 2 e 4 min na área de
// trabalho) aparece uma destas, sorteada entre as que a pessoa ainda não viu (cada uma aparece uma vez só; fica
// salvo). Não aparece com um jogo na frente (espera mais um pouco) nem falando do app que já está aberto na frente.
// destino: o que o botão abre (abrirDestino, na barra de tarefas)
const ESPERA_ENTRE_DICAS_MS = [120000, 240000]
const ESPERA_COM_JOGO_NA_FRENTE_MS = 45000
const JOGOS = ['app_xadrez', 'app_sudoku', 'app_doom']
export const DICAS = [
    { id: 'dica-xadrez', titulo: 'notificacoes.dicaXadrez', texto: 'notificacoes.dicaXadrezTexto', rotuloAcao: 'notificacoes.jogar', destino: { app: 'app_xadrez' } },
    { id: 'dica-radio', titulo: 'notificacoes.dicaRadio', texto: 'notificacoes.dicaRadioTexto', rotuloAcao: 'notificacoes.abrir', destino: { categoria: 'cena' } },
    { id: 'dica-desempenho', titulo: 'notificacoes.dicaDesempenho', texto: 'notificacoes.dicaDesempenhoTexto', rotuloAcao: 'notificacoes.testar', destino: { categoria: 'sobre', aba: 'desempenho' } },
    { id: 'dica-doom', titulo: 'notificacoes.dicaDoom', texto: 'notificacoes.dicaDoomTexto', rotuloAcao: 'notificacoes.jogar', destino: { app: 'app_doom' } },
    { id: 'dica-pesquisa', titulo: 'notificacoes.dicaPesquisa', texto: 'notificacoes.dicaPesquisaTexto' },
]
const sortearEspera = () => ESPERA_ENTRE_DICAS_MS[0] + Math.random() * (ESPERA_ENTRE_DICAS_MS[1] - ESPERA_ENTRE_DICAS_MS[0])

// Notificações do sistema do tablet (central da barra de tarefas + balão) e a instalação dos temas.
// Cada notificação: { id, titulo, texto, progresso?: true, acao?: 'experimentarTema' | 'personalizarWallpaper', rotuloAcao?,
// destino? } (titulo, texto e rotuloAcao são chaves do i18n; quem trata a ação ou o destino é a barra de tarefas).
// telaAtiva: a tela na frente (as dicas não aparecem com um jogo aberto na frente).
// temasDisponiveis: a seção de temas do Config só aparece depois da instalação (fica salvo no navegador;
// quem já estava com um tema ligado antes disso conta como instalado).
export const useNotificacoesSistema = (estadoSistema, tema, telaAtiva) => {
    const [temasInstalados, setTemasInstalados] = useEstadoPersistido('temas-instalados', false)
    const temasDisponiveis = temasInstalados || tema !== TEMAS.padrao
    const [notificacoes, setNotificacoes] = useState([])
    // id da notificação que está aparecendo como balão (null = nenhum)
    const [balao, setBalao] = useState(null)
    // "Experimentar": o Config abre com a seção de temas destacada
    const [destacarTemas, setDestacarTemas] = useState(false)
    const [dicaWallpaperMostrada, setDicaWallpaperMostrada] = useEstadoPersistido('dica-wallpaper-mostrada', false)
    // "Personalizar": o Config abre em Personalização com a galeria de wallpapers aberta
    const [destacarWallpaper, setDestacarWallpaper] = useState(false)
    // ids das dicas que já apareceram (DICAS)
    const [dicasVistas, setDicasVistas] = useEstadoPersistido('dicas-vistas', [])
    // a tela na frente na hora de mostrar a dica (ref: trocar de janela não reinicia a espera)
    const telaAtivaRef = useRef(telaAtiva)
    telaAtivaRef.current = telaAtiva
    // muda quando a dica precisa esperar mais (jogo na frente): agenda de novo
    const [adiamentos, setAdiamentos] = useState(0)

    // adiciona ou atualiza (mesmo id: troca o conteúdo no lugar, ex.: "instalando" → "instalado") e mostra no balão
    const notificar = (notificacao) => {
        setNotificacoes(lista => [notificacao, ...lista.filter(item => item.id !== notificacao.id)])
        setBalao(notificacao.id)
    }

    const removerNotificacao = (id) => {
        setNotificacoes(lista => lista.filter(item => item.id !== id))
        setBalao(atual => (atual === id ? null : atual))
    }

    const limparNotificacoes = () => {
        setNotificacoes([])
        setBalao(null)
    }

    const esconderBalao = () => setBalao(null)

    // sai da área de trabalho (bloqueou, desligou...) no meio da instalação: começa de novo na próxima vez
    useEffect(() => {
        if (temasDisponiveis || estadoSistema !== ESTADOS_SISTEMA.areaDeTrabalho) return

        // um "instalando" por tema, na mesma notificação (troca o texto no lugar)
        const passos = PASSOS_DA_INSTALACAO.map((passo, indice) => setTimeout(() => notificar({
            id: ID_NOTIFICACAO_TEMAS,
            ...passo,
            progresso: true,
        }), ESPERA_ANTES_DE_INSTALAR_MS + indice * DURACAO_INSTALACAO_POR_TEMA_MS))

        const terminar = setTimeout(() => {
            setTemasInstalados(true)
            notificar({
                id: ID_NOTIFICACAO_TEMAS,
                titulo: 'notificacoes.temasInstalados',
                texto: 'notificacoes.temasInstaladosTexto',
                acao: 'experimentarTema',
                rotuloAcao: 'notificacoes.experimentar',
            })
        }, ESPERA_ANTES_DE_INSTALAR_MS + PASSOS_DA_INSTALACAO.length * DURACAO_INSTALACAO_POR_TEMA_MS)

        return () => {
            passos.forEach(clearTimeout)
            clearTimeout(terminar)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [estadoSistema, temasDisponiveis])

    // dica de wallpaper (uma vez só): sair da área de trabalho antes do tempo adia para a próxima vez
    useEffect(() => {
        if (!temasDisponiveis || dicaWallpaperMostrada || estadoSistema !== ESTADOS_SISTEMA.areaDeTrabalho) return

        const timer = setTimeout(() => {
            setDicaWallpaperMostrada(true)
            notificar({
                id: ID_NOTIFICACAO_WALLPAPER,
                titulo: 'notificacoes.dicaWallpaper',
                texto: 'notificacoes.dicaWallpaperTexto',
                acao: 'personalizarWallpaper',
                rotuloAcao: 'notificacoes.personalizar',
            })
        }, ESPERA_DICA_WALLPAPER_MS)

        return () => clearTimeout(timer)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [estadoSistema, temasDisponiveis, dicaWallpaperMostrada])

    // dicas de vez em quando (depois da de wallpaper): sair da área de trabalho antes da hora começa a espera de novo
    useEffect(() => {
        if (!temasDisponiveis || !dicaWallpaperMostrada || estadoSistema !== ESTADOS_SISTEMA.areaDeTrabalho) return
        const faltam = DICAS.filter(dica => !dicasVistas.includes(dica.id))
        if (!faltam.length) return

        const timer = setTimeout(() => {
            const appNaFrente = appDaTela(telaAtivaRef.current)
            if (JOGOS.includes(appNaFrente)) {
                setAdiamentos(vezes => vezes + 1)
                return
            }
            const possiveis = faltam.filter(dica => dica.destino?.app !== appNaFrente)
            const dica = possiveis[Math.floor(Math.random() * possiveis.length)]
            if (!dica) return
            setDicasVistas(vistas => [...vistas, dica.id])
            notificar({ ...dica, acao: dica.destino ? 'destino' : undefined })
        }, adiamentos ? ESPERA_COM_JOGO_NA_FRENTE_MS : sortearEspera())

        return () => clearTimeout(timer)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [estadoSistema, temasDisponiveis, dicaWallpaperMostrada, dicasVistas.length, adiamentos])

    // o balão some sozinho depois de um tempo (o de "instalando" fica até virar "instalado")
    const notificacaoDoBalao = notificacoes.find(item => item.id === balao)
    useEffect(() => {
        if (!notificacaoDoBalao || notificacaoDoBalao.progresso) return
        const timer = setTimeout(() => setBalao(null), DURACAO_BALAO_MS)
        return () => clearTimeout(timer)
    }, [notificacaoDoBalao])

    // sistema ligando (de novo): a central começa vazia, como num computador de verdade
    useEffect(() => {
        if (estadoSistema === ESTADOS_SISTEMA.ligando) limparNotificacoes()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [estadoSistema])

    return {
        notificacoes,
        notificacaoDoBalao,
        removerNotificacao,
        limparNotificacoes,
        esconderBalao,
        temasDisponiveis,
        destacarTemas,
        setDestacarTemas,
        destacarWallpaper,
        setDestacarWallpaper,
    }
}
