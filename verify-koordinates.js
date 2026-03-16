// 验证坐标是否已更新为云南/昆明
const fs = require('fs')
const path = require('path')

const storePath = path.join(__dirname, 'src/stores/inspection.ts')
const content = fs.readFileSync(storePath, 'utf-8')

console.log('🔍 检查病害数据坐标...\n')

// 检查道路坐标
if (content.includes('31.2304') || content.includes('121.4737')) {
  console.log('❌ 发现上海坐标！需要修复')
} else if (content.includes('25.040609') && content.includes('102.712251')) {
  console.log('✅ 坐标已更新为昆明')
} else {
  console.log('⚠️  未找到明确的坐标标识')
}

// 检查道路名称
const yunnanRoads = ['G56 杭瑞高速', 'G60 沪昆高速', 'G85 银昆高速', 'S11 昆明绕城高速']
const shanghaiRoads = ['G2 京沪高速', 'G15 沈海高速', 'S1 迎宾高速']

yunnanRoads.forEach(road => {
  if (content.includes(road)) {
    console.log(`✅ 找到云南道路：${road}`)
  }
})

shanghaiRoads.forEach(road => {
  if (content.includes(road)) {
    console.log(`❌ 发现上海道路：${road}`)
  }
})

console.log('\n📍 昆明坐标参考:')
console.log('   纬度：25.040609')
console.log('   经度：102.712251')
