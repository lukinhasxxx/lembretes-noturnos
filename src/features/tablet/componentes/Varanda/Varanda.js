import { useEffect, useState } from 'react'
import './Varanda.css'
import WindowBar from '../../sistema/WindowBar/WindowBar'
import { APPS } from '../../apps.config'
import { TEMAS } from '../../hooks/useTemaSistema'
import { useSistemaTablet } from '../../contexts/SistemaTablet'
import { useLuzesDaCasa } from '../../../cena/LuzesDaCasa/LuzesDaCasa'
import { CENAS_PRONTAS, CORES_DOS_LEDS, FOTO_APAGADA, LUZ_DAS_VELAS, LUZES_DE_LED } from '../../../cena/CenaApagada/cenaApagada.config'

const ARTE = { largura: 1920, altura: 1080 }
const imagem = (caminho) => process.env.PUBLIC_URL + caminho
// "LED sofá" → "Sofá" (no mapa e no cartão já se sabe que é LED)
const nomeCurto = (nome) => {
    const curto = nome.replace(/^LED /, '')
    return curto.charAt(0).toUpperCase() + curto.slice(1)
}

// a chavinha liga/desliga (a mesma em todos os cartões)
const Chave = () => <span className='varanda-chave' aria-hidden='true' />

// Varanda: o "app de casa inteligente" da varanda, em tela cheia. Mexe nas luzes de verdade da cena (LuzesDaCasa),
// que mudam atrás do tablet enquanto ele está aberto. Por enquanto só existe no teste da cena apagada (?apagado).
// Esquerda: a própria varanda em miniatura, com um pontinho em cada LED (padrão dos apps de casa com planta: tocar
// no aparelho do mapa mexe nele), e as cenas prontas embaixo. Direita: luz da casa e velas (cartões com chave, tocar
// em qualquer lugar do cartão liga/desliga) e o cartão dos LEDs, que mexe em TODOS ou no LED marcado no mapa.
// Pontinho: 1º toque marca o LED (e acende, se estava apagado); tocar de novo no marcado acende/apaga.
const Varanda = ({ fecharApp, minimizarApp, classeAnimacao }) => {
    const { tema } = useSistemaTablet()
    const {
        apagada, ledsLigados, coresDosLeds, corDosLeds, velasAcesas, cenaAtiva, luzEmDestaque,
        alternarCasa, alternarLed, alternarVelas, alternarTodosOsLeds, acenderTodosOsLeds, escolherCorDosLeds, escolherCorDoLed, aplicarCena,
        destacarLuz,
    } = useLuzesDaCasa()
    // o LED marcado no mapa (o cartão dos LEDs mexe só nele); null = todos
    const [marcado, setMarcado] = useState(null)

    // fechou o app com o mouse em cima de um pontinho: a luz para de piscar
    useEffect(() => () => destacarLuz(null), [destacarLuz])

    const casaAcesa = !apagada
    const ledsAcesos = ledsLigados.length > 0
    const ledMarcado = LUZES_DE_LED.find((luz) => luz.id === marcado)
    const marcadoAceso = ledMarcado && ledsLigados.includes(ledMarcado.id)
    // com a casa acesa as chamas aparecem sempre (são do vídeo): as velas ficam acesas e sem como apagar
    const velasNaTela = casaAcesa || velasAcesas

    const tocarNoPonto = (id) => {
        if (marcado !== id) {
            setMarcado(id)
            if (!ledsLigados.includes(id)) alternarLed(id)
            return
        }
        alternarLed(id)
    }

    return (
        <div className={`janela-varanda ${classeAnimacao}`}>
            <WindowBar fecharApp={fecharApp} minimizarApp={minimizarApp} idDoAppPraFechar='app_varanda' escura={tema === TEMAS.noturno}>
                <div className='varanda-titulo-janela'>
                    <img src={imagem(APPS.app_varanda.icone)} alt='' />
                    <p>Varanda</p>
                </div>
            </WindowBar>

            <div className='varanda-corpo'>
                <div className='varanda-esquerda'>
                    {/* a varanda em miniatura */}
                    <div className={`varanda-mapa ${casaAcesa ? 'casa-acesa' : ''}`}>
                        <img className='varanda-mapa-foto' src={imagem(FOTO_APAGADA)} alt='' draggable='false' />
                        {LUZES_DE_LED.map((luz) => (
                            <span
                                key={luz.id}
                                className={`varanda-mapa-luz ${ledsLigados.includes(luz.id) ? 'acesa' : ''}`}
                                style={{ '--mapa': `url(${imagem(luz.mapa)})`, '--forca': luz.forca ?? 1, '--cor-led': coresDosLeds[luz.id] }}
                                aria-hidden='true'
                            />
                        ))}
                        <span
                            className={`varanda-mapa-luz varanda-mapa-velas ${velasAcesas ? 'acesa' : ''}`}
                            style={{ '--mapa': `url(${imagem(LUZ_DAS_VELAS.mapa)})`, '--forca': LUZ_DAS_VELAS.forca, '--cor-led': LUZ_DAS_VELAS.cor }}
                            aria-hidden='true'
                        />

                        {LUZES_DE_LED.map((luz) => {
                            const acesa = ledsLigados.includes(luz.id)
                            const classes = ['varanda-ponto', acesa && 'acesa', marcado === luz.id && 'marcado', luzEmDestaque === luz.id && 'em-destaque']
                            return (
                                <button
                                    key={luz.id}
                                    type='button'
                                    aria-pressed={acesa}
                                    aria-label={luz.nome}
                                    className={classes.filter(Boolean).join(' ')}
                                    style={{
                                        left: `${(luz.ponto[0] / ARTE.largura) * 100}%`,
                                        top: `${(luz.ponto[1] / ARTE.altura) * 100}%`,
                                        '--cor-led': coresDosLeds[luz.id],
                                    }}
                                    onClick={() => tocarNoPonto(luz.id)}
                                    onMouseEnter={() => destacarLuz(luz.id)}
                                    onMouseLeave={() => destacarLuz(null)}
                                    onFocus={() => destacarLuz(luz.id)}
                                    onBlur={() => destacarLuz(null)}
                                >
                                    <span className='varanda-ponto-nome'>{nomeCurto(luz.nome)}</span>
                                </button>
                            )
                        })}
                    </div>

                    {/* cenas prontas: um toque troca tudo */}
                    <div className='varanda-cenas'>
                        {CENAS_PRONTAS.map((cena) => (
                            <button
                                key={cena.id}
                                type='button'
                                aria-pressed={cenaAtiva === cena.id}
                                className={`varanda-cena ${cenaAtiva === cena.id ? 'ativa' : ''}`}
                                style={{ '--fundo-cena': cena.fundo }}
                                onClick={() => aplicarCena(cena.id)}
                            >
                                <span className='varanda-cena-amostra' aria-hidden='true' />
                                {cena.nome}
                            </button>
                        ))}
                    </div>
                </div>

                <div className='varanda-lado'>
                    {/* luz da casa */}
                    <button
                        type='button'
                        role='switch'
                        aria-checked={casaAcesa}
                        className={`varanda-cartao varanda-bloco varanda-casa ${casaAcesa ? 'ligado' : ''}`}
                        onClick={alternarCasa}
                    >
                        <span className='varanda-icone' aria-hidden='true'>
                            <svg viewBox='0 0 24 24'>
                                <path d='M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z' />
                            </svg>
                        </span>
                        <span className='varanda-textos'>
                            <span className='varanda-rotulo'>Luz da casa</span>
                            <span className='varanda-estado'>{casaAcesa ? 'Acesa' : 'Apagada'}</span>
                        </span>
                        <Chave />
                    </button>

                    {/* as 9 chamas: um interruptor só; com a casa acesa ficam acesas (as chamas do vídeo aparecem) */}
                    <button
                        type='button'
                        role='switch'
                        aria-checked={velasNaTela}
                        disabled={casaAcesa}
                        title={casaAcesa ? 'Com a casa acesa as velas ficam acesas' : undefined}
                        className={`varanda-cartao varanda-bloco varanda-velas ${velasNaTela ? 'ligado' : ''}`}
                        onClick={alternarVelas}
                    >
                        <span className='varanda-icone' aria-hidden='true'>
                            <svg viewBox='0 0 24 24'>
                                <path d='M12 3c1.6 1.8 2.5 3.2 2.5 4.6a2.5 2.5 0 0 1-5 0C9.5 6.2 10.4 4.8 12 3z' />
                                <path d='M9 12h6v9H9z' />
                            </svg>
                        </span>
                        <span className='varanda-textos'>
                            <span className='varanda-rotulo'>Velas</span>
                            <span className='varanda-estado'>{velasNaTela ? 'Acesas' : 'Apagadas'}</span>
                        </span>
                        <Chave />
                    </button>

                    {/* LEDs: todos, ou só o marcado no mapa */}
                    <div
                        className={`varanda-cartao varanda-leds ${(ledMarcado ? marcadoAceso : ledsAcesos) ? 'ligado' : ''}`}
                        style={{ '--cor-led': ledMarcado ? coresDosLeds[ledMarcado.id] : corDosLeds ?? coresDosLeds[ledsLigados[0]] ?? CORES_DOS_LEDS[0].cor }}
                    >
                        <button
                            type='button'
                            role='switch'
                            aria-checked={ledMarcado ? marcadoAceso : ledsAcesos}
                            className='varanda-bloco varanda-leds-botao'
                            onClick={() => (ledMarcado ? alternarLed(ledMarcado.id) : alternarTodosOsLeds())}
                        >
                            <span className='varanda-icone' aria-hidden='true'>
                                <svg viewBox='0 0 24 24'>
                                    <path d='M3 10h18v4H3z' />
                                    <path d='M6.5 12h.01M10.5 12h.01M14.5 12h.01M18.5 12h.01' />
                                </svg>
                            </span>
                            <span className='varanda-textos'>
                                <span className='varanda-rotulo'>{ledMarcado ? nomeCurto(ledMarcado.nome) : 'LEDs'}</span>
                                <span className='varanda-estado'>
                                    {ledMarcado
                                        ? (marcadoAceso ? 'Aceso' : 'Apagado')
                                        : (ledsAcesos ? `${ledsLigados.length} de ${LUZES_DE_LED.length} acesos` : 'Apagados')}
                                </span>
                            </span>
                            <Chave />
                        </button>

                        <div className='varanda-cores'>
                            {CORES_DOS_LEDS.map(({ id, nome, cor }) => {
                                const escolhida = ledMarcado ? coresDosLeds[ledMarcado.id] === cor : corDosLeds === cor
                                return (
                                    <button
                                        key={id}
                                        type='button'
                                        className={`varanda-cor ${escolhida ? 'escolhida' : ''}`}
                                        style={{ '--cor': cor }}
                                        title={nome}
                                        aria-label={nome}
                                        aria-pressed={escolhida}
                                        onClick={() => (ledMarcado ? escolherCorDoLed(ledMarcado.id, cor) : escolherCorDosLeds(cor))}
                                    />
                                )
                            })}
                        </div>

                        {/* embaixo: com um LED marcado, voltar a mexer em todos; sem, a dica de onde mexer em um só.
                            Na ponta, "Acender todos" (cinza e sem clique quando todos já estão acesos) */}
                        <div className='varanda-rodape'>
                            {ledMarcado ? (
                                <button type='button' className='varanda-voltar' onClick={() => setMarcado(null)}>
                                    ‹ Todos os LEDs
                                </button>
                            ) : (
                                <span className='varanda-dica'>Toque no mapa para um só</span>
                            )}
                            <button
                                type='button'
                                className='varanda-acender-todos'
                                onClick={acenderTodosOsLeds}
                                disabled={ledsLigados.length >= LUZES_DE_LED.length}
                                title={ledsLigados.length >= LUZES_DE_LED.length ? 'Todos os LEDs já estão acesos' : undefined}
                            >
                                Acender todos
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default Varanda
