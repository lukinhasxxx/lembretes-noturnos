import './DialogoModoTerminal.css'
import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

// A caixa antes de entrar no TTY (o tema sem interface): "Sim" reinicia o tablet só com texto, "Não" não muda
// nada. Fica por cima da tela do tablet inteira (portal na .tablet-tela), venha de onde vier a escolha: o botão do
// Config, o TTY.tema no Arquivos ou o abrir do Terminal.
// tela: a .tablet-tela; aberto; aoConfirmar / aoCancelar
const DialogoModoTerminal = ({ tela, aberto, aoConfirmar, aoCancelar }) => {
    const naoRef = useRef(null)
    // a função de agora (ela muda a cada desenho; o efeito abaixo só roda ao abrir)
    const cancelarRef = useRef(aoCancelar)
    cancelarRef.current = aoCancelar

    // abre com o "Não" escolhido (Enter sem querer não troca o sistema); Esc também é "Não"
    useEffect(() => {
        if (!aberto) return
        naoRef.current?.focus({ preventScroll: true })
        const aoTeclar = (evento) => { if (evento.key === 'Escape') cancelarRef.current() }
        window.addEventListener('keydown', aoTeclar)
        return () => window.removeEventListener('keydown', aoTeclar)
    }, [aberto])

    if (!aberto || !tela) return null

    return createPortal(
        <div className='dialogo-tty-fundo'>
            <div className='dialogo-tty' role='alertdialog' aria-labelledby='dialogo-tty-titulo' aria-describedby='dialogo-tty-texto'>
                <span className='dialogo-tty-icone' aria-hidden='true'>&gt;_</span>
                <strong id='dialogo-tty-titulo'>Este tema não possui interface. Gostaria de prosseguir?</strong>
                <p id='dialogo-tty-texto'>
                    O tablet vai reiniciar só com texto: tudo pelo teclado, sem janelas nem barra de tarefas.
                    Para voltar, é só digitar <code>startx</code> (ou tocar no aviso de baixo).
                </p>
                <div className='dialogo-tty-botoes'>
                    <button type='button' className='dialogo-tty-sim' onClick={aoConfirmar}>Sim</button>
                    <button type='button' ref={naoRef} onClick={aoCancelar}>Não</button>
                </div>
            </div>
        </div>,
        tela,
    )
}

export default DialogoModoTerminal
