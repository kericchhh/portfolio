type Ordered = Readonly<{ id: string; data: { order?: number | undefined } }>

const position = ({ data }: Ordered): number =>
  data.order ?? Number.MAX_SAFE_INTEGER

export const byOrder = (a: Ordered, b: Ordered): number =>
  position(a) - position(b) || a.id.localeCompare(b.id)
