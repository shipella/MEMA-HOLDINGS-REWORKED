export class RequestBodyError extends Error {
  constructor(message: string, readonly status = 400) { super(message) }
}

async function readBody(request: Request, max: number) {
  const tooLarge = () => new RequestBodyError("Request exceeds the size limit.", 413)
  if (Number(request.headers.get("content-length")) > max) throw tooLarge()
  const reader = request.body?.getReader()
  if (!reader) throw new RequestBodyError("Request body is missing.")

  const chunks: Uint8Array[] = []
  let size = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > max) {
        void reader.cancel().catch(() => {})
        throw tooLarge()
      }
      chunks.push(value)
    }
  } finally {
    reader.releaseLock()
  }
  return Buffer.concat(chunks)
}

export async function limitedJson(request: Request, max: number): Promise<unknown> {
  return JSON.parse((await readBody(request, max)).toString("utf8"))
}

export async function limitedForm(request: Request, max: number) {
  const body = await readBody(request, max)
  const contentType = request.headers.get("content-type") ?? ""
  try {
    return await new Response(body, { headers: { "Content-Type": contentType } }).formData()
  } catch {
    throw new RequestBodyError("Invalid form data.")
  }
}
