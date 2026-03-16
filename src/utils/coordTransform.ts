/**
 * 坐标系转换工具
 * WGS84 -> GCJ02 (火星坐标系)
 * GCJ02 -> WGS84
 */

const PI = Math.PI
const AXIS = 6378245.0
const EE = 0.00669342162296594323

// WGS84 转 GCJ02 (火星坐标系)
export function wgs84ToGcj02(lat: number, lng: number): { lat: number; lng: number } {
  // 判断是否在国内
  if (!isInChina(lat, lng)) {
    return { lat, lng }
  }
  
  const dLat = transformLat(lng - 105.0, lat - 35.0)
  const dLng = transformLng(lng - 105.0, lat - 35.0)
  
  const radLat = lat / 180.0 * PI
  let magic = Math.sin(radLat)
  magic = 1 - EE * magic * magic
  
  const sqrtMagic = Math.sqrt(magic)
  
  let newLat = lat + dLat
  let newLng = lng + dLng
  
  newLat = (newLat * 180.0) / ((AXIS * (1 - EE)) / (magic * sqrtMagic) * PI)
  newLng = (newLng * 180.0) / (AXIS / sqrtMagic * Math.cos(radLat) * PI)
  
  return { lat: newLat, lng: newLng }
}

// GCJ02 转 WGS84
export function gcj02ToWgs84(lat: number, lng: number): { lat: number; lng: number } {
  if (!isInChina(lat, lng)) {
    return { lat, lng }
  }
  
  const dLat = transformLat(lng - 105.0, lat - 35.0)
  const dLng = transformLng(lng - 105.0, lat - 35.0)
  
  const radLat = lat / 180.0 * PI
  let magic = Math.sin(radLat)
  magic = 1 - EE * magic * magic
  const sqrtMagic = Math.sqrt(magic)
  
  let newLat = lat - dLat
  let newLng = lng - dLng
  
  newLat = (newLat * 180.0) / ((AXIS * (1 - EE)) / (magic * sqrtMagic) * PI)
  newLng = (newLng * 180.0) / (AXIS / sqrtMagic * Math.cos(radLat) * PI)
  
  return { lat: newLat, lng: newLng }
}

// 判断坐标是否在中国范围内
function isInChina(lat: number, lng: number): boolean {
  return lng > 73.66 && lng < 135.05 && lat > 3.86 && lat < 53.55
}

// 转换纬度
function transformLat(lng: number, lat: number): number {
  let ret = -100.0 + 2.0 * lng + 3.0 * lat + 0.2 * lat * lat + 0.1 * lng * lat + 0.2 * Math.sqrt(Math.abs(lng))
  ret += (20.0 * Math.sin(6.0 * lng * PI) + 20.0 * Math.sin(2.0 * lng * PI)) * 2.0 / 3.0
  ret += (20.0 * Math.sin(lat * PI) + 40.0 * Math.sin(lat / 3.0 * PI)) * 2.0 / 3.0
  ret += (160.0 * Math.sin(lat / 12.0 * PI) + 320 * Math.sin(lat * PI / 30.0)) * 2.0 / 3.0
  return ret
}

// 转换经度
function transformLng(lng: number, lat: number): number {
  let ret = 300.0 + lng + 2.0 * lat + 0.1 * lng * lng + 0.1 * lng * lat + 0.1 * Math.sqrt(Math.abs(lng))
  ret += (20.0 * Math.sin(6.0 * lng * PI) + 20.0 * Math.sin(2.0 * lng * PI)) * 2.0 / 3.0
  ret += (20.0 * Math.sin(lng * PI) + 40.0 * Math.sin(lng / 3.0 * PI)) * 2.0 / 3.0
  ret += (150.0 * Math.sin(lng / 12.0 * PI) + 300.0 * Math.sin(lng / 30.0 * PI)) * 2.0 / 3.0
  return ret
}

// 批量转换 WGS84 到 GCJ02
export function batchWgs84ToGcj02(points: Array<{ lat: number; lng: number }>) {
  return points.map(p => wgs84ToGcj02(p.lat, p.lng))
}

// 批量转换 GCJ02 到 WGS84
export function batchGcj02ToWgs84(points: Array<{ lat: number; lng: number }>) {
  return points.map(p => gcj02ToWgs84(p.lat, p.lng))
}
