import './Terminal.css'
import { useState } from 'react'
import WindowBar from '../../sistema/WindowBar/WindowBar'
import { APPS } from '../../apps.config'
import { NOME_SISTEMA_POR_TEMA } from '../../tablet.config'
import { TEMAS } from '../../hooks/useTemaSistema'
import { useSistemaTablet } from '../../contexts/SistemaTablet'
import { useJanelaFlutuante } from '../../hooks/useJanelaFlutuante'
import Console from './Console'

// o que aparece ao abrir
const boasVindas = (tema) => [
    { tipo: 'titulo', texto: `Terminal do ${NOME_SISTEMA_POR_TEMA[tema] ?? NOME_SISTEMA_POR_TEMA.padrao}` },
    { tipo: 'dica', texto: 'Olá! Digite ajuda para ver os comandos.' },
    { texto: '' },
]

// Terminal: o prompt de comando do tablet (janela flutuante, como o Arquivos). A tela de dentro é o Console, a
// mesma do TTY (o tema sem interface): anda nas mesmas pastas do Arquivos e abre as coisas do mesmo jeito.
// radio: o rádio da varanda (vem do App; ver Console.js)
const Terminal = ({ fecharApp, minimizarApp, classeAnimacao, radio }) => {
    const { tema, telaAtiva } = useSistemaTablet()
    // maximizada: ocupa a tela toda acima da barra de tarefas (não arrasta), como o Arquivos
    const [maximizada, setMaximizada] = useState(false)
    const alternarMaximizada = () => setMaximizada((atual) => !atual)
    const { janelaRef, estilo, eventosDaAlca } = useJanelaFlutuante(maximizada)
    // as boas-vindas saem com o nome do sistema de quando o Terminal abriu
    const [linhasDoComeco] = useState(() => boasVindas(tema))

    return (
        <div
            ref={janelaRef}
            className={`janela-terminal janela-flutuante${maximizada ? ' maximizada' : ''} ${classeAnimacao}`}
            style={maximizada ? undefined : estilo}
        >
            {/* dois cliques na barra também maximizam/restauram, como no Windows. Clicar na barra (arrastar,
                maximizar) não tira o foco da linha: dá para continuar digitando */}
            <div
                className='terminal-alca'
                {...eventosDaAlca}
                onMouseDown={(evento) => evento.preventDefault()}
                onDoubleClick={(evento) => !evento.target.closest('.window-bar-botoes') && alternarMaximizada()}
            >
                <WindowBar
                    fecharApp={fecharApp}
                    minimizarApp={minimizarApp}
                    maximizarApp={alternarMaximizada}
                    maximizada={maximizada}
                    idDoAppPraFechar='app_terminal'
                    escura={tema === TEMAS.noturno}
                >
                    <div className='terminal-titulo-janela'>
                        <img src={process.env.PUBLIC_URL + APPS.app_terminal.icone} alt='' />
                        <p>Terminal</p>
                    </div>
                </WindowBar>
            </div>

            <Console
                boasVindas={linhasDoComeco}
                ativo={telaAtiva === 'terminal.exe'}
                aoFechar={() => fecharApp('app_terminal')}
                radio={radio}
            />
        </div>
    )
}

export default Terminal
