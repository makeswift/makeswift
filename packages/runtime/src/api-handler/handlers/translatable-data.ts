import { type TranslatableEntry } from '../../state/translations/entries'
import { MakeswiftClient } from '../../client'
import { type ApiRequest, ApiResponse } from '../request-response'

type TranslatableDataResult = { translatableEntries: TranslatableEntry[] }
type TranslatableDataError = { message: string }

export type TranslatableDataResponse = TranslatableDataResult | TranslatableDataError

export async function translatableDataHandler(
  req: ApiRequest,
  { client }: { client: MakeswiftClient },
): Promise<ApiResponse> {
  const body = await req.json()

  const { elementTree } = body

  if (elementTree == null) {
    return ApiResponse.json({ message: 'elementTree must be defined.' }, { status: 400 })
  }

  try {
    const translatableEntries = client.getTranslatableEntries(elementTree)
    return ApiResponse.json({ translatableEntries })
  } catch (error) {
    return ApiResponse.json({ message: 'Failed to get translatable data.' }, { status: 500 })
  }
}
