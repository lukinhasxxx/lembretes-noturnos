import { useEffect, useRef, useState } from 'react'
import { useSistemaTablet } from '../../contexts/SistemaTablet'
import { TEMAS } from '../../hooks/useTemaSistema'
import TransicaoTema from './TransicaoTema'
import TransicaoCyber, { GLITCH_MS, VARREDURA_MS } from './TransicaoCyber'
import TransicaoPixel, { ENTRANDO_NO_PIXEL, SAINDO_DO_PIXEL } from './TransicaoPixel'
import DialogoModoTerminal from './DialogoModoTerminal'

// clique na lua: quanto a penumbra segura antes do raio, e quanto o raio + o sumiço da penumbra duram
const ATRASO_ANTES_DO_RAIO_MS = 400
const DURACAO_RAIO_MS = 750

// Troca de tema com a passagem de cada um (raio da lua, glitch do CyberOS, blocos do PixelOS). Usado pelos botões
// dos temas no Config (BotaoTema) e pelos arquivos .tema da pasta Sistema (apps Arquivos e Terminal, pelo useAbrirArquivo).
// transicoes: as camadas das passagens (vão por portal para a tela do tablet); quem usa o hook desenha elas.
// faseTransicao/faseCyber e os set: para o hover dos botões (penumbra da lua, interferência do logo)
// TTY (o tema sem interface): antes de entrar, a caixa "Gostaria de prosseguir?"; entrar e sair reiniciam o tablet
// (o boot já sai no tema novo). Qualquer troca vinda de dentro do TTY é uma saída
export const useTrocaDeTema = () => {
    const { tema, setTema, telaDoModal, reiniciarSistema, temaAntesDoTerminal } = useSistemaTablet()
    // a caixa de confirmação do TTY aberta
    const [perguntandoTerminal, setPerguntandoTerminal] = useState(false)

    // passagem para o noturno na tela toda (ver TransicaoTema.js): null | 'penumbra' | 'carregando' | 'raio'
    const [faseTransicao, setFaseTransicao] = useState(null)
    // ponto de onde o raio sai, dentro da tela do tablet (array novo a cada clique = raio novo)
    const [origemRaio, setOrigemRaio] = useState(null)
    // entrando ou saindo do PixelOS: { para: o tema novo, pixelandoMs, despixelandoMs } (null = sem troca)
    const [trocaPixel, setTrocaPixel] = useState(null)
    // volta para o CyberOS (ver TransicaoCyber.js): null | 'interferencia' | 'glitch' | 'varredura'
    const [faseCyber, setFaseCyber] = useState(null)
    const timersTransicao = useRef([])
    const aplicandoTema = faseTransicao === 'carregando' || faseTransicao === 'raio'
    const aplicandoCyber = faseCyber === 'glitch' || faseCyber === 'varredura'
    const ocupado = aplicandoTema || aplicandoCyber || trocaPixel !== null
    // para onde o glitch leva: o CyberOS ou o Personalizado (os dois entram do mesmo jeito)
    const [alvoDoGlitch, setAlvoDoGlitch] = useState(TEMAS.padrao)
    const indoPara = aplicandoTema ? TEMAS.noturno : aplicandoCyber ? alvoDoGlitch : trocaPixel?.para ?? null

    useEffect(() => () => timersTransicao.current.forEach(clearTimeout), [])

    // centro de um elemento nas coordenadas da tela do tablet (o modal pode estar escalado, daí a divisão)
    const centroNaTela = (elemento) => {
        const caixaTela = telaDoModal.getBoundingClientRect()
        const escala = caixaTela.width / telaDoModal.offsetWidth || 1
        const caixa = elemento.getBoundingClientRect()
        return [
            (caixa.left + caixa.width / 2 - caixaTela.left) / escala,
            (caixa.top + caixa.height / 2 - caixaTela.top) / escala,
        ]
    }

    // saindo do PixelOS: o tema novo entra com a animação dele (raio da lua, holograma do CyberOS) e a tela, que
    // começa em blocos, só despixela rápido (ver TransicaoPixel.js)
    const despixelarSaindo = (paraOTema) => setTrocaPixel({ para: paraOTema, ...SAINDO_DO_PIXEL })

    // troca reiniciando o tablet: entrar no TTY (depois do "Sim") ou sair dele
    const reiniciarNoTema = (temaNovo) => {
        setPerguntandoTerminal(false)
        setTema(temaNovo)
        reiniciarSistema(temaNovo)
    }
    // o startx: volta para o tema com interface de antes
    const sairDoTerminal = () => reiniciarNoTema(temaAntesDoTerminal)

    // noturno: segura a penumbra ~0.4 s, aí o raio (saindo de origem: o botão ou o arquivo clicado) e o tema de
    // verdade, e a penumbra some
    const aplicarNoturno = (origem) => {
        if (tema === TEMAS.terminal) return reiniciarNoTema(TEMAS.noturno)
        if (tema === TEMAS.noturno || ocupado) return
        const vindoDoPixel = tema === TEMAS.pixel
        const pontoDoRaio = centroNaTela(origem)
        setFaseTransicao('carregando')
        timersTransicao.current = [
            setTimeout(() => {
                setOrigemRaio(pontoDoRaio)
                setFaseTransicao('raio')
                setTema(TEMAS.noturno)
                if (vindoDoPixel) despixelarSaindo(TEMAS.noturno)
            }, ATRASO_ANTES_DO_RAIO_MS),
            setTimeout(() => setFaseTransicao(null), ATRASO_ANTES_DO_RAIO_MS + DURACAO_RAIO_MS),
        ]
    }

    // CyberOS (e o Personalizado): a imagem falha (glitch), o tema troca no auge e uma linha de varredura desce a tela
    const entrarComGlitch = (alvo) => {
        if (tema === TEMAS.terminal) return reiniciarNoTema(alvo)
        if (ocupado || tema === alvo) return
        const vindoDoPixel = tema === TEMAS.pixel
        setAlvoDoGlitch(alvo)
        setFaseTransicao(null)
        setFaseCyber('glitch')
        timersTransicao.current = [
            setTimeout(() => {
                setTema(alvo)
                setFaseCyber('varredura')
                if (vindoDoPixel) despixelarSaindo(alvo)
            }, GLITCH_MS),
            setTimeout(() => setFaseCyber(null), GLITCH_MS + VARREDURA_MS),
        ]
    }
    const voltarAoCyber = () => entrarComGlitch(TEMAS.padrao)
    const aplicarPersonalizado = () => entrarComGlitch(TEMAS.personalizado)

    // PixelOS: a tela pixela, o tema troca no auge e ela despixela
    const aplicarPixel = () => {
        if (tema === TEMAS.terminal) return reiniciarNoTema(TEMAS.pixel)
        if (ocupado || tema === TEMAS.pixel) return
        // a penumbra do hover na lua (ou a interferência do logo) sai: quem cobre a tela agora são os blocos
        setFaseTransicao(null)
        setFaseCyber(null)
        setTrocaPixel({ para: TEMAS.pixel, ...ENTRANDO_NO_PIXEL })
    }

    // TTY: só pergunta (o "Sim" da caixa é que reinicia nele)
    const aplicarTerminal = () => {
        if (tema !== TEMAS.terminal && !ocupado) setPerguntandoTerminal(true)
    }

    // qualquer tema pelo nome (origem: elemento de onde sai o raio do noturno)
    const aplicarTema = (temaNovo, origem) => {
        if (temaNovo === TEMAS.terminal) aplicarTerminal()
        else if (temaNovo === TEMAS.noturno) aplicarNoturno(origem)
        else if (temaNovo === TEMAS.pixel) aplicarPixel()
        else if (temaNovo === TEMAS.personalizado) aplicarPersonalizado()
        else voltarAoCyber()
    }

    const transicoes = (
        <>
            <TransicaoTema tela={telaDoModal} fase={faseTransicao} origemRaio={origemRaio} />
            <TransicaoCyber tela={telaDoModal} fase={faseCyber} />
            <TransicaoPixel
                tela={telaDoModal}
                ativa={trocaPixel !== null}
                pixelandoMs={trocaPixel?.pixelandoMs}
                despixelandoMs={trocaPixel?.despixelandoMs}
                aoTrocar={() => setTema(trocaPixel.para)}
                aoTerminar={() => setTrocaPixel(null)}
            />
            <DialogoModoTerminal
                tela={telaDoModal}
                aberto={perguntandoTerminal}
                aoConfirmar={() => reiniciarNoTema(TEMAS.terminal)}
                aoCancelar={() => setPerguntandoTerminal(false)}
            />
        </>
    )

    return {
        tema, ocupado, indoPara, faseTransicao, setFaseTransicao, faseCyber, setFaseCyber,
        aplicarNoturno, voltarAoCyber, aplicarPixel, aplicarTerminal, aplicarPersonalizado, aplicarTema, sairDoTerminal, transicoes,
    }
}
