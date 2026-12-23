import './CenaApagada.css'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import CenaApagadaGL from './CenaApagadaGL'
import { useLuzesDaCasa } from '../LuzesDaCasa/LuzesDaCasa'
import { useSistemaTablet } from '../../tablet/contexts/SistemaTablet'
import { TEMAS } from '../../tablet/hooks/useTemaSistema'
import { useEstadoPersistido } from '../../../shared/hooks/useEstadoPersistido'
import { CORES_DOS_LEDS, LUZ_DOS_FUROS_DO_RADIO, DESLOCAMENTO_DOS_FUROS, LUZES_DE_LED, TABLET_NO_ESCURO, BRILHO_DA_TELA, TELA_DA_MESA_A_MAIS } from './cenaApagada.config'

// Cena apagada (teste): a varanda com as luzes da casa apagadas, a cidade e as chamas das velas continuando vivas
// (são o vídeo), e as luzes que a pessoa acende (LEDs, velas, rádio) SOMADAS à cena como luz de verdade.
// Tudo isso é desenhado pela placa de vídeo, num desenho só (CenaApagadaGL). Só os furinhos do rádio ficam fora,
// porque vão por cima da imagem do rádio. Precisa ficar entre os primeiros filhos do <Palco>: abaixo do rádio, do
// tablet e do mural.
// Sem WebGL no navegador, a cena fica normal (não tem o modo apagado). A versão antiga, de camadas, está no commit
// 75a7e67; ela não fica de reserva porque pesava demais (com tudo aceso, a placa ia a ~180 W).
// O que está aceso vem das luzes da casa (LuzesDaCasa): a barra de teste daqui e o app Varanda do tablet mexem nelas.

const CenaApagada = ({ radioLigado, corRadio }) => {
    const [semWebGL, setSemWebGL] = useState(false)
    const {
        apagada, ledsLigados, corDosLeds, coresDosLeds, velasAcesas, lentidao, luzEmDestaque,
        alternarCasa, alternarLed, escolherCorDosLeds, alternarVelas, acenderTudo, apagarTudo, resetar,
        aplicarCena, voltarPara, mexidasNaMao, brilhoDaTela,
    } = useLuzesDaCasa()

    // tema NightOS: na PRIMEIRA vez que a pessoa troca para ele, a casa "vai dormir" junto (cena Noite); ao sair
    // dele, a varanda volta como estava antes. Só na troca: abrir o site já no NightOS não mexe nas luzes.
    // Enquanto estiver nele, a pessoa pode mexer à vontade (o tema só dá o empurrão inicial).
    const { tema } = useSistemaTablet()
    const [jaMostrouANoite, setJaMostrouANoite] = useEstadoPersistido('varanda-noite-mostrada', false)
    const luzesAgoraRef = useRef(null)
    luzesAgoraRef.current = { apagada, ledsLigados, coresDosLeds, velasAcesas }
    const temaAnteriorRef = useRef(tema)
    const antesDaNoiteRef = useRef(null)
    const antesDoTerminalRef = useRef(null)
    // tema CyberOS: as luzes acesas dão chiados e raios de vez em quando, até a pessoa mexer nelas na mão.
    // Voltar para o CyberOS (vindo de outro tema) liga de novo.
    const mexidasAgoraRef = useRef(mexidasNaMao)
    mexidasAgoraRef.current = mexidasNaMao
    const [mexidasAoEntrarNoCyber, setMexidasAoEntrarNoCyber] = useState(mexidasNaMao)
    const comRaios = tema === TEMAS.padrao && mexidasNaMao === mexidasAoEntrarNoCyber
    useEffect(() => {
        const temaAnterior = temaAnteriorRef.current
        if (tema === temaAnterior) return
        temaAnteriorRef.current = tema
        // como as luzes ficam depois de sair do tema anterior (é delas que o próximo tema guarda a lembrança)
        let luzesDeAgora = luzesAgoraRef.current
        if (temaAnterior === TEMAS.noturno && antesDaNoiteRef.current) {
            luzesDeAgora = antesDaNoiteRef.current
            voltarPara(luzesDeAgora)
            antesDaNoiteRef.current = null
        }
        if (temaAnterior === TEMAS.terminal && antesDoTerminalRef.current) {
            // se a pessoa mexeu nas luzes enquanto estava no terminal, fica como ela deixou
            if (mexidasAgoraRef.current === antesDoTerminalRef.current.mexidas) {
                luzesDeAgora = antesDoTerminalRef.current.luzes
                voltarPara(luzesDeAgora)
            }
            antesDoTerminalRef.current = null
        }

        if (tema === TEMAS.padrao) setMexidasAoEntrarNoCyber(mexidasAgoraRef.current)
        if (tema === TEMAS.noturno && !jaMostrouANoite) {
            antesDaNoiteRef.current = luzesDeAgora
            // a primeira vez é especial: a casa vai dormindo no dobro do tempo
            aplicarCena('noite', 2, false)
            setJaMostrouANoite(true)
        }
        // TerminalOS (toda vez): o tablet fica só texto e a varanda apaga inteira junto, devagar. Ao sair, volta
        if (tema === TEMAS.terminal) {
            antesDoTerminalRef.current = { luzes: luzesDeAgora, mexidas: mexidasAgoraRef.current }
            voltarPara({ apagada: true, ledsLigados: [], velasAcesas: false, lentidao: 1.5 })
        }
    }, [tema, jaMostrouANoite, setJaMostrouANoite, aplicarCena, voltarPara])
    // abrir o site já no TerminalOS: a varanda também começa escura (o NightOS não faz isso; só na troca)
    useEffect(() => {
        if (temaAnteriorRef.current !== TEMAS.terminal) return
        antesDoTerminalRef.current = { luzes: luzesAgoraRef.current, mexidas: mexidasAgoraRef.current }
        voltarPara({ apagada: true, ledsLigados: [], velasAcesas: false })
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])
    // teste: comparar a luz nova do rádio (mapa de luz) com a antiga (a sombra colorida feita à mão)
    const [luzDoRadioNova, setLuzDoRadioNova] = useState(true)

    // o rádio e o tablet ficam fora da foto (são desenhados por cima dela), então escurecem junto pelo CSS
    // (--lentidao-das-luzes: o mesmo ritmo do WebGL; a cena Noite da 1ª vez é 2x mais lenta)
    useEffect(() => {
        document.body.style.setProperty('--lentidao-das-luzes', lentidao)
        document.body.classList.toggle('com-cena-apagada', apagada)
        return () => document.body.classList.remove('com-cena-apagada')
    }, [apagada, lentidao])
    useEffect(() => () => document.body.style.removeProperty('--lentidao-das-luzes'), [])

    // o tablet: os números vão para o CSS (CenaApagada.css) como variáveis do body
    // brilhoDaTela: em % (BRILHO_DA_TELA); vira o brilho da tela do modal e, um pouco mais forte, da tela da mesa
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

    return (
        <>
            {!semWebGL && (
                <CenaApagadaGL
                    apagada={apagada}
                    ledsLigados={ledsLigados}
                    coresDosLeds={coresDosLeds}
                    velasAcesas={velasAcesas}
                    radioAceso={radioLigado && luzDoRadioNova}
                    corRadio={corRadio}
                    lentidao={lentidao}
                    destaque={luzEmDestaque}
                    glitch={comRaios ? 'cyber' : null}
                    aoFalhar={() => setSemWebGL(true)}
                />
            )}

            {/* os furinhos do rádio: por cima da imagem dele. A IA acendeu um furo só, um pouco abaixo dos furos do
                rádio do site: o mesmo brilho vai para cada furo */}
            {DESLOCAMENTO_DOS_FUROS.map(([dx, dy]) => (
                <div
                    key={`${dx},${dy}`}
                    className={`luz-dos-furos-do-radio ${radioLigado && luzDoRadioNova ? 'ligada' : ''}`}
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
            {/* a barra de teste só existe rodando local (npm start) e com ?teste no endereço; no site publicado ela nem vai no código */}
            {process.env.NODE_ENV === 'development' && new URLSearchParams(window.location.search).has('teste') && createPortal(
                <div className='cena-apagada-controles'>
                    <button type='button' className={apagada ? 'ligado' : ''} onClick={alternarCasa}>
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
                    <button type='button' className={velasAcesas ? 'ligado' : ''} onClick={alternarVelas}>
                        {velasAcesas ? 'Apagar velas' : 'Acender velas'}
                    </button>
                    <button type='button' className={luzDoRadioNova ? 'ligado' : ''} onClick={() => setLuzDoRadioNova((atual) => !atual)}>
                        {luzDoRadioNova ? 'Rádio: luz nova' : 'Rádio: luz antiga'}
                    </button>
                    {CORES_DOS_LEDS.map(({ id, nome, cor }) => (
                        <button
                            key={id}
                            type='button'
                            className={`cena-apagada-cor ${corDosLeds === cor ? 'escolhida' : ''}`}
                            style={{ '--cor': cor }}
                            title={nome}
                            aria-label={nome}
                            onClick={() => escolherCorDosLeds(cor)}
                        />
                    ))}
                    <span className='cena-apagada-faixa'>{semWebGL ? 'sem WebGL: cena normal' : 'modo: WebGL'}</span>
                    <button type='button' onClick={resetar}>Resetar</button>
                    <button type='button' onClick={acenderTudo}>Acender tudo</button>
                    <button type='button' onClick={apagarTudo}>Apagar tudo</button>
                    {/* TESTE-TEMPORARIO-LOADING: apagar este botão depois (mostra a tela de carregamento como se a
                        internet estivesse lenta, uns 6 s; a tela fica no public/index.html) */}
                    <button
                        type='button'
                        onClick={() => window.testarCarregamento?.()}
                        style={{ fontSize: 18, fontWeight: 700, padding: '10px 18px', background: '#0b5cff', color: '#fff', border: '3px solid #fff' }}
                    >
                        TESTAR LOADING
                    </button>
                    {/* TESTE-TEMPORARIO-DICAS: apagar depois (zera as dicas do tablet, como quem nunca entrou) */}
                    <button
                        type='button'
                        onClick={() => {
                            ['lembretes-noturnos:dica-tablet-vista', 'lembretes-noturnos:tablet-vezes-aberto-piscando', 'celular-vezes-que-guardou-tablet']
                                .forEach((chave) => localStorage.removeItem(chave))
                            window.location.reload()
                        }}
                        style={{ fontSize: 18, fontWeight: 700, padding: '10px 18px', background: '#0a8f3c', color: '#fff', border: '3px solid #fff' }}
                    >
                        ZERAR DICAS DO TABLET
                    </button>
                    {/* TESTE-TEMPORARIO-NOITE: apagar este botão inteiro depois (esquece que a Noite já foi mostrada) */}
                    <button
                        type='button'
                        onClick={() => setJaMostrouANoite(false)}
                        style={{ fontSize: 18, fontWeight: 700, padding: '10px 18px', background: '#d60000', color: '#fff', border: '3px solid #fff' }}
                    >
                        TESTE TEMPORÁRIO: ZERAR 1ª VEZ DO NIGHTOS {jaMostrouANoite ? '(já mostrou)' : '(zerado ✓)'}
                    </button>
                </div>,
                document.body,
            )}
        </>
    )
}

export default CenaApagada
