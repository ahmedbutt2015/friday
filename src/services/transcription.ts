import OpenAI from 'openai'

let client: OpenAI | null = null

function getClient() {
  if (!client) {
    const apiKey = import.meta.env.VITE_OPENAI_API_KEY
    if (!apiKey) throw new Error('VITE_OPENAI_API_KEY not set in .env')
    client = new OpenAI({ apiKey, dangerouslyAllowBrowser: true })
  }
  return client
}

export async function transcribeChunk(audioBlob: Blob): Promise<string> {
  const openai = getClient()
  const file = new File([audioBlob], 'chunk.webm', { type: audioBlob.type })
  const response = await openai.audio.transcriptions.create({
    file,
    model: 'whisper-1',
    response_format: 'text',
  })
  return response as unknown as string
}
