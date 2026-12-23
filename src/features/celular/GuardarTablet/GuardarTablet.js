import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import './GuardarTablet.css'

// Só no celular: o tablet aberto cobre quase a tela toda (e o tablet da mesa, que é o que fecha ele).
// Botão fixo embaixo para guardar o tablet + uma dica que aparece na primeira vez e depois de tempos em
// tempos, até a pessoa ter guardado o tablet algumas vezes (aí ela já aprendeu e a dica para).
const CHAVE = 'celular-vezes-que-guardou-tablet'
const VEZES_PARA_PARAR_A_DICA = 3
const DICA_PRIMEIRA_VEZ_MS = 1800 // espera o tablet terminar de abrir
const DICA_DE_NOVO_MS = 60000 // tablet aberto há um tempo: lembra de novo
const DICA_DURA_MS = 4500

const lerVezes = () => {
    try { return Number(localStorage.getItem(CHAVE)) || 0 } catch { return 0 }
}

const GuardarTablet = ({ aberto, aoGuardar }) => {
    const [dica, setDica] = useState(false)

    useEffect(() => {
        if (!aberto || lerVezes() >= VEZES_PARA_PARAR_A_DICA) return undefined
        let some
        const mostrar = () => {
            setDica(true)
            clearTimeout(some)
            some = setTimeout(() => setDica(false), DICA_DURA_MS)
        }
        const primeira = setTimeout(mostrar, DICA_PRIMEIRA_VEZ_MS)
        const deNovo = setInterval(mostrar, DICA_DE_NOVO_MS)
        return () => {
            clearTimeout(primeira)
            clearTimeout(some)
            clearInterval(deNovo)
            setDica(false)
        }
    }, [aberto])

    if (!aberto) return null

    const guardar = () => {
        try { localStorage.setItem(CHAVE, String(lerVezes() + 1)) } catch { /* sem localStorage: tudo bem */ }
        aoGuardar()
    }

    return createPortal(
        <>
        {/* enquanto a dica aparece: escurece a tela toda menos o botão */}
        <div className={`guardar-tablet-sombra ${dica ? 'visivel' : ''}`} aria-hidden='true' />
        <div className='guardar-tablet'>
            <div className={`guardar-tablet-dica ${dica ? 'visivel' : ''}`} role='status'>
                toque aqui para fechar o tablet e ver a varanda
            </div>
            <button type='button' className={`guardar-tablet-botao ${dica ? 'chamando' : ''}`} onClick={guardar}>
                <span aria-hidden='true'>▾</span> Guardar tablet
            </button>
        </div>
        </>,
        document.body,
    )
}

export default GuardarTablet
