import './BotaoTema.css'
import { useEffect, useRef, useState } from 'react'
import { useSistemaTablet } from '../../contexts/SistemaTablet'
import { NOME_SISTEMA_POR_TEMA, SISTEMA } from '../../tablet.config'
import LogoSistema from '../../sistema/LogoSistema/LogoSistema'
import { TEMAS } from '../../hooks/useTemaSistema'
import LuaEclipse from './LuaEclipse'
import ChoqueLua from './ChoqueLua'
import TransicaoTema from './TransicaoTema'
import TransicaoCyber, { GLITCH_MS, VARREDURA_MS } from './TransicaoCyber'
import IconePixel from './IconePixel'
import TransicaoPixel, { ENTRANDO_NO_PIXEL, SAINDO_DO_PIXEL } from './TransicaoPixel'
import { FiltroPixelar } from '../../sistema/TelaBoot/PixelarTela'

// clique na lua: quanto a penumbra segura antes do raio, e quanto o raio + o sumiço da penumbra duram
const ATRASO_ANTES_DO_RAIO_MS = 400
const DURACAO_RAIO_MS = 750

// Botões dos temas, só com o ícone de cada um: o logo do CyberOS (tema padrão), a lua em eclipse do NightOS e a
// janela com o sol do PixelOS. O do tema ativo fica aceso. Hover na lua anima (~2 s, com o choquezinho em volta e
// a penumbra na tela) e volta sozinho ao tirar o mouse; clique liga o tema noturno. Hover na janela: o sol sobe e
// ela despixela; clique: o anel enche, a tela pixela, o tema vira o PixelOS e ela despixela (TransicaoPixel.js).
// Saindo do PixelOS, o tema novo entra com a animação dele e a tela só despixela, rápido. O 1º boot depois de
// entrar ou sair do PixelOS ainda
// mostra a passagem pixelada (ver PassagemPixel.js).
const BotaoTema = () => {
    const { tema, setTema, telaDoModal } = useSistemaTablet()
    const [mouseNaLua, setMouseNaLua] = useState(false)
    const [mouseNaJanela, setMouseNaJanela] = useState(false)
    // muda a cada entrada do mouse: sorteia arcos novos para o choque
    const [sementeChoque, setSementeChoque] = useState(0)

    // passagem para o noturno na tela toda (ver TransicaoTema.js): null | 'penumbra' | 'carregando' | 'raio'
    const [faseTransicao, setFaseTransicao] = useState(null)
    // ponto da lua dentro da tela do tablet, de onde o raio sai (array novo a cada clique = raio novo)
    const [origemRaio, setOrigemRaio] = useState(null)
    // entrando ou saindo do PixelOS: { para: o tema novo, pixelandoMs, despixelandoMs } (null = sem troca)
    const [trocaPixel, setTrocaPixel] = useState(null)
    // volta para o CyberOS (ver TransicaoCyber.js): null | 'interferencia' | 'glitch' | 'varredura'
    const [faseCyber, setFaseCyber] = useState(null)
    const timersTransicao = useRef([])
    const aplicandoTema = faseTransicao === 'carregando' || faseTransicao === 'raio'
    const aplicandoCyber = faseCyber === 'glitch' || faseCyber === 'varredura'
    const ocupado = aplicandoTema || aplicandoCyber || trocaPixel !== null
    const indoPara = aplicandoTema ? TEMAS.noturno : aplicandoCyber ? TEMAS.padrao : trocaPixel?.para ?? null
    // o botão aceso: o do tema que está entrando, ou o do tema atual
    const acesoNo = indoPara ?? tema

    useEffect(() => () => timersTransicao.current.forEach(clearTimeout), [])

    // centro do botão nas coordenadas da tela do tablet (o modal pode estar escalado, daí a divisão)
    const centroNaTela = (botao) => {
        const caixaTela = telaDoModal.getBoundingClientRect()
        const escala = caixaTela.width / telaDoModal.offsetWidth || 1
        const caixaBotao = botao.getBoundingClientRect()
        return [
            (caixaBotao.left + caixaBotao.width / 2 - caixaTela.left) / escala,
            (caixaBotao.top + caixaBotao.height / 2 - caixaTela.top) / escala,
        ]
    }

    // clique na lua: segura a penumbra ~0.4 s, aí o raio e o tema de verdade, e a penumbra some
    const aplicarNoturno = (botao) => {
        if (tema === TEMAS.noturno || ocupado) return
        const vindoDoPixel = tema === TEMAS.pixel
        const origem = centroNaTela(botao)
        setFaseTransicao('carregando')
        timersTransicao.current = [
            setTimeout(() => {
                setOrigemRaio(origem)
                setFaseTransicao('raio')
                setTema(TEMAS.noturno)
                if (vindoDoPixel) despixelarSaindo(TEMAS.noturno)
            }, ATRASO_ANTES_DO_RAIO_MS),
            setTimeout(() => setFaseTransicao(null), ATRASO_ANTES_DO_RAIO_MS + DURACAO_RAIO_MS),
        ]
    }

    // logo do CyberOS: a imagem falha (glitch), o tema troca no auge e uma linha de varredura desce a tela
    const voltarAoCyber = () => {
        if (ocupado || tema === TEMAS.padrao) return
        const vindoDoPixel = tema === TEMAS.pixel
        setFaseTransicao(null)
        setFaseCyber('glitch')
        timersTransicao.current = [
            setTimeout(() => {
                setTema(TEMAS.padrao)
                setFaseCyber('varredura')
                if (vindoDoPixel) despixelarSaindo(TEMAS.padrao)
            }, GLITCH_MS),
            setTimeout(() => setFaseCyber(null), GLITCH_MS + VARREDURA_MS),
        ]
    }

    // mouse no logo (fora do CyberOS): a interferência chega, como a penumbra da lua
    const entrarNoLogo = () => {
        if (tema !== TEMAS.padrao && !ocupado) setFaseCyber('interferencia')
    }
    const sairDoLogo = () => setFaseCyber(fase => (fase === 'interferencia' ? null : fase))

    // saindo do PixelOS: o tema novo entra com a animação dele (raio da lua, holograma do CyberOS) e a tela, que
    // começa em blocos, só despixela rápido (ver TransicaoPixel.js)
    function despixelarSaindo(paraOTema) {
        setTrocaPixel({ para: paraOTema, ...SAINDO_DO_PIXEL })
    }

    // janela do PixelOS: o anel enche junto com a tela pixelando; o tema troca no auge e ela despixela
    const aplicarPixel = () => {
        if (ocupado || tema === TEMAS.pixel) return
        // a penumbra do hover na lua (ou a interferência do logo) sai: quem cobre a tela agora são os blocos
        setFaseTransicao(null)
        setFaseCyber(null)
        setTrocaPixel({ para: TEMAS.pixel, ...ENTRANDO_NO_PIXEL })
    }

    const entrarNaLua = () => {
        setMouseNaLua(true)
        setSementeChoque(semente => semente + 1)
        if (tema !== TEMAS.noturno && !ocupado) setFaseTransicao('penumbra')
    }

    const sairDaLua = () => {
        setMouseNaLua(false)
        // depois do clique a passagem segue sozinha, mesmo tirando o mouse
        setFaseTransicao(fase => (fase === 'penumbra' ? null : fase))
    }

    return (
        <div className='botao-tema-area'>
            {/* CyberOS (o tema padrão): só o logo, como a lua do noturno */}
            <button
                type='button'
                className={`botao-tema botao-tema-cyber ${acesoNo === TEMAS.padrao ? 'ligado' : ''}`}
                aria-label={SISTEMA.nome}
                title={SISTEMA.nome}
                onClick={voltarAoCyber}
                onMouseEnter={entrarNoLogo}
                onMouseLeave={sairDoLogo}
            >
                <LogoSistema className='botao-tema-logo' />
            </button>

            <button
                type='button'
                className={`botao-tema ${acesoNo === TEMAS.noturno ? 'ligado' : ''}`}
                aria-label={NOME_SISTEMA_POR_TEMA.noturno}
                title={NOME_SISTEMA_POR_TEMA.noturno}
                onClick={(evento) => aplicarNoturno(evento.currentTarget)}
                onMouseEnter={entrarNaLua}
                onMouseLeave={sairDaLua}
            >
                <LuaEclipse />
                <ChoqueLua semente={mouseNaLua ? sementeChoque : 0} />
            </button>

            <button
                type='button'
                className={`botao-tema botao-tema-pixel ${acesoNo === TEMAS.pixel ? 'ligado' : ''}`}
                aria-label={NOME_SISTEMA_POR_TEMA.pixel}
                title={NOME_SISTEMA_POR_TEMA.pixel}
                onClick={aplicarPixel}
                onMouseEnter={() => setMouseNaJanela(true)}
                onMouseLeave={() => setMouseNaJanela(false)}
            >
                <IconePixel aceso={mouseNaJanela || acesoNo === TEMAS.pixel} anelCheio={acesoNo === TEMAS.pixel} />
            </button>

            {/* PixelOS: os três ícones dos temas pixelados, com o brilho junto (BotaoTema.css) */}
            {tema === TEMAS.pixel && <FiltroPixelar id='filtro-icones-tema' bloco={3} sobra={30} />}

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
        </div>
    )
}

export default BotaoTema
