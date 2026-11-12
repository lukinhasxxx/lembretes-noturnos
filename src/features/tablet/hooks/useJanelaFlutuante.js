import { useLayoutEffect, useRef, useState } from 'react'

// altura da barra de tarefas (a janela não desce para baixo dela ao arrastar)
const ALTURA_BARRA_DE_TAREFAS = 32

// Janela flutuante (apps com flutuante: true no apps.config.js, ex.: Gerenciador de Tarefas e Arquivos): abre no
// meio da área de trabalho e arrasta pela alça (a barra de cima), sem sair da tela nem passar da barra de tarefas.
// janelaRef: vai na janela; estilo: a posição (invisível até medir, senão pisca no canto antes de ir para o meio);
// eventosDaAlca: vão no elemento em volta da WindowBar (os botões de minimizar/fechar não arrastam)
// travada: não arrasta (ex.: janela maximizada)
export const useJanelaFlutuante = (travada = false) => {
    const janelaRef = useRef(null)
    // posição dentro da tela do tablet (null = ainda não mediu)
    const [posicao, setPosicao] = useState(null)
    const arrasteRef = useRef(null)

    // abre no meio da área de trabalho (acima da barra de tarefas)
    useLayoutEffect(() => {
        const janela = janelaRef.current
        const tela = janela?.offsetParent
        if (!janela || !tela || posicao) return
        setPosicao({
            x: Math.round((tela.clientWidth - janela.offsetWidth) / 2),
            y: Math.round((tela.clientHeight - ALTURA_BARRA_DE_TAREFAS - janela.offsetHeight) / 2),
        })
    }, [posicao])

    // o modal pode estar escalado: o quanto o mouse andou é dividido pela escala
    const comecarArraste = (evento) => {
        if (travada || evento.button !== 0 || evento.target.closest('.window-bar-botoes') || !posicao) return
        const tela = janelaRef.current.offsetParent
        const escala = tela.getBoundingClientRect().width / tela.offsetWidth || 1
        arrasteRef.current = { inicioX: evento.clientX, inicioY: evento.clientY, posicao, escala }
        evento.currentTarget.setPointerCapture(evento.pointerId)
    }
    const arrastar = (evento) => {
        const arraste = arrasteRef.current
        if (!arraste) return
        const janela = janelaRef.current
        const tela = janela.offsetParent
        const limiteX = tela.clientWidth - janela.offsetWidth
        const limiteY = tela.clientHeight - ALTURA_BARRA_DE_TAREFAS - janela.offsetHeight
        setPosicao({
            x: Math.min(limiteX, Math.max(0, arraste.posicao.x + (evento.clientX - arraste.inicioX) / arraste.escala)),
            y: Math.min(limiteY, Math.max(0, arraste.posicao.y + (evento.clientY - arraste.inicioY) / arraste.escala)),
        })
    }
    const soltar = () => {
        arrasteRef.current = null
    }

    return {
        janelaRef,
        estilo: posicao ? { left: posicao.x, top: posicao.y } : { visibility: 'hidden' },
        eventosDaAlca: { onPointerDown: comecarArraste, onPointerMove: arrastar, onPointerUp: soltar, onPointerCancel: soltar },
    }
}
