const axes = new Map([
  ['ArrowRight', [1, 0]],
  ['ArrowLeft', [-1, 0]],
  ['ArrowUp', [0, -1]],
  ['ArrowDown', [0, 1]],
] as const)

function axis() {
  let velocity = 0
  let impulse = 0
  return {
    start(direction: number) {
      impulse += direction * 3
    },
    stop: () => {
      impulse = velocity = 0
    },
    advance(direction: number, dt: number) {
      const fraction = 1 - Math.exp(-dt / 65)
      const step = impulse * fraction
      impulse -= step
      velocity += (direction * 0.083 - velocity) * fraction
      return step + velocity * dt
    },
  }
}

export function createKeyboardMotion() {
  const keys = new Set<string>()
  const yaw = axis()
  const tilt = axis()
  return {
    press(key: string) {
      if (keys.has(key)) return
      for (const [code, [x, y]] of axes) {
        if (key !== code) continue
        keys.add(key)
        yaw.start(x)
        tilt.start(y)
      }
    },
    release(key: string) {
      keys.delete(key)
    },
    stop: () => {
      keys.clear()
      yaw.stop()
      tilt.stop()
    },
    advance(dt: number) {
      const x = Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft'))
      const y = Number(keys.has('ArrowDown')) - Number(keys.has('ArrowUp'))
      const turn = yaw.advance(x, dt)
      const lift = tilt.advance(y, dt)
      if (Math.abs(turn) + Math.abs(lift) < 0.003 && !x && !y) return null
      return { yaw: turn, tilt: lift }
    },
  }
}
