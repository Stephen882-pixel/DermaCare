const prefix = 'data: '

export async function* readEvents<Event>(
  body: NonNullable<Response['body']>,
): AsyncGenerator<Event> {
  const reader = body.pipeThrough(new TextDecoderStream()).getReader()
  let unread = ''

  for (;;) {
    const { done, value } = await reader.read()
    if (done) return

    const lines = (unread + value).split('\n')
    unread = lines.pop()!
    for (const line of lines) {
      if (line.startsWith(prefix)) yield JSON.parse(line.slice(prefix.length))
    }
  }
}
