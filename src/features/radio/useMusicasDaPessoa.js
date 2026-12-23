import { useEffect, useRef, useState } from 'react'
import { apagarMusica, lerMusicas, salvarMusica } from './musicasSalvas'

// maior arquivo aceito (uma música comum tem 3–10 MB)
export const TAMANHO_MAXIMO_MB = 40
// o que aparece embaixo do título no mini player (no lugar do artista)
const ARTISTA_DA_PESSOA = 'Sua música'

// "minha faixa.final.mp3" → "minha faixa.final"
const tirarExtensao = (nome) => nome.replace(/\.[^.]+$/, '')

const ehMusica = (arquivo) => arquivo.type.startsWith('audio/') || /\.(mp3|ogg|oga|wav|m4a|aac|flac|opus|weba)$/i.test(arquivo.name)

// do jeito que o rádio usa: nome com título\nartista e src (aqui um endereço blob: do próprio navegador)
const paraORadio = ({ id, nomeDoArquivo, arquivo }) => ({
    id,
    nome: `${tirarExtensao(nomeDoArquivo)}\n${ARTISTA_DA_PESSOA}`,
    nomeDoArquivo,
    src: URL.createObjectURL(arquivo),
    daPessoa: true,
})

// Músicas que a pessoa pôs na pasta Músicas (arrastando do computador ou escolhendo o arquivo). Ficam salvas no
// navegador (musicasSalvas.js) e entram no rádio depois das faixas que vêm com o projeto.
// adicionar(arquivos) → { adicionadas: [ids], recusadas: [{ nome, motivo }] }; remover(id)
export const useMusicasDaPessoa = () => {
    const [musicas, setMusicas] = useState([])
    // os endereços blob: criados, para liberar a memória ao remover
    const enderecosRef = useRef([])

    // F5: volta as que estavam salvas
    useEffect(() => {
        let cancelado = false
        lerMusicas().then((salvas) => {
            if (cancelado) return
            const doRadio = salvas.map(paraORadio)
            enderecosRef.current.push(...doRadio.map((musica) => musica.src))
            setMusicas((atuais) => [...doRadio, ...atuais])
        })
        return () => { cancelado = true }
    }, [])

    useEffect(() => () => enderecosRef.current.forEach((endereco) => URL.revokeObjectURL(endereco)), [])

    const adicionar = (arquivos) => {
        const recusadas = []
        const novas = []
        Array.from(arquivos).forEach((arquivo, indice) => {
            if (!ehMusica(arquivo)) {
                recusadas.push({ nome: arquivo.name, motivo: 'não é música' })
                return
            }
            if (arquivo.size > TAMANHO_MAXIMO_MB * 1024 * 1024) {
                recusadas.push({ nome: arquivo.name, motivo: `passa de ${TAMANHO_MAXIMO_MB} MB` })
                return
            }
            const salva = { id: `${Date.now()}-${indice}-${arquivo.name}`, nomeDoArquivo: arquivo.name, arquivo, adicionadaEm: Date.now() + indice }
            salvarMusica(salva)
            novas.push(paraORadio(salva))
        })
        enderecosRef.current.push(...novas.map((musica) => musica.src))
        if (novas.length) setMusicas((atuais) => [...atuais, ...novas])
        return { adicionadas: novas.map((musica) => musica.id), recusadas }
    }

    const remover = (id) => {
        apagarMusica(id)
        setMusicas((atuais) => {
            const saindo = atuais.find((musica) => musica.id === id)
            if (saindo) URL.revokeObjectURL(saindo.src)
            return atuais.filter((musica) => musica.id !== id)
        })
    }

    return { musicas, adicionar, remover }
}
