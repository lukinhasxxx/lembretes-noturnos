import './TabletMesa.css'
import { useRef } from 'react'
import EspelhoTablet from '../EspelhoTablet/EspelhoTablet'
import RastroTablet from '../RastroTablet/RastroTablet'
import { useEstadoPersistido } from '../../../shared/hooks/useEstadoPersistido'

// Tablet desenhado sobre a mesinha da cena. Usado dentro de <Ancora ponto="tablet">.
// Clicar abre/fecha o modal; quando ligado, ganha um brilho azul.
// Por cima da imagem fica o espelho da tela do sistema, encaixado na telinha.
// Ao abrir/fechar, um rastro de luz liga a telinha ao modal (ligado = modal aberto).
// Primeira visita (só em tela de toque, pelo CSS): um "toque fantasma" pulsa em cima dele até a pessoa tocar.
// Nas 3 primeiras aberturas (PC e celular), guardado ele pisca um contorno ciano no formato dele, chamando o clique.
// Depois volta a piscar de vez em quando: antes de cada 10ª abertura (10ª, 20ª...).
const VEZES_PISCANDO = 3
const PISCA_DE_NOVO_A_CADA = 10

const TabletMesa = ({ ligado, aoClicar }) => {
    const zonaRef = useRef(null)
    const [jaTocou, setJaTocou] = useEstadoPersistido('dica-tablet-vista', false)
    const [vezesAberto, setVezesAberto] = useEstadoPersistido('tablet-vezes-aberto-piscando', 0)
    const piscando = !ligado && (vezesAberto < VEZES_PISCANDO || (vezesAberto + 1) % PISCA_DE_NOVO_A_CADA === 0)

    const clicar = (evento) => {
        setJaTocou(true)
        if (!ligado) setVezesAberto((vezes) => vezes + 1)
        aoClicar(evento)
    }

    return (
        <div ref={zonaRef} className={`zona-interacao-tablet ${piscando ? 'contornando' : ''}`} onClick={clicar}>
            {!jaTocou && !ligado && <span className='tablet-dica-toque' aria-hidden='true' />}
            <img
                className='tablet-img'
                src={process.env.PUBLIC_URL + '/imagens/tabletPNG.png'}
                alt='tablet'
                // --brilho-tablet: o corpo escurece com a cena apagada (CenaApagada.css); fora do teste vale 1
                style={{
                    filter: ligado
                        ? 'brightness(var(--brilho-tablet, 1)) drop-shadow(calc(1 * var(--px-arte)) calc(1 * var(--px-arte)) calc(3 * var(--px-arte)) #00D7FF)'
                        : 'brightness(var(--brilho-tablet, 1))',
                }}
            />
            <EspelhoTablet />
            <RastroTablet aberto={ligado} tabletRef={zonaRef} />
        </div>
    )
}

export default TabletMesa
