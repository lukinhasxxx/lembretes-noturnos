import './Terminal.css'
import './ModoTerminal.css'
import { SISTEMA } from '../../tablet.config'
import { useTrocaDeTema } from '../BotaoTema/useTrocaDeTema'
import Console from './Console'

// o que aparece depois do login (o jeito de voltar já vem aqui)
const BOAS_VINDAS = [
    { tipo: 'titulo', texto: 'TerminalOS · Lembretes Noturnos (tty1)' },
    { texto: `Bem-vindo, ${SISTEMA.usuario}. Aqui não tem janelas: é tudo por comando.` },
    { tipo: 'dica', texto: 'Digite ajuda para ver os comandos.' },
    { tipo: 'dica', texto: 'Para voltar para a interface: startx (ou toque no aviso de baixo).' },
    { texto: '' },
]

// ModoTerminal: a tela do TTY, o tema sem interface. No lugar da área de trabalho, o terminal ocupa a tela inteira
// (o mesmo Console do app Terminal, com os mesmos comandos e pastas). Os apps abrem em tela cheia por cima dele.
// ativo: está na frente (nenhum app aberto por cima); radio: o rádio da varanda (ver Console.js)
const ModoTerminal = ({ ativo, radio }) => (
    <div className='modo-terminal'>
        <Console boasVindas={BOAS_VINDAS} ativo={ativo} semInterface radio={radio} />
    </div>
)

// No lugar da barra de tarefas, sempre à vista (até com um app aberto por cima): o caminho de volta para a
// interface. É um botão (dá para tocar no celular) e faz o mesmo que o startx: reinicia no tema de antes
export const AvisoStartx = () => {
    const { sairDoTerminal } = useTrocaDeTema()

    return (
        <div className='aviso-startx'>
            <span className='aviso-startx-onde'>TerminalOS · sem interface</span>
            <button type='button' onClick={sairDoTerminal}>
                <code>startx</code> voltar para a interface
            </button>
        </div>
    )
}

export default ModoTerminal
