import { handleSuggestQuestionsRequest } from '@/src/server/suggest-questions'

export const dynamic = 'force-dynamic'

export async function POST(request: Request): Promise<Response> {
  return handleSuggestQuestionsRequest(request)
}
