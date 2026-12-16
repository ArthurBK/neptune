import Image from 'next/image'
import Link from 'next/link'

export function NewsstandCta({
  unoptimizedLogo = false,
  compactMobile = true,
}: {
  unoptimizedLogo?: boolean
  compactMobile?: boolean
}) {
  return (
    <div className={`${compactMobile ? 'mt-2' : 'mt-4'} md:mt-6 ${compactMobile ? 'mb-2' : 'mb-4'} md:mb-6 text-center`}>
      <Link
        href="/newsstand"
        className={`inline-flex max-w-full flex-row items-center justify-center bg-[#F3EFEF] transition-colors hover:bg-[#EAE4E4] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black ${compactMobile ? 'gap-2 px-3 py-2 md:gap-2.5 md:px-6 md:py-3' : 'gap-3 px-6 py-3 md:px-8 md:py-4'}`}
      >
        {compactMobile ? (
          <>
            <Image
              src="/neptune_logo_orange.svg"
              alt="Neptune"
              width={64}
              height={10}
              unoptimized={unoptimizedLogo}
              className="shrink-0 md:hidden w-[64px]! h-[10px]!"
            />
            <Image
              src="/neptune_logo_orange.svg"
              alt="Neptune"
              width={98}
              height={16}
              unoptimized={unoptimizedLogo}
              className="hidden shrink-0 md:block md:w-[80px]! md:h-[13px]!"
            />
          </>
        ) : (
          <Image
            src="/neptune_logo_orange.svg"
            alt="Neptune"
            width={98}
            height={16}
            unoptimized={unoptimizedLogo}
            className="shrink-0 w-[98px] h-4"
          />
        )}
        <span className={`font-futura font-medium ${compactMobile ? 'text-[10px] md:text-xs' : 'text-sm'} tracking-[0.12em] uppercase text-black`}>
          Discover All Available Issues
        </span>
      </Link>
    </div>
  )
}
