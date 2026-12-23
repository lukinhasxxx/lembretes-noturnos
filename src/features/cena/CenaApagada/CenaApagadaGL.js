import { useEffect, useRef } from 'react'
import { CENA } from '../cena.config'
import {
    FOTO_APAGADA,
    LUZES_DE_LED,
    LUZ_DAS_VELAS,
    LUZ_DO_RADIO,
    MACIEZ_DAS_LANTERNAS,
    MACIEZ_DO_RECORTE,
    RECORTE_DA_CIDADE,
    RECORTE_DAS_LANTERNAS,
} from './cenaApagada.config'

// Cena apagada desenhada pela placa de vídeo (WebGL).
// A versão antiga (camadas, commit 75a7e67) tinha cada luz como uma camada do tamanho da tela misturada (screen) por
// cima do vídeo: o navegador refazia essa mistura para CADA luz a cada quadro e o custo somava (tudo aceso levava a
// placa a ~180 W). Aqui é um desenho só: para cada pixel, a placa pega o vídeo, a foto apagada (com os buracos da
// cidade e das chamas) e soma as luzes ligadas (LEDs, velas e a luz de baixo do rádio). O custo quase não muda com o
// número de luzes (~27 W com tudo aceso). A conta é a mesma das camadas (mesmo resultado na tela).
// Desenha só quando o vídeo tem um quadro novo (30 por segundo), não a cada atualização do monitor.
// radioAceso / corRadio: a luz de baixo do rádio (os furinhos ficam por cima da imagem do rádio, fora daqui)
// lentidao: as transições da próxima troca levam N vezes o tempo normal (a cena Noite da 1ª vez no NightOS usa 2)
// aoFalhar: sem WebGL no navegador → a cena fica normal (sem o modo apagado)

// transições iguais às do CSS: acender / apagar (segundos)
const TEMPO = {
    cena: [1.8, 1.8], // a casa acendendo/apagando (o CSS do rádio, do tablet e o mapa do Varanda usam o mesmo 1.8s)
    led: [0.6, 1.4],
    chamas: [0.8, 1.4],
    radio: [0.6, 0.6],
    cor: 0.8,
    aceno: [0.25, 0.4],
}
// respiração das luzes acesas: 12% mais fraca no meio de cada ciclo de 7s, começando 0.6s depois de acender
const RESPIRO = { quanto: 0.12, ciclo: 7, espera: 0.6 }
// com a cena acesa (luzes normais ligadas) os LEDs ficam com 40% da força
const FORCA_COM_A_CENA_ACESA = 0.4
// a foto apagada fica 15% mais escura
const BRILHO_DA_FOTO = 0.85
// a luz do rádio: 25% mais fraca com a cena acesa, 20% mais forte com ela apagada
const FORCA_DO_RADIO = { acesa: 0.75, apagada: 1.2 }
// o aceno (mouse em cima de um LED no mapa do Varanda): a luz pisca entre "de" e "ate", uma vez a cada "ciclo" s
const ACENO = { de: 0.15, ate: 0.8, ciclo: 1 }

const suave = (t) => t * t * (3 - 2 * t) // ease-in-out
const saindo = (t) => 1 - (1 - t) * (1 - t) // ease-out

// um número que anda até o alvo com a duração de acender (subindo) ou apagar (descendo)
const criarTransicao = (inicial, [subindo, descendo], curvaSubindo = suave) => {
    const estado = { de: inicial, para: inicial, inicio: 0, duracao: 0, curva: suave, ligadoEm: inicial ? 0 : null }
    return {
        mirar(alvo, agora, lentidao = 1) {
            if (alvo === estado.para) return
            estado.de = this.valor(agora)
            estado.para = alvo
            estado.inicio = agora
            estado.duracao = (alvo > estado.de ? subindo : descendo) * lentidao
            estado.curva = alvo > estado.de ? curvaSubindo : suave
            estado.ligadoEm = alvo > 0 ? agora : null
        },
        valor(agora) {
            const t = estado.duracao ? Math.min(1, (agora - estado.inicio) / estado.duracao) : 1
            return estado.de + (estado.para - estado.de) * estado.curva(t)
        },
        andando(agora) {
            return estado.duracao > 0 && agora - estado.inicio < estado.duracao
        },
        ligadoEm: () => estado.ligadoEm,
    }
}

const corEmRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)

// uma cor que muda devagar (a troca de cor dos LEDs e do rádio)
const criarCor = (hex) => {
    const estado = { de: corEmRgb(hex), para: corEmRgb(hex), hex, inicio: -Infinity, duracao: TEMPO.cor }
    const valor = (agora) => {
        const t = suave(Math.min(1, Math.max(0, (agora - estado.inicio) / estado.duracao)))
        return estado.de.map((c, i) => c + (estado.para[i] - c) * t)
    }
    return {
        mirar(novoHex, agora, lentidao = 1) {
            if (novoHex === estado.hex) return
            estado.de = valor(agora)
            estado.para = corEmRgb(novoHex)
            estado.hex = novoHex
            estado.inicio = agora
            estado.duracao = TEMPO.cor * lentidao
        },
        valor,
        andando: (agora) => agora - estado.inicio < estado.duracao,
    }
}

const SOMBREADOR_DE_VERTICES = `
attribute vec2 aPonto;
varying vec2 vUv;
void main() {
    // (0,0) = canto de cima à esquerda da arte, igual às imagens (sem virar nada)
    vUv = vec2(aPonto.x * 0.5 + 0.5, 0.5 - aPonto.y * 0.5);
    gl_Position = vec4(aPonto, 0.0, 1.0);
}`

// as luzes estão empacotadas 4 por imagem (uma em cada canal: r, g, b, a), na ordem de LUZES_DE_LED + as velas + o rádio
const SOMBREADOR_DE_PIXELS = `
precision mediump float;
varying vec2 vUv;
uniform sampler2D uVideo, uFoto, uCidade, uChamas, uLuzes0, uLuzes1, uLuzes2;
uniform float uApagada, uChamasAcesas;
uniform float uForca[11];
uniform vec3 uCoresDosLeds[9];
uniform vec3 uCorDasVelas, uCorDoRadio;

// a mistura "screen" das camadas: a luz soma, mas nunca passa do branco
vec3 somarLuz(vec3 cena, float quanto, vec3 cor) {
    return cena + quanto * cor * (1.0 - cena);
}

void main() {
    vec3 cena = texture2D(uVideo, vUv).rgb;

    // a foto apagada por cima, menos onde tem buraco (cidade sempre; chamas quando acesas)
    float foto = uApagada * (1.0 - texture2D(uCidade, vUv).r) * (1.0 - texture2D(uChamas, vUv).r * uChamasAcesas);
    cena = mix(cena, texture2D(uFoto, vUv).rgb * ${BRILHO_DA_FOTO.toFixed(2)}, foto);

    vec4 luzes0 = texture2D(uLuzes0, vUv);
    vec4 luzes1 = texture2D(uLuzes1, vUv);
    vec4 luzes2 = texture2D(uLuzes2, vUv);
    cena = somarLuz(cena, luzes0.r * uForca[0], uCoresDosLeds[0]);
    cena = somarLuz(cena, luzes0.g * uForca[1], uCoresDosLeds[1]);
    cena = somarLuz(cena, luzes0.b * uForca[2], uCoresDosLeds[2]);
    cena = somarLuz(cena, luzes0.a * uForca[3], uCoresDosLeds[3]);
    cena = somarLuz(cena, luzes1.r * uForca[4], uCoresDosLeds[4]);
    cena = somarLuz(cena, luzes1.g * uForca[5], uCoresDosLeds[5]);
    cena = somarLuz(cena, luzes1.b * uForca[6], uCoresDosLeds[6]);
    cena = somarLuz(cena, luzes1.a * uForca[7], uCoresDosLeds[7]);
    cena = somarLuz(cena, luzes2.r * uForca[8], uCoresDosLeds[8]);
    cena = somarLuz(cena, luzes2.g * uForca[9], uCorDasVelas);
    cena = somarLuz(cena, luzes2.b * uForca[10], uCorDoRadio);

    gl_FragColor = vec4(cena, 1.0);
}`

const compilar = (gl, tipo, codigo) => {
    const sombreador = gl.createShader(tipo)
    gl.shaderSource(sombreador, codigo)
    gl.compileShader(sombreador)
    if (!gl.getShaderParameter(sombreador, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sombreador))
    return sombreador
}

const novaTextura = (gl) => {
    const textura = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, textura)
    // imagens que não são potência de 2: sem mipmap e sem repetir
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]))
    return textura
}

const carregarImagem = (caminho) =>
    new Promise((resolver, rejeitar) => {
        const imagem = new Image()
        imagem.onload = () => resolver(imagem)
        imagem.onerror = rejeitar
        imagem.src = process.env.PUBLIC_URL + caminho
    })

// desenha os buracos (branco = buraco) num canvas do tamanho das texturas, com a borda macia
const desenharBuracos = (largura, altura, desenhar) => {
    const canvas = document.createElement('canvas')
    canvas.width = largura
    canvas.height = altura
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, largura, altura)
    ctx.scale(largura / CENA.largura, altura / CENA.altura)
    desenhar(ctx, largura / CENA.largura)
    return canvas
}

const caminhoDoContorno = (ctx, pontos) => {
    ctx.beginPath()
    pontos.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
    ctx.closePath()
}

// junta até 4 mapas de luz (só a transparência importa) numa imagem só, um em cada canal
const empacotarMapas = (imagens, largura, altura) => {
    const canvas = document.createElement('canvas')
    canvas.width = largura
    canvas.height = altura
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    const pacote = new Uint8Array(largura * altura * 4)
    imagens.forEach((imagem, canal) => {
        ctx.clearRect(0, 0, largura, altura)
        ctx.drawImage(imagem, 0, 0, largura, altura)
        const { data } = ctx.getImageData(0, 0, largura, altura)
        for (let i = 0; i < largura * altura; i++) pacote[i * 4 + canal] = data[i * 4 + 3]
    })
    return pacote
}

const CenaApagadaGL = ({ apagada, ledsLigados, coresDosLeds, velasAcesas, radioAceso, corRadio, lentidao = 1, destaque = null, glitch = null, aoFalhar }) => {
    const canvasRef = useRef(null)
    // o que o React quer agora; o laço de desenho lê daqui
    const desejadoRef = useRef({ apagada, ledsLigados, coresDosLeds, velasAcesas, radioAceso, corRadio, lentidao, destaque, glitch })
    desejadoRef.current = { apagada, ledsLigados, coresDosLeds, velasAcesas, radioAceso, corRadio, lentidao, destaque, glitch }
    const aoFalharRef = useRef(aoFalhar)
    aoFalharRef.current = aoFalhar

    useEffect(() => {
        const canvas = canvasRef.current
        const video = canvas.parentElement.querySelector('video')
        const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false })
        if (!gl || !video) {
            aoFalharRef.current?.()
            return undefined
        }

        let programa
        try {
            programa = gl.createProgram()
            gl.attachShader(programa, compilar(gl, gl.VERTEX_SHADER, SOMBREADOR_DE_VERTICES))
            gl.attachShader(programa, compilar(gl, gl.FRAGMENT_SHADER, SOMBREADOR_DE_PIXELS))
            gl.linkProgram(programa)
            if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(programa))
        } catch (erro) {
            console.error('Cena apagada (WebGL):', erro)
            aoFalharRef.current?.()
            return undefined
        }
        gl.useProgram(programa)

        // um retângulo que cobre a tela toda (dois triângulos)
        const retangulo = gl.createBuffer()
        gl.bindBuffer(gl.ARRAY_BUFFER, retangulo)
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
        const aPonto = gl.getAttribLocation(programa, 'aPonto')
        gl.enableVertexAttribArray(aPonto)
        gl.vertexAttribPointer(aPonto, 2, gl.FLOAT, false, 0, 0)

        const nomes = ['uVideo', 'uFoto', 'uCidade', 'uChamas', 'uLuzes0', 'uLuzes1', 'uLuzes2']
        const texturas = {}
        nomes.forEach((nome, unidade) => {
            gl.activeTexture(gl.TEXTURE0 + unidade)
            texturas[nome] = novaTextura(gl)
            gl.uniform1i(gl.getUniformLocation(programa, nome), unidade)
        })
        const enviar = (nome, fonte, largura, altura) => {
            gl.activeTexture(gl.TEXTURE0 + nomes.indexOf(nome))
            gl.bindTexture(gl.TEXTURE_2D, texturas[nome])
            if (fonte instanceof Uint8Array) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, largura, altura, 0, gl.RGBA, gl.UNSIGNED_BYTE, fonte)
            else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fonte)
        }
        const local = (nome) => gl.getUniformLocation(programa, nome)
        const uApagada = local('uApagada')
        const uChamasAcesas = local('uChamasAcesas')
        const uForca = local('uForca')
        const uCoresDosLeds = local('uCoresDosLeds')
        const uCorDasVelas = local('uCorDasVelas')
        const uCorDoRadio = local('uCorDoRadio')
        gl.uniform3fv(uCorDasVelas, corEmRgb(LUZ_DAS_VELAS.cor))

        let precisaDesenhar = true
        let quadroNovo = false
        let jaMostrou = false

        // cada aparelho com a sua resolução: o desenho nunca passa da arte (1920x1080) nem do que a tela mostra;
        // os mapas e buracos ficam na metade quando a tela é pequena (celular)
        const pixelsDaTela = () => Math.min(1, CENA.largura / (canvas.clientWidth * window.devicePixelRatio || 1))
        const escalaDosMapas = window.innerWidth * window.devicePixelRatio < 1300 ? 0.5 : 1
        const larguraDosMapas = Math.round(CENA.largura * escalaDosMapas)
        const alturaDosMapas = Math.round(CENA.altura * escalaDosMapas)

        const ajustarTamanho = () => {
            const escala = window.devicePixelRatio * pixelsDaTela()
            const largura = Math.max(1, Math.round(canvas.clientWidth * escala))
            const altura = Math.max(1, Math.round(canvas.clientHeight * escala))
            if (canvas.width !== largura || canvas.height !== altura) {
                canvas.width = largura
                canvas.height = altura
                gl.viewport(0, 0, largura, altura)
                precisaDesenhar = true
            }
        }
        const observador = new ResizeObserver(ajustarTamanho)
        observador.observe(canvas)

        // buracos: a cidade (sempre) e as chamas (quando acesas), branco = buraco
        const temFiltro = 'filter' in CanvasRenderingContext2D.prototype
        enviar('uCidade', desenharBuracos(larguraDosMapas, alturaDosMapas, (ctx, escala) => {
            if (temFiltro) ctx.filter = `blur(${MACIEZ_DO_RECORTE * escala}px)`
            caminhoDoContorno(ctx, RECORTE_DA_CIDADE)
            ctx.fillStyle = '#fff'
            ctx.fill()
        }))
        enviar('uChamas', desenharBuracos(larguraDosMapas, alturaDosMapas, (ctx, escala) => {
            if (temFiltro) ctx.filter = `blur(${MACIEZ_DAS_LANTERNAS * escala}px)`
            RECORTE_DAS_LANTERNAS.forEach(({ pontos, esmaece }) => {
                caminhoDoContorno(ctx, pontos)
                if (esmaece) {
                    const degrade = ctx.createLinearGradient(0, esmaece.de, 0, esmaece.ate)
                    degrade.addColorStop(0, '#fff')
                    degrade.addColorStop(1, '#000')
                    ctx.fillStyle = degrade
                } else ctx.fillStyle = '#fff'
                ctx.fill()
            })
        }))

        let cancelado = false
        let mapasProntos = false
        carregarImagem(FOTO_APAGADA).then((foto) => {
            if (cancelado) return
            enviar('uFoto', foto)
            precisaDesenhar = true
        })
        Promise.all([...LUZES_DE_LED.map((luz) => luz.mapa), LUZ_DAS_VELAS.mapa, LUZ_DO_RADIO].map(carregarImagem)).then((mapas) => {
            if (cancelado) return
            ;['uLuzes0', 'uLuzes1', 'uLuzes2'].forEach((nome, i) => {
                enviar(nome, empacotarMapas(mapas.slice(i * 4, i * 4 + 4), larguraDosMapas, alturaDosMapas), larguraDosMapas, alturaDosMapas)
            })
            mapasProntos = true
            precisaDesenhar = true
        })

        // transições (o mesmo ritmo do CSS)
        const agora = () => performance.now() / 1000
        const inicio = desejadoRef.current
        const cena = criarTransicao(inicio.apagada ? 1 : 0, TEMPO.cena)
        const chamas = criarTransicao(inicio.velasAcesas ? 1 : 0, TEMPO.chamas)
        const velas = criarTransicao(inicio.apagada && inicio.velasAcesas ? 1 : 0, TEMPO.led, saindo)
        const leds = LUZES_DE_LED.map((luz) => criarTransicao(inicio.ledsLigados.includes(luz.id) ? 1 : 0, TEMPO.led, saindo))
        // o aceno de cada LED (mouse em cima dele no mapa do Varanda): entra e sai rápido
        const acenos = LUZES_DE_LED.map(() => criarTransicao(0, TEMPO.aceno))
        const radio = criarTransicao(inicio.radioAceso ? 1 : 0, TEMPO.radio, saindo)
        const coresDosLeds = LUZES_DE_LED.map((luz) => criarCor(inicio.coresDosLeds[luz.id]))
        const coresAgora = new Float32Array(LUZES_DE_LED.length * 3)
        const corDoRadio = criarCor(inicio.corRadio)

        const respiro = (transicao, t) => {
            const ligadoEm = transicao.ligadoEm()
            if (ligadoEm === null) return 1
            const passou = t - ligadoEm - RESPIRO.espera
            if (passou <= 0) return 1
            return 1 - RESPIRO.quanto * (0.5 - 0.5 * Math.cos((2 * Math.PI * passou) / RESPIRO.ciclo))
        }

        const forcas = new Float32Array(11)

        // falhas (tema CyberOS, até a pessoa mexer nas luzes; ver CenaApagada): glitch = 'cyber' liga.
        // Chiados: de vez em quando, em horas sorteadas, 1 ou 2 LEDs acesos dão um chiado rápido. Tudo sorteado a
        // cada falha: quais LEDs, quando, quanto dura e o desenho do chiado.
        const sorteio = (de, ate) => de + Math.random() * (ate - de)
        let falha = null // { leds, inicio, fim, passos }
        let proximaFalha = 0
        const sortearFalha = (acesos, t) => {
            const quantos = Math.random() < 0.3 && acesos.length > 1 ? 2 : 1
            const leds = [...acesos].sort(() => Math.random() - 0.5).slice(0, quantos)
            const niveis = [0, 0.1, 0.3, 0.6, 0.9, 1]
            const passos = Array.from({ length: 20 }, () => niveis[Math.floor(Math.random() * niveis.length)])
            return { leds, inicio: t, fim: t + sorteio(0.08, 0.4), passos }
        }
        // raio (só no 'cyber'): de tempos em tempos uma descarga corre por 2 a 4 LEDs acesos, um atrás do outro, com
        // clarões acima do normal (a luz estoura para o branco) e uns cortes no meio. Também sorteado a cada vez
        let raio = null // { inicio, leds: [{ i, de, ate, passos }] }
        let proximoRaio = 0
        const sortearRaio = (acesos, t) => {
            // às vezes é só uma glitchzada rapidinha num LED só; às vezes a descarga inteira
            const rapidinha = Math.random() < 0.4
            const quantos = rapidinha ? 1 : Math.min(acesos.length, 2 + Math.floor(Math.random() * 3))
            const ordem = [...acesos].sort(() => Math.random() - 0.5).slice(0, quantos)
            const claroes = [2.2, 0.15, 1.7, 0, 2.6, 0.4, 1.3, 1]
            let de = t
            const leds = ordem.map((i) => {
                const dura = rapidinha ? sorteio(0.04, 0.1) : sorteio(0.1, 0.22)
                const pedaco = { i, de, ate: de + dura, passos: Array.from({ length: 12 }, () => claroes[Math.floor(Math.random() * claroes.length)]) }
                de += sorteio(0.03, 0.09)
                return pedaco
            })
            return { inicio: t, leds }
        }
        const choque = (i, t) => {
            if (!raio) return 1
            const pedaco = raio.leds.find((p) => p.i === i)
            if (!pedaco || t < pedaco.de || t >= pedaco.ate) return 1
            return pedaco.passos[Math.floor((t - pedaco.de) * 55) % pedaco.passos.length]
        }
        // quanto da luz fica (1 = normal) no LED i, no tempo t
        const tremor = (i, t) => {
            const comRaio = choque(i, t)
            if (comRaio !== 1) return comRaio
            if (!falha || t >= falha.fim || !falha.leds.includes(i)) return 1
            return falha.passos[Math.floor((t - falha.inicio) * 45) % falha.passos.length]
        }
        const cuidarDasFalhas = (estilo, acesos, t) => {
            if (estilo !== 'cyber') { falha = null; proximaFalha = 0; raio = null; proximoRaio = 0; return }
            if (acesos.length > 1) {
                if (proximoRaio === 0) proximoRaio = t + sorteio(3, 7)
                if (t >= proximoRaio) {
                    raio = sortearRaio(acesos, t)
                    // o intervalo também varia muito: às vezes logo em seguida, às vezes bem depois
                    proximoRaio = t + (Math.random() < 0.25 ? sorteio(0.6, 3) : sorteio(6, 23))
                }
            }
            if (proximaFalha === 0) proximaFalha = t + sorteio(1.2, 3.5)
            if (t < proximaFalha || !acesos.length) return
            falha = sortearFalha(acesos, t)
            // a próxima: bem espalhada, às vezes logo em seguida, às vezes bem depois
            proximaFalha = falha.fim + (Math.random() < 0.2 ? sorteio(0.45, 1.7) : sorteio(3, 13))
        }

        const desenhar = (t) => {
            const quer = desejadoRef.current
            const lento = quer.lentidao
            cena.mirar(quer.apagada ? 1 : 0, t, lento)
            chamas.mirar(quer.velasAcesas ? 1 : 0, t, lento)
            velas.mirar(quer.apagada && quer.velasAcesas ? 1 : 0, t, lento)
            LUZES_DE_LED.forEach((luz, i) => leds[i].mirar(quer.ledsLigados.includes(luz.id) ? 1 : 0, t, lento))
            LUZES_DE_LED.forEach((luz, i) => acenos[i].mirar(quer.destaque === luz.id ? 1 : 0, t))
            radio.mirar(quer.radioAceso ? 1 : 0, t)
            LUZES_DE_LED.forEach((luz, i) => coresDosLeds[i].mirar(quer.coresDosLeds[luz.id], t, lento))
            corDoRadio.mirar(quer.corRadio, t)

            const apagadaAgora = cena.valor(t)
            cuidarDasFalhas(quer.glitch, LUZES_DE_LED.map((luz, i) => (quer.ledsLigados.includes(luz.id) ? i : -1)).filter((i) => i >= 0), t)
            // a força dos LEDs acompanha a cena: 40% com ela acesa, inteira com ela apagada
            const forcaDaCena = FORCA_COM_A_CENA_ACESA + (1 - FORCA_COM_A_CENA_ACESA) * apagadaAgora
            // o aceno puxa a luz para um pisca-pisca suave (entre ACENO.de e ACENO.ate), acesa ou não
            const pisca = ACENO.de + (ACENO.ate - ACENO.de) * (0.5 - 0.5 * Math.cos((2 * Math.PI * t) / ACENO.ciclo))
            LUZES_DE_LED.forEach((luz, i) => {
                const aceno = acenos[i].valor(t)
                const acesa = leds[i].valor(t) * respiro(leds[i], t)
                forcas[i] = mapasProntos ? (acesa + (pisca - acesa) * aceno) * forcaDaCena * (luz.forca ?? 1) * tremor(i, t) : 0
            })
            forcas[9] = mapasProntos ? velas.valor(t) * forcaDaCena * LUZ_DAS_VELAS.forca * respiro(velas, t) : 0
            // o rádio pode passar de 1 (mais forte no escuro): como no filtro brightness do CSS, a cor para no branco
            const forcaDoRadio = (FORCA_DO_RADIO.acesa + (FORCA_DO_RADIO.apagada - FORCA_DO_RADIO.acesa) * apagadaAgora) * respiro(radio, t)
            forcas[10] = mapasProntos ? radio.valor(t) : 0

            gl.uniform1f(uApagada, apagadaAgora)
            gl.uniform1f(uChamasAcesas, chamas.valor(t))
            gl.uniform1fv(uForca, forcas)
            coresDosLeds.forEach((cor, i) => coresAgora.set(cor.valor(t), i * 3))
            gl.uniform3fv(uCoresDosLeds, coresAgora)
            gl.uniform3fv(uCorDoRadio, corDoRadio.valor(t).map((c) => Math.min(1, c * forcaDoRadio)))
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
            if (!jaMostrou) {
                jaMostrou = true
                canvas.classList.add('pronta')
            }
        }

        // laço: só desenha quando o vídeo tem quadro novo (ou, com o vídeo parado, enquanto alguma coisa anda)
        const temQuadroDoVideo = 'requestVideoFrameCallback' in HTMLVideoElement.prototype
        let pedidoDoVideo
        const aoQuadroDoVideo = () => {
            quadroNovo = true
            pedidoDoVideo = video.requestVideoFrameCallback(aoQuadroDoVideo)
        }
        if (temQuadroDoVideo) pedidoDoVideo = video.requestVideoFrameCallback(aoQuadroDoVideo)

        let ultimoQuadroSemAviso = 0
        let pedidoDoLaco
        const laco = () => {
            pedidoDoLaco = requestAnimationFrame(laco)
            if (video.readyState < 2) return
            const t = agora()
            // navegador sem aviso de quadro do vídeo: desenha no ritmo dele (30 por segundo)
            if (!temQuadroDoVideo && t - ultimoQuadroSemAviso >= 1 / 30) {
                ultimoQuadroSemAviso = t
                quadroNovo = true
            }
            const algoAndando =
                [cena, chamas, velas, radio, corDoRadio, ...coresDosLeds, ...leds, ...acenos].some((coisa) => coisa.andando(t)) ||
                desejadoRef.current.destaque !== null
            if (!quadroNovo && !precisaDesenhar && !(video.paused && algoAndando)) return
            if (quadroNovo || !jaMostrou) enviar('uVideo', video)
            quadroNovo = false
            precisaDesenhar = false
            desenhar(t)
        }
        pedidoDoLaco = requestAnimationFrame(laco)

        return () => {
            cancelado = true
            cancelAnimationFrame(pedidoDoLaco)
            if (temQuadroDoVideo && pedidoDoVideo) video.cancelVideoFrameCallback(pedidoDoVideo)
            observador.disconnect()
            // limpa o que criou, mas NÃO desliga o WebGL do canvas: o React (modo estrito, em desenvolvimento) monta,
            // desmonta e monta de novo o mesmo canvas, e um WebGL desligado não volta
            Object.values(texturas).forEach((textura) => gl.deleteTexture(textura))
            gl.deleteBuffer(retangulo)
            gl.deleteProgram(programa)
        }
    }, [])

    return <canvas ref={canvasRef} className='cena-apagada-gl' aria-hidden='true' />
}

export default CenaApagadaGL
