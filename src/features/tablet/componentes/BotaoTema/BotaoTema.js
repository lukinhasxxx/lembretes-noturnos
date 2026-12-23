import './BotaoTema.css'
import { useState } from 'react'
import { NOME_SISTEMA_POR_TEMA, SISTEMA } from '../../tablet.config'
import LogoSistema from '../../sistema/LogoSistema/LogoSistema'
import { TEMAS } from '../../hooks/useTemaSistema'
import LuaEclipse from './LuaEclipse'
import ChoqueLua from './ChoqueLua'
import IconePixel from './IconePixel'
import { useTrocaDeTema } from './useTrocaDeTema'
import { useInstalados } from '../Loja/instalados'

// Botões dos temas, só com o ícone de cada um: o logo do CyberOS (tema padrão), a lua em eclipse do NightOS e a
// janela com o sol do PixelOS. O do tema ativo fica aceso. Hover na lua anima (~2 s, com o choquezinho em volta e
// a penumbra na tela) e volta sozinho ao tirar o mouse; clique liga o tema noturno. Hover na janela: o sol sobe e
// ela despixela; clique: o anel enche, a tela pixela, o tema vira o PixelOS e ela despixela (TransicaoPixel.js).
// Saindo do PixelOS, o tema novo entra com a animação dele e a tela só despixela, rápido. O 1º boot depois de
// entrar ou sair do PixelOS ainda
// mostra a passagem pixelada (ver PassagemPixel.js).
// O quarto é o TTY (o ">_"): o tablet sem interface. Ele pergunta antes e reinicia (ver useTrocaDeTema).
const BotaoTema = () => {
    // a troca em si (e as passagens de cada tema) fica no useTrocaDeTema, que os arquivos .tema também usam
    const {
        tema, ocupado, indoPara, setFaseTransicao, setFaseCyber,
        aplicarNoturno, voltarAoCyber, aplicarPixel, aplicarTerminal, aplicarPersonalizado, transicoes,
    } = useTrocaDeTema()
    // o 5º (Personalizado) só aparece depois de instalado pela Loja
    const personalizadoInstalado = Boolean(useInstalados().tema_personalizado)
    const [mouseNaLua, setMouseNaLua] = useState(false)
    const [mouseNaJanela, setMouseNaJanela] = useState(false)
    // muda a cada entrada do mouse: sorteia arcos novos para o choque
    const [sementeChoque, setSementeChoque] = useState(0)
    // o botão aceso: o do tema que está entrando, ou o do tema atual
    const acesoNo = indoPara ?? tema

    // mouse no logo (fora do CyberOS): a interferência chega, como a penumbra da lua
    const entrarNoLogo = () => {
        if (tema !== TEMAS.padrao && !ocupado) setFaseCyber('interferencia')
    }
    const sairDoLogo = () => setFaseCyber(fase => (fase === 'interferencia' ? null : fase))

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

            {/* TTY (sem interface): o prompt ">_". Clicar pergunta antes (a caixa reinicia o tablet só com texto) */}
            <button
                type='button'
                className={`botao-tema botao-tema-terminal ${acesoNo === TEMAS.terminal ? 'ligado' : ''}`}
                aria-label={NOME_SISTEMA_POR_TEMA.terminal}
                title={`${NOME_SISTEMA_POR_TEMA.terminal} (sem interface)`}
                onClick={aplicarTerminal}
            >
                <span className='botao-tema-prompt' aria-hidden='true'>&gt;<i>_</i></span>
            </button>

            {/* Personalizado (vem da Loja): a paleta. Escolhido, o Config mostra o botão Personalizar */}
            {personalizadoInstalado && (
                <button
                    type='button'
                    className={`botao-tema botao-tema-personalizado ${acesoNo === TEMAS.personalizado ? 'ligado' : ''}`}
                    aria-label={NOME_SISTEMA_POR_TEMA.personalizado}
                    title={`${NOME_SISTEMA_POR_TEMA.personalizado} (Personalizado)`}
                    onClick={aplicarPersonalizado}
                >
                    <svg className='botao-tema-paleta' viewBox='0 0 24 24' aria-hidden='true'>
                        <path d='M12 3a9 9 0 1 0 0 18c1.2 0 1.8-.8 1.8-1.7 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-1 .8-1.7 1.7-1.7H16.6A4.4 4.4 0 0 0 21 10.8C21 6.5 17 3 12 3z' />
                        <circle cx='7.5' cy='11' r='1.4' style={{ fill: '#ff79c6', stroke: 'none' }} />
                        <circle cx='10' cy='7' r='1.4' style={{ fill: '#8be9fd', stroke: 'none' }} />
                        <circle cx='14.5' cy='7' r='1.4' style={{ fill: '#50fa7b', stroke: 'none' }} />
                        <circle cx='17' cy='10.5' r='1.4' style={{ fill: '#f1fa8c', stroke: 'none' }} />
                    </svg>
                </button>
            )}

            {transicoes}
        </div>
    )
}

export default BotaoTema
