import '../styles/global.css'
import Navigation from './navigation'

export const metadata = {
  title: { default: 'SoaringUI · 魔兽世界插件设计系统', template: '%s · SoaringUI' },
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
