import { useEffect, useMemo } from 'react'
import { createPortal } from 'react-dom'

// Camada por cima da tela do tablet que faz a passagem de volta para o CyberOS (o holograma):
// - 'interferencia' (mouse no logo): linhas de varredura finas e um véu ciano chegam devagar, sem trocar o tema;
// - 'glitch' (clicou): a imagem falha — a tela treme em saltos, as cores se separam e faixas ciano/magenta piscam
//   deslocadas (GLITCH_MS);
// - 'varredura': o tema já trocou por baixo e uma linha ciano desce a tela, como um monitor ligando de novo.
// Fica dentro da .tablet-tela (portal), então o espelho do tablet da mesa copia junto.
export const GLITCH_MS = 420
export const VARREDURA_MS = 650

const QUANTAS_FAIXAS = 7
const sortearEntre = (minimo, maximo) => minimo + Math.random() * (maximo - minimo)

// faixas do glitch: altura, posição, deslocamento para o lado, cor e quando piscam (novas a cada clique)
const sortearFaixas = () => Array.from({ length: QUANTAS_FAIXAS }, (_, indice) => ({
    top: `${sortearEntre(2, 92).toFixed(1)}%`,
    height: `${sortearEntre(3, 14).toFixed(1)}px`,
    '--deslocamento': `${sortearEntre(-22, 22).toFixed(0)}px`,
    '--atraso': `${Math.round(sortearEntre(0, GLITCH_MS * 0.6))}ms`,
    '--cor-faixa': indice % 2 ? 'rgba(255, 60, 200, 0.42)' : 'rgba(80, 240, 255, 0.5)',
}))

// a tela inteira treme em saltos e as cores escapam (Web Animations no próprio elemento, sem mexer nas classes)
const tremerTela = (tela) => tela.animate([
    { translate: '0 0', filter: 'none' },
    { translate: '-4px 0', filter: 'hue-rotate(40deg) saturate(1.8) contrast(1.15)' },
    { translate: '3px 1px', filter: 'none' },
    { translate: '0 -2px', filter: 'hue-rotate(-60deg) saturate(2) brightness(1.2)' },
    { translate: '5px 0', filter: 'contrast(1.4)' },
    { translate: '-2px 1px', filter: 'hue-rotate(90deg) saturate(1.6)' },
    { translate: '0 0', filter: 'none' },
], { duration: GLITCH_MS, easing: 'steps(6, end)' })

const TransicaoCyber = ({ tela, fase }) => {
    // um sorteio novo a cada glitch
    const faixas = useMemo(() => (fase === 'glitch' ? sortearFaixas() : []), [fase])

    useEffect(() => {
        if (fase !== 'glitch' || !tela) return
        const animacao = tremerTela(tela)
        return () => animacao.cancel()
    }, [fase, tela])

    if (!tela) return null

    return createPortal(
        <div className={`transicao-cyber ${fase ? `fase-${fase}` : ''}`} aria-hidden='true'>
            <div className='transicao-cyber-linhas' />
            {fase === 'glitch' && faixas.map((estilo, indice) => (
                <div key={indice} className='transicao-cyber-faixa' style={estilo} />
            ))}
            {fase === 'varredura' && <div className='transicao-cyber-varredura' />}
        </div>,
        tela
    )
}

export default TransicaoCyber
