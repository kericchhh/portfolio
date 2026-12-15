const advance = 0.6
const leading = 1.15

type Box = Readonly<{ width: number; height: number; size: number }>

type TextBlock = Readonly<{ lines: readonly string[]; size: number }>

function wrap(text: string, limit: number): string[] {
  const lines: string[] = []
  let line = ''
  for (const piece of text.match(/[^-]*-+|[^-]+/g) ?? [text]) {
    if (line && line.length + piece.length > limit) {
      lines.push(line)
      line = ''
    }
    line += piece
  }
  return [...lines, line]
}

export function fitText(text: string, box: Box): TextBlock {
  let best: TextBlock = { lines: [text], size: 0 }
  for (let limit = text.length; limit > 0; limit -= 1) {
    const lines = wrap(text, limit)
    const longest = Math.max(...lines.map(({ length }) => length))
    const size = Math.min(
      box.size,
      box.width / (longest * advance),
      box.height / (lines.length * leading),
    )
    if (size > best.size * 1.05) best = { lines, size }
  }
  return best
}

export const lineHeight = (size: number): number => size * leading

export const textWidth = (text: string, size: number): number =>
  text.length * size * advance
