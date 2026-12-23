import React from "react"
import "./MiniPlayer.css"

// carregando: a faixa ainda está chegando (ela só baixa quando dá play); o texto avisa e o play gira
const MiniPlayer = ({ musicaAtual, estaTocando, carregando, tocarOuPausar, proximaMusica, musicaAnterior, aoDesligarRadio,volumeAtual, aoMudarVolume}) => {
    return (

        <div className={`mini-player-container${carregando ? ' carregando' : ''}`}>
            <div className="mini-player-display">
                <p className="nome-musica" data-text={`${carregando ? 'Carregando' : 'Tocando no momento'}: ${musicaAtual.nome}`}>
                 {carregando ? 'Carregando' : 'Tocando no momento'}: {musicaAtual.nome}
                 </p>
    
            </div>

            <div className="controle-player">

                <button className="botao-voltar" onClick={musicaAnterior}>
                    <img src={process.env.PUBLIC_URL + '/imagens/player/voltar.png'} alt="botao de voltar musica" />
                </button>


                <button  className="botao-play-pause" onClick={tocarOuPausar}>
                    <img
                        src={process.env.PUBLIC_URL + (estaTocando ? '/imagens/player/pause.svg' : '/imagens/player/play.svg')}
                        alt={estaTocando ? 'botao de pausar musica' : 'botao de tocar musica'}
                     />
                 </button>

                <button className="botao-avancar" onClick={proximaMusica}>
                    <img src={process.env.PUBLIC_URL + '/imagens/player/avancar.png'} alt="botao de avancar a musica" />
                </button>
                
                <button 
                    className="botao-desligar"
                    onClick={aoDesligarRadio}
                    onMouseEnter={(e) => e.currentTarget.firstChild.src = process.env.PUBLIC_URL + '/imagens/player/botaoDesligarHover.png'}
                    onMouseLeave={(e) => e.currentTarget.firstChild.src = process.env.PUBLIC_URL + '/imagens/player/botaoDesligar.png'}
                >

            <img
                src={process.env.PUBLIC_URL + '/imagens/player/botaoDesligar.png'}
                alt="botão de desligar"
            />
                </button>
            </div>

                <div className="controle-volume" >

                    <img 
                        className="botao-volume"
                        src = {
                          volumeAtual > 0 
                          ? process.env.PUBLIC_URL + '/imagens/player/comSom.png'
                          : process.env.PUBLIC_URL + '/imagens/player/semSom.png'
                        }

                        alt="botao volume" 
                        onClick={()=> {
                            aoMudarVolume( (anterior) => {
                                return anterior>0.01? 0: 1}
                            )   
                        }}
                    />

                    <input 
                        className="volume-slider"
                        type="range"
                        min="0"
                        max="1"
                        step="0.01"
                        value={volumeAtual}
                        onChange={
                            (evento)=>{
                                aoMudarVolume(parseFloat(evento.target.value))
                            }}
                    />
                </div>



        </div>
    )
}

export default MiniPlayer