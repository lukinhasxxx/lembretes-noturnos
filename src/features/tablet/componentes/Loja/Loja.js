import { useState } from 'react'
import './Loja.css'
import WindowBar from '../../sistema/WindowBar/WindowBar'
import { APPS } from '../../apps.config'
import { TEMAS } from '../../hooks/useTemaSistema'
import { useSistemaTablet } from '../../contexts/SistemaTablet'
import { useTrocaDeTema } from '../BotaoTema/useTrocaDeTema'
import { ITENS_DA_LOJA } from './catalogoDaLoja'
import { useInstalados } from './instalados'
import { desinstalarItem, instalarItem, tamanhoLegivel } from './instalarDaLoja'

const imagem = (caminho) => process.env.PUBLIC_URL + caminho

// Loja: os jogos e o tema Personalizado, instalados de verdade (ver instalarDaLoja.js). Um cartão por item:
// Instalar → barra com os bytes chegando → Abrir / Desinstalar. O que não foi instalado não existe no sistema.
const Loja = ({ fecharApp, minimizarApp, classeAnimacao }) => {
    const { tema, setTema, abrirApp, appsAbertos } = useSistemaTablet()
    // "Usar" o tema Personalizado: entra com a passagem dele, como pelo Config
    const { aplicarPersonalizado, transicoes } = useTrocaDeTema()
    const instalados = useInstalados()
    // downloads em andamento: { [id]: { chegou, total } | { erro } }
    const [baixando, setBaixando] = useState({})

    const mudarDownload = (id, valor) => setBaixando((atual) => {
        const { [id]: _, ...resto } = atual
        return valor ? { ...resto, [id]: valor } : resto
    })

    const instalar = async (item) => {
        mudarDownload(item.id, { chegou: 0, total: item.tamanho })
        try {
            await instalarItem(item, (progresso) => mudarDownload(item.id, progresso))
            mudarDownload(item.id, null)
        } catch (erro) {
            mudarDownload(item.id, { erro: erro.message || 'Sem conexão' })
        }
    }

    const desinstalar = async (item) => {
        if (appsAbertos.includes(item.id)) fecharApp(item.id)
        // o tema Personalizado sai junto: quem estava nele volta para o CyberOS (e o Personalizar fecha)
        if (item.id === 'tema_personalizado') {
            if (appsAbertos.includes('app_pacotes_de_tema')) fecharApp('app_pacotes_de_tema')
            if (tema === TEMAS.personalizado) setTema(TEMAS.padrao)
        }
        mudarDownload(item.id, { removendo: true })
        await desinstalarItem(item)
        mudarDownload(item.id, null)
    }

    const abrir = (item) => {
        if (APPS[item.id]) return abrirApp(item.id, APPS[item.id].telaInicial)
        if (tema === TEMAS.personalizado) return abrirApp('app_pacotes_de_tema', 'pacotes.exe')
        aplicarPersonalizado()
    }

    return (
        <div className={`janela-loja ${classeAnimacao}`}>
            <WindowBar fecharApp={fecharApp} minimizarApp={minimizarApp} idDoAppPraFechar='app_loja' escura={tema === TEMAS.noturno}>
                <div className='loja-titulo-janela'>
                    <img src={imagem(APPS.app_loja.icone)} alt='' />
                    <p>Loja</p>
                </div>
            </WindowBar>

            <div className='loja-corpo'>
                <div className='loja-grade'>
                    {ITENS_DA_LOJA.map((item) => {
                        const instalado = instalados[item.id]
                        const download = baixando[item.id]
                        const descendo = download && !download.erro && !download.removendo
                        const porcento = descendo ? Math.min(100, Math.round((download.chegou / download.total) * 100)) : 0
                        return (
                            <article key={item.id} className={`loja-cartao ${instalado ? 'instalado' : ''}`}>
                                <img className='loja-icone' src={imagem(item.icone)} alt='' draggable={false} />
                                <div className='loja-info'>
                                    <div className='loja-nome'>
                                        <strong>{item.nome}</strong>
                                        <span className='loja-tipo'>{item.tipo}</span>
                                    </div>
                                    <p className='loja-autor'>{item.autor}</p>
                                    <p className='loja-descricao'>{item.descricao}</p>

                                    {download?.removendo ? (
                                        <p className='loja-removendo'>Desinstalando…</p>
                                    ) : descendo ? (
                                        <div className='loja-progresso' role='progressbar' aria-valuenow={porcento} aria-valuemin={0} aria-valuemax={100}>
                                            <div className='loja-barra'><span style={{ width: `${porcento}%` }} /></div>
                                            <p>Baixando… {tamanhoLegivel(download.chegou)} de {tamanhoLegivel(download.total)}</p>
                                        </div>
                                    ) : (
                                        <div className='loja-acoes'>
                                            {instalado ? (
                                                <>
                                                    <button className='loja-botao principal' onClick={() => abrir(item)}>
                                                        {APPS[item.id] ? 'Abrir' : tema === TEMAS.personalizado ? 'Personalizar' : 'Usar'}
                                                    </button>
                                                    <button className='loja-botao' onClick={() => desinstalar(item)}>Desinstalar</button>
                                                    <span className='loja-tamanho'>{tamanhoLegivel(instalado.bytes)}</span>
                                                </>
                                            ) : (
                                                <>
                                                    <button className='loja-botao principal' onClick={() => instalar(item)}>Instalar</button>
                                                    <span className='loja-tamanho'>{tamanhoLegivel(item.tamanho)}</span>
                                                </>
                                            )}
                                        </div>
                                    )}
                                    {download?.erro && <p className='loja-erro'>Não deu para instalar: {download.erro}</p>}
                                </div>
                            </article>
                        )
                    })}
                </div>

                <p className='loja-aviso'>Outros jogos e apps estão em construção.</p>
            </div>
            {transicoes}
        </div>
    )
}

export default Loja
