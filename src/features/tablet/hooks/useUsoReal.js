import { useEffect, useState } from 'react'

// Números de verdade do aparelho, para o Gerenciador de Tarefas (só mede enquanto `ativo`).
// O navegador não diz a CPU de cada app, só dá para medir a página inteira:
// - cpu: quanto a página ficou ocupada. Um relógio de 50 ms mede o quanto ele atrasou (atraso = a página estava
//   fazendo outra coisa) e as tarefas longas (> 50 ms) que o próprio navegador avisa; vale o maior dos dois.
// - fps: quantos quadros a página desenhou por segundo.
// - memoria: a memória do JavaScript da página, em MB (só no Chrome/Edge; nos outros fica null).
// - nucleos: os núcleos do processador do aparelho.
const INTERVALO_DO_RELOGIO = 50

export const useUsoReal = (ativo, aCadaMs) => {
    const [uso, setUso] = useState(null)

    useEffect(() => {
        if (!ativo) return undefined
        let atraso = 0
        let tarefasLongas = 0
        let quadros = 0
        let inicio = performance.now()

        let esperado = performance.now() + INTERVALO_DO_RELOGIO
        let relogio
        const tique = () => {
            const agora = performance.now()
            atraso += Math.max(0, agora - esperado)
            esperado = agora + INTERVALO_DO_RELOGIO
            relogio = setTimeout(tique, INTERVALO_DO_RELOGIO)
        }
        relogio = setTimeout(tique, INTERVALO_DO_RELOGIO)

        let pedido
        const contarQuadro = () => {
            quadros += 1
            pedido = requestAnimationFrame(contarQuadro)
        }
        pedido = requestAnimationFrame(contarQuadro)

        let observador
        try {
            observador = new PerformanceObserver((lista) => {
                lista.getEntries().forEach((tarefa) => { tarefasLongas += tarefa.duration })
            })
            observador.observe({ type: 'longtask' })
        } catch {
            observador = null
        }

        const medir = () => {
            const agora = performance.now()
            const janela = agora - inicio
            if (janela <= 0) return
            setUso({
                cpu: Math.min(100, (Math.max(atraso, tarefasLongas) / janela) * 100),
                fps: Math.round((quadros / janela) * 1000),
                memoria: performance.memory ? performance.memory.usedJSHeapSize / 1048576 : null,
                nucleos: navigator.hardwareConcurrency || null,
            })
            atraso = 0
            tarefasLongas = 0
            quadros = 0
            inicio = agora
        }
        const intervalo = setInterval(medir, aCadaMs)

        return () => {
            clearTimeout(relogio)
            cancelAnimationFrame(pedido)
            clearInterval(intervalo)
            observador?.disconnect()
        }
    }, [ativo, aCadaMs])

    return uso
}
