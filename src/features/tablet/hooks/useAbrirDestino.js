import { APPS } from '../apps.config'
import { useSistemaTablet } from '../contexts/SistemaTablet'

// Abre um app ou um lugar do Config, pelo "endereço" (destino). Usado pela pesquisa do menu iniciar, pelos botões
// das notificações e pelo menu do botão direito.
// destino: { app } ou { categoria, aba?, secao?, destacar?: 'temas' | 'wallpaper' | 'idioma' } (ver
// pesquisaMenuIniciar.js). O Config lê o destinoConfig ao abrir (ou na hora, se já estiver aberto)
export const useAbrirDestino = () => {
    const { abrirApp, setDestacarTemas, setDestacarWallpaper, setDestacarIdioma, setDestinoConfig } = useSistemaTablet()

    return (destino) => {
        if (destino.app && destino.app !== 'app_config') {
            abrirApp(destino.app, APPS[destino.app].telaInicial)
            return
        }
        if (destino.destacar === 'temas') setDestacarTemas(true)
        else if (destino.destacar === 'wallpaper') setDestacarWallpaper(true)
        else if (destino.destacar === 'idioma') setDestacarIdioma(true)
        else if (destino.categoria) setDestinoConfig({ categoria: destino.categoria, aba: destino.aba, secao: destino.secao })
        abrirApp('app_config', APPS.app_config.telaInicial)
    }
}
