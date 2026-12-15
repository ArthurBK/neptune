import { notFound } from 'next/navigation'

import { HomeScrollContainer } from '@/components/home/HomeScrollContainer'
import type { HomeSection } from '@/components/home/StickyHeroStack'
import { sanityFetch } from '@/sanity/lib/client'
import { AUTHOR_CREDIT } from '@/sanity/lib/queries'

type Article = Extract<HomeSection, { type: 'articleRow' }>['data']['articles'][number]

export default async function PreviewThreeArticles() {
  if (process.env.NODE_ENV !== 'development') notFound()

  const articles = await sanityFetch<Article[]>(`
    *[_type == "article" && defined(slug.current) && defined(coverImage.asset)]
      | order(publishedAt desc)[0...3] {
        _id, title, "slug": slug.current, category, subcategory, coverImage,
        "author": ${AUTHOR_CREDIT}
      }
  `)

  if (!articles?.length) notFound()

  return <HomeScrollContainer sections={[{ type: 'articleRow', data: { articles } }]} />
}
