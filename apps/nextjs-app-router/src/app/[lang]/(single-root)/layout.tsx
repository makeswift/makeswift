import { MakeswiftProvider } from '@/makeswift/provider'
import { Slot } from '@/makeswift/slot'

import '@/makeswift/components'
import { getSiteVersion } from '@makeswift/runtime/next/server'

type Params = Promise<{ lang: string; path?: string[] }>

export default async function PageLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode
  params: Params
}>) {
  const { lang } = await params
  return (
    <MakeswiftProvider siteVersion={await getSiteVersion()} locale={lang}>
      <Slot
        snapshotId="single-root-site-header"
        label="Site header"
        locale={lang}
        fallback={
          <div className="flex flex-col gap-y-4 px-2 py-8">
            <h2 className="text-3xl font-bold">Site header</h2>
            <p>
              Shared across all single-root pages. Toggle &quot;Use
              fallback&quot; in the builder to start editing.
            </p>
          </div>
        }
      />
      {children}
      <Slot
        snapshotId="single-root-site-footer"
        label="Site footer"
        locale={lang}
        fallback={
          <div className="flex flex-col gap-y-4 px-2 py-8">
            <h2 className="text-3xl font-bold">Site footer</h2>
            <p>
              Shared across all single-root pages. Toggle &quot;Use
              fallback&quot; in the builder to start editing.
            </p>
          </div>
        }
      />
    </MakeswiftProvider>
  )
}
