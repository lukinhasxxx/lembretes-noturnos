import './SeletorDeTema.css'
import { TEMAS_DA_CENA } from './luzDaCena.config'

// Seletor provisório (só para testar os temas com ?luz): uma pílula discreta no alto da tela.
// Os botões saem do TEMAS_DA_CENA, então um tema novo no config aparece aqui sozinho.
const SeletorDeTema = ({ tema, aoEscolher }) => (
    <div className='seletor-tema-cena' role='group' aria-label='Tema da cena'>
        {Object.entries(TEMAS_DA_CENA).map(([chave, { nome }]) => (
            <button
                key={chave}
                type='button'
                className={chave === tema ? 'ativo' : ''}
                aria-pressed={chave === tema}
                onClick={() => aoEscolher(chave)}
            >
                {nome}
            </button>
        ))}
    </div>
)

export default SeletorDeTema
