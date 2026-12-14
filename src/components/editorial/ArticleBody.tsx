import type { CSSProperties } from 'react'
import { baseTextStyle, blockTextAlignment } from '@/lib/textAlignment'
import { PortableText, type PortableTextComponents } from 'next-sanity'
import Image from 'next/image'

import { urlFor } from '@/sanity/lib/image'
import { SanityCaption, hasCaptionContent } from '@/components/shared/SanityCaption'
import { PortableTextLink } from '@/components/shared/PortableTextLink'
import { ImageGridLightbox } from '@/components/editorial/ImageGridLightbox'
import { ClickableSingleImage } from '@/components/editorial/ClickableSingleImage'
import { getOptionalTextStyleFontClass } from '@/lib/textStyleFonts'

const TextWrapper = ({
  children,
  className = '',
}: {
  children: React.ReactNode
  className?: string
}) => (
  <div className={`w-full max-w-[900px] mx-auto px-6 md:px-12 ${className}`}>
    {children}
  </div>
)

interface TypographyOptions {
  fontFamilyClass: string
  bodySizeClass: string
  titleColor: string
  pairPhotosOnDesktop?: boolean
  centeredPhotoAspectRatio?: number
  textColor?: string
}

type VideoEmbed =
  | { kind: 'direct'; src: string }
  | { kind: 'iframe'; src: string; title: string }

function hostMatches(host: string, domain: string): boolean {
  return host === domain || host.endsWith(`.${domain}`)
}

function youtubeEmbedFromUrl(url: URL): VideoEmbed | null {
  const host = url.hostname.replace(/^www\./, '').toLowerCase()
  let id: string | null = null

  if (host === 'youtu.be') {
    id = url.pathname.split('/').filter(Boolean)[0] ?? null
  } else if (hostMatches(host, 'youtube.com') || hostMatches(host, 'youtube-nocookie.com')) {
    const parts = url.pathname.split('/').filter(Boolean)
    if (parts[0] === 'embed' || parts[0] === 'shorts' || parts[0] === 'live') {
      id = parts[1] ?? null
    } else {
      id = url.searchParams.get('v')
    }
  }

  if (!id || !/^[\w-]+$/.test(id)) return null

  const params = new URLSearchParams({
    autoplay: '1',
    controls: '1',
    loop: '1',
    mute: '1',
    playsinline: '1',
    playlist: id,
    rel: '0',
  })

  return {
    kind: 'iframe',
    src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?${params.toString()}`,
    title: 'YouTube video',
  }
}

function vimeoEmbedFromUrl(url: URL): VideoEmbed | null {
  const host = url.hostname.replace(/^www\./, '').toLowerCase()
  if (!hostMatches(host, 'vimeo.com')) return null

  const parts = url.pathname.split('/').filter(Boolean)
  const id =
    host === 'player.vimeo.com' && parts[0] === 'video'
      ? parts[1]
      : parts.find((part) => /^\d+$/.test(part))

  if (!id) return null

  const params = new URLSearchParams({
    autoplay: '1',
    autopause: '0',
    controls: '1',
    loop: '1',
    muted: '1',
    playsinline: '1',
  })

  return {
    kind: 'iframe',
    src: `https://player.vimeo.com/video/${encodeURIComponent(id)}?${params.toString()}`,
    title: 'Vimeo video',
  }
}

function videoEmbedFromUrl(rawUrl: unknown): VideoEmbed | null {
  if (typeof rawUrl !== 'string') return null

  try {
    const url = new URL(rawUrl)
    if (url.protocol !== 'https:') return null

    const directVideo = /\.(mp4|webm|mov)$/i.test(url.pathname)
    if (directVideo) return { kind: 'direct', src: url.toString() }

    return youtubeEmbedFromUrl(url) ?? vimeoEmbedFromUrl(url)
  } catch {
    return null
  }
}

function createComponents(
  isFirstParagraph: { current: boolean },
  typography: TypographyOptions,
): PortableTextComponents {
  const normalizeHexColor = (value: unknown): string | undefined => {
    if (typeof value !== 'string') return undefined
    const trimmed = value.trim()
    return /^#(?:[0-9a-fA-F]{3}){1,2}$/.test(trimmed) ? trimmed : undefined
  }

  const components: PortableTextComponents = {
    block: {
      normal: ({ children, value }) => {
        const isFirst = isFirstParagraph.current
        if (isFirst) isFirstParagraph.current = false
        return (
          <TextWrapper className={isFirst ? 'mt-10 mb-8' : 'mb-4'}>
            <p
              className={`${typography.fontFamilyClass} ${typography.bodySizeClass} leading-[1.85]`}
              style={{ textAlign: blockTextAlignment(value), color: typography.textColor ?? '#1A1A1A' }}
            >
              {children}
            </p>
          </TextWrapper>
        )
      },
      h2: ({ children, value }) => (
        <TextWrapper className="mt-8 mb-3">
          <h2
            className={`${typography.fontFamilyClass} text-3xl md:text-4xl leading-tight`}
            style={{ textAlign: blockTextAlignment(value), color: typography.textColor ?? '#1A1A1A' }}
          >
            {children}
          </h2>
        </TextWrapper>
      ),
      h3: ({ children, value }) => (
        <TextWrapper className="mt-6 mb-2">
          <h3
            className={`${typography.fontFamilyClass} text-2xl md:text-3xl leading-tight`}
            style={{ textAlign: blockTextAlignment(value), color: typography.textColor ?? '#1A1A1A' }}
          >
            {children}
          </h3>
        </TextWrapper>
      ),
      blockquote: ({ children, value }) => (
        <TextWrapper className="my-6">
          <blockquote
            className={`${typography.fontFamilyClass} border-l-2 pl-8 text-2xl md:text-3xl leading-relaxed`}
            style={{
              textAlign: blockTextAlignment(value), color: typography.textColor ?? '#1A1A1A',
              borderColor: typography.textColor ?? '#1A1A1A',
            }}
          >
            {children}
          </blockquote>
        </TextWrapper>
      ),
      pullQuote: ({ children, value }) => (
        <div className="w-full my-8">
          <blockquote
            className={`${typography.fontFamilyClass} text-4xl md:text-5xl text-center leading-snug`}
            style={{ textAlign: blockTextAlignment(value), color: typography.textColor ?? '#1A1A1A' }}
          >
            {children}
          </blockquote>
        </div>
      ),
    },
    listItem: ({ children, value }) => <li style={{ textAlign: blockTextAlignment(value) }}>{children}</li>,
    marks: {
      link: PortableTextLink,
      strong: ({ children }) => <strong className="font-medium">{children}</strong>,
      em: ({ children }) => <em className="italic">{children}</em>,
      underline: ({ children }) => <u>{children}</u>,
      affiliateProductEmbed: ({ value, children }) => {
        const product = value?.product as { affiliateUrl?: string; title?: string } | undefined
        if (!product?.affiliateUrl) return <span>{children}</span>
        return (
          <a
            href={product.affiliateUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:no-underline text-[#1A1A1A]"
            style={{ color: typography.textColor ?? '#1A1A1A' }}
          >
            {children}
          </a>
        )
      },
      textStyle: ({ value, children }) => {
        const fontFamilyValue =
          typeof value?.fontFamily === 'string' ? value.fontFamily : undefined
        const fontSizeValue = typeof value?.fontSize === 'number' ? value.fontSize : undefined
        const color = normalizeHexColor(value?.textColor)

        const className = [getOptionalTextStyleFontClass(fontFamilyValue)]
          .filter(Boolean)
          .join(' ')

        return (
          <span
            className={className || undefined}
            style={{
              ...(color ? { color } : {}),
              ...(fontSizeValue ? { fontSize: `${fontSizeValue}px` } : {}),
            }}
          >
            {children}
          </span>
        )
      },
    },
    types: {
      articleOpeningLetter: ({ value }) => (
        <span
          className="font-article-title text-[2em] leading-[0]"
          style={{ color: typography.titleColor }}
        >
          {value.text}
        </span>
      ),
      pteImageBlock: ({ value }) => {
        if (!value?.image) return null
        const layout = (value.layout as string) ?? 'full'
        const isFloatLayout = layout === 'left' || layout === 'right'

        const imageAsset = value.image as unknown as {
          asset?: {
            metadata?: { dimensions?: { width?: number; height?: number } }
          }
        }
        const blockAny = value as { imageDimensions?: { width?: number; height?: number } }
        const dimensions =
          imageAsset?.asset?.metadata?.dimensions ?? blockAny.imageDimensions
        const frameRatio = layout === 'center' ? typography.centeredPhotoAspectRatio : undefined
        const aspectRatio = frameRatio ? String(frameRatio) :
          dimensions?.width && dimensions?.height
            ? `${dimensions.width} / ${dimensions.height}`
            : null
        const layoutClasses: Record<string, string> = {
          full: 'clear-both mx-auto w-full px-6 md:px-12 my-6 md:my-8',
          wide: 'clear-both mx-auto w-full px-6 md:px-12 my-6 md:my-8',
          center: 'clear-both mx-auto w-full px-6 md:px-12 my-6 md:my-8',
          left: 'float-left ml-4 mr-6 mb-4 w-full shrink-0',
          right: 'float-right mr-4 ml-6 mb-4 w-full shrink-0',
        }
        const layoutMaxWidths: Record<string, string> = {
          full: '100vw',
          wide: '70vw',
          center: '850px',
          left: '30vw',
          right: '30vw',
        }
        const figureClass = layoutClasses[layout] ?? layoutClasses.full
        const figureMaxWidth = layoutMaxWidths[layout] ?? layoutMaxWidths.full
        const imageWidth =
          isFloatLayout
            ? 1400
            : layout === 'center'
              ? 1100
              : layout === 'wide'
                ? 1300
                : 1200
        const defaultHeight = Math.round(imageWidth * 0.75)
        const computedHeight =
          dimensions?.width && dimensions?.height
            ? Math.max(1, Math.round((imageWidth * dimensions.height) / dimensions.width))
            : defaultHeight
        const centeredImageMaxWidth = layout === 'center'
          ? `calc(72svh * ${frameRatio ?? (dimensions?.width && dimensions?.height ? dimensions.width / dimensions.height : 16 / 10)})`
          : undefined
        const imageUrl = urlFor(value.image)
          .width(imageWidth)
          .height(computedHeight)
          .quality(90)
          .url()

        // Full-res URL for the modal
        const fullWidth = 2000
        const fullHeight =
          dimensions?.width && dimensions?.height
            ? Math.max(1, Math.round((fullWidth * dimensions.height) / dimensions.width))
            : Math.round(fullWidth * 0.75)
        const fullUrl = urlFor(value.image)
          .width(fullWidth)
          .height(fullHeight)
          .quality(90)
          .url()

        const sizes =
          layout === 'full' || layout === 'wide'
            ? '100vw'
            : layout === 'center'
              ? '(max-width: 768px) 100vw, 768px'
              : '(max-width: 768px) 100vw, 50vw'

        return (
          <figure className={figureClass} style={{ maxWidth: figureMaxWidth }}>
            <div
              className="mx-auto w-full md:max-w-(--centered-image-max-width)"
              style={centeredImageMaxWidth ? { '--centered-image-max-width': centeredImageMaxWidth } as CSSProperties : undefined}
            >
              <ClickableSingleImage
                src={imageUrl}
                alt={value.alt ?? ''}
                fullSrc={fullUrl}
                sizes={sizes}
                aspectRatio={aspectRatio}
              />
            </div>
            {hasCaptionContent(value.caption) && (
              <figcaption
                className={`mt-2 text-sm text-[#6B6B6B] ${layout === 'center' ? 'text-center' : ''}`}
              >
                <SanityCaption value={value.caption} />
              </figcaption>
            )}
          </figure>
        )
      },
      pteImageGridBlock: ({ value }) => {
        const images =
          (value?.images as Array<{
            asset?: { _ref?: string }
            alt?: string
            caption?: unknown
            imageDimensions?: { width?: number; height?: number }
            captionSpansGrid?: boolean
          }>) ?? []
        if (images.length === 0) return null
        const gridImages = images
          .map((img, i) => {
            const originalWidth = img.imageDimensions?.width
            const originalHeight = img.imageDimensions?.height

            // Preserve natural aspect ratio — no forced height crop
            const thumbUrl = img?.asset
              ? urlFor(img).width(1000).quality(90).url()
              : null
            if (!thumbUrl) return null

            const fullUrl =
              img?.asset && originalWidth && originalHeight
                ? (() => {
                  const targetWidth = 2000
                  const targetHeight = Math.max(1, Math.round((targetWidth * originalHeight) / originalWidth))
                  return urlFor(img).width(targetWidth).height(targetHeight).quality(90).url()
                })()
                : urlFor(img).width(2000).height(1334).quality(90).url()

            const id = (img as { _key?: string })._key ?? `grid-img-${i}`
            return {
              id,
              thumbUrl,
              fullUrl,
              alt: img.alt || 'Image',
              caption: img.caption,
              captionSpansGrid: img.captionSpansGrid,
              width: originalWidth,
              height: originalHeight,
            }
          })
          .filter((x): x is NonNullable<typeof x> => x !== null)

        return (
          <ImageGridLightbox
            images={gridImages}
            pairOnDesktop={typography.pairPhotosOnDesktop}
            aspectRatio={typography.pairPhotosOnDesktop ? typography.centeredPhotoAspectRatio : undefined}
          />
        )
      },
      pteVideoBlock: ({ value }) => {
        const embed = videoEmbedFromUrl(value?.url)
        const layout = (value?.layout as string) ?? 'full'
        const layoutClasses: Record<string, string> = {
          full: 'clear-both mx-auto w-full px-6 md:px-12 my-6 md:my-8',
          wide: 'clear-both mx-auto w-full px-6 md:px-12 my-6 md:my-8',
          center: 'clear-both mx-auto w-full px-6 md:px-12 my-6 md:my-8',
        }
        const layoutMaxWidths: Record<string, string> = {
          full: '100vw',
          wide: '70vw',
          center: '850px',
        }
        const figureClass = layoutClasses[layout] ?? layoutClasses.full
        const figureMaxWidth = layoutMaxWidths[layout] ?? layoutMaxWidths.full
        const posterUrl = value?.posterImage?.asset
          ? urlFor(value.posterImage).width(1600).quality(90).url()
          : undefined

        if (!embed) {
          if (typeof value?.url !== 'string') return null
          return (
            <figure className={figureClass} style={{ maxWidth: figureMaxWidth }}>
              <a
                href={value.url}
                target="_blank"
                rel="noopener noreferrer"
                className="block underline hover:no-underline"
                style={{ color: typography.textColor ?? '#1A1A1A' }}
              >
                Watch video
              </a>
              {hasCaptionContent(value.caption) && (
                <figcaption
                  className={`mt-2 text-sm text-[#6B6B6B] ${layout === 'center' ? 'text-center' : ''}`}
                >
                  <SanityCaption value={value.caption} />
                </figcaption>
              )}
            </figure>
          )
        }

        return (
          <figure className={figureClass} style={{ maxWidth: figureMaxWidth }}>
            <div className="relative w-full aspect-video overflow-hidden bg-black">
              {embed.kind === 'direct' ? (
                <video
                  autoPlay
                  muted
                  loop
                  playsInline
                  controls
                  preload="metadata"
                  poster={posterUrl}
                  className="w-full h-full object-cover"
                  src={embed.src}
                  aria-label="Article video"
                />
              ) : (
                <iframe
                  src={embed.src}
                  title={embed.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  className="absolute inset-0 w-full h-full border-0"
                />
              )}
            </div>
            {hasCaptionContent(value.caption) && (
              <figcaption
                className={`mt-2 text-sm text-[#6B6B6B] ${layout === 'center' ? 'text-center' : ''}`}
              >
                <SanityCaption value={value.caption} />
              </figcaption>
            )}
          </figure>
        )
      },
      adBannerEmbedBlock: ({ value }) => {
        if (!value?.adBanner?.image) return null
        const imageUrl = urlFor(value.adBanner.image).width(1200).url()
        const linkUrl = value.adBanner?.linkUrl
        const content = (
          <div className="relative w-full aspect-3/1 bg-[#E5E5E5] overflow-hidden">
            <Image
              src={imageUrl}
              alt="Advertisement"
              fill
              sizes="100vw"
              className="object-cover"
            />
          </div>
        )
        return (
          <figure className="max-w-[900px] mx-auto px-6 md:px-12 my-8">
            {linkUrl ? (
              <a href={linkUrl} target="_blank" rel="noopener noreferrer" className="block">
                {content}
              </a>
            ) : (
              content
            )}
          </figure>
        )
      },
    },
  }
  const blocks = components.block as Record<string, import('@portabletext/react').PortableTextBlockComponent>
  for (const style of ['normal', 'h2', 'h3', 'blockquote', 'pullQuote']) {
    for (const alignment of ['left', 'center', 'right']) {
      blocks[`${style}-${alignment}`] = blocks[baseTextStyle(style)]
    }
  }
  return components

}

interface ArticleBodyProps {
  value: unknown
  titleColor: string
  pairPhotosOnDesktop?: boolean
  centeredPhotoAspectRatio?: number
  fontFamilyClass?: string
  bodySizeClass?: string
  textColor?: string

}

export function ArticleBody({
  value,
  titleColor,
  centeredPhotoAspectRatio,
  pairPhotosOnDesktop,
  fontFamilyClass = 'font-serif',
  bodySizeClass = 'text-[20px] md:text-[22px]',
  textColor,
}: ArticleBodyProps) {
  const isFirstParagraph = { current: true }
  if (!value || !Array.isArray(value)) return null

  const firstParagraph = value.findIndex((block) =>
    block?._type === 'block' &&
    baseTextStyle(block.style) === 'normal' &&
    !block.listItem &&
    block.children?.some((child: { text?: string }) => /\p{L}/u.test(child.text ?? '')),
  )
  const body = value.map((block, index) => {
    if (index !== firstParagraph) return block

    const firstSpan = block.children.findIndex((child: { text?: string }) =>
      /\p{L}/u.test(child.text ?? ''),
    )
    const span = block.children[firstSpan]
    const opening = span.text.match(/^[\s\S]*?\p{L}/u)[0]
    const remainingText = span.text.slice(opening.length)

    return {
      ...block,
      children: [
        ...block.children.slice(0, firstSpan),
        { _type: 'articleOpeningLetter', _key: `${span._key}-opening`, text: opening },
        ...(remainingText ? [{ ...span, text: remainingText }] : []),
        ...block.children.slice(firstSpan + 1),
      ],
    }
  })

  const content = pairPhotosOnDesktop ? body.flatMap((block, index) => {
    const isGalleryPhoto = (entry: typeof block) =>
      entry?._type === 'pteImageBlock' ||
      (entry?._type === 'pteImageGridBlock' &&
        !entry.images?.some((image: { captionSpansGrid?: boolean }) => image.captionSpansGrid))

    if (!isGalleryPhoto(block)) return [block]
    if (isGalleryPhoto(body[index - 1])) return []

    const images = []
    for (let next = index; isGalleryPhoto(body[next]); next += 1) {
      const entry = body[next]
      if (entry._type === 'pteImageGridBlock') {
        images.push(...(entry.images ?? []))
      } else if (entry.image?.asset) {
        images.push({
          ...entry.image,
          _key: entry._key,
          alt: entry.alt ?? entry.image.alt,
          caption: entry.caption,
          imageDimensions: entry.imageDimensions,
        })
      }
    }

    return [{ _type: 'pteImageGridBlock', _key: block._key, images }]
  }) : body

  return (
    <div className="w-full">
      <article className="overflow-x-visible">
        <PortableText
          value={content}
          components={createComponents(isFirstParagraph, {
            fontFamilyClass,
            bodySizeClass,
            titleColor,
            centeredPhotoAspectRatio,
            pairPhotosOnDesktop,
            textColor,
          })}
        />
      </article>
    </div>
  )
}
