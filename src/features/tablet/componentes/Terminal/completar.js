import { appsVisiveis } from '../../apps.config'
import { pastasDoCaminho } from '../Arquivos/sistemaDeArquivos'
import { acharCaminho, normalizar, tirarAspas } from './caminhos'
import { COMANDOS, acharComando } from './comandos'

// os nomes que começam com o que foi digitado (sem diferenciar maiúscula nem acento), sem repetir
const comecamCom = (nomes, parcial) => {
    const procurado = normalizar(tirarAspas(parcial))
    return [...new Set(nomes)].filter((nome) => normalizar(nome).startsWith(procurado))
}

// nome com espaço vai entre aspas, como no cmd ("Área de trabalho")
const comAspas = (texto) => (/\s/.test(texto) ? `"${texto}"` : texto)

// Tab: as linhas possíveis, completando a última palavra (o Terminal põe a primeira; Tab de novo passa para a
// próxima). Na primeira palavra: comandos, apps e o que tem na pasta. Depois de um comando: o que tem na pasta do
// caminho que está sendo digitado (o "completar" de cada comando, no comandos.js, diz o quê)
export const opcoesDoTab = (linha, raiz, caminho) => {
    const [, palavra, espaco, argumento] = linha.match(/^\s*(\S*)(\s*)(.*)$/)
    const pastas = pastasDoCaminho(raiz, caminho)
    const pastaAtual = pastas[pastas.length - 1]
    const nomesDosApps = appsVisiveis().map((app) => app.nome)

    if (!espaco) {
        const nomes = [...COMANDOS.flatMap((comando) => comando.nomes), ...nomesDosApps, ...pastaAtual.filhos.map((item) => item.nome)]
        return comecamCom(nomes, palavra).map(comAspas)
    }

    const comando = acharComando(palavra)
    if (!comando?.completar) return []
    const inicio = `${palavra} `
    if (comando.completar === 'comando') return comecamCom(COMANDOS.flatMap((outro) => outro.nomes), argumento).map((nome) => inicio + nome)
    if (comando.completar === 'opcoes') return comecamCom(comando.opcoes, argumento).map((opcao) => inicio + opcao)

    // "Sistema\Te" → completa "Te" dentro de Sistema
    const semAspas = argumento.replace(/"/g, '')
    const corte = Math.max(semAspas.lastIndexOf('\\'), semAspas.lastIndexOf('/')) + 1
    const base = semAspas.slice(0, corte)
    const pasta = base ? acharCaminho(raiz, caminho, base).item : pastaAtual
    if (pasta?.tipo !== 'pasta') return []
    const itens = pasta.filhos.filter((item) => comando.completar !== 'pasta' || item.tipo === 'pasta')
    const nomes = [...itens.map((item) => item.nome), ...(comando.completar === 'app' && !base ? nomesDosApps : [])]
    return comecamCom(nomes, semAspas.slice(corte)).map((nome) => inicio + comAspas(base + nome))
}
