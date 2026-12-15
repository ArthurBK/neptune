import { notFound } from 'next/navigation'

import { HomeScrollContainer } from '@/components/home/HomeScrollContainer'
import type { HomeSection } from '@/components/home/StickyHeroStack'
import { sanityFetch } from '@/sanity/lib/client'
import { RECENT_STORIES_HOME_QUERY } from '@/sanity/lib/queries'

type Article = Extract<HomeSection, { type: 'articleRow' }>['data']['articles'][number]

export default async function PreviewThreeArticles() {
  if (process.env.NODE_ENV !== 'development') notFound()

  const articles = await sanityFetch<Article[]>(RECENT_STORIES_HOME_QUERY)

  if (!articles?.length) notFound()

  return <HomeScrollContainer sections={[{ type: 'articleRow', data: { articles } }]} />
}
