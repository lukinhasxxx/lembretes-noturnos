import { useEffect } from 'react'
import { aoMudarPacote, cssDoEsquema, lerEmUso, lerInstalados } from './catalogoDePacotes'

// Fica sempre ligado (no ModalTablet) e põe na página o CSS do pacote de tema em uso, guardado no
// navegador. Assim o tema instalado continua depois do F5, mesmo com o app fechado.
export const useAplicarPacoteDeTema = () => {
    useEffect(() => {
        const aplicar = () => {
            const id = lerEmUso()
            const pacote = id && lerInstalados()[id]
            let estilo = document.getElementById('pacote-de-tema')
            if (!pacote) {
                estilo?.remove()
                return
            }
            if (!estilo) {
                estilo = document.createElement('style')
                estilo.id = 'pacote-de-tema'
                document.head.appendChild(estilo)
            }
            estilo.textContent = cssDoEsquema(pacote.esquema)
        }
        aplicar()
        return aoMudarPacote(aplicar)
    }, [])
}
