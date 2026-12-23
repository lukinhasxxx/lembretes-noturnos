import './LuzDaCena.css'
import { useState } from 'react'
import { createPortal } from 'react-dom'
import { pontoParaEstilo } from '../utils/coordenadas'
import { ZONAS_DE_LUZ, TEMAS_DA_CENA, TEMA_INICIAL, LUZES_DOS_OBJETOS } from './luzDaCena.config'
import SeletorDeTema from './SeletorDeTema'

// Tema vindo do endereço: ?luz=aconchego abre direto nele; só ?luz abre no tema inicial
const temaDoEndereco = () => {
    const valor = new URLSearchParams(window.location.search).get('luz')
    return TEMAS_DA_CENA[valor] ? valor : TEMA_INICIAL
}

// Mistura de uma zona: a do tema atual; se o tema não usa a zona, a de algum tema que usa
// (assim a zona apaga com a mesma mistura com que estava acesa, sem "piscar" na troca)
const misturaDaZona = (nome, luz) =>
    luz?.mistura ||
    Object.values(TEMAS_DA_CENA).find(({ zonas }) => zonas[nome])?.zonas[nome].mistura ||
    LUZES_DOS_OBJETOS[nome]?.({})?.mistura ||
    'soft-light'

// Camada de luz por cima do vídeo. Precisa ser o primeiro filho do <Palco>: fica acima do vídeo e abaixo do
// rádio, do tablet e do mural (eles não pegam a cor do tema).
// radioLigado / corRadio: estado do rádio, para o reflexo do neon dele no chão (LUZES_DOS_OBJETOS)
const LuzDaCena = ({ radioLigado, corRadio }) => {
    const [tema, setTema] = useState(temaDoEndereco)

    const escolherTema = (novoTema) => {
        setTema(novoTema)
        // guarda no endereço, para recarregar ou mandar o link já no tema
        const parametros = new URLSearchParams(window.location.search)
        parametros.set('luz', novoTema)
        window.history.replaceState(null, '', `${window.location.pathname}?${parametros}`)
    }

    const zonasDoTema = TEMAS_DA_CENA[tema].zonas

    return (
        <>
            <div className='luz-da-cena' aria-hidden='true'>
                {Object.entries(ZONAS_DE_LUZ).map(([nome, { centro, raio }], indice) => {
                    const luz = LUZES_DOS_OBJETOS[nome]?.({ radioLigado, corRadio }) || zonasDoTema[nome]
                    return (
                        <div
                            key={nome}
                            className='luz-zona'
                            style={{
                                ...pontoParaEstilo({
                                    x: centro.x - raio.x,
                                    y: centro.y - raio.y,
                                    largura: raio.x * 2,
                                    altura: raio.y * 2,
                                }),
                                opacity: luz ? luz.forca : 0,
                                mixBlendMode: misturaDaZona(nome, luz),
                            }}
                        >
                            <div
                                className={`luz-zona-cor ${luz?.respira ? 'respirando' : ''}`}
                                // cada zona respira num ritmo um pouco diferente, para não pulsarem juntas
                                style={{ backgroundColor: luz?.cor, '--respiro-atraso': `${-indice * 1.3}s` }}
                            />
                        </div>
                    )
                })}
            </div>

            {/* fora do palco: ele tem transform, e um position: fixed dentro dele não ficaria preso à tela */}
            {createPortal(<SeletorDeTema tema={tema} aoEscolher={escolherTema} />, document.body)}
        </>
    )
}

export default LuzDaCena
