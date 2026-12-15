export type Pose = Readonly<{
  yaw: number
  tilt: number
  expanded: boolean
  zoom: number
  inspecting: boolean
}>

export type Action =
  | Readonly<{ type: 'rotate'; yaw: number; tilt: number }>
  | Readonly<{ type: 'zoom'; delta: number }>
  | Readonly<{ type: 'expand' | 'inspect' | 'exit' | 'reset' }>

const minTilt = -15
const maxTilt = 45
export const minZoom = 1
export const maxZoom = 2

export const initialPose: Pose = Object.freeze({
  yaw: 0,
  tilt: 16,
  expanded: false,
  zoom: minZoom,
  inspecting: false,
})

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function updatePose(pose: Pose, action: Action): Pose {
  switch (action.type) {
    case 'rotate':
      return {
        ...pose,
        yaw: pose.yaw + action.yaw,
        tilt: clamp(pose.tilt + action.tilt, minTilt, maxTilt),
      }
    case 'expand':
      return { ...pose, expanded: !pose.expanded }
    case 'inspect':
      return { ...pose, inspecting: true }
    case 'zoom':
      return pose.inspecting
        ? { ...pose, zoom: clamp(pose.zoom + action.delta, minZoom, maxZoom) }
        : pose
    case 'exit':
      return { ...pose, zoom: minZoom, inspecting: false }
    case 'reset':
      return initialPose
  }
}
