import { Slot } from '@/makeswift/slot'

const SLOT_COUNT = 5

type PageParams = { lang: string }

export default async function Page({
  params,
}: {
  params: Promise<PageParams>
}) {
  const { lang: locale } = await params

  return (
    <>
      {Array.from({ length: SLOT_COUNT }, (_, i) => {
        const n = i + 1
        // Slot 1 keeps the original "hardcoded" snapshotId to preserve content.
        const snapshotId =
          n === 1 ? 'hardcoded' : `single-root-hardcoded-slot${n}`

        return (
          <Slot
            key={snapshotId}
            snapshotId={snapshotId}
            label={`single-root-slot-hardcoded-${n}`}
            locale={locale}
            fallback={
              <div className="flex flex-col gap-y-4 px-2 py-8">
                <h2 className="text-3xl font-bold capitalize">
                  Hardcoded page: slot {n}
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
    </>
  )
}
