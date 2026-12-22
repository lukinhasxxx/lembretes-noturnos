import { createContext, useContext, useMemo, useState } from 'react'
import { BRILHO_DA_TELA, CENAS_PRONTAS, CORES_DOS_LEDS, LUZES_DE_LED } from '../CenaApagada/cenaApagada.config'
import { useEstadoPersistido } from '../../../shared/hooks/useEstadoPersistido'

// As luzes da casa num lugar só: a cena apagada (que desenha) e o app Varanda do tablet (que liga e desliga) leem
// e mexem no mesmo estado. Por enquanto a cena apagada é um teste (só com ?apagado no endereço).
// apagada: a casa com as luzes normais apagadas; ledsLigados: ids de LUZES_DE_LED; coresDosLeds: a cor de cada LED
// ({ id: cor }, cores de CORES_DOS_LEDS); velasAcesas: as 9 chamas (um interruptor só); lentidao: quantas vezes mais devagar a próxima troca acontece (1 =
// normal; a cena Noite da 1ª vez no NightOS usa 2). Qualquer outra mudança volta para 1
export const CENA_APAGADA_DISPONIVEL = new URLSearchParams(window.location.search).has('apagado')

const TODOS_OS_LEDS = LUZES_DE_LED.map((luz) => luz.id)
// todos os LEDs na mesma cor
const todosNa = (cor) => Object.fromEntries(TODOS_OS_LEDS.map((id) => [id, cor]))

const ESTADO_INICIAL = {
    apagada: false,
    ledsLigados: [],
    coresDosLeds: todosNa(CORES_DOS_LEDS[CORES_DOS_LEDS.length - 1].cor),
    velasAcesas: true,
    lentidao: 1,
}

const LuzesDaCasaContext = createContext(null)

// a cena pronta que bate com o que está aceso agora (para marcar o botão dela no app)
const cenaQueBate = (luzes) =>
    CENAS_PRONTAS.find(({ luzes: cena }) =>
        cena.apagada === luzes.apagada &&
        cena.velasAcesas === luzes.velasAcesas &&
        cena.ledsLigados.length === luzes.ledsLigados.length &&
        cena.ledsLigados.every((id) => luzes.ledsLigados.includes(id)) &&
        (!cena.corDosLeds || cena.ledsLigados.every((id) => luzes.coresDosLeds[id] === cena.corDosLeds)),
    )?.id ?? null

// a cor que todos os LEDs têm (null quando estão em cores diferentes)
const corEmComum = (cores) => {
    const lista = Object.values(cores)
    return lista.every((cor) => cor === lista[0]) ? lista[0] : null
}

export const LuzesDaCasaProvider = ({ children }) => {
    const [luzes, setLuzes] = useState(ESTADO_INICIAL)
    // a luz com o mouse em cima no mapa do Varanda (id de LUZES_DE_LED ou null): ela pisca de leve na cena, para a
    // pessoa saber qual é qual. Fica fora de "luzes": não é o que está aceso, só um aceno
    const [luzEmDestaque, destacarLuz] = useState(null)
    // quantas vezes a PESSOA mexeu nas luzes (o que o tema faz sozinho não conta): os raios do CyberOS param quando
    // ela assume o controle (ver CenaApagada)
    const [mexidasNaMao, setMexidasNaMao] = useState(0)
    // o brilho da tela do tablet (em %, ver BRILHO_DA_TELA): mexe no Config › Sistema; a cena apagada aplica
    const [brilhoDaTela, setBrilhoDaTela] = useEstadoPersistido('brilho-da-tela', BRILHO_DA_TELA.padrao)

    const acoes = useMemo(() => {
        // muda só uma parte (um objeto ou uma função do estado atual), no ritmo normal se ela não disser outro
        const mudar = (parte, naMao = true) => {
            setLuzes((atual) => ({ ...atual, lentidao: 1, ...(typeof parte === 'function' ? parte(atual) : parte) }))
            if (naMao) setMexidasNaMao((n) => n + 1)
        }
        return {
            alternarCasa: () => mudar((atual) => ({ apagada: !atual.apagada })),
            alternarLed: (id) => mudar((atual) => ({
                ledsLigados: atual.ledsLigados.includes(id) ? atual.ledsLigados.filter((led) => led !== id) : [...atual.ledsLigados, id],
            })),
            // algum aceso → apaga todos; nenhum → acende todos
            alternarTodosOsLeds: () => mudar((atual) => ({ ledsLigados: atual.ledsLigados.length ? [] : TODOS_OS_LEDS })),
            acenderTodosOsLeds: () => mudar({ ledsLigados: TODOS_OS_LEDS }),
            // a cor de todos os LEDs de uma vez, ou de um só
            escolherCorDosLeds: (cor) => mudar({ coresDosLeds: todosNa(cor) }),
            escolherCorDoLed: (id, cor) => mudar((atual) => ({ coresDosLeds: { ...atual.coresDosLeds, [id]: cor } })),
            // muda uma parte qualquer (ex.: o comando luz do terminal)
            definirLuzes: (parte) => mudar(parte),
            alternarVelas: () => mudar((atual) => ({ velasAcesas: !atual.velasAcesas })),
            // naMao = false: quem aplicou foi o tema, não a pessoa
            aplicarCena: (id, lentidao = 1, naMao = true) => {
                const cena = CENAS_PRONTAS.find((pronta) => pronta.id === id)
                if (!cena) return
                // a cena diz uma cor para todos (corDosLeds); sem cor, cada LED fica com a sua
                const { corDosLeds, ...luzesDaCena } = cena.luzes
                mudar({ ...luzesDaCena, ...(corDosLeds ? { coresDosLeds: todosNa(corDosLeds) } : {}), lentidao }, naMao)
            },
            // põe as luzes num estado guardado (ex.: como estavam antes do tema NightOS)
            voltarPara: (luzesGuardadas) => mudar(luzesGuardadas, false),
            acenderTudo: () => mudar({ ledsLigados: TODOS_OS_LEDS, velasAcesas: true }),
            apagarTudo: () => mudar({ ledsLigados: [], velasAcesas: false }),
            resetar: () => {
                setLuzes(ESTADO_INICIAL)
                setMexidasNaMao((n) => n + 1)
            },
        }
    }, [])

    const valor = useMemo(
        () => ({ ...luzes, ...acoes, corDosLeds: corEmComum(luzes.coresDosLeds), cenaAtiva: cenaQueBate(luzes), luzEmDestaque, destacarLuz, mexidasNaMao, brilhoDaTela, setBrilhoDaTela }),
        [luzes, acoes, luzEmDestaque, mexidasNaMao, brilhoDaTela, setBrilhoDaTela],
    )
    return <LuzesDaCasaContext.Provider value={valor}>{children}</LuzesDaCasaContext.Provider>
}

export const useLuzesDaCasa = () => useContext(LuzesDaCasaContext)
