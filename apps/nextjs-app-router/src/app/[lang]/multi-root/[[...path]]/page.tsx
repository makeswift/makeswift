import { client } from '@/makeswift/client'
import { Slot } from '@/makeswift/slot'

const REGION_COUNT = 10

type ParsedUrlQuery = Promise<{ lang: string; path?: string[] }>

export async function generateStaticParams() {
  const pages = await client.getPages().toArray()

  return pages.flatMap((page) => [
    {
      params: {
        path: page.path.split('/').filter((segment) => segment !== ''),
        lang: page.locale,
      },
    },
    ...page.localizedVariants.map((variant) => ({
      params: {
        path: variant.path.split('/').filter((segment) => segment !== ''),
        lang: variant.locale,
      },
    })),
  ])
}

export default async function Page({ params }: { params: ParsedUrlQuery }) {
  const { path: pathSegments, lang } = await params
  const path = '/' + (pathSegments ?? []).join('/')

  return (
    <>
      {Array.from({ length: REGION_COUNT }, (_, i) => {
        const region = i + 1
        // Region 1 keeps the original snapshotId so existing content is preserved.
        const snapshotId =
          region === 1
            ? `main-content-${path}`
            : `main-content-${region}-${path}`

        return (
          <Slot
            key={snapshotId}
            snapshotId={snapshotId}
            locale={lang}
            label={`multi-root-slot${region}`}
            fallback={
              <div className="flex flex-col gap-y-4 px-2 py-8">
                <h2 className="text-3xl font-bold capitalize">
                  {(pathSegments ?? ['Home page']).join(' / ')}: Region {region}
                </h2>
                <p>
                  {`Toggle "Use fallback" checkbox in the builder to start editing this
                  region's content`}
                </p>
              </div>
            }
          />
        )
      })}
    </>
  )
}
