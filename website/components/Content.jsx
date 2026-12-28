'use client'
import { useState } from 'react'
import Link from 'next/link'
import { componentMeta, components, groups, paths } from '../lib/pages'
import { iconMap } from '../lib/catalog'
import { COMPONENT_DOCS } from '../lib/docs'
import theme from '../../src/tokens/theme.json'
import { DataTable, Demo, Icon } from './Widgets'
import { GameSurface } from './Shell'
import { motionSpec, usePresence } from '../lib/motion'
import { CheckGlyph, CloseGlyph, SearchGlyph } from './glyphs'
import Playground, { Code } from './Playground'

const HERO_GROUPS = [
  { name: '黑石深渊', status: '招募中', count: 4, cap: 5 },
  { name: '通灵学院', status: '招募中', count: 3, cap: 5 },
  { name: '斯坦索姆', status: '已满员', count: 5, cap: 5 },
]

function HomePage() {
  return (
    <>
      <section className="doc-landscape" aria-label="活动手册交互示意">
        <GameSurface className="doc-hero-window">
          <div className="doc-hero-row head">
            <b>活动手册</b>
            <small>地下城　　×</small>
          </div>
          <div className="doc-hero-row">
            <Link href={paths.SearchBox} className="doc-hero-lookup">
              <SearchGlyph size={11} />
              <span>搜索活动…</span>
            </Link>
            <Link href={paths.ToggleChip} className="doc-hero-chip">
              只看未满
            </Link>
          </div>
          <Link href={paths.ListView} className="doc-hero-list-item active">
            <span>黑石深渊</span>
            <small>招募中　4 / 5</small>
          </Link>
          <Link href={paths.ListView} className="doc-hero-list-item">
            <span>通灵学院</span>
            <small>招募中　3 / 5</small>
          </Link>
          <div className="doc-hero-row foot">
            <small>共 2 支队伍</small>
            <Link href={paths.Button} className="doc-hero-cta">
              创建队伍
            </Link>
          </div>
        </GameSurface>
      </section>

      <div className="doc-scene-caption">
        <span>
          活动手册
          <small>点击搜索框或「创建队伍」直接进入对应组件文档</small>
        </span>
        <Link href={paths.Showcase}>插件案例　↗</Link>
      </div>

      <div className="doc-paper">
        <section className="doc-intro">
          <div>
            <h1>魔兽世界插件的 Lua 组件库</h1>
            <p>
              面向魔兽世界无限服 16001（Lua 5.1）。将 SoaringUI 随插件一起打包，玩家无需额外安装。
              <br />
              在这里预览控件、调整参数、查阅 Lua API 并复制可直接运行的示例。
            </p>
          </div>
          <Link className="doc-link" href={paths.Start}>
            快速接入　→
          </Link>
        </section>

        <div className="doc-heading">
          <b>组件速览</b>
          <i aria-hidden="true" />
          <small>
            {groups.length} 类　/　{Object.keys(components).length} 个组件
          </small>
        </div>

        <div className="doc-plates">
          <Link className="doc-plate-card" href={paths.Button}>
            <img src="/art/plate-button.svg" alt="" width={130} height={84} />
            <div>
              <b>按钮</b> <small>Button</small>
              <p>调整样式、尺寸和状态　↗</p>
            </div>
          </Link>
          <Link className="doc-plate-card" href={paths.SearchBox}>
            <img src="/art/plate-search.svg" alt="" width={130} height={84} />
            <div>
              <b>搜索框</b> <small>SearchBox</small>
              <p>查看即时筛选与清除用法　↗</p>
            </div>
          </Link>
          <Link className="doc-plate-card" href={paths.AppWindow}>
            <img src="/art/plate-window.svg" alt="" width={130} height={84} />
            <div>
              <b>组合窗口</b> <small>AppWindow</small>
              <p>拆解活动手册的多区域布局　↗</p>
            </div>
          </Link>
        </div>

        <div className="doc-heading">
          <b>按分类浏览全部组件</b>
          <i aria-hidden="true" />
          <small>点击直达独立文档页</small>
        </div>

        <div className="doc-dir-grid">
          {groups.map(({ title, items }) => (
            <section key={title} className="doc-dir-group">
              <div className="doc-dir-group-head">
                <h3>{title}</h3>
                <small>{String(items.length).padStart(2, '0')}</small>
              </div>
              <div className="doc-dir-list">
                {items.map(([id, name]) => (
                  <Link key={id} href={paths[id]} className="doc-dir-item">
                    <span>{name}</span>
                    <small>{id}</small>
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>

        <div className="doc-heading">
          <b>开发指南</b>
          <i aria-hidden="true" />
        </div>

        <Link className="doc-jump" href={paths.Start}>
          <b>接入指南</b>
          <span>准备 Python 环境、打包示例插件，并在游戏内用 /suistart 打开第一个窗口</span>
          <span aria-hidden="true">→</span>
        </Link>
        <Link className="doc-jump" href={paths.Foundation}>
          <b>设计规范</b>
          <span>查阅实际游戏主题中的颜色、字号、尺寸、动效曲线与 Lua 调用方法</span>
          <span aria-hidden="true">→</span>
        </Link>
        <Link className="doc-jump" href={paths.Showcase}>
          <b>插件案例</b>
          <span>查看完整窗口拆解、交互列表与网页模拟和游戏客户端实测的差异说明</span>
          <span aria-hidden="true">→</span>
        </Link>
      </div>
    </>
  )
}

function MotionCurvePreview() {
  const [played, setPlayed] = useState(false)
  return (
    <section>
      <div className="doc-row" style={{ marginTop: 28, marginBottom: 10 }}>
        <h2 style={{ margin: 0 }}>动效引擎曲线</h2>
        <button
          type="button"
          className="doc-action-btn"
          onClick={() => setPlayed((v) => !v)}
        >
          {played ? '复位预览' : '试播曲线'}
        </button>
      </div>
      <GameSurface className="doc-token-grid doc-motion-grid">
        {Object.entries(motionSpec.easings).map(([name, curve]) => (
          <div key={name} className="doc-token-card">
            <div className="motion-track" aria-hidden="true">
              <span
                className="motion-puck"
                data-active={played ? 'true' : 'false'}
                style={{ transitionTimingFunction: curve }}
              />
            </div>
            <div>{name}</div>
            <code title={curve}>
              {curve.replace(/0\.\d{5,}/g, (value) => Number(value).toFixed(4))}
            </code>
          </div>
        ))}
      </GameSurface>
    </section>
  )
}

const FEATURED_SWATCHES = [
  ['bgFrame', '窗口底色', '主窗口与面板底层'],
  ['bgControl', '控件底色', '次按钮与交互背景'],
  ['bgControlActive', '选中与主按钮底色', '主操作与激活态'],
  ['accent', '古铜强调色', '核心高亮、指示条与滑块'],
  ['accentBright', '高亮文字色', '标题、主按钮文字'],
  ['textPrimary', '正文文字色', '高对比可读内容'],
  ['success', '成功语义色', '已同步状态与正向反馈'],
  ['danger', '危险语义色', '移除、错误与破坏操作'],
]

function FoundationPage() {
  return (
    <div className="doc-paper doc-guide">
      <div className="doc-guide-eyebrow">开发指南　/　设计规范</div>
      <h1>
        设计规范 <span>Foundation</span>
      </h1>
      <p>
        所有游戏内颜色、字号、间距、布局尺寸与动效曲线统一维护在{' '}
        <code>src/tokens/theme.json</code>，构建时编译进 <code>SoaringUI.lua</code> 并暴露在{' '}
        <code>UI.color</code>、<code>UI.type</code>、<code>UI.size</code>、<code>UI.space</code>、
        <code>UI.layout</code> 和 <code>UI.motion</code>。
      </p>

      <div className="doc-callout">
        <strong>区分展示站样式与游戏内主题</strong>
        展示站文档区使用深铜青（<code>#161f1d</code> / <code>#71bfaf</code> /{' '}
        <code>#e1b37e</code>）以便长时间阅读；游戏内控件本身始终沿用暖炭黑与古铜金（
        <code>#181715</code> / <code>#c8a86b</code>）。网页标尺与预览区仅在预览容器内应用游戏主题变量。
      </div>

      <h2>核心色板</h2>
      {FEATURED_SWATCHES.map(([token, label, usage]) => {
        const [hex, alpha] = theme.color[token]
        return (
          <div key={token} className="doc-sw">
            <i style={{ background: hex, opacity: alpha }} />
            <b>{label}</b>
            <code>UI.color.{token}</code>
            <span>{usage}</span>
            <small>
              {hex.toUpperCase()} · {Math.round(alpha * 100)}%
            </small>
          </div>
        )
      })}

      <h2>在 Lua 中使用主题令牌</h2>
      <Code
        title="主题调用示例（Lua 5.1）"
        source={`local _, ns = ...\nlocal UI = ns.SoaringUI\n\n-- 设置填充或文字颜色（直接传令牌名）\nlocal title = UI.createText(parent, { x = 12, y = 12, style = "title", color = "accentBright", text = "活动手册" })\nlocal tagged = UI.colorize("已同步", "success")\n\n-- 尊重玩家偏好关闭过渡与持续旋转（Toast 停留时间仍保留）\nUI.setReducedMotion(false)`}
      />

      {Object.entries({
        type: '文字层级 · UI.type',
        space: '间距 · UI.space',
        size: '尺寸 · UI.size',
        layout: '布局带高宽 · UI.layout',
        motion: '动效时长 · UI.motion',
        icons: '内置图标 · UI.media',
        color: '完整色彩令牌 · UI.color',
      }).map(([key, title]) => (
        <section key={key}>
          <h2>{title}</h2>
          <GameSurface className="doc-token-grid">
            {Object.entries(
              key === 'icons'
                ? iconMap
                : key === 'motion'
                  ? { ...theme.motion, ...motionSpec.durations }
                  : theme[key],
            )
              .filter(([k]) => k !== 'exitFactor')
              .map(([k, v]) => (
                <div key={k} className="doc-token-card">
                  {key === 'color' && (
                    <div
                      className="doc-token-swatch"
                      style={{ background: 'var(--' + k + ')' }}
                    />
                  )}
                  {key === 'icons' && (
                    <div className="doc-token-icon">
                      <Icon name={k} side={20} />
                    </div>
                  )}
                  {key === 'type' && (
                    <div
                      style={{
                        fontSize: v.size,
                        color: 'var(--' + v.color + ')',
                        marginBottom: 6,
                        lineHeight: 1.3,
                      }}
                    >
                      集结号 · RallyCall
                    </div>
                  )}
                  <div>{k}</div>
                  <code>
                    {key === 'icons'
                      ? v
                      : key === 'color'
                        ? v[0] + ' / ' + Math.round(v[1] * 100) + '%'
                        : key === 'type'
                          ? v.size + ' ui · ' + v.color
                          : key === 'motion'
                            ? Math.round(v * 1000) + ' ms'
                            : v + ' ui'}
                  </code>
                </div>
              ))}
          </GameSurface>
        </section>
      ))}

      <MotionCurvePreview />

      <div style={{ marginTop: 28 }}>
        <Link className="doc-link" href={paths.Button}>
          在标尺上查看按钮　→
        </Link>
      </div>
    </div>
  )
}

function InteractiveActivityManual() {
  const [query, setQuery] = useState('')
  const [openOnly, setOpenOnly] = useState(false)
  const [selected, setSelected] = useState('黑石深渊')

  const rows = HERO_GROUPS.filter(
    (g) => (!openOnly || g.count < g.cap) && g.name.includes(query.trim()),
  )

  return (
    <GameSurface className="doc-hero-window">
      <div className="doc-hero-row head">
        <b>活动手册</b>
        <small>地下城　　×</small>
      </div>
      <div className="doc-hero-row">
        <div className="search-field" style={{ width: 224, height: 26, maxWidth: '68%' }}>
          <span className="search-icon" aria-hidden="true">
            <SearchGlyph size={11} />
          </span>
          <input
            className="field search-input"
            type="search"
            aria-label="筛选活动手册"
            placeholder="搜索活动…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') e.currentTarget.blur()
            }}
          />
          {query && (
            <button
              type="button"
              className="search-clear"
              aria-label="清除搜索"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setQuery('')}
            >
              <CloseGlyph size={9} />
            </button>
          )}
        </div>
        <button
          type="button"
          className="toggle-chip"
          style={{ width: 98, height: 26, fontSize: 11 }}
          aria-pressed={openOnly}
          data-checked={openOnly ? 'true' : 'false'}
          onClick={() => setOpenOnly((v) => !v)}
        >
          <span className="toggle-chip-label">只看未满</span>
          <span className="chip-box" aria-hidden="true">
            <CheckGlyph size={9} checked={openOnly} />
          </span>
        </button>
      </div>
      {rows.length ? (
        rows.map((item) => (
          <button
            key={item.name}
            type="button"
            className={'doc-hero-list-item' + (selected === item.name ? ' active' : '')}
            style={{ width: '100%' }}
            onClick={() => setSelected(item.name)}
          >
            <span>{item.name}</span>
            <small>
              {item.status}　{item.count} / {item.cap}
            </small>
          </button>
        ))
      ) : (
        <div style={{ padding: '18px 8px', textAlign: 'center', fontSize: 12, color: '#948d81' }}>
          暂无匹配的活动
        </div>
      )}
      <div className="doc-hero-row foot">
        <small>共 {rows.length} 支队伍</small>
        <Link href={paths.Button} className="doc-hero-cta">
          创建队伍
        </Link>
      </div>
    </GameSurface>
  )
}

function ShowcaseDataCase({ title, columns, items }) {
  const [query, setQuery] = useState('')
  const rows = items.filter((r) => r[0].includes(query))
  const clearPresence = usePresence(query.length > 0, 'control')

  return (
    <section className="doc-showcase-case">
      <div className="doc-showcase-case-head">
        <h3 style={{ margin: 0 }}>{title}</h3>
        <div className="doc-showcase-links">
          <Link href={paths.SearchBox}>SearchBox</Link>
          <Link href={paths.Table}>Table</Link>
          <Link href={paths.EmptyState}>EmptyState</Link>
        </div>
      </div>
      <GameSurface className="doc-showcase-stage">
        <div className="search-field doc-showcase-search">
          <span className="search-icon" aria-hidden="true">
            <SearchGlyph size={11} />
          </span>
          <input
            className="field search-input"
            type="search"
            aria-label={'搜索' + columns[0]}
            placeholder={'搜索' + columns[0] + '…'}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {clearPresence.mounted && (
            <button
              type="button"
              className="search-clear"
              aria-label="清除搜索"
              style={clearPresence.style}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setQuery('')}
            >
              <CloseGlyph size={9} />
            </button>
          )}
        </div>
        {rows.length ? (
          <DataTable o={{ columns, items: rows, h: 130 }} />
        ) : (
          <Demo id="EmptyState" o={{ w: 300, h: 110 }} />
        )}
      </GameSurface>
    </section>
  )
}

function ShowcasePage() {
  return (
    <>
      <section className="doc-landscape" aria-label="活动手册可交互案例">
        <InteractiveActivityManual />
      </section>
      <div className="doc-scene-caption">
        <span>
          活动手册
          <small>可输入搜索、切换「只看未满」或选中条目；点击「创建队伍」进入 Button 文档</small>
        </span>
        <Link href={paths.AppWindow}>查看 AppWindow 布局　↗</Link>
      </div>

      <div className="doc-paper doc-guide">
        <div className="doc-guide-eyebrow">开发指南　/　插件案例</div>
        <h1>
          插件案例 <span>Showcase</span>
        </h1>
        <p>
          把查找与筛选固定在工具栏，把主动作留在底部状态栏。切换分类或滚动列表时，高频入口的位置始终保持稳定。
        </p>

        <h2>活动手册组件拆解</h2>
        {[
          ['AppWindow', '组合窗口', '外层容器按 order 自动切分标题栏、工具栏、列表与底栏'],
          ['Header', '窗口标题栏', '承载品牌标题、副标题与关闭入口，并支持拖拽窗口'],
          ['SearchBox', '搜索框', '工具栏左侧即时过滤，支持一键清空与 Esc 取消焦点'],
          ['ToggleChip', '筛选标签', '工具栏右侧切换「只看未满」布尔条件'],
          ['ListView', '滚动列表', '主体区域复用可见行渲染活动列表并维持选中态'],
          ['Footer', '底部状态栏', '左侧汇报当前筛选数量，右侧放置次要或主操作'],
          ['Button', '按钮', '底部「创建队伍」使用 primary 112 × 28 主按钮'],
        ].map(([compId, cn, role]) => (
          <Link key={compId} className="doc-jump" href={paths[compId]}>
            <b>{cn}</b>
            <span>
              {compId}　/　{role}
            </span>
            <span aria-hidden="true">→</span>
          </Link>
        ))}

        <h2>组合数据视图示例</h2>
        <p>以下两组示例使用本地模拟数据，演示 SearchBox、可排序 Table 与 EmptyState 的联动。</p>

        <ShowcaseDataCase
          title="集结号 · RallyCall"
          columns={['活动', '人数', '等级']}
          items={[
            ['黑石深渊', 4, 56],
            ['通灵学院', 2, 60],
            ['厄运之槌', 3, 58],
          ]}
        />
        <ShowcaseDataCase
          title="路书 · LootBook"
          columns={['物品', '部位', '品质']}
          items={[
            ['晨星长剑', '主手', '稀有'],
            ['寒霜指环', '手指', '史诗'],
            ['远行斗篷', '背部', '优秀'],
          ]}
        />

        <div className="doc-callout">
          <strong>网页模拟与游戏实际效果的差异</strong>
          <ul>
            <li>
              <strong>单位与字体：</strong>网页预览采用 CSS 像素和系统字体；游戏内使用受 UI Scale
              影响的 UI 单位与 <code>STANDARD_TEXT_FONT</code>，物理像素需在客户端核对。
            </li>
            <li>
              <strong>客户端原生数据：</strong>职业色、品质色、职责图集、物品提示与小地图停靠在网页中为示意表现，游戏内分别读取{' '}
              <code>RAID_CLASS_COLORS</code>、<code>ITEM_QUALITY_COLORS</code>、<code>SetAtlas</code>、
              <code>C_Item</code> 与 <code>Minimap</code>。
            </li>
            <li>
              <strong>键盘与战斗限制：</strong>网页按浏览器焦点规则响应方向键和 Esc；游戏内浮层在{' '}
              <code>InCombatLockdown()</code> 期间不会抢占键盘输入。
            </li>
            <li>
              <strong>视觉验收方式：</strong>在游戏内安装开发期 <code>SoaringUIGallery</code>，用{' '}
              <code>/sui 组件名</code> 查看控件的实际外观与交互。
            </li>
          </ul>
        </div>
      </div>
    </>
  )
}

function StartPage() {
  return (
    <div className="doc-paper doc-guide">
      <div className="doc-guide-eyebrow">开发指南　/　接入指南</div>
      <h1>
        接入指南 <span>Quick start</span>
      </h1>
      <p>
        SoaringUI 是内嵌在魔兽世界插件中的 Lua 5.1 UI 组件库（面向无限服 16001）。本网站仅用于查阅文档、调参与复制示例代码；实际控件在游戏客户端运行，玩家无需单独安装组件库。
      </p>

      <h2>01　准备环境并构建示例插件</h2>
      <p>
        准备 Python 3.9 或更高版本。构建独立运行库和打包插件不依赖 Node.js、网站构建或游戏客户端目录。在 SoaringUI 仓库根目录执行：
      </p>
      <Code
        title="Shell（仓库根目录）"
        source={'python3 scripts/build.py --runtime-only\npython3 scripts/embed.py examples/SoaringStarter'}
      />

      <h2>02　安装到游戏并用 /suistart 验证</h2>
      <p>
        将生成的 <code>dist/SoaringStarter.zip</code> 解压到客户端的{' '}
        <code>Interface/AddOns</code> 目录。登录游戏并在插件列表中启用{' '}
        <code>SoaringStarter</code>，在聊天框输入 <code>/suistart</code> 即可打开或收起示例窗口。
      </p>

      <h2>03　在自己的插件中加载与创建窗口</h2>
      <p>
        参考 <code>examples/SoaringStarter</code>，复制后重命名目录、同名 <code>.toc</code>、全局窗口名与斜杠命令。在{' '}
        <code>.toc</code> 元数据之后依次列出运行库与业务文件（打包脚本会自动把库文件和图标放进发布包的{' '}
        <code>Libs/SoaringUI/</code>）：
      </p>
      <Code
        title="MyAddon.toc"
        source={'Libs\\SoaringUI\\Media.lua\nLibs\\SoaringUI\\SoaringUI.lua\nMain.lua'}
      />
      <p>
        组件库挂载在插件私有命名空间 <code>ns.SoaringUI</code> 下，不污染全局命名空间。坐标{' '}
        <code>x</code> 向右、<code>y</code> 向下，尺寸为游戏 UI 单位：
      </p>
      <Code
        title="Main.lua"
        source={`local _, ns = ...\nlocal UI = ns.SoaringUI\nlocal win = UI.createAppWindow(UIParent, {\n    name = "MyAddonMainWindow",\n    w = 480,\n    h = 320,\n    header = { title = "我的插件", logo = true },\n    footer = { rightText = "SoaringUI " .. UI.version },\n})\nUI.createSearchBox(win.content, {\n    x = 16, y = 16, w = 238, h = 26,\n    placeholder = "搜索…",\n})`}
      />

      <h2>04　新插件内嵌与升级流程</h2>
      <p>
        首次接入或审阅新版本并确认升级时，使用 <code>--pin</code> 生成或更新{' '}
        <code>SoaringUI.lock</code>，并将锁文件提交到插件仓库。日常打包省略 <code>--pin</code>
        ，脚本会自动校验版本和文件哈希，避免意外升级：
      </p>
      <Code
        title="内嵌与升级命令"
        source={
          '# 首次接入或确认升级时锁定版本与 SHA256\npython3 scripts/embed.py ../MyAddon --pin\n\n# 日常打包（版本或文件内容变动时中止）\npython3 scripts/embed.py ../MyAddon'
        }
      />
      <div className="doc-callout">
        <strong>多插件隔离说明</strong>
        每个插件在发布包内携带各自私有的 <code>Libs/SoaringUI</code> 副本，独立管理样式、动效与共享 Tooltip，玩家只需安装插件本身。如需手动内嵌到自定义目录，请在加载前设置{' '}
        <code>ns.SoaringMediaPath = "Libs\\SoaringUI\\"</code> 并保留两份许可证文件。
      </div>

      <h2>05　游戏内图鉴</h2>
      <p>
        如需在真实客户端核对外观，可将开发期产物{' '}
        <code>dist/SoaringUIGallery-{process.env.NEXT_PUBLIC_SUI_VERSION || '0.1.0'}.zip</code>{' '}
        解压至{' '}
        <code>Interface/AddOns</code>（请勿随业务插件分发）。游戏内输入 <code>/sui</code> 或{' '}
        <code>/sui Button</code> 打开默认示例，检查尺寸、颜色和交互状态。
      </p>

      <div style={{ marginTop: 28 }}>
        <Link className="doc-link" href={paths.Button}>
          查看第一个按钮　→
        </Link>
      </div>
    </div>
  )
}

export default function Content({ id }) {
  if (id === 'Home') return <HomePage />
  if (id === 'Foundation') return <FoundationPage />
  if (id === 'Showcase') return <ShowcasePage />
  if (id === 'Start') return <StartPage />

  const entry = components[id]
  const meta = componentMeta[id]
  const doc = COMPONENT_DOCS[id]

  return (
    <>
      <div className="doc-row doc-crumb">
        <span>
          组件库　/　{meta.group}
        </span>
        <small>
          {String(meta.index).padStart(2, '0')}　/　{String(meta.total).padStart(2, '0')}
        </small>
      </div>
      <div className="doc-row doc-title-row">
        <h1>
          {entry[1]} <span>{id}</span>
        </h1>
        <code className="doc-sig">{doc.signature}</code>
      </div>
      <p className="doc-lead">{entry[2]}</p>
      <Playground key={id} entry={entry} />
    </>
  )
}
