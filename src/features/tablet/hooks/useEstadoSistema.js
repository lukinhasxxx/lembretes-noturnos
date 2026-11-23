import { useCallback, useEffect, useRef, useState } from 'react'
import {
    DURACAO_BOAS_VINDAS_MS,
    DURACAO_BOOT_TEXTO_MS,
    DURACAO_LOGIN_TEXTO_MS,
    DURACAO_BOOT_EXTRA_MAXIMA_MS,
    DURACAO_BOOT_EXTRA_MINIMA_MS,
    DURACAO_BOOT_MS,
    DURACAO_BOOT_PIXEL_MS,
    DURACAO_BOOT_PIXEL_PARADO_MS,
    DURACAO_ENCERRANDO_MS,
    DURACAO_ENTRANDO_MS,
    DURACAO_TELA_APAGADA_MS,
    ESTADOS_SISTEMA,
} from '../tablet.config'
import { TEMAS } from './useTemaSistema'
import { duracaoDaPassagem } from '../sistema/TelaBoot/sequenciasPixel'

const sortearEntre = (minimo, maximo) => minimo + Math.random() * (maximo - minimo)

// quanto o boot fica na tela antes das boas-vindas
const duracaoDoBoot = (tema, passagem) => {
    // 1º boot depois de entrar no PixelOS: a passagem inteira (o boot de antes pixelando + o do PixelOS) e o nome
    // um pouco parado no fim
    if (passagem?.tipo === 'entrada') return duracaoDaPassagem('entrada') + DURACAO_BOOT_PIXEL_PARADO_MS
    // TTY: as linhas de texto do boot
    if (tema === TEMAS.terminal) return DURACAO_BOOT_TEXTO_MS
    // PixelOS: o desenho tem a duração dele e o nome fica um pouco parado no fim
    if (tema === TEMAS.pixel) return DURACAO_BOOT_PIXEL_MS + DURACAO_BOOT_PIXEL_PARADO_MS
    // CyberOS/NightOS (também no 1º boot depois de sair do PixelOS, que é o boot deles começando pixelado): as
    // animações usam só o DURACAO_BOOT_MS; o extra sorteado é a barrinha rodando com o logo já pronto
    return DURACAO_BOOT_MS + sortearEntre(DURACAO_BOOT_EXTRA_MINIMA_MS, DURACAO_BOOT_EXTRA_MAXIMA_MS)
}

// passos do boot depois do "ligando": [estado, espera em ms antes de entrar nele]
const passosDoBoot = (tema, passagem) => {
    const duracaoBootComCarregamento = duracaoDoBoot(tema, passagem)

    return [
        [ESTADOS_SISTEMA.boasVindas, duracaoBootComCarregamento],
        [ESTADOS_SISTEMA.areaDeTrabalho, tema === TEMAS.terminal ? DURACAO_LOGIN_TEXTO_MS : DURACAO_BOAS_VINDAS_MS],
    ]
}

// Controla em que ponto o sistema do tablet está (desligado, ligando, boas-vindas, área de trabalho, bloqueado,
// login, desligando, reiniciando, formatando...). Não é salvo no navegador: depois do F5 o tablet volta desligado.
// Usado pelo SistemaTabletProvider; de fora, use o useSistemaTablet (contexts/SistemaTablet.js).
// tema: o tema do sistema (o boot de cada um tem a sua duração); passagemPixel/consumirPassagem: a passagem pendente
// de/para o PixelOS (useTemaSistema), que o próximo boot mostra uma vez
export const useEstadoSistema = (tema, passagemPixel, consumirPassagem) => {
    const [estadoSistema, setEstadoSistema] = useState(ESTADOS_SISTEMA.desligado)
    // a passagem que este boot mostra no lugar da tela de boot normal (null = boot normal); a TelaBoot lê daqui
    const [bootDaVez, setBootDaVez] = useState(null)
    // guarda os timers da sequência atual para dar para cancelar quando outra ação começa
    const timersRef = useRef([])

    // só usam a ref e o setState: não mudam entre renders
    const limparTimers = useCallback(() => {
        timersRef.current.forEach(clearTimeout)
        timersRef.current = []
    }, [])

    // entra no primeiro estado na hora e agenda os seguintes; cada espera conta a partir do passo anterior
    const iniciarSequencia = useCallback((estadoInicial, passos) => {
        limparTimers()
        setEstadoSistema(estadoInicial)

        let tempoAcumulado = 0
        passos.forEach(([estado, espera]) => {
            tempoAcumulado += espera
            timersRef.current.push(setTimeout(() => setEstadoSistema(estado), tempoAcumulado))
        })
    }, [limparTimers])

    // um boot vai começar: ele pega a passagem pendente (se tiver) e ela deixa de estar pendente.
    // temaDoBoot: o tema em que o boot vai sair (reiniciar para entrar no TTY ou sair dele: o tema novo, que no
    // mesmo clique ainda não chegou aqui). Entrando ou saindo do TTY, sem a passagem do PixelOS
    const prepararBoot = useCallback((temaDoBoot = tema) => {
        const passagem = temaDoBoot === TEMAS.terminal || tema === TEMAS.terminal ? null : passagemPixel
        setBootDaVez(passagem)
        if (passagem) consumirPassagem()
        return passosDoBoot(temaDoBoot, passagem)
    }, [tema, passagemPixel, consumirPassagem])

    // boot → boas-vindas → área de trabalho. Só faz algo se o tablet estiver desligado.
    const ligarSistema = useCallback(() => {
        if (estadoSistema !== ESTADOS_SISTEMA.desligado) return

        iniciarSequencia(ESTADOS_SISTEMA.ligando, prepararBoot())
    }, [estadoSistema, iniciarSequencia, prepararBoot])

    // bloquear (menu iniciar → usuário): só a partir da área de trabalho
    const bloquearSistema = useCallback(() => {
        if (estadoSistema !== ESTADOS_SISTEMA.areaDeTrabalho) return

        iniciarSequencia(ESTADOS_SISTEMA.bloqueado, [])
    }, [estadoSistema, iniciarSequencia])

    // a tela de bloqueio terminou de sair (arrastada ou clicada): mostra a tela de login (usuário + "Entrar")
    const desbloquearSistema = useCallback(() => {
        if (estadoSistema !== ESTADOS_SISTEMA.bloqueado) return

        setEstadoSistema(ESTADOS_SISTEMA.login)
    }, [estadoSistema])

    // "Entrar" na tela de login: spinner com "Aguarde..." → área de trabalho
    const entrarSistema = useCallback(() => {
        if (estadoSistema !== ESTADOS_SISTEMA.login) return

        iniciarSequencia(ESTADOS_SISTEMA.entrando, [
            [ESTADOS_SISTEMA.areaDeTrabalho, DURACAO_ENTRANDO_MS],
        ])
    }, [estadoSistema, iniciarSequencia])

    // desligar (menu iniciar → energia): "Desligando..." → tela preta → desligado (quem usa o hook fecha o modal)
    const desligarSistema = useCallback(() => {
        if (estadoSistema !== ESTADOS_SISTEMA.areaDeTrabalho) return

        iniciarSequencia(ESTADOS_SISTEMA.desligando, [
            [ESTADOS_SISTEMA.apagado, DURACAO_ENCERRANDO_MS],
            [ESTADOS_SISTEMA.desligado, DURACAO_TELA_APAGADA_MS],
        ])
    }, [estadoSistema, iniciarSequencia])

    // reiniciar (menu iniciar → energia): "Reiniciando..." → tela preta → boot completo.
    // temaDoBoot (opcional): o tema que acabou de ser escolhido no mesmo clique (entrar no TTY ou sair dele)
    const reiniciarSistema = useCallback((temaDoBoot) => {
        if (estadoSistema !== ESTADOS_SISTEMA.areaDeTrabalho) return

        iniciarSequencia(ESTADOS_SISTEMA.reiniciando, [
            [ESTADOS_SISTEMA.apagado, DURACAO_ENCERRANDO_MS],
            [ESTADOS_SISTEMA.ligando, DURACAO_TELA_APAGADA_MS],
            ...prepararBoot(temaDoBoot),
        ])
    }, [estadoSistema, iniciarSequencia, prepararBoot])

    // formatar (Config → Sistema): a tela de formatação do tema toma conta (ela apaga e recarrega a página).
    // opcoes: { apagarLembretes } — fica guardado em "formatacao" para a tela saber o que apagar
    const [formatacao, setFormatacao] = useState(null)
    const formatarSistema = useCallback((opcoes) => {
        if (estadoSistema !== ESTADOS_SISTEMA.areaDeTrabalho) return

        setFormatacao(opcoes)
        iniciarSequencia(ESTADOS_SISTEMA.formatando, [])
    }, [estadoSistema, iniciarSequencia])

    // cancela a sequência se o App sair da tela
    useEffect(() => limparTimers, [limparTimers])

    return {
        estadoSistema,
        // atalho para quem está fora da feature (App): fecha o modal quando o desligar termina
        sistemaDesligado: estadoSistema === ESTADOS_SISTEMA.desligado,
        ligarSistema,
        bloquearSistema,
        desbloquearSistema,
        entrarSistema,
        desligarSistema,
        reiniciarSistema,
        formatarSistema,
        formatacao,
        bootDaVez,
    }
}
