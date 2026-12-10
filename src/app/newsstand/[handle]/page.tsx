import { notFound } from 'next/navigation'

import { shopifyFetch } from "@/lib/shopify/client"
import { getNewsstandProducts } from "@/lib/shopify/products"
import { PRODUCT_BY_HANDLE_QUERY } from "@/lib/shopify/queries"
import type { ProductByHandleResponse } from "@/lib/shopify/types"

import { ProductCard } from '@/components/commerce/ProductCard'
import { ProductForm } from '@/components/commerce/ProductForm'
import { HorizontalImageCarousel } from '@/components/commerce/HorizontalImageCarousel'
import { VerticalImageCarousel } from '@/components/commerce/VerticalImageCarousel'
import { NewsstandCta } from '@/components/shared/NewsstandCta'

export const revalidate = 3600

export async function generateStaticParams() {
  try {
    const products = await getNewsstandProducts()
    return products.map((p) => ({ handle: p.handle }))
  } catch {
    return []
  }
}

interface ProductPageProps {
  params: Promise<{ handle: string }>
}

export default async function NewsstandProductPage({ params }: ProductPageProps) {
  const { handle } = await params

  const [productData, allProducts] = await Promise.all([
    shopifyFetch<ProductByHandleResponse>({
      query: PRODUCT_BY_HANDLE_QUERY,
      variables: { handle },
    }),
    getNewsstandProducts(),
  ])

  const product = productData.product
  if (!product) notFound()

  const relatedProducts = allProducts
    .filter((p) => p.handle !== handle)
    .slice(0, 3)

  const images = product.images.edges.map((e) => e.node)
  const variants = product.variants.edges.map((e) => e.node)

  return (
    <main className="min-h-[calc(100vh-var(--header-height))]">
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,11fr)_minmax(440px,9fr)] lg:min-h-[calc(100vh-var(--header-height))]">
        {/* Images */}
        {/* Mobile / tablet: horizontal carousel (swipe left/right); vertical scroll = page scroll */}
        <div className="px-4 pt-3 lg:hidden">
          <HorizontalImageCarousel images={images} productTitle={product.title} />
        </div>

        {/* Desktop: vertical image carousel with controlled scroll */}
        <div
          className="hidden lg:block pl-6 pr-2 pt-4"
          style={{ height: 'calc(100vh - var(--header-height))' }}
        >
          <VerticalImageCarousel images={images} productTitle={product.title} />
        </div>

        {/* Product info */}
        <div className="flex flex-col bg-white lg:justify-start">
          <div className="px-4 pt-4 pb-6 lg:pl-4 lg:pr-8 lg:pt-4 lg:pb-16">
            <h1 className="font-article-title text-lg md:text-xl text-[#1A1A1A] uppercase tracking-wide">
              {product.title}
            </h1>

            <div className="lg:mt-1">
              <ProductForm variants={variants} productTitle={product.title} productHandle={product.handle} />
            </div>

            {(product.description || product.descriptionHtml) && (
              <div className="mt-6 lg:mt-6">
                <div
                  className="font-header font-light antialiased text-black text-[13px] leading-relaxed [&_p]:mb-4 [&_p:last-child]:mb-0 [&_a]:underline [&_a]:hover:text-black [&_strong]:font-bold [&_b]:font-bold [&_em]:italic [&_i]:italic [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-4 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:mb-4 [&_li]:mb-1"
                  // biome-ignore lint/security/noDangerouslySetInnerHtml: Shopify product HTML from trusted source
                  dangerouslySetInnerHTML={{ __html: product.descriptionHtml }}
                />
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-screen-xl mx-auto px-6 md:px-12 lg:px-16 ">

        {/* You May Also Like */}
        <div className="pt-2 md:pt-16 text-center">
          <h2 className="font-serif text-2xl md:text-4xl text-[#1A1A1A] mb-4">
            YOU MAY ALSO LIKE
          </h2>
          {relatedProducts.length > 0 ? (
            <div className="flex flex-wrap justify-center gap-6 md:gap-8">
              {relatedProducts.map((p) => (
                <ProductCard key={p.id} product={p} compact compactSize="large" />
              ))}
            </div>
          ) : null}
          <NewsstandCta />
        </div>
      </div>
    </main>
  )
}
