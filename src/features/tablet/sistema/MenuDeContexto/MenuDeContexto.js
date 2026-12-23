import './MenuDeContexto.css'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'

// Menu do botão direito do sistema (no lugar do menu do navegador), aberto onde a pessoa clicou.
// menu: { x, y, itens } em px da tela do tablet (sem a escala do modal); cada item: { rotulo, aoEscolher } ou
// { separador: true }. Fecha ao escolher, ao clicar fora, com Esc ou se a janela do navegador mudar de tamanho.
// Se não couber à direita ou embaixo, abre para o outro lado (como no Windows)
const MenuDeContexto = ({ menu, aoFechar }) => {
    const menuRef = useRef(null)
    const [posicao, setPosicao] = useState({ left: menu.x, top: menu.y })

    useLayoutEffect(() => {
        const elemento = menuRef.current
        const tela = elemento?.offsetParent
        if (!elemento || !tela) return
        const left = menu.x + elemento.offsetWidth > tela.clientWidth ? Math.max(0, menu.x - elemento.offsetWidth) : menu.x
        const top = menu.y + elemento.offsetHeight > tela.clientHeight ? Math.max(0, menu.y - elemento.offsetHeight) : menu.y
        setPosicao({ left, top })
    }, [menu])

    useEffect(() => {
        const aoClicarFora = (evento) => {
            if (!menuRef.current?.contains(evento.target)) aoFechar()
        }
        const aoTeclar = (evento) => {
            if (evento.key === 'Escape') aoFechar()
        }
        document.addEventListener('pointerdown', aoClicarFora, true)
        document.addEventListener('keydown', aoTeclar)
        window.addEventListener('resize', aoFechar)
        return () => {
            document.removeEventListener('pointerdown', aoClicarFora, true)
            document.removeEventListener('keydown', aoTeclar)
            window.removeEventListener('resize', aoFechar)
        }
    }, [aoFechar])

    return (
        <div ref={menuRef} className='menu-de-contexto' role='menu' style={posicao} onContextMenu={(evento) => evento.preventDefault()}>
            {menu.itens.map((item, indice) => (item.separador ? (
                <hr key={`separador-${indice}`} />
            ) : (
                <button
                    key={item.rotulo}
                    type='button'
                    role='menuitem'
                    onClick={() => {
                        aoFechar()
                        item.aoEscolher()
                    }}
                >
                    {item.icone && <img src={process.env.PUBLIC_URL + item.icone} alt='' />}
                    <span>{item.rotulo}</span>
                </button>
            )))}
        </div>
    )
}

export default MenuDeContexto
