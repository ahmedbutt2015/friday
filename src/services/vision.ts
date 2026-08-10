import Anthropic from '@anthropic-ai/sdk'

let client: Anthropic | null = null

function getClient() {
  if (!client) {
    const apiKey = import.meta.env.VITE_ANTHROPIC_API_KEY
    if (!apiKey) throw new Error('VITE_ANTHROPIC_API_KEY not set in .env')
    client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true })
  }
  return client
}

export async function analyzeScreenshot(dataUrl: string): Promise<string> {
  const anthropic = getClient()
  const base64 = dataUrl.split(',')[1]

  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 512,
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'image',
            source: { type: 'base64', media_type: 'image/png', data: base64 },
          },
          {
            type: 'text',
            text: 'This is a screenshot from a meeting. Extract all meaningful content: text on screen, data/charts, code, UI elements, anything a note-taker would find relevant. Be concise and structured.',
          },
        ],
      },
    ],
  })

  return (response.content[0] as { type: 'text'; text: string }).text
}

export async function generateNotes(
  segments: Array<{ text: string; timestamp: number }>,
  visuals: Array<{ description: string; timestamp: number }>
): Promise<{ summary: string; actionItems: string[] }> {
  const anthropic = getClient()

  const transcript = segments
    .map(s => `[${new Date(s.timestamp).toLocaleTimeString()}] ${s.text}`)
    .join('\n')

  const screenContext = visuals.length > 0
    ? '\n\nScreen content observed:\n' +
      visuals.map(v => `[${new Date(v.timestamp).toLocaleTimeString()}] ${v.description}`).join('\n---\n')
    : ''

  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1024,
    messages: [
      {
        role: 'user',
        content: `Generate structured meeting notes.\n\nTranscript:\n${transcript}${screenContext}\n\nReturn ONLY valid JSON: { "summary": "3-5 key points separated by \\n", "actionItems": ["item 1", "item 2"] }`,
      },
    ],
  })

  const raw = (response.content[0] as { type: 'text'; text: string }).text
  try {
    return JSON.parse(raw)
  } catch {
    return { summary: raw, actionItems: [] }
  }
}
