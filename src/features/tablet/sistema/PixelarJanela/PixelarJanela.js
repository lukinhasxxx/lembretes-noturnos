import './PixelarJanela.css'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { FiltroPixelar } from '../TelaBoot/PixelarTela'

// PixelOS: a janela não sai do lugar ao minimizar; vira blocos cada vez maiores e some. Abrir e restaurar fazem o
// caminho de volta (aparece em blocos grandes e despixela). Fechar pulveriza: pixela e se desfaz num pontilhado que
// sobe como poeira. A duração vai para o useAreaDeTrabalho (pelo SistemaTablet.js) e para o CSS (PixelarJanela.css)
export const DURACAO_JANELA_PIXEL_MS = 420
// o pó de fechar é mais rápido
export const DURACAO_FECHAR_PIXEL_MS = 220

const ID_DO_FILTRO = 'filtro-janela-pixel'

// os blocos do nítido até a janela ficar irreconhecível
const BLOCOS = [1, 2, 4, 6, 9, 13, 18, 24, 32, 40]

const blocoNo = (caminho) => BLOCOS[Math.min(BLOCOS.length - 1, Math.floor(caminho * BLOCOS.length))]

// pulverizar: pontilhado ordenado (Bayer 4×4). Cada nível apaga mais uma casa de cada quadradinho de 4×4; vira uma
// imagem de máscara de 16×16 px (casas de 4 px) que o CSS repete pela janela
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
const mascaras = []
const mascaraPontilhado = (nivel) => {
    if (!mascaras[nivel]) {
        const canvas = document.createElement('canvas')
        canvas.width = 16
        canvas.height = 16
        const contexto = canvas.getContext('2d')
        BAYER.forEach((limiar, casa) => {
            if (limiar >= nivel) contexto.fillRect((casa % 4) * 4, Math.floor(casa / 4) * 4, 4, 4)
        })
        mascaras[nivel] = `url(${canvas.toDataURL()})`
    }
    return mascaras[nivel]
}

// animacao: a animacaoJanela do useAreaDeTrabalho ({ tipo: 'minimizando' | 'restaurando' | 'fechando', ... } ou
// null). tela: o .tablet-tela, que recebe o filtro (--filtro-janela) e a máscara do pontilhado (--pontilhado-janela)
const PixelarJanela = ({ animacao, tela }) => {
    const [bloco, setBloco] = useState(1)

    useEffect(() => {
        if (!animacao || !tela) return
        const sumindo = animacao.tipo !== 'restaurando'
        const pulverizando = animacao.tipo === 'fechando'
        const duracao = pulverizando ? DURACAO_FECHAR_PIXEL_MS : DURACAO_JANELA_PIXEL_MS
        const inicio = performance.now()
        let pedido = null
        const passo = (agora) => {
            const tempo = Math.min(1, (agora - inicio) / duracao)
            // minimizando/fechando vão do nítido aos blocos; restaurando/abrindo faz o caminho de volta
            const caminho = Math.min(0.999, sumindo ? tempo : 1 - tempo)
            setBloco(blocoNo(caminho))
            // o pontilhado começa depois de um quinto, quando a janela já está em blocos
            if (pulverizando) tela.style.setProperty('--pontilhado-janela', mascaraPontilhado(Math.min(16, Math.max(0, Math.floor((tempo - 0.2) / 0.8 * 17)))))
            if (tempo < 1) pedido = requestAnimationFrame(passo)
        }
        pedido = requestAnimationFrame(passo)
        return () => {
            cancelAnimationFrame(pedido)
            setBloco(1)
            tela.style.removeProperty('--pontilhado-janela')
        }
    }, [animacao, tela])

    // o filtro só vale com o <svg> dele na página (um url(#...) que não existe apagaria a janela no Firefox)
    const pixelando = Boolean(animacao) && bloco > 1
    useEffect(() => {
        if (!tela || !pixelando) return
        tela.style.setProperty('--filtro-janela', `url(#${ID_DO_FILTRO})`)
        return () => tela.style.removeProperty('--filtro-janela')
    }, [tela, pixelando])

    if (!pixelando) return null
    // o <svg> do filtro fica no body, fora do que ele filtra (como na troca de tema)
    return createPortal(<FiltroPixelar id={ID_DO_FILTRO} bloco={bloco} />, document.body)
}

export default PixelarJanela
