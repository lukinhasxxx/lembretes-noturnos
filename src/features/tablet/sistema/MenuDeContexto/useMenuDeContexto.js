import { useRef, useState } from 'react'

// segurar o dedo esse tempo (sem arrastar) no celular abre o menu, como o botão direito
const SEGURAR_MS = 650
// mexer mais que isso com o dedo é rolar/arrastar, não segurar
const TOLERANCIA_PX = 10
// onde o menu do navegador continua (copiar e colar): campos de texto
const CAMPO_DE_TEXTO = 'input, textarea, [contenteditable="true"]'

// Botão direito dentro da tela do tablet: o menu do navegador nunca aparece por cima do sistema (menos nos campos
// de texto); onde o sistema tem um menu próprio (itensPara devolve itens), ele abre no lugar.
// itensPara(alvo): os itens do menu para o elemento clicado, ou null (não abre nada).
// Devolve o menu aberto ({ x, y, itens } ou null), fecharMenu e os eventos para pôr na tela do tablet.
// No celular (sem botão direito), segurar ~0,65 s faz o mesmo; o toque que abriu o menu não vira clique
export const useMenuDeContexto = (itensPara) => {
    const [menu, setMenu] = useState(null)
    const segurandoRef = useRef(null)
    const ignorarCliqueRef = useRef(false)

    // posição dentro da tela do tablet, sem a escala do modal (o menu é desenhado dentro dela)
    const abrirEm = (tela, alvo, clienteX, clienteY) => {
        const itens = itensPara(alvo)
        if (!itens?.length) return false
        const caixa = tela.getBoundingClientRect()
        const escala = caixa.width / tela.offsetWidth || 1
        setMenu({ x: (clienteX - caixa.left) / escala, y: (clienteY - caixa.top) / escala, itens })
        return true
    }

    const pararDeSegurar = () => {
        clearTimeout(segurandoRef.current?.timer)
        segurandoRef.current = null
    }

    const eventos = {
        onContextMenu: (evento) => {
            pararDeSegurar()
            if (evento.target.closest(CAMPO_DE_TEXTO)) return
            evento.preventDefault()
            abrirEm(evento.currentTarget, evento.target, evento.clientX, evento.clientY)
        },
        onPointerDown: (evento) => {
            if (evento.pointerType !== 'touch' || evento.target.closest(CAMPO_DE_TEXTO)) return
            const { currentTarget: tela, target: alvo, clientX, clientY } = evento
            pararDeSegurar()
            segurandoRef.current = {
                x: clientX,
                y: clientY,
                timer: setTimeout(() => {
                    segurandoRef.current = null
                    if (abrirEm(tela, alvo, clientX, clientY)) ignorarCliqueRef.current = true
                }, SEGURAR_MS),
            }
        },
        onPointerMove: (evento) => {
            const segurando = segurandoRef.current
            if (segurando && Math.hypot(evento.clientX - segurando.x, evento.clientY - segurando.y) > TOLERANCIA_PX) pararDeSegurar()
        },
        onPointerUp: pararDeSegurar,
        onPointerCancel: pararDeSegurar,
        // soltar o dedo depois de abrir o menu: esse clique não abre o ícone que estava embaixo
        onClickCapture: (evento) => {
            if (!ignorarCliqueRef.current) return
            ignorarCliqueRef.current = false
            evento.stopPropagation()
            evento.preventDefault()
        },
    }

    return { menu, fecharMenu: () => setMenu(null), eventos }
}
