import { notFound } from 'next/navigation'
import { paths, idForPath, pageTitle, components } from '../../lib/pages'
import Patterns from '../../components/Patterns'
import Content from '../../components/Content'

export const dynamicParams = false

export function generateStaticParams() {
  return Object.values(paths)
    .filter((path) => path !== '/')
    .map((path) => ({ slug: path.slice(1).split('/') }))
}

async function resolveId(params) {
  const { slug } = await params
  const id = idForPath['/' + slug.join('/')]
  if (!id || id === 'Home') notFound()
  return id
}

export async function generateMetadata({ params }) {
  const id = await resolveId(params)
  return {
    title: pageTitle(id),
    alternates: { canonical: paths[id] },
    description: `魔兽世界插件 UI 组件库 SoaringUI · ${components[id]?.[2] || pageTitle(id)}`,
  }
}

export default async function Page({ params }) {
  const id = await resolveId(params)
  if (id === 'Patterns') return <Patterns />
  return <Content key={id} id={id} />
}
