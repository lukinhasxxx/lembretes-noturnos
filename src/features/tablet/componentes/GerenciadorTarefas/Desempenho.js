import { useState } from 'react'
import { TEMAS } from '../../hooks/useTemaSistema'

// Aba Desempenho do Gerenciador: os números de verdade da página (useUsoReal) num gráfico do último minuto, como no
// Windows. Na esquerda a lista (CPU, Memória, Vídeo) com um mini gráfico; na direita o gráfico grande do escolhido.
// O histórico vem do Gerenciador (só mede com a janela na frente, então "último minuto" é o último minuto medido).
// Cada tema desenha a linha do seu jeito pelo CSS; o PixelOS ainda ganha a linha em degraus (montada aqui).

export const PONTOS_DO_GRAFICO = 50 // 50 medições de 1,2 s = 1 minuto

const formatarMb = (mb) => (mb >= 1000 ? `${(mb / 1024).toFixed(1).replace('.', ',')} GB` : `${Math.round(mb)} MB`)
const formatarPorcento = (valor) => `${valor < 10 ? valor.toFixed(1).replace('.', ',') : Math.round(valor)}%`

// o topo do gráfico: a CPU vai até 100%; a memória e o FPS se ajustam ao que apareceu (com folga em cima)
const topoDe = (id, valores) => {
    const pico = Math.max(0, ...valores)
    if (id === 'cpu') return 100
    if (id === 'fps') return Math.max(60, Math.ceil(pico / 30) * 30)
    return Math.max(50, Math.ceil((pico * 1.25) / 50) * 50)
}

const ITENS = [
    { id: 'cpu', nome: 'CPU', formatar: formatarPorcento },
    { id: 'memoria', nome: 'Memória', formatar: formatarMb },
    { id: 'fps', nome: 'Vídeo', formatar: (fps) => `${Math.round(fps)} FPS` },
]

// os pontos do gráfico (0 a 100 na largura, 0 a 40 na altura), alinhados à direita: o mais novo fica na ponta
const montarLinha = (valores, topo, emDegraus) => {
    const passo = 100 / (PONTOS_DO_GRAFICO - 1)
    const inicio = (PONTOS_DO_GRAFICO - valores.length) * passo
    const pontos = valores.map((valor, i) => [inicio + i * passo, 40 - (Math.min(valor, topo) / topo) * 40])
    if (!emDegraus) return pontos
    // 8 bits: anda reto e sobe/desce de uma vez
    return pontos.flatMap((ponto, i) => (i === 0 ? [ponto] : [[ponto[0], pontos[i - 1][1]], ponto]))
}

const Grafico = ({ valores, topo, emDegraus, grande }) => {
    const pontos = montarLinha(valores, topo, emDegraus)
    const linha = pontos.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ')
    const area = pontos.length ? `${pontos[0][0].toFixed(2)},40 ${linha} ${pontos[pontos.length - 1][0].toFixed(2)},40` : ''
    return (
        <svg className={`desempenho-grafico ${grande ? 'grande' : ''}`} viewBox='0 0 100 40' preserveAspectRatio='none' aria-hidden='true'>
            {grande && [10, 20, 30].map((y) => <line key={y} className='desempenho-grade' x1='0' x2='100' y1={y} y2={y} />)}
            {pontos.length > 1 && (
                <>
                    <polygon className='desempenho-area' points={area} />
                    <polyline className='desempenho-linha' points={linha} />
                </>
            )}
        </svg>
    )
}

const Desempenho = ({ historico, uso, tema }) => {
    const [escolhido, setEscolhido] = useState('cpu')
    const emDegraus = tema === TEMAS.pixel
    const item = ITENS.find((cada) => cada.id === escolhido)
    const valores = historico[escolhido]
    const semMemoria = uso && uso.memoria === null
    const indisponivel = escolhido === 'memoria' && semMemoria
    const agora = valores[valores.length - 1]
    const pico = valores.length ? Math.max(...valores) : null
    const media = valores.length ? valores.reduce((soma, valor) => soma + valor, 0) / valores.length : null

    return (
        <div className='desempenho'>
            <div className='desempenho-lista' role='tablist' aria-label='Recursos'>
                {ITENS.map(({ id, nome, formatar }) => {
                    const dele = historico[id]
                    const ultimo = dele[dele.length - 1]
                    const fora = id === 'memoria' && semMemoria
                    return (
                        <button
                            key={id}
                            type='button'
                            role='tab'
                            aria-selected={escolhido === id}
                            className={`desempenho-item ${escolhido === id ? 'escolhido' : ''}`}
                            onClick={() => setEscolhido(id)}
                        >
                            <Grafico valores={fora ? [] : dele} topo={topoDe(id, dele)} emDegraus={emDegraus} />
                            <span className='desempenho-item-texto'>
                                <b>{nome}</b>
                                {fora ? '—' : ultimo === undefined ? 'medindo…' : formatar(ultimo)}
                            </span>
                        </button>
                    )
                })}
            </div>

            <div className='desempenho-detalhe' role='tabpanel'>
                <div className='desempenho-cabeca'>
                    <strong>{item.nome}</strong>
                    <span>{escolhido === 'fps' ? 'quadros por segundo' : escolhido === 'cpu' ? '% de uso' : 'em uso'} · último minuto</span>
                </div>
                {indisponivel ? (
                    <p className='desempenho-aviso'>Este navegador não informa a memória da página (só o Chrome e o Edge informam).</p>
                ) : (
                    <Grafico valores={valores} topo={topoDe(escolhido, valores)} emDegraus={emDegraus} grande />
                )}
                <dl className='desempenho-numeros'>
                    <div><dt>Agora</dt><dd>{indisponivel || agora === undefined ? '—' : item.formatar(agora)}</dd></div>
                    <div><dt>Pico</dt><dd>{indisponivel || pico === null ? '—' : item.formatar(pico)}</dd></div>
                    <div><dt>Média</dt><dd>{indisponivel || media === null ? '—' : item.formatar(media)}</dd></div>
                    {escolhido === 'cpu' && <div><dt>Núcleos</dt><dd>{uso?.nucleos ?? '—'}</dd></div>}
                </dl>
            </div>
        </div>
    )
}

export default Desempenho
