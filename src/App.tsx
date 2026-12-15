import { useEffect, useState } from 'react'
import parse, { Element } from 'html-react-parser'
import { startLegacyPage } from './legacy/runtime'
import Mascot from './Mascot'

const pages = import.meta.glob<string>('./legacy/pages/*.html', { query: '?raw', import: 'default', eager: true })
const name = window.location.pathname.split('/').pop()?.replace(/\.html$/, '') || 'index'
const page = pages['./legacy/pages/' + name + '.html'] ? name : 'index'
const markup = parse(pages['./legacy/pages/' + page + '.html'], {
  replace(node) {
    if (!(node instanceof Element)) return
    for (const name of ['onclick', 'onkeypress']) {
      const action = node.attribs[name]
      if (!action) continue
      node.attribs['data-legacy-' + name.slice(2)] = action
      delete node.attribs[name]
    }
  },
})

export default function App() {
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    startLegacyPage(page).catch((error: unknown) => {
      console.error('Unable to initialize this page.', error)
      setFailed(true)
    })
  }, [])

  return <>
    {markup}
    <Mascot page={page} />
    {failed && <p role="alert">เปิดหน้านี้ไม่ได้ กรุณาโหลดหน้าใหม่</p>}
  </>
}

