import { createRoot } from 'react-dom/client'
import { useEffect, useState } from 'react'
import Shell from './components/Shell'
import Content from './components/Content'
import { Demo } from './components/Widgets'
import { components, paths, pageTitle } from './lib/pages'

const hashes = Object.fromEntries(Object.keys(paths).map((id) => [id, '#' + id]))
function current() {
  const id = location.hash.slice(1)
  return Object.hasOwn(hashes, id) ? id : 'Button'
}
function OfflineLink(props) {
  return <a {...props} />
}
function Offline() {
  const [id, setId] = useState(current)
  useEffect(() => {
    function update() {
      setId(current())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', update)
    return () => window.removeEventListener('hashchange', update)
  }, [])
  useEffect(() => {
    document.title = pageTitle(id) + ' · SoaringUI'
  }, [id])
  return (
    <Shell current={id} paths={hashes} Link={OfflineLink}>
      {process.env.SUI_SAMPLER ? (
        ['Button', 'Tabs', 'Dropdown', 'SearchBox', 'Switch', 'Tooltip'].map((key) => (
          <article className="row" key={key}>
            <label>{components[key][1]}</label>
            <div className="sample">
              <Demo id={key} o={components[key][3]} />
            </div>
          </article>
        ))
      ) : (
        <Content key={id} id={id} />
      )}
    </Shell>
  )
}
createRoot(document.getElementById('root')).render(<Offline />)
