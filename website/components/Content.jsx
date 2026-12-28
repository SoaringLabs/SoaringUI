'use client'
import { useState } from 'react'
import { components } from '../lib/pages'
import { iconMap } from '../lib/catalog'
import theme from '../../src/tokens/theme.json'
import { Icon, DataTable, Demo } from './Widgets'
import { motionSpec, usePresence } from '../lib/motion'
import { SearchGlyph, CloseGlyph } from './glyphs'
import Playground, { Code } from './Playground'

function Heading({ title, en, desc, group = 'Components' }) {
  return (
    <>
      <div className="eyebrow">WoW Addon UI / {group}</div>
      <h1>
        {title} <span>{en}</span>
      </h1>
      <p>{desc}</p>
    </>
  )
}

function MotionCurvePreview() {
  const [played, setPlayed] = useState(false)
  return (
    <section>
      <div className="between">
        <h2>动效引擎曲线</h2>
        <button type="button" className="small" onClick={() => setPlayed((v) => !v)}>
          {played ? '复位预览' : '试播曲线'}
        </button>
      </div>
      <div className="catalog motion-catalog">
        {Object.entries(motionSpec.easings).map(([name, curve]) => (
          <div key={name} className="box motion-card">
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
      </div>
    </section>
  )
}

function Foundation() {
  return (
    <>
      <Heading
        title="设计规范"
        en="Foundation"
        group="Design"
        desc="暖炭黑与古铜金。以下数值来自与 Lua 共用的主题文件。"
      />
      {Object.entries({
        type: '文字层级',
        space: '间距',
        size: '尺寸',
        motion: '动效',
        icons: '图标',
        color: '色彩',
      }).map(([key, title]) => (
        <section key={key}>
          <h2>{title}</h2>
          <div className="catalog">
            {Object.entries(
              key === 'icons'
                ? iconMap
                : key === 'motion'
                  ? { ...theme.motion, ...motionSpec.durations }
                  : theme[key],
            )
              .filter(([k]) => k !== 'exitFactor')
              .map(([k, v]) => (
                <div key={k} className="box">
                  {key === 'color' && (
                    <div className="swatch" style={{ background: 'var(--' + k + ')' }} />
                  )}
                  {key === 'icons' && (
                    <div className="icon-cell">
                      <Icon name={k} side={20} />
                    </div>
                  )}
                  {key === 'type' && (
                    <div
                      className="type-sample"
                      style={{
                        fontSize: v.size,
                        color: 'var(--' + v.color + ')',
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
                          ? v.size + ' · ' + v.color
                          : key === 'motion'
                            ? Math.round(v * 1000) + ' ms'
                            : v + ' ui'}
                  </code>
                </div>
              ))}
          </div>
        </section>
      ))}
      <MotionCurvePreview />
    </>
  )
}

function Case({ title, columns, items }) {
  const [query, search] = useState('')
  const rows = items.filter((r) => r[0].includes(query))
  const clearPresence = usePresence(query.length > 0, 'control')
  return (
    <section className="box showcase-card">
      <h3>{title}</h3>
      <div className="search-field showcase-search">
        <span className="search-icon" aria-hidden="true">
          <SearchGlyph size={11} />
        </span>
        <input
          className="field search-input"
          type="search"
          placeholder={'搜索' + columns[0] + '…'}
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        {clearPresence.mounted && (
          <button
            type="button"
            className="search-clear"
            aria-label="清除搜索"
            style={clearPresence.style}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => search('')}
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
    </section>
  )
}

function Showcase() {
  return (
    <>
      <Heading
        title="插件案例"
        en="Showcase"
        group="Patterns"
        desc="两组可交互的组合示例。使用模拟数据，不连接游戏角色。"
      />
      <Case
        title="集结号 · RallyCall"
        columns={['活动', '人数', '等级']}
        items={[
          ['黑石深渊', 4, 56],
          ['通灵学院', 2, 60],
          ['厄运之槌', 3, 58],
        ]}
      />
      <Case
        title="路书 · LootBook"
        columns={['物品', '部位', '品质']}
        items={[
          ['晨星长剑', '主手', '稀有'],
          ['寒霜指环', '手指', '史诗'],
          ['远行斗篷', '背部', '优秀'],
        ]}
      />
    </>
  )
}

function Start() {
  return (
    <>
      <Heading
        title="接入指南"
        en="Quick start"
        group="Develop"
        desc="SoaringUI 是为魔兽世界插件开发的 Lua UI 组件库。网页用于预览和生成示例代码，实际控件在游戏中运行。玩家无需单独安装组件库。"
      />
      <h2>01　构建独立运行库</h2>
      <p>在 SoaringUI 项目根目录使用 Python 3.9+。只构建运行库时无需安装网站依赖。</p>
      <pre>python3 scripts/build.py --runtime-only</pre>
      <h2>02　声明加载顺序</h2>
      <p>
        参考 examples/SoaringStarter。在插件的 .toc
        元数据下依次列出以下文件。打包工具会自动加入前两个文件和图标。
      </p>
      <pre>{'Libs\\SoaringUI\\Media.lua\nLibs\\SoaringUI\\SoaringUI.lua\nMain.lua'}</pre>
      <h2>03　创建窗口</h2>
      <p>组件使用插件私有命名空间。x 向右、y 向下，尺寸为游戏 UI 单位。</p>
      <Code
        title="Main.lua"
        source={
          'local _, ns = ...\nlocal UI = ns.SoaringUI\nlocal win = UI.createWindow(UIParent, { title="我的插件", w=480, h=320 })\nUI.createSearchBox(win.body, { x=16, y=16, placeholder="搜索…" })'
        }
      />
      <h2>04　锁定版本并打包</h2>
      <p>
        将 ../MyAddon 替换为实际插件目录。首次接入或确认升级时使用 --pin，并保留生成的
        SoaringUI.lock。日常打包用第二条命令。
      </p>
      <pre>{'python3 scripts/embed.py ../MyAddon --pin\npython3 scripts/embed.py ../MyAddon'}</pre>
      <p>将 dist/MyAddon.zip 解压至 Interface/AddOns。玩家只需要这个插件包。</p>
      <h2>05　游戏内核对</h2>
      <p>
        把 SoaringUIGallery 放入 Interface/AddOns，加载后输入 /sui 打开图鉴，或用 /sui Button
        直达默认示例。保持 UI
        缩放和分辨率一致，截取对应控件，在组件页导入截图并排核对。截图不上传，刷新后清除。
      </p>
    </>
  )
}

export default function Content({ id }) {
  if (id === 'Foundation') return <Foundation />
  if (id === 'Showcase') return <Showcase />
  if (id === 'Start') return <Start />
  const entry = components[id]
  return (
    <>
      <Heading title={entry[1]} en={id} desc={entry[2]} />
      <Playground key={id} entry={entry} />
    </>
  )
}
