import { CENAS_PRONTAS, CORES_DOS_LEDS, LUZES_DE_LED } from '../../../cena/CenaApagada/cenaApagada.config'
import { nomeParecido, normalizar } from './caminhos'

// O comando "luz": as luzes da varanda pelo terminal (as mesmas do app Varanda; ver LuzesDaCasa).
//   luz                      mostra o que está aceso
//   luz casa | velas | leds | <led> [on|off]    sem on/off, alterna
//   luz cor <cor>            todos os LEDs nessa cor (luz escada cor azul: só um)
//   luz cena <cena>          uma cena pronta (aconchego, cinema, neon, noite, dia)
//   luz lista                os nomes que dá para usar

const LIGAR = ['on', 'ligar', 'acender', 'acende', 'liga']
const DESLIGAR = ['off', 'desligar', 'apagar', 'apaga', 'desliga']

// o que se digita é o id ("escada", "bar"); o nome sem acento também vale ("sofa", "corrimao")
const nomeCurto = (luz) => luz.id
const acharLed = (palavra) => LUZES_DE_LED.find((luz) => luz.id === palavra || normalizar(luz.nome.replace(/^LED /, '')) === palavra)
const acharCor = (palavra) => CORES_DOS_LEDS.find((cor) => cor.id === palavra || normalizar(cor.nome) === palavra)
const acharCena = (palavra) => CENAS_PRONTAS.find((cena) => cena.id === palavra || normalizar(cena.nome) === palavra)

export const OPCOES_DA_LUZ = ['casa', 'velas', 'leds', 'cor', 'cena', 'lista', ...LUZES_DE_LED.map(nomeCurto)]

// on → true, off → false, nada → alterna (undefined); outra palavra → null (erro)
const lerLigar = (palavra) => {
    if (!palavra) return undefined
    if (LIGAR.includes(palavra)) return true
    if (DESLIGAR.includes(palavra)) return false
    return null
}

const mostrarComoEsta = (luzes, terminal) => {
    const acesos = LUZES_DE_LED.filter((luz) => luzes.ledsLigados.includes(luz.id))
    const cena = CENAS_PRONTAS.find((pronta) => pronta.id === luzes.cenaAtiva)
    const cor = CORES_DOS_LEDS.find((item) => item.cor === luzes.corDosLeds)
    terminal.escrever({ rotulo: 'Casa:   ', texto: luzes.apagada ? 'apagada' : 'acesa' })
    terminal.escrever({ rotulo: 'Velas:  ', texto: luzes.velasAcesas ? 'acesas' : 'apagadas' })
    terminal.escrever({
        rotulo: 'LEDs:   ',
        texto: acesos.length ? `${acesos.length} de ${LUZES_DE_LED.length} (${acesos.map(nomeCurto).join(', ')})` : 'todos apagados',
    })
    terminal.escrever({ rotulo: 'Cor:    ', texto: cor ? cor.nome.toLowerCase() : 'cada LED numa cor' })
    if (cena) terminal.escrever({ rotulo: 'Cena:   ', texto: cena.nome.toLowerCase() })
    terminal.escrever('Ex.: luz casa off | luz escada on | luz cor roxo | luz cena neon | luz lista', 'dica')
}

const naoEntendeu = (palavra, opcoes, exemplo, terminal) => {
    terminal.escrever(`A luz não entende "${palavra}".`, 'erro')
    const parecido = nomeParecido(palavra, opcoes)
    terminal.escrever(parecido ? `Você quis dizer: ${exemplo.replace('%', parecido)}?` : 'Digite luz lista para ver os nomes.', 'dica')
}

export const controlarLuz = (argumento, terminal) => {
    const { luzes } = terminal
    if (!luzes?.disponivel) return terminal.escrever('As luzes da varanda ainda não estão disponíveis aqui.', 'erro')
    const [alvo = '', ...resto] = normalizar(argumento).split(/\s+/).filter(Boolean)

    if (!alvo) return mostrarComoEsta(luzes, terminal)

    if (alvo === 'lista') {
        terminal.escrever({ rotulo: 'LEDs:   ', texto: LUZES_DE_LED.map(nomeCurto).join(', ') })
        terminal.escrever({ rotulo: 'Cores:  ', texto: CORES_DOS_LEDS.map((cor) => cor.id).join(', ') })
        terminal.escrever({ rotulo: 'Cenas:  ', texto: CENAS_PRONTAS.map((cena) => cena.id).join(', ') })
        return terminal.escrever('Também: luz casa, luz velas, luz leds (todos). Depois, on ou off.', 'dica')
    }

    if (alvo === 'cena') {
        const cena = acharCena(resto[0] ?? '')
        if (!cena) return naoEntendeu(resto[0] ?? '', CENAS_PRONTAS.map((item) => item.id), 'luz cena %', terminal)
        luzes.aplicarCena(cena.id)
        return terminal.escrever(`Cena ${cena.nome.toLowerCase()}.`, 'suave')
    }

    if (alvo === 'cor') {
        const cor = acharCor(resto[0] ?? '')
        if (!cor) return naoEntendeu(resto[0] ?? '', CORES_DOS_LEDS.map((item) => item.id), 'luz cor %', terminal)
        luzes.escolherCorDosLeds(cor.cor)
        return terminal.escrever(`Todos os LEDs em ${cor.nome.toLowerCase()}.`, 'suave')
    }

    // luz escada cor azul: a cor de um LED só
    const led = acharLed(alvo)
    if (led && resto[0] === 'cor') {
        const cor = acharCor(resto[1] ?? '')
        if (!cor) return naoEntendeu(resto[1] ?? '', CORES_DOS_LEDS.map((item) => item.id), `luz ${led.id} cor %`, terminal)
        luzes.escolherCorDoLed(led.id, cor.cor)
        return terminal.escrever(`${led.nome}: ${cor.nome.toLowerCase()}.`, 'suave')
    }

    const ligar = lerLigar(resto[0])
    if (ligar === null) return naoEntendeu(resto[0], [...LIGAR, ...DESLIGAR], `luz ${alvo} %`, terminal)

    if (alvo === 'casa') {
        // "acesa" é a casa com as luzes normais; apagada é o modo escuro
        const acesa = ligar ?? luzes.apagada
        if (acesa === !luzes.apagada) return terminal.escrever(`A casa já está ${acesa ? 'acesa' : 'apagada'}.`, 'suave')
        luzes.alternarCasa()
        return terminal.escrever(acesa ? 'Casa acesa.' : 'Casa apagada.', 'suave')
    }
    if (alvo === 'velas') {
        const acesas = ligar ?? !luzes.velasAcesas
        if (acesas === luzes.velasAcesas) return terminal.escrever(`As velas já estão ${acesas ? 'acesas' : 'apagadas'}.`, 'suave')
        // com a casa acesa as velas não apagam (como no app Varanda)
        if (!acesas && !luzes.apagada) return terminal.escrever('Com a casa acesa as velas ficam acesas. Antes: luz casa off', 'dica')
        luzes.alternarVelas()
        return terminal.escrever(acesas ? 'Velas acesas.' : 'Velas apagadas.', 'suave')
    }
    if (alvo === 'leds' || alvo === 'todos') {
        const acender = ligar ?? !luzes.ledsLigados.length
        luzes.definirLuzes({ ledsLigados: acender ? LUZES_DE_LED.map((luz) => luz.id) : [] })
        return terminal.escrever(acender ? 'Todos os LEDs acesos.' : 'Todos os LEDs apagados.', 'suave')
    }
    if (led) {
        const estaAceso = luzes.ledsLigados.includes(led.id)
        const acender = ligar ?? !estaAceso
        if (acender === estaAceso) return terminal.escrever(`${led.nome} já está ${acender ? 'on' : 'off'}.`, 'suave')
        luzes.alternarLed(led.id)
        return terminal.escrever(`${led.nome}: ${acender ? 'on' : 'off'}.`, 'suave')
    }

    naoEntendeu(alvo, OPCOES_DA_LUZ, 'luz %', terminal)
}
