import './PlayerRadio.css'

const PlayerRadio = ({corLuzRadio, radioLigado, aoClicarNoRadio, painelRadio}) => {




    return (
        <div className='zona-radio' >
          <div className='zona-interacao-radio' onClick={aoClicarNoRadio}>
            <img 
                className='imagem-radio' 
                alt='imagem de um radio' 
                src = { process.env.PUBLIC_URL + '/imagens/playerRadio.png'} 
                // --brilho-radio e --forca-luz-radio: a cena apagada (teste) escurece o corpo do rádio sem apagar a luz dele
                style={{filter: radioLigado
                    ? `brightness(var(--brilho-radio, 1)) drop-shadow(calc(-18 * var(--px-arte)) calc(38 * var(--px-arte)) calc(37 * var(--px-arte)) color-mix(in srgb, ${corLuzRadio} var(--forca-luz-radio, 100%), transparent))`
                    : 'brightness(var(--brilho-radio, 1))'}}
            />
            <div 
            className='painel-shadow'
            style={{filter: painelRadio()? ` opacity(1)`: "opacity(0)"}}
            >

            </div>

            
            <div 
                className='painel-radio'
                style={{filter: painelRadio()? ` opacity(0.9)`: "opacity(0)"}}
            ></div>
        </div>
    </div>
    )
}

export default PlayerRadio