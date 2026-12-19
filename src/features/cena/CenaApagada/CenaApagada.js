import './CenaApagada.css'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { CENA } from '../cena.config'
import CenaApagadaGL from './CenaApagadaGL'
import { CORES_DOS_LEDS, FOTO_APAGADA, LUZ_DO_RADIO, LUZ_DOS_FUROS_DO_RADIO, DESLOCAMENTO_DOS_FUROS, LUZES_DE_LED, LUZ_DAS_VELAS, MACIEZ_DAS_LANTERNAS, MACIEZ_DO_RECORTE, RECORTE_DA_CIDADE, RECORTE_DAS_LANTERNAS, TABLET_NO_ESCURO, BRILHO_DA_TELA, TELA_DA_MESA_A_MAIS } from './cenaApagada.config'

// Cena apagada (teste): por cima do vídeo, a foto da varanda apagada com a cidade recortada (a cidade continua
// sendo o vídeo, viva). Por cima dela, as luzes de LED: cada uma é o mapa de luz dela pintado na cor escolhida e
// SOMADO à cena (como luz de verdade). Precisa ficar entre os primeiros filhos do <Palco>: abaixo do rádio, do
// tablet e do mural.
// Teste de desempenho: com ?gl no endereço, a foto, os buracos, os LEDs e as velas são desenhados pela placa de vídeo
// (CenaApagadaGL), num desenho só; sem WebGL no navegador, volta para as camadas.
const pedeGL = new URLSearchParams(window.location.search).has('gl')

const CenaApagada = ({ radioLigado, corRadio }) => {
    const [usarGL, setUsarGL] = useState(pedeGL)
    const [apagada, setApagada] = useState(false)
    const [ledsLigados, setLedsLigados] = useState([])
    // teste: comparar a luz nova do rádio (mapa de luz) com a antiga (a sombra colorida feita à mão)
    const [luzDoRadioNova, setLuzDoRadioNova] = useState(true)
    // teste: acender/apagar as velas e lanternas (com elas apagadas, a foto cobre o recorte)
    const [velasAcesas, setVelasAcesas] = useState(true)
    const [corDosLeds, setCorDosLeds] = useState(CORES_DOS_LEDS[CORES_DOS_LEDS.length - 1].cor)

    // o rádio e o tablet ficam fora da foto (são desenhados por cima dela), então escurecem junto pelo CSS
    useEffect(() => {
        document.body.classList.toggle('com-cena-apagada', apagada)
        return () => document.body.classList.remove('com-cena-apagada')
    }, [apagada])

    // o tablet: os números vão para o CSS (CenaApagada.css) como variáveis do body
    // brilhoDaTela: em % (BRILHO_DA_TELA); vira o brilho da tela do modal e, um pouco mais forte, da tela da mesa
    const [brilhoDaTela, setBrilhoDaTela] = useState(BRILHO_DA_TELA.padrao)
    useEffect(() => {
        const { minimo, maximo, brilhoNoMinimo, brilhoNoMaximo } = BRILHO_DA_TELA
        const quanto = (brilhoDaTela - minimo) / (maximo - minimo) // 0 no mínimo, 1 no máximo
        const brilhoDoModal = brilhoNoMinimo + quanto * (brilhoNoMaximo - brilhoNoMinimo)
        const aMaisNaMesa = TELA_DA_MESA_A_MAIS.noMinimo + quanto * (TELA_DA_MESA_A_MAIS.noMaximo - TELA_DA_MESA_A_MAIS.noMinimo)
        document.body.classList.add('com-brilho-da-tela')
        document.body.style.setProperty('--tablet-corpo-no-escuro', TABLET_NO_ESCURO.corpo)
        document.body.style.setProperty('--brilho-da-tela', brilhoDoModal)
        // a tela da mesa é uma cópia da do modal (já com o brilho dela), então aqui vai só o "a mais"
        document.body.style.setProperty('--tela-da-mesa-a-mais', 1 + aMaisNaMesa)
        return () => {
            document.body.classList.remove('com-brilho-da-tela')
            document.body.style.removeProperty('--tablet-corpo-no-escuro')
            document.body.style.removeProperty('--brilho-da-tela')
            document.body.style.removeProperty('--tela-da-mesa-a-mais')
        }
    }, [brilhoDaTela])

    // com a luz nova, a sombra colorida antiga do rádio some (ver CenaApagada.css)
    useEffect(() => {
        document.body.classList.toggle('com-luz-do-radio-nova', luzDoRadioNova)
        return () => document.body.classList.remove('com-luz-do-radio-nova')
    }, [luzDoRadioNova])

    const alternarLed = (id) => setLedsLigados((atuais) => (atuais.includes(id) ? atuais.filter((led) => led !== id) : [...atuais, id]))
    const resetar = () => {
        setApagada(false)
        setLedsLigados([])
        setVelasAcesas(true)
    }
    // teste: todos os LEDs e as velas de uma vez (o rádio fica de fora, ele acende com o próprio botão)
    const acenderTudo = () => {
        setLedsLigados(LUZES_DE_LED.map((luz) => luz.id))
        setVelasAcesas(true)
    }
    // teste: desliga só os LEDs e as velas (a cena e o rádio ficam como estão)
    const apagarTudo = () => {
        setLedsLigados([])
        setVelasAcesas(false)
    }

    return (
        <>
            {usarGL ? (
                <CenaApagadaGL
                    apagada={apagada}
                    ledsLigados={ledsLigados}
                    corDosLeds={corDosLeds}
                    velasAcesas={velasAcesas}
                    radioAceso={radioLigado && luzDoRadioNova}
                    corRadio={corRadio}
                    aoFalhar={() => setUsarGL(false)}
                />
            ) : (
                <>
                    <svg
                        className='cena-apagada'
                        viewBox={`0 0 ${CENA.largura} ${CENA.altura}`}
                        preserveAspectRatio='none'
                        aria-hidden='true'
                    >
                        <defs>
                            <filter id='cena-apagada-maciez' x='-5%' y='-5%' width='110%' height='110%'>
                                <feGaussianBlur stdDeviation={MACIEZ_DO_RECORTE} />
                            </filter>
                            {/* a lanterna é pequena: a área do desfoque precisa ser bem maior que ela, senão a borda fica dura */}
                            <filter id='cena-apagada-maciez-lanterna' x='-50%' y='-50%' width='200%' height='200%'>
                                <feGaussianBlur stdDeviation={MACIEZ_DAS_LANTERNAS} />
                            </filter>
                            {/* o recorte que esmaece: preto (buraco) em cima, branco (foto) embaixo */}
                            {RECORTE_DAS_LANTERNAS.filter(({ esmaece }) => esmaece).map(({ id, esmaece }) => (
                                <linearGradient key={id} id={`cena-apagada-esmaece-${id}`} gradientUnits='userSpaceOnUse' x1='0' y1={esmaece.de} x2='0' y2={esmaece.ate}>
                                    <stop offset='0' stopColor='#000' />
                                    <stop offset='1' stopColor='#fff' />
                                </linearGradient>
                            ))}
                            {/* branco = foto apagada aparece; preto = buraco, aparece o vídeo (a cidade) */}
                            <mask id='cena-apagada-recorte' maskUnits='userSpaceOnUse' x='0' y='0' width={CENA.largura} height={CENA.altura}>
                                <rect width={CENA.largura} height={CENA.altura} fill='#fff' />
                                <polygon points={RECORTE_DA_CIDADE.map((ponto) => ponto.join(',')).join(' ')} fill='#000' filter='url(#cena-apagada-maciez)' />
                                {RECORTE_DAS_LANTERNAS.map(({ id, pontos, esmaece }) => (
                                    <polygon
                                        key={id}
                                        points={pontos.map((ponto) => ponto.join(',')).join(' ')}
                                        className={`cena-apagada-recorte-da-chama ${velasAcesas ? 'acesa' : ''}`}
                                        fill={esmaece ? `url(#cena-apagada-esmaece-${id})` : '#000'}
                                        filter='url(#cena-apagada-maciez-lanterna)'
                                    />
                                ))}
                            </mask>
                        </defs>

                        <image
                            className={`cena-apagada-foto ${apagada ? 'visivel' : ''}`}
                            href={process.env.PUBLIC_URL + FOTO_APAGADA}
                            width={CENA.largura}
                            height={CENA.altura}
                            preserveAspectRatio='none'
                            mask='url(#cena-apagada-recorte)'
                        />
                    </svg>

                    {/* cada luz: a cor escolhida, recortada pelo mapa de luz (onde a luz bate) */}
                    {LUZES_DE_LED.map((luz) => (
                        <div
                            key={luz.id}
                            className={`luz-de-led ${ledsLigados.includes(luz.id) ? 'ligada' : ''}`}
                            style={{ '--cor-do-led': corDosLeds, '--mapa-da-luz': `url(${process.env.PUBLIC_URL + luz.mapa})`, '--forca-do-led': luz.forca ?? 1 }}
                            aria-hidden='true'
                        />
                    ))}

                    {/* a luz das velas em volta: só com a cena apagada (acesa, o vídeo já tem a luz delas) */}
                    <div
                        className={`luz-de-led luz-das-velas ${apagada && velasAcesas ? 'ligada' : ''}`}
                        style={{ '--cor-do-led': LUZ_DAS_VELAS.cor, '--mapa-da-luz': `url(${process.env.PUBLIC_URL + LUZ_DAS_VELAS.mapa})`, '--forca-do-led': LUZ_DAS_VELAS.forca }}
                        aria-hidden='true'
                    />
                </>
            )}

            {/* a luz do rádio: acende com ele, na cor dele (no WebGL ela é desenhada lá) */}
            {!usarGL && (
                <div
                    className={`luz-de-led luz-do-radio ${radioLigado && luzDoRadioNova ? 'ligada' : ''}`}
                    style={{ '--cor-do-led': corRadio, '--mapa-da-luz': `url(${process.env.PUBLIC_URL + LUZ_DO_RADIO})` }}
                    aria-hidden='true'
                />
            )}
            {/* a IA acendeu um furo só, um pouco abaixo dos furos do rádio do site: o mesmo brilho vai para cada furo */}
            {DESLOCAMENTO_DOS_FUROS.map(([dx, dy]) => (
                <div
                    key={`${dx},${dy}`}
                    className={`luz-de-led luz-do-radio luz-dos-furos-do-radio ${radioLigado && luzDoRadioNova ? 'ligada' : ''}`}
                    style={{
                        '--cor-do-led': corRadio,
                        '--mapa-da-luz': `url(${process.env.PUBLIC_URL + LUZ_DOS_FUROS_DO_RADIO.mapa})`,
                        left: `calc(${LUZ_DOS_FUROS_DO_RADIO.x + dx} * var(--px-arte))`,
                        top: `calc(${LUZ_DOS_FUROS_DO_RADIO.y + dy} * var(--px-arte))`,
                        width: `calc(${LUZ_DOS_FUROS_DO_RADIO.largura} * var(--px-arte))`,
                        height: `calc(${LUZ_DOS_FUROS_DO_RADIO.altura} * var(--px-arte))`,
                    }}
                    aria-hidden='true'
                />
            ))}

            {/* controles provisórios do teste, fora do palco (ele tem transform e cortaria um position: fixed) */}
            {createPortal(
                <div className='cena-apagada-controles'>
                    <button type='button' className={apagada ? 'ligado' : ''} onClick={() => setApagada((atual) => !atual)}>
                        {apagada ? 'Acender' : 'Apagar'}
                    </button>
                    {LUZES_DE_LED.map((luz) => (
                        <button
                            key={luz.id}
                            type='button'
                            className={ledsLigados.includes(luz.id) ? 'ligado' : ''}
                            onClick={() => alternarLed(luz.id)}
                        >
                            {ledsLigados.includes(luz.id) ? `Desligar ${luz.nome}` : `Ligar ${luz.nome}`}
                        </button>
                    ))}
                    <button type='button' className={velasAcesas ? 'ligado' : ''} onClick={() => setVelasAcesas((atual) => !atual)}>
                        {velasAcesas ? 'Apagar velas' : 'Acender velas'}
                    </button>
                    <button type='button' className={luzDoRadioNova ? 'ligado' : ''} onClick={() => setLuzDoRadioNova((atual) => !atual)}>
                        {luzDoRadioNova ? 'Rádio: luz nova' : 'Rádio: luz antiga'}
                    </button>
                    <label className='cena-apagada-faixa'>
                        Brilho da tela
                        <input
                            type='range'
                            min={BRILHO_DA_TELA.minimo}
                            max={BRILHO_DA_TELA.maximo}
                            step='5'
                            value={brilhoDaTela}
                            onChange={(evento) => setBrilhoDaTela(Number(evento.target.value))}
                        />
                        {brilhoDaTela}%
                    </label>
                    {CORES_DOS_LEDS.map(({ id, nome, cor }) => (
                        <button
                            key={id}
                            type='button'
                            className={`cena-apagada-cor ${corDosLeds === cor ? 'escolhida' : ''}`}
                            style={{ '--cor': cor }}
                            title={nome}
                            aria-label={nome}
                            onClick={() => setCorDosLeds(cor)}
                        />
                    ))}
                    <span className='cena-apagada-faixa'>{usarGL ? 'modo: WebGL' : 'modo: camadas'}</span>
                    <button type='button' onClick={resetar}>Resetar</button>
                    <button type='button' onClick={acenderTudo}>Acender tudo</button>
                    <button type='button' onClick={apagarTudo}>Apagar tudo</button>
                </div>,
                document.body,
            )}
        </>
    )
}

export default CenaApagada
