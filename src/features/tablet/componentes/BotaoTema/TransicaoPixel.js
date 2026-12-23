import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { FiltroPixelar } from '../../sistema/TelaBoot/PixelarTela'

// troca de tema com a tela pixelada. Entrando no PixelOS: a tela do tema atual pixela, o tema troca no auge dos
// blocos (com tudo irreconhecível) e a do PixelOS despixela. Saindo: o tema novo entra com a animação dele e a tela
// só despixela, rápido (sem a parte de pixelar)
// celular (tela de toque): o filtro de pixelar roda no processador e cada tamanho de bloco é um quadro pesado; lá a
// troca é mais curta, com menos degraus e sem a parte de reduzir as cores
const CELULAR = typeof window !== 'undefined' && window.matchMedia?.('(hover: none) and (pointer: coarse)').matches
export const ENTRANDO_NO_PIXEL = CELULAR ? { pixelandoMs: 900, despixelandoMs: 550 } : { pixelandoMs: 1400, despixelandoMs: 840 }
export const SAINDO_DO_PIXEL = CELULAR ? { pixelandoMs: 0, despixelandoMs: 400 } : { pixelandoMs: 0, despixelandoMs: 600 }
// os tamanhos de bloco do começo ao auge (o despixelando faz o caminho de volta). No celular pula os blocos médios
// exatos (4 a 6), que são os mais caros do filtro
const BLOCOS = CELULAR ? [1, 2, 3, 8, 12, 16, 22] : [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 18, 22]
// as cores somem junto: do auge (poucos tons) até a tela cheia de cores
const TONS_NO_AUGE = 8
const TONS_NO_COMECO = 32

const ID_DO_FILTRO = 'filtro-trocar-tema'

// o quadro da transição num momento (0 a 1 do caminho até o auge): o bloco e os tons
const quadroNo = (caminho) => {
    const bloco = BLOCOS[Math.min(BLOCOS.length - 1, Math.floor(caminho * BLOCOS.length))]
    // as cores só começam a sumir depois de um terço, quando os blocos já aparecem
    const niveis = CELULAR || caminho < 0.33 ? undefined : Math.round(TONS_NO_COMECO + (TONS_NO_AUGE - TONS_NO_COMECO) * (caminho - 0.33) / 0.67)
    return { bloco, niveis }
}

// tela: o elemento da tela do tablet (.tablet-tela), que recebe o filtro.
// ativa: liga a transição (do false para o true ela começa). pixelandoMs / despixelandoMs: quanto cada metade dura
// (ENTRANDO_NO_PIXEL / SAINDO_DO_PIXEL). aoTrocar: chamado no auge, para trocar o tema. aoTerminar: no fim, já nítido
const TransicaoPixel = ({ tela, ativa, pixelandoMs, despixelandoMs, aoTrocar, aoTerminar }) => {
    const [quadro, setQuadro] = useState(null)
    // as funções mais novas, sem reiniciar o loop quando o componente de cima re-renderiza
    const avisosRef = useRef({ aoTrocar, aoTerminar })
    avisosRef.current = { aoTrocar, aoTerminar }

    useEffect(() => {
        if (!ativa) return
        const inicio = performance.now()
        let trocou = false
        let pedido = null
        const passo = (agora) => {
            const tempo = agora - inicio
            if (tempo >= pixelandoMs && !trocou) {
                trocou = true
                avisosRef.current.aoTrocar()
            }
            if (tempo >= pixelandoMs + despixelandoMs) {
                setQuadro(null)
                avisosRef.current.aoTerminar()
                return
            }
            const caminho = tempo < pixelandoMs
                ? tempo / pixelandoMs
                : 1 - (tempo - pixelandoMs) / despixelandoMs
            const novo = quadroNo(Math.min(0.999, caminho))
            // só re-renderiza quando o bloco ou os tons mudam
            setQuadro((atual) => (atual?.bloco === novo.bloco && atual?.niveis === novo.niveis ? atual : novo))
            pedido = requestAnimationFrame(passo)
        }
        pedido = requestAnimationFrame(passo)
        return () => {
            cancelAnimationFrame(pedido)
            setQuadro(null)
        }
        // as durações vêm junto com o ativa (mudam só quando uma troca começa)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [ativa])

    const pixelando = quadro && quadro.bloco > 1

    // o filtro vai direto na tela do tablet (sem embrulhar nada: as janelas abertas não são remontadas)
    useEffect(() => {
        if (!tela || !pixelando) return
        tela.style.filter = `url(#${ID_DO_FILTRO})`
        // fundo preto por baixo: o que estiver transparente na troca (o wallpaper do tema novo ainda carregando) não
        // deixa a cena de fora do tablet aparecer pelos blocos
        tela.style.backgroundColor = '#000'
        return () => {
            tela.style.filter = ''
            tela.style.backgroundColor = ''
        }
    }, [tela, pixelando])

    if (!pixelando) return null
    // o <svg> do filtro fica fora da tela do tablet (no body), para não estar dentro do que ele mesmo filtra
    return createPortal(<FiltroPixelar id={ID_DO_FILTRO} bloco={quadro.bloco} niveis={quadro.niveis} />, document.body)
}

export default TransicaoPixel
