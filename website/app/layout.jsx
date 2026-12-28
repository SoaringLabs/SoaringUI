import '../styles/global.css'
import '../styles/doc.css'
import Navigation from './navigation'

export const metadata = {
  metadataBase: new URL('https://wow-ui.soaring-labs.com'),
  alternates: { canonical: '/' },
  title: {
    default: 'SoaringUI · 魔兽世界插件 Lua UI 组件库',
    template: '%s · SoaringUI · WoW Addon UI',
  },
  description:
    '面向魔兽世界无限服 16001 的 Lua 5.1 插件 UI 组件库。预览 42 个控件、调整参数、查阅 Lua API 并复制示例代码。',
}

export default function Layout({ children }) {
  return (
    <html lang="zh-CN">
      <body>
        <Navigation>{children}</Navigation>
      </body>
    </html>
  )
}
