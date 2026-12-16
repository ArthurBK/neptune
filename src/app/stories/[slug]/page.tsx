import { WordsByCredit } from '@/components/editorial/WordsByCredit'
import { ContributorCredit } from '@/components/editorial/ContributorCredit'
import { StylistCredit, type StylistCreditData } from '@/components/editorial/StylistCredit'
import { notFound } from 'next/navigation'

import { client } from '@/sanity/lib/client'
import { articleFetch as sanityFetch } from '@/sanity/lib/live'
import { urlFor } from '@/sanity/lib/image'
import {
  AD_BANNER_BY_PLACEMENT_QUERY,
  ARTICLE_BY_STORY_SLUG_QUERY,
  ARTICLE_STORY_SLUGS_QUERY,
} from '@/sanity/lib/queries'

import { articleTitleSingleLine } from '@/lib/articleTitle'
import { resolveArticleTypography, type ArticleTypography } from '@/lib/articleTypography'
import { formatPersonName } from '@/lib/personName'
import {
  relatedArticlesFromSanity,
  type RelatedArticleForCard,
} from '@/lib/articleRelated'
import { AdBanner } from '@/components/shared/AdBanner'
import { ArticleBody } from '@/components/editorial/ArticleBody'
import { ClickableHeroImage } from '@/components/editorial/ClickableHeroImage'
import { ArticleCard } from '@/components/editorial/ArticleCard'
import {
  ArticleAffiliateProductsSection,
  type ArticleAffiliateProduct,
} from '@/components/editorial/ArticleAffiliateProductsSection'
import { NewsstandCta } from '@/components/shared/NewsstandCta'
import { LinkedIssuePreview } from '@/components/commerce/LinkedIssuePreview'
import { SanityCaption, hasCaptionContent } from '@/components/shared/SanityCaption'

export const revalidate = 86400

export async function generateStaticParams() {
  const slugs = await client.fetch<{ slug: string }[]>(
    ARTICLE_STORY_SLUGS_QUERY
  )
  return slugs.map((s) => ({ slug: s.slug }))
}

interface ArticlePageProps {
  params: Promise<{ slug: string }>
}

export default async function StoryArticlePage({ params }: ArticlePageProps) {
  const { slug } = await params

  const [article, adTop, adMid, adBottom] = await Promise.all([
    sanityFetch<ArticleData | null>(ARTICLE_BY_STORY_SLUG_QUERY, { slug }),
    sanityFetch<AdData | null>(AD_BANNER_BY_PLACEMENT_QUERY, {
      placement: 'article-top',
    }),
    sanityFetch<AdData | null>(AD_BANNER_BY_PLACEMENT_QUERY, {
      placement: 'article-mid',
    }),
    sanityFetch<AdData | null>(AD_BANNER_BY_PLACEMENT_QUERY, {
      placement: 'article-bottom',
    }),
  ])

  if (!article) notFound()

  const isCartierStory = slug === 'celebrating-issue-eleven-in-los-angeles-with-cartier'
  const coverImage = article.coverImage?.asset
    ? urlFor(article.coverImage).ignoreImageParams()
    : null
  // The original Cartier cover has a transparent strip starting after column 1824.
  const trimmedCartierCover = isCartierStory &&
    article.coverImage?.asset?._ref === 'image-21d1f64e0f47bbbd3ba8defc2c4ed24e0d3af1b3-2048x1500-png'
    ? coverImage?.rect(0, 0, 1825, 1500)
    : undefined
  const coverImageUrl = (trimmedCartierCover ?? coverImage)?.width(2400).quality(90).url()

  const relatedArticles = relatedArticlesFromSanity(article.relatedArticles)
  const typography = resolveArticleTypography(article.typography)
  const publishedDate = article.publishedAt
    ? new Date(article.publishedAt).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    })
    : null

  return (
    <main>
      <article data-analytics-article-id={article._id} data-analytics-article-title={article.title} data-analytics-article-path={`/stories/${encodeURIComponent(slug)}`}>
        {/* Hero - title above (black), image below */}
        <header className="px-6 md:px-12 lg:px-16 pt-8 md:pt-10 pb-8 md:pb-10 text-center text-black">
          {article.subcategory && (
            <p className="mb-3 font-futura text-[length:calc(var(--text-xs)+1pt)] font-medium uppercase tracking-[-0.03em] text-black">
              {article.subcategory}
            </p>
          )}
          <h1
            className={`mx-auto max-w-3xl whitespace-pre-line leading-none tracking-tight font-article-title ${typography.titleSizeClass}`}
            style={{ color: typography.titleColor }}
          >
            {article.title}
          </h1>
          <div className="mt-4 flex flex-col items-center gap-1 text-sm text-black/80">
            <WordsByCredit author={article.author} />
            {article.photographer && (
              <p>
                Photography by{' '}
                <ContributorCredit
                  href={article.photographer.profileHref}
                  className="text-black underline-offset-2 transition-colors"
                >
                  {formatPersonName(article.photographer.name)}
                </ContributorCredit>
              </p>
            )}
            <StylistCredit stylist={article.stylist} />
            {publishedDate && (
              <p className="font-futura text-xs tracking-[0.08em] uppercase text-black/70 mt-1">
                {publishedDate}
              </p>
            )}
          </div>
        </header>
        {coverImageUrl && article.coverImage && (
          <>
            <ClickableHeroImage
              src={isCartierStory
                ? (trimmedCartierCover ?? urlFor(article.coverImage).ignoreImageParams()).width(1280).quality(76).format('webp').url()
                : coverImageUrl}
              mobileSrc={isCartierStory
                ? (trimmedCartierCover ?? urlFor(article.coverImage).height(533)).width(800).quality(76).format('webp').url()
                : urlFor(article.coverImage).width(2400).height(1600).quality(90).url()}
              fullSrc={isCartierStory ? coverImageUrl : undefined}
              alt={article.coverImage?.alt ?? articleTitleSingleLine(article.title)}
            />
            {hasCaptionContent(article.coverImage?.caption) && (
              <div className="article-cover-width mt-3 text-center wrap-break-word max-md:px-6">
                <p className="text-sm italic text-[#6B6B6B]">
                  <SanityCaption value={article.coverImage?.caption} />
                </p>
              </div>
            )}
          </>
        )}

        {/* Ad banner top */}
        {adTop?.image && (
          <div className="max-w-[1400px] mx-auto px-6 md:px-12 mt-16">
            <AdBanner image={adTop.image} linkUrl={adTop.linkUrl} title={adTop.title} />
          </div>
        )}

        {/* Article body - text -> 3 images row -> text -> full-width hero -> repeat */}
        <div className="pt-2 pb-4" data-analytics-reading-body>
          <ArticleBody
            value={article.body}
            fontFamilyClass={typography.fontFamilyClass}
            bodySizeClass={typography.bodySizeClass}
            titleColor={typography.titleColor}
            pairPhotosOnDesktop={isCartierStory}
            centeredPhotoAspectRatio={
              isCartierStory ? 17 / 22 : undefined
            }
            textColor={typography.textColor}
          />
        </div>

        {/* Ad banner mid */}
        {adMid?.image && (
          <div className="mt-16 max-w-[1400px] mx-auto px-6 md:px-12">
            <AdBanner image={adMid.image} linkUrl={adMid.linkUrl} title={adMid.title} />
          </div>
        )}

        {/* Ad banner bottom */}
        {adBottom?.image && (
          <div className="mt-16 max-w-[1400px] mx-auto px-6 md:px-12">
            <AdBanner image={adBottom.image} linkUrl={adBottom.linkUrl} title={adBottom.title} />
          </div>
        )}

        {/* Linked Issue - Shopify product handle stored in Sanity */}
        {article.linkedIssue ? (
          <LinkedIssuePreview handle={article.linkedIssue} />
        ) : null}

        {/* Newsstand CTA */}
        <div className="mt-6">
          <NewsstandCta />
        </div>

        {/* Related articles - from Sanity */}
        {relatedArticles.length > 0 && (
          <div className="mt-2 md:mt-6 pt-6 md:pt-12">
            <div className="max-w-[1400px] mx-auto px-6 md:px-12">
              <h2 className="font-serif text-3xl md:text-4xl text-[#1A1A1A] mb-10 text-center uppercase tracking-[0.02em]">
                YOU MAY ALSO LIKE
              </h2>
              <div className="flex flex-wrap justify-center gap-10 md:gap-16">
                {relatedArticles.map((a) => (
                  <div
                    key={a._id}
                    className="max-w-[260px]"
                  >
                    <ArticleCard
                      title={a.title}
                      slug={a.slug}
                      category={a.category}
                      subcategory={a.subcategory}
                      coverImage={a.coverImage ?? {}}
                      author={a.author}
                      size="compact"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <ArticleAffiliateProductsSection products={article.affiliateProducts} />

      </article>
    </main>
  )
}

type ArticleData = {
  _id: string
  title: string
  slug: { current: string }
  category: string
  publishedAt?: string | null
  typography?: ArticleTypography | null
  subcategory?: string | null
  linkedIssue?: string | null
  coverImage?: { asset?: { _ref: string }; alt?: string; caption?: unknown }
  body: unknown
  author?: { name: string; slug?: string | null } | null
  photographer?: { name: string; slug?: string | null; profileHref?: string | null } | null
  stylist?: StylistCreditData | null
  relatedArticles?: RelatedArticleForCard[]
  affiliateProducts?: ArticleAffiliateProduct[]
}

type AdData = {
  image: { asset?: { _ref: string } }
  linkUrl?: string | null
  title?: string | null
}

