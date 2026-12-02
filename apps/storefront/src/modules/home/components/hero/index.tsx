import Image from "next/image"
import { BRAND } from "@lib/brand"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

const Hero = () => {
  return (
    <section
      aria-labelledby="hero-heading"
      className="w-full border-b border-ui-border-base bg-bukhosi-cream"
    >
      <div className="content-container flex flex-col small:flex-row items-center justify-center gap-10 py-12 small:py-20">
        <Image
          src="/brand/logo.jpg"
          alt={`${BRAND.name} logo`}
          width={320}
          height={320}
          priority
          className="rounded-full"
        />
        <div className="flex flex-col items-center small:items-start text-center small:text-left gap-6 max-w-lg">
          <h1
            id="hero-heading"
            className="text-3xl small:text-4xl leading-tight text-bukhosi-green"
          >
            {BRAND.name}
          </h1>
          <p className="text-lg text-ui-fg-subtle">{BRAND.tagline}</p>
          <LocalizedClientLink
            href="/store"
            className="inline-flex items-center rounded-rounded bg-bukhosi-green px-6 py-3 text-white hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bukhosi-gold"
          >
            Shop all products
          </LocalizedClientLink>
        </div>
      </div>
    </section>
  )
}

export default Hero
