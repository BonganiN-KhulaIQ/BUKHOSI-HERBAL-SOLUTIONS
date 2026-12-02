import { Metadata } from "next"
import { notFound } from "next/navigation"

import { getRegion } from "@lib/data/regions"
import ServerStoreTemplate from "@modules/store/templates/server-store"
import { SortOptions } from "@modules/store/components/refinement-list/sort-products"

export const metadata: Metadata = {
  title: "All products | BUKHOSI Herbal Solutions",
  description: "Explore all of our products.",
}

export default async function StorePage(props: {
  params: Promise<{ countryCode: string }>
  searchParams: Promise<{ sortBy?: SortOptions; page?: string }>
}) {
  const { countryCode } = await props.params
  const { sortBy, page } = await props.searchParams
  const region = await getRegion(countryCode)

  if (!region) {
    notFound()
  }

  return (
    <ServerStoreTemplate sortBy={sortBy} page={page} countryCode={countryCode} />
  )
}
