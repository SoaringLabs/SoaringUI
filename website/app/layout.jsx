import '../styles/global.css'
import Navigation from './navigation'

export const metadata = {
  metadataBase: new URL('https://wow-ui.soaring-labs.com'),
  alternates: { canonical: '/' },
  title: { default: 'SoaringUI · 魔兽世界插件 Lua UI 组件库', template: '%s · SoaringUI · WoW Addon UI' },
  description: '从 RallyCall 提取的魔兽世界插件界面组件。预览交互、调节参数并生成 Lua 代码。',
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
