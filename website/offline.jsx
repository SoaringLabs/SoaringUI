import { createRoot } from 'react-dom/client'
import { GameSurface, SessionProvider } from './components/Shell'
import { Demo } from './components/Widgets'
import { components } from './lib/pages'

const SAMPLE_IDS = ['Button', 'Tabs', 'Dropdown', 'SearchBox', 'Switch', 'Tooltip']

function Sampler() {
  return (
    <SessionProvider>
      <div className="sampler-page">
        <div className="sampler-head">
          <h1>SoaringUI Sampler</h1>
          <small>v{process.env.NEXT_PUBLIC_SUI_VERSION}</small>
        </div>
        <GameSurface>
          {SAMPLE_IDS.map((key) => (
            <article className="sampler-row" key={key}>
              <label>{components[key][1]}</label>
              <div className="sample">
                <Demo id={key} o={components[key][3]} />
              </div>
            </article>
          ))}
        </GameSurface>
      </div>
    </SessionProvider>
  )
}

createRoot(document.getElementById('root')).render(<Sampler />)
