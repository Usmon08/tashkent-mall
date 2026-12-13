import { floorHeight } from './types'

// Geometry, collision and passenger transport use the same dimensions/metres.
export const escalator = {
  upX: -2, downX: 1, halfWidth: .72,
  lowerStart: 3.9, slopeStart: 5, slopeEnd: 13, upperEnd: 14.1,
  openingLeft: -3.35, openingRight: 2.35, openingEnd: 13.3,
  beltSpeed: .65,
} as const
export const slopeLength = Math.hypot(escalator.slopeEnd-escalator.slopeStart, floorHeight)
const landing = escalator.slopeStart-escalator.lowerStart
export const escalatorLength = landing+slopeLength+escalator.upperEnd-escalator.slopeEnd

export type EscalatorRide = { baseFloor: number; targetFloor: number; direction: 1 | -1; distance: number; x: number }

export function distanceForZ(z: number) {
  if(z<escalator.slopeStart) return Math.max(0,z-escalator.lowerStart)
  if(z<escalator.slopeEnd) return landing+(z-escalator.slopeStart)/(escalator.slopeEnd-escalator.slopeStart)*slopeLength
  return Math.min(escalatorLength,landing+slopeLength+z-escalator.slopeEnd)
}
export function escalatorPoint(distance: number) {
  const d=Math.max(0,Math.min(escalatorLength,distance))
  if(d<landing) return {z:escalator.lowerStart+d,y:0}
  if(d<landing+slopeLength) {
    const t=(d-landing)/slopeLength
    return {z:escalator.slopeStart+t*(escalator.slopeEnd-escalator.slopeStart),y:t*floorHeight}
  }
  return {z:escalator.slopeEnd+d-landing-slopeLength,y:floorHeight}
}
export function boardEscalator(x:number,z:number,floor:number,intentZ:number):EscalatorRide|null {
  if(floor<4 && intentZ>.08 && Math.abs(x-escalator.upX)<escalator.halfWidth && z>=4.15 && z<=5.05)
    return {baseFloor:floor,targetFloor:floor+1,direction:1,distance:distanceForZ(z),x}
  if(floor>0 && intentZ<-.08 && Math.abs(x-escalator.downX)<escalator.halfWidth && z>=13.5 && z<=14.15)
    return {baseFloor:floor-1,targetFloor:floor-1,direction:-1,distance:distanceForZ(z),x}
  return null
}
export function advanceEscalator(ride:EscalatorRide,dt:number,intentX=0,intentZ=0) {
  const elapsed=Math.max(0,Math.min(dt,.1))
  const walking=Math.max(0,intentZ*ride.direction)*.8
  const distance=Math.max(0,Math.min(escalatorLength,ride.distance+ride.direction*(escalator.beltSpeed+walking)*elapsed))
  const center=ride.direction===1?escalator.upX:escalator.downX
  const x=Math.max(center-.68,Math.min(center+.68,ride.x+intentX*.7*elapsed))
  const point=escalatorPoint(distance)
  return {ride:{...ride,distance,x},x,z:point.z,y:ride.baseFloor*floorHeight+point.y,walking,
    done:ride.direction===1?distance>=escalatorLength:distance<=0}
}
