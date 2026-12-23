import './CarregandoApp.css'
import { useEffect } from 'react'

// "Abrindo..." no lugar da janela enquanto o arquivo de um app ainda está baixando (os jogos são carregados só
// quando a pessoa abre pela primeira vez). Ocupa o espaço da janela e aparece na hora; o ModalTablet segura ele um
// tempo mínimo na tela para não ser só um "pisco".
// aoCarregar(true/false): avisa o ModalTablet enquanto está na tela (os ícones da área de trabalho ficam até o app
// aparecer, em vez de sumirem no clique)
const CarregandoApp = ({ app, aoCarregar }) => {
    useEffect(() => {
        aoCarregar?.(true)
        return () => aoCarregar?.(false)
    }, [aoCarregar])

    return (
        <div className='carregando-app' role='status' aria-live='polite'>
            <div className='carregando-app-cartao'>
                {app?.icone && <img src={process.env.PUBLIC_URL + app.icone} alt='' />}
                <span>Abrindo {app?.nome ?? 'app'}…</span>
                <div className='carregando-app-barra' />
            </div>
        </div>
    )
}

export default CarregandoApp
