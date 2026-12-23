import { useEffect, useState } from 'react'
import './PacotesDeTema.css'
import WindowBar from '../../sistema/WindowBar/WindowBar'
import { APPS } from '../../apps.config'
import { TEMAS } from '../../hooks/useTemaSistema'
import { useSistemaTablet } from '../../contexts/SistemaTablet'
import { useTrocaDeTema } from '../BotaoTema/useTrocaDeTema'
import {
    PACOTES_DE_TEMA, CORES_DO_ESQUEMA, aoMudarPacote, baixarPacote, desinstalarPacote, enderecoDoPacote,
    guardarPacote, lerEmUso, lerInstalados, usarPacote,
} from './catalogoDePacotes'

const imagem = (caminho) => process.env.PUBLIC_URL + caminho
const espera = (ms) => new Promise((pronto) => setTimeout(pronto, ms))

// Personalizar (vem com o tema Personalizado, da Loja): os pacotes de cores reais. Lista à esquerda; à direita, o
// escolhido: de onde vem, as 16 cores (depois de baixar) e Instalar / Usar / Desinstalar. As cores só pintam o
// tablet com o tema Personalizado em uso.
const PacotesDeTema = ({ fecharApp, minimizarApp, classeAnimacao }) => {
    const { tema } = useSistemaTablet()
    const { aplicarPersonalizado, transicoes } = useTrocaDeTema()
    // trocando de pacote ou desinstalando: { id, texto } (segura um pouco, nada é instantâneo)
    const [ocupado, setOcupado] = useState(null)
    const comPausa = async (id, texto, ms, acao) => {
        setOcupado({ id, texto })
        await espera(ms)
        acao()
        setOcupado(null)
    }
    const [instalados, setInstalados] = useState(lerInstalados)
    const [emUso, setEmUso] = useState(lerEmUso)
    const [escolhido, setEscolhido] = useState(PACOTES_DE_TEMA[0].id)
    // download em andamento: { id, progresso 0..1, bytes } ou { id, erro }
    const [baixando, setBaixando] = useState(null)

    useEffect(() => aoMudarPacote(() => {
        setInstalados(lerInstalados())
        setEmUso(lerEmUso())
    }), [])

    const pacote = PACOTES_DE_TEMA.find((p) => p.id === escolhido)
    const instalado = instalados[escolhido]
    const esteBaixando = baixando?.id === escolhido

    const instalar = async (id) => {
        setBaixando({ id, progresso: 0, bytes: 0 })
        try {
            const comeco = performance.now()
            const { esquema, bytes } = await baixarPacote(id, (progresso, chegou) => setBaixando({ id, progresso, bytes: chegou }))
            // o arquivo é pequeno (~0,5 KB) e chega na hora: segura um pouco para dar para ver a barra
            await espera(Math.max(0, 1400 - (performance.now() - comeco)))
            guardarPacote(id, esquema, bytes)
            setBaixando(null)
        } catch (erro) {
            setBaixando({ id, erro: erro.message || 'Sem conexão' })
        }
    }

    return (
        <div className={`janela-pacotes ${classeAnimacao}`}>
            <WindowBar fecharApp={fecharApp} minimizarApp={minimizarApp} idDoAppPraFechar='app_pacotes_de_tema' escura={tema === TEMAS.noturno}>
                <div className='pacotes-titulo-janela'>
                    <img src={imagem(APPS.app_pacotes_de_tema.icone)} alt='' />
                    <p>Personalizar</p>
                </div>
            </WindowBar>

            <div className='pacotes-corpo'>
                <ul className='pacotes-lista'>
                    {PACOTES_DE_TEMA.map((p) => {
                        const esquema = instalados[p.id]?.esquema
                        return (
                            <li key={p.id}>
                                <button
                                    className={`pacotes-item ${p.id === escolhido ? 'escolhido' : ''}`}
                                    onClick={() => setEscolhido(p.id)}
                                >
                                    <span className='pacotes-item-nome'>{p.nome}</span>
                                    <span className='pacotes-item-estado'>
                                        {emUso === p.id ? 'Em uso' : esquema ? 'Instalado' : baixando?.id === p.id && !baixando.erro ? 'Baixando…' : ''}
                                    </span>
                                    {esquema && (
                                        <span className='pacotes-item-cores' aria-hidden='true'>
                                            {['background', 'purple', 'cyan', 'green', 'yellow'].map((c) => (
                                                <i key={c} style={{ background: esquema[c] }} />
                                            ))}
                                        </span>
                                    )}
                                </button>
                            </li>
                        )
                    })}
                </ul>

                <div className='pacotes-detalhe'>
                    <h3>{pacote.nome}</h3>
                    <p className='pacotes-autor'>por {pacote.autor}</p>
                    <p className='pacotes-origem' title={enderecoDoPacote(pacote.id)}>
                        Arquivo original: cdn.jsdelivr.net › iTerm2-Color-Schemes › {pacote.id}.json
                    </p>


                    {instalado ? (
                        <div className='pacotes-amostra' aria-label='As 16 cores do pacote'>
                            {CORES_DO_ESQUEMA.map((c) => <i key={c} title={`${c} ${instalado.esquema[c]}`} style={{ background: instalado.esquema[c] }} />)}
                        </div>
                    ) : (
                        <p className='pacotes-dica'>Instale para baixar o arquivo e ver as cores.</p>
                    )}

                    {esteBaixando && !baixando.erro && (
                        <div className='pacotes-progresso'>
                            <div className='pacotes-barra'><span style={{ width: `${Math.round(baixando.progresso * 100)}%` }} /></div>
                            <p>Baixando… {baixando.bytes} bytes</p>
                        </div>
                    )}
                    {esteBaixando && baixando.erro && <p className='pacotes-erro'>Não deu para baixar: {baixando.erro}</p>}

                    {tema !== TEMAS.personalizado && (
                        <div className='pacotes-aviso'>
                            <p>
                                <strong>Você não está no tema CustomOS.</strong>
                                {' '}Os pacotes só pintam esse tema; os outros têm cores fixas.
                            </p>
                            <button className='pacotes-botao principal' onClick={aplicarPersonalizado}>Usar o tema CustomOS</button>
                        </div>
                    )}

                    {ocupado?.id === pacote.id && <p className='pacotes-dica pacotes-ocupado'>{ocupado.texto}</p>}

                    <div className='pacotes-botoes'>
                        {!instalado && (
                            <button className='pacotes-botao principal' disabled={esteBaixando && !baixando.erro} onClick={() => instalar(pacote.id)}>
                                Instalar
                            </button>
                        )}
                        {instalado && emUso !== pacote.id && (
                            <button className='pacotes-botao principal' disabled={Boolean(ocupado)} onClick={() => comPausa(pacote.id, 'Aplicando as cores…', 600, () => usarPacote(pacote.id))}>Usar</button>
                        )}
                        {instalado && emUso === pacote.id && (
                            <button className='pacotes-botao principal' disabled={Boolean(ocupado)} onClick={() => comPausa(pacote.id, 'Voltando às cores base…', 600, () => usarPacote(null))}>Tirar o pacote (cores base)</button>
                        )}
                        {instalado && (
                            <button className='pacotes-botao' disabled={Boolean(ocupado)} onClick={() => comPausa(pacote.id, 'Desinstalando…', 700, () => desinstalarPacote(pacote.id))}>
                                Desinstalar ({instalado.bytes} bytes)
                            </button>
                        )}
                    </div>
                </div>
            </div>
            {transicoes}
        </div>
    )
}

export default PacotesDeTema
