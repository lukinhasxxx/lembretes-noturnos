import { useSyncExternalStore } from 'react'

// O que a pessoa instalou pela Loja, guardado no navegador: { [id]: { bytes, em } }. Os apps com daLoja: true
// (apps.config.js) só aparecem no sistema (área de trabalho, pasta Jogos, menu, pesquisa, terminal) depois de
// instalados. Fica fora do React para o registro de apps e o terminal conseguirem ler na hora (lerInstalados);
// os componentes que desenham listas usam useInstalados, para redesenhar quando algo é instalado ou desinstalado.
const CHAVE = 'loja-instalados'

const ler = () => {
    try {
        const salvo = JSON.parse(localStorage.getItem(CHAVE))
        return salvo && typeof salvo === 'object' ? salvo : {}
    } catch {
        return {}
    }
}

let instalados = ler()
const ouvintes = new Set()

const gravar = (novos) => {
    instalados = novos
    try { localStorage.setItem(CHAVE, JSON.stringify(novos)) } catch { /* sem espaço: vale só até o F5 */ }
    ouvintes.forEach((ouvinte) => ouvinte())
}

export const lerInstalados = () => instalados
export const estaInstalado = (id) => Boolean(instalados[id])

export const marcarInstalado = (id, bytes) => gravar({ ...instalados, [id]: { bytes, em: Date.now() } })

// atalho de um jogo instalado na área de trabalho (botão direito na pasta Jogos / no ícone). Tirar o ícone não
// desinstala: o jogo continua na pasta Jogos até ser desinstalado pela Loja
export const temAtalhoNaAreaDeTrabalho = (id) => Boolean(instalados[id]?.naAreaDeTrabalho)
export const mudarAtalhoNaAreaDeTrabalho = (id, ligado) => {
    if (!instalados[id]) return
    gravar({ ...instalados, [id]: { ...instalados[id], naAreaDeTrabalho: ligado } })
}

export const marcarDesinstalado = (id) => {
    const { [id]: _, ...resto } = instalados
    gravar(resto)
}

const assinar = (ouvinte) => {
    ouvintes.add(ouvinte)
    return () => ouvintes.delete(ouvinte)
}

export const useInstalados = () => useSyncExternalStore(assinar, lerInstalados)
