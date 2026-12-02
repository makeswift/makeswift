import { client } from '@/makeswift/client'
import { Slot } from '@/makeswift/slot'
import { getSiteVersion } from '@makeswift/runtime/next/server'
import { Page as MakeswiftPage } from '@makeswift/runtime/next'

const SLOT_COUNT = 5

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

export default async function Page(props: { params: ParsedUrlQuery }) {
  const params = await props.params
  const path = '/' + (params?.path ?? []).join('/')
  const snapshot = await client.getPageSnapshot(path, {
    siteVersion: getSiteVersion(),
    locale: params.lang,
  })

  return (
    <>
      {Array.from({ length: SLOT_COUNT }, (_, i) => {
        const n = i + 1
        const snapshotId = `single-root-path-slot${n}-${path}`

        return (
          <Slot
            key={snapshotId}
            snapshotId={snapshotId}
            label={`single-root-slot${n}`}
            locale={params.lang}
            fallback={
              <div className="flex flex-col gap-y-4 px-2 py-8">
                <h2 className="text-3xl font-bold capitalize">
                  {(params?.path ?? ['Home page']).join(' / ')}: slot {n}
                </h2>
                <p>
                  Toggle &quot;Use fallback&quot; checkbox in the builder to
                  start editing this region&apos;s content
                </p>
              </div>
            }
          />
        )
      })}
      {snapshot != null && <MakeswiftPage snapshot={snapshot} />}
    </>
  )
}
