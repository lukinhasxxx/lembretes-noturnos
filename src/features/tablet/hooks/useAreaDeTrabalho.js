import { useEffect, useRef, useState } from 'react'
import { APPS, appDaTela } from '../apps.config'
import { ESTADOS_SISTEMA } from '../tablet.config'

// tela que cada app abre ao ser clicado na barra de tarefas (atualizada conforme a pessoa navega dentro do app).
// Começa na telaInicial de cada app do registro.
const ULTIMA_TELA_INICIAL = Object.fromEntries(Object.values(APPS).map(app => [app.id, app.telaInicial]))

// janela flutuante (app com flutuante: true, ex.: o Gerenciador de Tarefas): menor, no meio da tela, com a tela de
// antes continuando desenhada atrás dela
const ehFlutuante = (tela) => Boolean(APPS[appDaTela(tela)]?.flutuante)

// quantas telas o histórico guarda (só serve para o "minimizar" achar a tela de antes)
const LIMITE_HISTORICO_TELAS = 20

// minimizar: a janela desce até o ícone dela na barra nesse tempo, e só então sai da frente.
// Restaurar pela barra: o caminho contrário, no mesmo tempo (as animações do CSS acompanham)
export const DURACAO_ANIMACAO_JANELA_MS = 150

// Estado da área de trabalho do sistema do tablet: qual tela está na frente, quais apps estão abertos,
// em que tela cada app parou e o "minimizar" da barra de tarefas.
// Fica no contexto do tablet (e não dentro do modal) para o espelho do tablet da mesa ler a mesma coisa.
// estadoSistema: vem do useEstadoSistema; ao ligar/reiniciar, tudo volta ao começo
// opcoes (vêm do tema): duracaoAnimacaoMs — tempo de minimizar/restaurar; animarAoAbrir — abrir um app
// também anima, saindo do ícone dele na barra (o noturno faz isso, em círculo); animarAoFechar — fechar um app
// anima a janela antes de ela sumir ('fechando'; o PixelOS pulveriza ela), em duracaoFecharMs
export const useAreaDeTrabalho = (estadoSistema, { duracaoAnimacaoMs = DURACAO_ANIMACAO_JANELA_MS, animarAoAbrir = false, animarAoFechar = false, duracaoFecharMs = duracaoAnimacaoMs } = {}) => {
    const [telaAtiva, setTelaAtiva] = useState('desktop')
    const [appsAbertos, setAppsAbertos] = useState([])
    const [ultimaTela, setUltimaTela] = useState(ULTIMA_TELA_INICIAL)
    // telas por onde a pessoa passou, da mais antiga para a mais recente (não precisa de re-render)
    const historicoTelasRef = useRef(['desktop'])
    // apps minimizados pela barra: ficam de fora quando outro app é minimizado, então minimizar um por um
    // acaba na área de trabalho (sem ficar pulando entre dois apps)
    const appsMinimizadosRef = useRef(new Set())
    // janela animando agora: { idDoApp, tipo: 'minimizando' | 'restaurando' | 'fechando', tela } (null = nenhuma).
    // tela: a que continua desenhada junto até a animação acabar (sem ela, o fundo "pisca" no meio):
    // - minimizando: a própria janela que está descendo (por cima da tela de baixo, que já aparece)
    // - restaurando: a tela que estava na frente antes (por baixo da janela que está subindo)
    const [animacaoJanela, setAnimacaoJanela] = useState(null)
    // a última tela "cheia" que esteve na frente: é ela que aparece atrás de uma janela flutuante
    const [telaDeBaixo, setTelaDeBaixo] = useState('desktop')

    useEffect(() => {
        // app que voltou para a frente (por qualquer caminho) deixa de estar minimizado
        const dono = appDaTela(telaAtiva)
        if (dono) appsMinimizadosRef.current.delete(dono)
        if (!ehFlutuante(telaAtiva)) setTelaDeBaixo(telaAtiva)

        const historico = historicoTelasRef.current
        if (historico[historico.length - 1] === telaAtiva) return

        historico.push(telaAtiva)
        if (historico.length > LIMITE_HISTORICO_TELAS) historico.shift()
    }, [telaAtiva])

    // sistema ligando (primeira vez, depois de desligar ou ao reiniciar): começa sem nenhum app aberto.
    // A tela de boot cobre tudo nessa hora, então a troca não aparece.
    useEffect(() => {
        if (estadoSistema !== ESTADOS_SISTEMA.ligando) return

        setTelaAtiva('desktop')
        setTelaDeBaixo('desktop')
        setAppsAbertos([])
        setUltimaTela(ULTIMA_TELA_INICIAL)
        historicoTelasRef.current = ['desktop']
        appsMinimizadosRef.current.clear()
    }, [estadoSistema])

    const abrirApp = (idDoApp, telaParaAbrir) => {
        setTimeout(() => {
            if (animarAoAbrir && !animacaoJanela && telaAtiva !== telaParaAbrir) {
                setAnimacaoJanela({ idDoApp, tipo: 'restaurando', tela: telaAtiva })
                setTimeout(() => setAnimacaoJanela(null), duracaoAnimacaoMs)
            }
            setTelaAtiva(telaParaAbrir)
            setUltimaTela({ ...ultimaTela, [idDoApp]: telaParaAbrir })
            if (!appsAbertos.includes(idDoApp)) {
                setAppsAbertos([...appsAbertos, idDoApp])
            }
        }, 150)
    }

    const fecharApp = (idDoAppParaFechar) => {
        // com a animação de fechar, a janela fica na tela até ela acabar (no lugar da espera de sempre)
        const animarFechando = animarAoFechar && !animacaoJanela
        if (animarFechando) setAnimacaoJanela({ idDoApp: idDoAppParaFechar, tipo: 'fechando', tela: telaAtiva })
        // fechando a janela flutuante da frente: fica o que estava atrás dela
        const voltarPara = ehFlutuante(telaAtiva) && appDaTela(telaAtiva) === idDoAppParaFechar ? telaDeFundo : null
        setTimeout(() => {
            if (animarFechando) setAnimacaoJanela(null)
            const novosAppsAbertos = appsAbertos.filter(app => app !== idDoAppParaFechar)
            appsMinimizadosRef.current.delete(idDoAppParaFechar)
            setAppsAbertos(novosAppsAbertos)
            // volta para o último app aberto que NÃO está minimizado (minimizado continua na barra, como no Windows);
            // sobrou só minimizado (ou nenhum): área de trabalho
            const naFrente = novosAppsAbertos.filter(app => !appsMinimizadosRef.current.has(app))
            if (voltarPara) {
                setTelaAtiva(voltarPara)
            } else if (naFrente.length > 0) {
                setTelaAtiva(ultimaTela[naFrente[naFrente.length - 1]])
            } else {
                setTelaAtiva('desktop')
            }
        }, animarFechando ? duracaoFecharMs : 300)
    }

    // "Finalizar tarefa" (Gerenciador de Tarefas): o app sai na hora, sem animação (como um processo encerrado).
    // Só troca a tela se ele era o da frente; a janela dele desmonta (abre do zero na próxima vez)
    const finalizarApp = (idDoApp) => {
        if (!appsAbertos.includes(idDoApp)) return
        const novosAppsAbertos = appsAbertos.filter(app => app !== idDoApp)
        appsMinimizadosRef.current.delete(idDoApp)
        setAppsAbertos(novosAppsAbertos)
        setUltimaTela({ ...ultimaTela, [idDoApp]: APPS[idDoApp].telaInicial })
        if (appDaTela(telaAtiva) === idDoApp) {
            const naFrente = novosAppsAbertos.filter(app => !appsMinimizadosRef.current.has(app))
            const ultimo = naFrente[naFrente.length - 1]
            setTelaAtiva(ultimo ? ultimaTela[ultimo] : 'desktop')
        }
    }

    // troca de aba dentro de um app (ex.: About ↔ Lembretes): mostra a tela e lembra dela para a barra de tarefas
    const mostrarTelaDoApp = (idDoApp, tela) => {
        setTelaAtiva(tela)
        setUltimaTela({ ...ultimaTela, [idDoApp]: tela })
    }

    // clique num app aberto na barra de tarefas (como no Windows):
    // - app em segundo plano → traz para a frente, na tela em que ele estava
    // - app já na frente → "minimiza": volta para a tela de antes dele (outro app aberto e não minimizado,
    //   ou a área de trabalho quando não sobrar nenhum)
    const alternarAppPelaBarra = (idDoApp) => {
        if (animacaoJanela) return

        if (appDaTela(telaAtiva) !== idDoApp) {
            setTelaAtiva(ultimaTela[idDoApp])
            setAnimacaoJanela({ idDoApp, tipo: 'restaurando', tela: telaAtiva })
            setTimeout(() => setAnimacaoJanela(null), duracaoAnimacaoMs)
            return
        }

        minimizarApp(idDoApp)
    }

    // minimiza (pela barra de tarefas ou pelo botão da janela): o app continua aberto na barra e a tela volta
    // na hora para a de antes dele (outro app ou a área de trabalho), enquanto a janela desce até o ícone por cima
    const minimizarApp = (idDoApp) => {
        if (animacaoJanela) return

        setAnimacaoJanela({ idDoApp, tipo: 'minimizando', tela: telaAtiva })
        sairDaFrente(idDoApp)
        setTimeout(() => setAnimacaoJanela(null), duracaoAnimacaoMs)
    }

    // "mostrar área de trabalho" (canto direito da barra, como no Windows): minimiza todos os apps abertos;
    // a janela da frente desce até o ícone dela e a área de trabalho já aparece embaixo
    const minimizarTudo = () => {
        if (animacaoJanela) return

        appsAbertos.forEach(app => appsMinimizadosRef.current.add(app))
        const donoDaFrente = appDaTela(telaAtiva)
        if (donoDaFrente) {
            setAnimacaoJanela({ idDoApp: donoDaFrente, tipo: 'minimizando', tela: telaAtiva })
            setTimeout(() => setAnimacaoJanela(null), duracaoAnimacaoMs)
        }
        setTelaAtiva('desktop')
    }

    const sairDaFrente = (idDoApp) => {
        const minimizados = appsMinimizadosRef.current
        minimizados.add(idDoApp)

        const telaDeAntes = [...historicoTelasRef.current].reverse().find(tela => {
            const dono = appDaTela(tela)
            return tela === 'desktop' || (dono && !minimizados.has(dono) && appsAbertos.includes(dono))
        })
        const donoDaTelaDeAntes = appDaTela(telaDeAntes)
        // outro app: volta na tela atual dele (pode ter mudado de aba depois)
        setTelaAtiva(donoDaTelaDeAntes ? ultimaTela[donoDaTelaDeAntes] : 'desktop')
    }

    const voltarParaAreaDeTrabalho = () => setTelaAtiva('desktop')

    // atrás da janela flutuante da frente: a última tela cheia, se o app dela ainda estiver aberto e não minimizado
    // (finalizado, fechado ou minimizado, fica a área de trabalho). null quando a da frente não é flutuante.
    // Minimizado conta: senão, minimizar a janela de trás (ex.: o Config atrás do Terminal) desenhava ela de novo
    // atrás da flutuante, e ela parecia não minimizar nunca
    const donoDeBaixo = appDaTela(telaDeBaixo)
    const fundoAindaAberto = !donoDeBaixo || (appsAbertos.includes(donoDeBaixo) && !appsMinimizadosRef.current.has(donoDeBaixo))
    const telaDeFundo = !ehFlutuante(telaAtiva) ? null : (fundoAindaAberto ? telaDeBaixo : 'desktop')

    // clicar no que está atrás da janela flutuante traz aquilo para a frente (a flutuante fica aberta, atrás).
    // Atrás é a área de trabalho: nada muda (a flutuante continua na tela, como no Windows)
    const trazerFundoParaFrente = () => {
        if (telaDeFundo && telaDeFundo !== 'desktop') setTelaAtiva(telaDeFundo)
    }

    return {
        telaAtiva,
        appsAbertos,
        ultimaTela,
        abrirApp,
        fecharApp,
        finalizarApp,
        mostrarTelaDoApp,
        alternarAppPelaBarra,
        minimizarApp,
        minimizarTudo,
        voltarParaAreaDeTrabalho,
        animacaoJanela,
        telaDeFundo,
        trazerFundoParaFrente,
    }
}
