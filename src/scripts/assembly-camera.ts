import type { Pose } from './assembly-pose'

export const restingYaw = -34

const restingTilt = 16
const restingHalf = 3.32

type View = Pick<Pose, 'yaw' | 'tilt'>

type Frame = Readonly<{ right: number; top: number }>

export function frameHalf(
  { yaw, tilt }: View,
  expansion: number,
  overhang = 0,
): number {
  const above = Math.max(0, tilt - restingTilt)
  const below = Math.max(0, restingTilt - tilt)
  const angle = (yaw * Math.PI) / 180
  const turned = 1 - Math.cos(angle)
  const sideways = Math.min(0.36, Math.abs(Math.sin(angle)) * 1.1)
  return (
    restingHalf +
    above * 0.028 +
    below * 0.0035 +
    turned * 0.1 +
    overhang * sideways +
    expansion * 0.97
  )
}

export function frameStage(half: number, width: number, height: number): Frame {
  return {
    right: half * Math.max(1, width / height),
    top: half * Math.max(1, height / width),
  }
}
