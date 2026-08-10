import type { Session } from '../types'

export function sessionToMarkdown(session: Session): string {
  const date = new Date(session.startTime).toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  })

  const lines: string[] = [
    `# Meeting Notes — ${date}`,
    `**Started:** ${new Date(session.startTime).toLocaleTimeString()}`,
    '',
  ]

  if (session.summary) {
    lines.push('## Summary', session.summary, '')
  }

  if (session.actionItems?.length) {
    lines.push('## Action Items')
    session.actionItems.forEach(item => lines.push(`- [ ] ${item}`))
    lines.push('')
  }

  if (session.segments.length) {
    lines.push('## Transcript')
    session.segments.forEach(s => {
      lines.push(`**${new Date(s.timestamp).toLocaleTimeString()}** — ${s.text}`)
    })
    lines.push('')
  }

  if (session.visuals.length) {
    lines.push('## Screen Context')
    session.visuals.forEach(v => {
      lines.push(`**${new Date(v.timestamp).toLocaleTimeString()}** — ${v.description}`)
    })
  }

  return lines.join('\n')
}

export function downloadMarkdown(content: string, filename: string) {
  const blob = new Blob([content], { type: 'text/markdown' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
