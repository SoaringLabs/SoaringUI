import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { Code } from './Playground'
import { LayersDemo, RowsDemo } from './PatternDemos'
import '../styles/patterns.css'

const recipes = [
  {
    id: 'Layers',
    title: '让 Esc 每次只关闭一层',
    host: '集结号 · 招募设置',
    Demo: LayersDemo,
    hint: '点「恢复默认」，按一次 Esc 取消确认，再按一次收起设置。也可以点「确定」观察开关的变化。',
    api: [
      ['OverlayStack', 'UI.createOverlayStack', '把同一窗口的浮层交给一个栈。退场期间仍由顶层接收 Esc，父窗口隐藏时清空。'],
      ['Drawer', 'UI.createDrawer', '设置控件放在 drawer.body。默认滑动整个宽度，distance=18 可短滑淡入，distance=0 只淡入淡出。'],
      ['transition', 'UI.transition', 'UI.transition(frame, from, to, seconds, paint, complete) 独占此帧的 OnUpdate。反向时传入当前进度，动画会自动遵循 UI.isReducedMotion()。'],
    ],
  },
  {
    id: 'Rows',
    title: '用五行控件浏览整份列表',
    host: '路书 · 副本掉落',
    Demo: RowsDemo,
    hint: '选中一件装备，拖动右侧滑块或滚动滚轮。选中项滚出视口后，底部仍保留它的名称。',
    api: [
      ['Scrollbar', 'UI.createScrollbar', '用 visible 和 total 指定行数。onChange 从 0 开始，SetRange 会在数据缩短时修正偏移。'],
      ['RowPool', 'UI.createRowPool', '调用 Update(items, offset + 1) 绑定可见行。按下时记录 Token，点击时通过 Get 核对记录。'],
    ],
  },
]

export default function Patterns() {
  return (
    <div className="doc-paper doc-guide doc-patterns">
      <div className="doc-guide-eyebrow">开发指南　/　交互范例</div>
      <h1>交互范例 <span>Patterns</span></h1>
      <p>这两份范例使用模拟数据。先在网页里试操作，再复制与游戏图鉴共用的 Lua 源码。</p>
      {recipes.map(({ id, title, host, Demo, hint, api }) => {
        const file = join(process.cwd(), '..', 'examples', 'patterns', id)
        return (
          <section key={id} id={id} className="doc-pattern">
            <div className="doc-pattern-stage">
              <div className="doc-row"><b>{host}</b><code>/sui {id}</code></div>
              <Demo />
            </div>
            <div className="doc-pattern-notes">
              <h2>{title}</h2>
              <p>{hint}</p>
              {api.map(([name, method, text]) => (
                <div className="doc-pattern-api" key={name} id={name}>
                  <code>{method}</code>
                  <span>{text}</span>
                </div>
              ))}
            </div>
            <details>
              <summary>查看 Lua 源码与按需配置</summary>
              <p>将配置合并到插件的 SoaringUI.json 中。复制示例后，将 UIParent 换成自己的容器。</p>
              <Code title="SoaringUI.json" source={readFileSync(file + '.json', 'utf8')} />
              <Code title={id + '.lua'} source={readFileSync(file + '.lua', 'utf8')} />
            </details>
          </section>
        )
      })}
    </div>
  )
}
