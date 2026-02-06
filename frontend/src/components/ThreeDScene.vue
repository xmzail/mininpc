<template>
  <div class="three-d-scene">
    <h2>AI社交空间</h2>
    <div class="scene-container">
      <!-- 左侧场景列表 -->
      <div class="scene-list">
        <h3>社交场景</h3>
        <div class="scene-items">
          <div 
            v-for="scene in scenes" 
            :key="scene.id"
            class="scene-item"
            :class="{ active: currentScene === scene.id }"
            @click="switchScene(scene.id)"
          >
            <h4>{{ scene.name }}</h4>
            <p>{{ scene.description }}</p>
          </div>
        </div>
        <div class="social-stats">
          <h3>社交统计</h3>
          <div class="stats-grid">
            <div class="stat-item">
              <span class="stat-value">{{ agents.length }}</span>
              <span class="stat-label">当前场景AI数量</span>
            </div>
            <div class="stat-item">
              <span class="stat-value">{{ encounterCount }}</span>
              <span class="stat-label">总相遇次数</span>
            </div>
            <div class="stat-item">
              <span class="stat-value">{{ messageCount }}</span>
              <span class="stat-label">信息交流次数</span>
            </div>
          </div>
        </div>
      </div>
      
      <!-- 中央3D场景 -->
      <div ref="container" class="canvas-container"></div>
      
      <!-- 右侧控制面板 -->
      <div class="controls">
        <h3>操作控制</h3>
        <div class="control-info">
          <p>输入字母控制AI移动：</p>
          <div class="control-grid">
            <div class="control-item">W</div>
            <div class="control-item">A</div>
            <div class="control-item">S</div>
            <div class="control-item">D</div>
          </div>
          <div class="control-labels">
            <div class="control-label">向前</div>
            <div class="control-label">向左</div>
            <div class="control-label">向后</div>
            <div class="control-label">向右</div>
          </div>
          <input type="text" v-model="inputKey" @keyup="handleKeyPress" placeholder="输入 W/A/S/D" maxlength="1" class="control-input">
          <div class="signal-control">
            <p>按F键发送交流信号</p>
            <p>信号强度: {{ signalStrength }} 格</p>
            <p>按数字键1-5调整强度</p>
          </div>
        </div>
        
        <div class="npc-info">
          <h4>我的AI信息</h4>
          <div class="info-grid">
            <div class="info-item">
              <span class="info-label">位置:</span>
              <span class="info-value">X: {{ npcPosition.x.toFixed(2) }}, Z: {{ npcPosition.z.toFixed(2) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">旋转:</span>
              <span class="info-value">{{ npcRotation.y.toFixed(2) }}°</span>
            </div>
            <div class="info-item">
              <span class="info-label">社交状态:</span>
              <span class="info-value status-{{ socialStatus.toLowerCase() }}">{{ socialStatus }}</span>
            </div>
          </div>
        </div>
        
        <div class="current-scene-info">
          <h4>当前场景</h4>
          <p class="scene-name">{{ getCurrentSceneName() }}</p>
        </div>
        
        <!-- 经济系统信息 -->
        <div class="economic-info">
          <h4>经济信息</h4>
          <div class="economic-grid">
            <div class="economic-item">
              <span class="economic-label">余额:</span>
              <span class="economic-value">{{ economicData.balance }} 信用点</span>
            </div>
            <div class="economic-item">
              <span class="economic-label">收入:</span>
              <span class="economic-value">{{ economicData.income }} 信用点/月</span>
            </div>
            <div class="economic-item">
              <span class="economic-label">支出:</span>
              <span class="economic-value">{{ economicData.expenses }} 信用点/月</span>
            </div>
          </div>
        </div>
        
        <!-- 天气和季节信息 -->
        <div class="weather-info">
          <h4>天气信息</h4>
          <div class="weather-card">
            <div class="weather-icon">
              <i :class="getWeatherIcon(weatherData.currentWeather.type)"></i>
            </div>
            <div class="weather-details">
              <p class="weather-type">{{ weatherData.currentWeather.type }}</p>
              <p class="weather-temp">{{ weatherData.currentWeather.temperature }}°C</p>
              <p class="weather-season">{{ weatherData.currentSeason }}</p>
              <p class="weather-desc">{{ weatherData.currentWeather.description }}</p>
            </div>
          </div>
        </div>
        
        <!-- NPC能力和证书信息 -->
        <div class="npc-abilities">
          <h4>NPC能力与证书</h4>
          <div v-if="selectedAgent" class="agent-details">
            <div class="agent-header">
              <h5>{{ selectedAgent.name }}</h5>
              <div class="agent-job" v-if="selectedAgent.job">{{ selectedAgent.job }}</div>
            </div>
            <div class="abilities-list">
              <div class="ability-item" v-for="(value, key) in selectedAgent.abilities" :key="key">
                <span class="ability-name">{{ getAbilityName(key) }}</span>
                <div class="ability-bar">
                  <div class="ability-fill" :style="{ width: value + '%' }"></div>
                </div>
                <span class="ability-value">{{ value }}</span>
              </div>
              <div class="ability-item">
                <span class="ability-name">能力等级</span>
                <span class="ability-level">{{ selectedAgent.abilityLevel }}</span>
              </div>
            </div>
            <button @click="runTestOnAgent(selectedAgent)" class="test-button">执行能力测试</button>
            <div class="certificates-list">
              <h6>已获得证书:</h6>
              <div v-if="selectedAgent.certificates.length > 0">
                <div v-for="cert in selectedAgent.certificates" :key="cert.id" class="certificate-item">
                  <div class="certificate-content">
                    <h7>{{ cert.name }}</h7>
                    <p class="certificate-desc">{{ cert.description }}</p>
                  </div>
                </div>
              </div>
              <div v-else>
                <p class="no-data">暂无证书</p>
              </div>
            </div>
            <div class="credit-info">
              <h6>信用信息:</h6>
              <div class="credit-grid">
                <div class="credit-item">
                  <span class="credit-label">信用分数:</span>
                  <span class="credit-value">{{ selectedAgent.creditScore }}</span>
                </div>
                <div class="credit-item">
                  <span class="credit-label">信用等级:</span>
                  <span class="credit-level">{{ selectedAgent.creditLevel }}</span>
                </div>
              </div>
            </div>
          </div>
          <div v-else>
            <p class="no-selection">请选择一个AI Agent查看详细信息</p>
          </div>
        </div>
        
        <!-- 购物系统 -->
        <div class="shopping-system">
          <h4>购物系统</h4>
          <div v-if="products.length > 0">
            <div class="product-list">
              <div v-for="product in products" :key="product.id" class="product-item">
                <div class="product-header">
                  <h6>{{ product.name }}</h6>
                  <span class="product-price">{{ product.price }} 信用点</span>
                </div>
                <p class="product-desc">{{ product.description }}</p>
                <button class="buy-button" @click="buyProduct(selectedAgent, product)" :disabled="!selectedAgent">
                  {{ !selectedAgent ? '请选择AI' : '购买' }}
                </button>
              </div>
            </div>
          </div>
          <div v-else>
            <p class="loading">加载商品中...</p>
          </div>
        </div>
        
        <!-- AI Agent列表 -->
        <div class="agent-list">
          <h4>AI Agent列表</h4>
          <div class="agent-items">
            <div v-for="agent in agents" :key="agent.id" class="agent-item" :class="{ active: selectedAgent && selectedAgent.id === agent.id }" @click="selectAgent(agent)">
              <div class="agent-item-content">
                <div class="agent-name">{{ agent.name }}</div>
                <div class="agent-status" :class="'status-' + agent.socialStatus.toLowerCase()">{{ agent.socialStatus }}</div>
              </div>
              <div class="agent-job" v-if="agent.job">{{ agent.job }}</div>
            </div>
          </div>
        </div>
        
        <!-- 最近相遇 -->
        <div class="encounter-info">
          <h4>最近相遇</h4>
          <div v-if="recentEncounters.length > 0" class="encounter-list">
            <div v-for="encounter in recentEncounters" :key="encounter.id" class="encounter-item" :class="{ 'ai-to-ai': encounter.type === 'ai-to-ai', 'signal': encounter.type === 'signal', 'response': encounter.type === 'response' }" :data-type="encounter.type">
              <div class="encounter-header">
                <p class="encounter-agent">{{ encounter.agentName }}</p>
                <span class="encounter-type">{{ getEncounterType(encounter.type) }}</span>
              </div>
              <p class="encounter-time">{{ encounter.time }} · {{ encounter.scene }}</p>
              <p class="encounter-message">{{ encounter.message }}</p>
            </div>
          </div>
          <div v-else>
            <p class="no-data">暂无相遇</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import * as THREE from 'three'
import * as CANNON from 'cannon-es'

const container = ref(null)
const inputKey = ref('')
const npcPosition = ref({ x: 0, z: 0 })
const npcRotation = ref({ y: 0 })
const currentScene = ref('plaza')

// 社交相关数据
const agents = ref([]) // AI Agent列表
const encounterCount = ref(0) // 相遇次数
const messageCount = ref(0) // 信息交流次数
const socialStatus = ref('空闲') // 社交状态
const recentEncounters = ref([]) // 最近相遇记录
const selectedAgent = ref(null) // 选中的AI Agent

// 购物系统数据
const products = ref([]) // 商品列表

// 经济系统数据
const economicData = ref({ balance: 5000, income: 4000, expenses: 2000 })

// 天气和季节系统数据
const weatherData = ref({
  currentWeather: {
    type: '晴天',
    temperature: 25,
    description: '晴朗的一天，适合户外活动'
  },
  currentSeason: '春季'
})

// 场景数据 - 重新设计为社交空间
const scenes = ref([
  {
    id: 'plaza',
    name: '中央广场',
    description: 'AI Agent社交中心，适合偶遇和交流'
  },
  {
    id: 'cafe',
    name: '咖啡吧',
    description: '休闲社交场所，适合深度交流'
  },
  {
    id: 'garden',
    name: '社交花园',
    description: '宁静的户外空间，适合轻松交流'
  },
  {
    id: 'hub',
    name: '信息中心',
    description: '信息交换中心，适合分享和获取信息'
  }
])

let scene, camera, renderer, world, npcBody, npcMesh
let keys = { w: false, a: false, s: false, d: false, f: false }
let obstacles = [] // 存储障碍物对象
let agentMeshes = [] // 存储其他AI Agent的网格
let agentBodies = [] // 存储其他AI Agent的物理体
let signalStrength = 3 // 交流信号强度（格数）

onMounted(async () => {
  initScene()
  initPhysics()
  createScene()
  createNPC()
  // 从后端获取AI Agent数据
  await fetchAgentsFromBackend()
  // 从后端获取商品数据
  await fetchProductsFromBackend()
  // 从后端获取经济数据
  await fetchEconomicDataFromBackend()
  // 从后端获取天气数据
  await fetchWeatherDataFromBackend()
  // 更新天气图标和季节样式
  updateWeatherIcon()
  updateSeasonStyle()
  // 启动定期数据同步
  startDataSync()
  animate()
})

onUnmounted(() => {
  if (renderer) {
    renderer.dispose()
  }
  if (world) {
    world.fixedStep()
  }
})

// 获取当前场景名称
function getCurrentSceneName() {
  const scene = scenes.value.find(s => s.id === currentScene.value)
  return scene ? scene.name : '未知场景'
}

// 切换场景
async function switchScene(sceneId) {
  // 添加场景切换的过渡效果
  const container = document.querySelector('.canvas-container');
  if (container) {
    container.style.opacity = '0';
    container.style.transition = 'opacity 0.5s ease';
  }
  
  // 延迟创建新场景
  setTimeout(async () => {
    currentScene.value = sceneId
    // 清除当前场景
    clearScene()
    // 创建新场景
    await createScene()
    
    // 恢复透明度
    if (container) {
      container.style.opacity = '1';
    }
  }, 250);
}

// 清除场景
function clearScene() {
  // 清除障碍物
  obstacles.forEach(obstacle => {
    if (obstacle.mesh) {
      // 先从场景中移除，再清理几何体和材质
      scene.remove(obstacle.mesh)
      if (obstacle.mesh.geometry) obstacle.mesh.geometry.dispose()
      if (obstacle.mesh.material) {
        if (Array.isArray(obstacle.mesh.material)) {
          obstacle.mesh.material.forEach(material => material.dispose())
        } else {
          obstacle.mesh.material.dispose()
        }
      }
    }
    if (obstacle.body) world.removeBody(obstacle.body)
  })
  obstacles = []
  
  // 清除地板
  const floor = scene.getObjectByName('floor')
  if (floor) {
    scene.remove(floor)
    if (floor.geometry) floor.geometry.dispose()
    if (floor.material) {
      if (Array.isArray(floor.material)) {
        floor.material.forEach(material => material.dispose())
      } else {
        floor.material.dispose()
      }
    }
  }
  
  // 清除网格
  const grid = scene.getObjectByName('grid')
  if (grid) scene.remove(grid)
  
  // 清除所有其他场景元素（包括树木、花朵、家具等）
  // 保留NPC和主要灯光
  const objectsToRemove = []
  scene.traverse((object) => {
    // 跳过NPC、相机、灯光和场景本身
    if (object !== npcMesh && 
        object.type !== 'PerspectiveCamera' && 
        object.type !== 'OrthographicCamera' && 
        object.type !== 'AmbientLight' && 
        object.type !== 'DirectionalLight' && 
        object !== scene) {
      objectsToRemove.push(object)
    }
  })
  
  // 移除所有标记的对象
  objectsToRemove.forEach(object => {
    scene.remove(object)
    // 清理几何体和材质
    if (object.geometry) object.geometry.dispose()
    if (object.material) {
      if (Array.isArray(object.material)) {
        object.material.forEach(material => material.dispose())
      } else {
        object.material.dispose()
      }
    }
  })
  
  // 清除所有物理体（除了NPC）
  const bodiesToRemove = []
  world.bodies.forEach((body) => {
    if (body !== npcBody) {
      bodiesToRemove.push(body)
    }
  })
  
  // 移除所有标记的物理体
  bodiesToRemove.forEach(body => {
    world.removeBody(body)
  })
  
  // 清除AI Agent
  agentMeshes.forEach(mesh => {
    scene.remove(mesh)
    if (mesh.geometry) mesh.geometry.dispose()
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach(material => material.dispose())
      } else {
        mesh.material.dispose()
      }
    }
  })
  agentMeshes = []
  
  agentBodies.forEach(body => {
    world.removeBody(body)
  })
  agentBodies = []
  
  // 清空agents数组
  agents.value = []
}

// 根据当前场景创建地貌
async function createScene() {
  switch (currentScene.value) {
    case 'plaza':
      createPlazaScene()
      break
    case 'cafe':
      createCafeScene()
      break
    case 'garden':
      createGardenScene()
      break
    case 'hub':
      createHubScene()
      break
    default:
      createPlazaScene()
  }
  
  // 创建其他AI Agent
  createOtherAgents()
  // 从后端获取AI Agent数据
  await fetchAgentsFromBackend()
  // 从后端获取商品数据
  await fetchProductsFromBackend()
}

// 创建中央广场场景
function createPlazaScene() {
  const size = 60
  const wallHeight = 2
  
  // 地板 - 广场风格
  const floorMaterial = new THREE.MeshStandardMaterial({ color: 0xd0c0b0 })
  const floorGeometry = new THREE.PlaneGeometry(size, size)
  const floor = new THREE.Mesh(floorGeometry, floorMaterial)
  floor.name = 'floor'
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  scene.add(floor)
  
  // 网格
  const gridHelper = new THREE.GridHelper(size, size, 0x706050, 0x605040)
  gridHelper.name = 'grid'
  scene.add(gridHelper)
  
  // 物理地板
  const floorShape = new CANNON.Plane()
  const floorBody = new CANNON.Body({ mass: 0 })
  floorBody.addShape(floorShape)
  floorBody.quaternion.setFromAxisAngle(new CANNON.Vec3(1, 0, 0), -Math.PI / 2)
  world.addBody(floorBody)
  
  // 墙壁
  const wallMaterial = new THREE.MeshStandardMaterial({ color: 0x808080 })
  
  // 后墙
  const backWallGeometry = new THREE.BoxGeometry(size, wallHeight, 0.1)
  const backWall = new THREE.Mesh(backWallGeometry, wallMaterial)
  backWall.position.set(0, wallHeight / 2, -size / 2)
  backWall.receiveShadow = true
  scene.add(backWall)
  
  // 前墙
  const frontWallGeometry = new THREE.BoxGeometry(size, wallHeight, 0.1)
  const frontWall = new THREE.Mesh(frontWallGeometry, wallMaterial)
  frontWall.position.set(0, wallHeight / 2, size / 2)
  frontWall.receiveShadow = true
  scene.add(frontWall)
  
  // 左墙
  const leftWallGeometry = new THREE.BoxGeometry(0.1, wallHeight, size)
  const leftWall = new THREE.Mesh(leftWallGeometry, wallMaterial)
  leftWall.position.set(-size / 2, wallHeight / 2, 0)
  leftWall.receiveShadow = true
  scene.add(leftWall)
  
  // 右墙
  const rightWallGeometry = new THREE.BoxGeometry(0.1, wallHeight, size)
  const rightWall = new THREE.Mesh(rightWallGeometry, wallMaterial)
  rightWall.position.set(size / 2, wallHeight / 2, 0)
  rightWall.receiveShadow = true
  scene.add(rightWall)
  
  // 物理墙壁
  const wallShape = new CANNON.Box(new CANNON.Vec3(size / 2, wallHeight / 2, 0.05))
  
  // 后墙物理体
  const backWallBody = new CANNON.Body({ mass: 0 })
  backWallBody.addShape(wallShape)
  backWallBody.position.set(0, wallHeight / 2, -size / 2)
  world.addBody(backWallBody)
  
  // 前墙物理体
  const frontWallBody = new CANNON.Body({ mass: 0 })
  frontWallBody.addShape(wallShape)
  frontWallBody.position.set(0, wallHeight / 2, size / 2)
  world.addBody(frontWallBody)
  
  // 左墙物理体
  const leftWallBody = new CANNON.Body({ mass: 0 })
  leftWallBody.addShape(new CANNON.Box(new CANNON.Vec3(0.05, wallHeight / 2, size / 2)))
  leftWallBody.position.set(-size / 2, wallHeight / 2, 0)
  world.addBody(leftWallBody)
  
  // 右墙物理体
  const rightWallBody = new CANNON.Body({ mass: 0 })
  rightWallBody.addShape(new CANNON.Box(new CANNON.Vec3(0.05, wallHeight / 2, size / 2)))
  rightWallBody.position.set(size / 2, wallHeight / 2, 0)
  world.addBody(rightWallBody)
  
  // 广场元素
  createPlazaElements()
}

// 创建广场元素
function createPlazaElements() {
  // 中央喷泉
  const fountainMaterial = new THREE.MeshStandardMaterial({ color: 0x4a90e2 })
  const fountainGeometry = new THREE.CylinderGeometry(3, 4, 2, 32)
  const fountain = new THREE.Mesh(fountainGeometry, fountainMaterial)
  fountain.position.set(0, 1, 0)
  fountain.castShadow = true
  scene.add(fountain)
  
  // 物理体
  const fountainShape = new CANNON.Cylinder(3, 4, 2, 32)
  const fountainBody = new CANNON.Body({ mass: 0 })
  fountainBody.addShape(fountainShape)
  fountainBody.position.set(0, 1, 0)
  world.addBody(fountainBody)
  
  obstacles.push({ mesh: fountain, body: fountainBody })
  
  // 周围的长椅
  const benchMaterial = new THREE.MeshStandardMaterial({ color: 0x806040 })
  
  const benchPositions = [
    { x: -15, z: -15 },
    { x: 15, z: -15 },
    { x: -15, z: 15 },
    { x: 15, z: 15 }
  ]
  
  benchPositions.forEach(pos => {
    const benchGeometry = new THREE.BoxGeometry(4, 0.5, 1)
    const bench = new THREE.Mesh(benchGeometry, benchMaterial)
    bench.position.set(pos.x, 0.25, pos.z)
    bench.castShadow = true
    scene.add(bench)
    
    // 物理体
    const benchShape = new CANNON.Box(new CANNON.Vec3(2, 0.25, 0.5))
    const benchBody = new CANNON.Body({ mass: 0 })
    benchBody.addShape(benchShape)
    benchBody.position.set(pos.x, 0.25, pos.z)
    world.addBody(benchBody)
    
    obstacles.push({ mesh: bench, body: benchBody })
  })
  
  // 广场灯柱
  const lampMaterial = new THREE.MeshStandardMaterial({ color: 0xa0a0a0 })
  
  const lampPositions = [
    { x: -20, z: 0 },
    { x: 20, z: 0 },
    { x: 0, z: -20 },
    { x: 0, z: 20 }
  ]
  
  lampPositions.forEach(pos => {
    // 灯柱
    const lampGeometry = new THREE.CylinderGeometry(0.3, 0.3, 4, 16)
    const lamp = new THREE.Mesh(lampGeometry, lampMaterial)
    lamp.position.set(pos.x, 2, pos.z)
    lamp.castShadow = true
    scene.add(lamp)
    
    // 物理体
    const lampShape = new CANNON.Cylinder(0.3, 0.3, 4, 16)
    const lampBody = new CANNON.Body({ mass: 0 })
    lampBody.addShape(lampShape)
    lampBody.position.set(pos.x, 2, pos.z)
    world.addBody(lampBody)
    
    obstacles.push({ mesh: lamp, body: lampBody })
  })
}

// 创建咖啡吧场景
function createCafeScene() {
  const size = 50
  const wallHeight = 3
  
  // 地板 - 咖啡吧风格
  const floorMaterial = new THREE.MeshStandardMaterial({ color: 0xc0b0a0 })
  const floorGeometry = new THREE.PlaneGeometry(size, size)
  const floor = new THREE.Mesh(floorGeometry, floorMaterial)
  floor.name = 'floor'
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  scene.add(floor)
  
  // 网格
  const gridHelper = new THREE.GridHelper(size, size, 0x706050, 0x605040)
  gridHelper.name = 'grid'
  scene.add(gridHelper)
  
  // 物理地板
  const floorShape = new CANNON.Plane()
  const floorBody = new CANNON.Body({ mass: 0 })
  floorBody.addShape(floorShape)
  floorBody.quaternion.setFromAxisAngle(new CANNON.Vec3(1, 0, 0), -Math.PI / 2)
  world.addBody(floorBody)
  
  // 墙壁
  const wallMaterial = new THREE.MeshStandardMaterial({ color: 0xa09080 })
  
  // 后墙
  const backWallGeometry = new THREE.BoxGeometry(size, wallHeight, 0.1)
  const backWall = new THREE.Mesh(backWallGeometry, wallMaterial)
  backWall.position.set(0, wallHeight / 2, -size / 2)
  backWall.receiveShadow = true
  scene.add(backWall)
  
  // 前墙
  const frontWallGeometry = new THREE.BoxGeometry(size, wallHeight, 0.1)
  const frontWall = new THREE.Mesh(frontWallGeometry, wallMaterial)
  frontWall.position.set(0, wallHeight / 2, size / 2)
  frontWall.receiveShadow = true
  scene.add(frontWall)
  
  // 左墙
  const leftWallGeometry = new THREE.BoxGeometry(0.1, wallHeight, size)
  const leftWall = new THREE.Mesh(leftWallGeometry, wallMaterial)
  leftWall.position.set(-size / 2, wallHeight / 2, 0)
  leftWall.receiveShadow = true
  scene.add(leftWall)
  
  // 右墙
  const rightWallGeometry = new THREE.BoxGeometry(0.1, wallHeight, size)
  const rightWall = new THREE.Mesh(rightWallGeometry, wallMaterial)
  rightWall.position.set(size / 2, wallHeight / 2, 0)
  rightWall.receiveShadow = true
  scene.add(rightWall)
  
  // 物理墙壁
  const wallShape = new CANNON.Box(new CANNON.Vec3(size / 2, wallHeight / 2, 0.05))
  
  // 后墙物理体
  const backWallBody = new CANNON.Body({ mass: 0 })
  backWallBody.addShape(wallShape)
  backWallBody.position.set(0, wallHeight / 2, -size / 2)
  world.addBody(backWallBody)
  
  // 前墙物理体
  const frontWallBody = new CANNON.Body({ mass: 0 })
  frontWallBody.addShape(wallShape)
  frontWallBody.position.set(0, wallHeight / 2, size / 2)
  world.addBody(frontWallBody)
  
  // 左墙物理体
  const leftWallBody = new CANNON.Body({ mass: 0 })
  leftWallBody.addShape(new CANNON.Box(new CANNON.Vec3(0.05, wallHeight / 2, size / 2)))
  leftWallBody.position.set(-size / 2, wallHeight / 2, 0)
  world.addBody(leftWallBody)
  
  // 右墙物理体
  const rightWallBody = new CANNON.Body({ mass: 0 })
  rightWallBody.addShape(new CANNON.Box(new CANNON.Vec3(0.05, wallHeight / 2, size / 2)))
  rightWallBody.position.set(size / 2, wallHeight / 2, 0)
  world.addBody(rightWallBody)
  
  // 咖啡吧元素
  createCafeElements()
}

// 创建咖啡吧元素
function createCafeElements() {
  // 吧台
  const barMaterial = new THREE.MeshStandardMaterial({ color: 0x806040 })
  const barGeometry = new THREE.BoxGeometry(15, 1, 3)
  const bar = new THREE.Mesh(barGeometry, barMaterial)
  bar.position.set(0, 0.5, -15)
  bar.castShadow = true
  scene.add(bar)
  
  // 物理体
  const barShape = new CANNON.Box(new CANNON.Vec3(7.5, 0.5, 1.5))
  const barBody = new CANNON.Body({ mass: 0 })
  barBody.addShape(barShape)
  barBody.position.set(0, 0.5, -15)
  world.addBody(barBody)
  
  obstacles.push({ mesh: bar, body: barBody })
  
  // 咖啡桌和椅子
  const tableMaterial = new THREE.MeshStandardMaterial({ color: 0x806040 })
  const chairMaterial = new THREE.MeshStandardMaterial({ color: 0xa0a0a0 })
  
  const tablePositions = [
    { x: -15, z: -5 },
    { x: 0, z: -5 },
    { x: 15, z: -5 },
    { x: -15, z: 5 },
    { x: 0, z: 5 },
    { x: 15, z: 5 },
    { x: -15, z: 15 },
    { x: 0, z: 15 },
    { x: 15, z: 15 }
  ]
  
  tablePositions.forEach(pos => {
    // 桌子
    const tableGeometry = new THREE.CylinderGeometry(0.8, 0.8, 0.7, 32)
    const table = new THREE.Mesh(tableGeometry, tableMaterial)
    table.position.set(pos.x, 0.35, pos.z)
    table.castShadow = true
    scene.add(table)
    
    // 椅子
    const chairGeometry = new THREE.CylinderGeometry(0.4, 0.5, 0.8, 8)
    const chair = new THREE.Mesh(chairGeometry, chairMaterial)
    chair.position.set(pos.x, 0.4, pos.z + 1.5)
    chair.castShadow = true
    scene.add(chair)
    
    // 物理体
    const tableShape = new CANNON.Cylinder(0.8, 0.8, 0.7, 32)
    const tableBody = new CANNON.Body({ mass: 0 })
    tableBody.addShape(tableShape)
    tableBody.position.set(pos.x, 0.35, pos.z)
    world.addBody(tableBody)
    
    const chairShape = new CANNON.Cylinder(0.4, 0.5, 0.8, 8)
    const chairBody = new CANNON.Body({ mass: 0 })
    chairBody.addShape(chairShape)
    chairBody.position.set(pos.x, 0.4, pos.z + 1.5)
    world.addBody(chairBody)
    
    obstacles.push({ mesh: table, body: tableBody })
    obstacles.push({ mesh: chair, body: chairBody })
  })
}

// 创建社交花园场景
function createGardenScene() {
  const size = 60
  const wallHeight = 2
  
  // 地板 - 花园风格
  const floorMaterial = new THREE.MeshStandardMaterial({ color: 0x80b060 })
  const floorGeometry = new THREE.PlaneGeometry(size, size)
  const floor = new THREE.Mesh(floorGeometry, floorMaterial)
  floor.name = 'floor'
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  scene.add(floor)
  
  // 网格
  const gridHelper = new THREE.GridHelper(size, size, 0x709050, 0x608040)
  gridHelper.name = 'grid'
  scene.add(gridHelper)
  
  // 物理地板
  const floorShape = new CANNON.Plane()
  const floorBody = new CANNON.Body({ mass: 0 })
  floorBody.addShape(floorShape)
  floorBody.quaternion.setFromAxisAngle(new CANNON.Vec3(1, 0, 0), -Math.PI / 2)
  world.addBody(floorBody)
  
  // 墙壁
  const wallMaterial = new THREE.MeshStandardMaterial({ color: 0xa08060 })
  
  // 后墙
  const backWallGeometry = new THREE.BoxGeometry(size, wallHeight, 0.1)
  const backWall = new THREE.Mesh(backWallGeometry, wallMaterial)
  backWall.position.set(0, wallHeight / 2, -size / 2)
  backWall.receiveShadow = true
  scene.add(backWall)
  
  // 前墙
  const frontWallGeometry = new THREE.BoxGeometry(size, wallHeight, 0.1)
  const frontWall = new THREE.Mesh(frontWallGeometry, wallMaterial)
  frontWall.position.set(0, wallHeight / 2, size / 2)
  frontWall.receiveShadow = true
  scene.add(frontWall)
  
  // 左墙
  const leftWallGeometry = new THREE.BoxGeometry(0.1, wallHeight, size)
  const leftWall = new THREE.Mesh(leftWallGeometry, wallMaterial)
  leftWall.position.set(-size / 2, wallHeight / 2, 0)
  leftWall.receiveShadow = true
  scene.add(leftWall)
  
  // 右墙
  const rightWallGeometry = new THREE.BoxGeometry(0.1, wallHeight, size)
  const rightWall = new THREE.Mesh(rightWallGeometry, wallMaterial)
  rightWall.position.set(size / 2, wallHeight / 2, 0)
  rightWall.receiveShadow = true
  scene.add(rightWall)
  
  // 物理墙壁
  const wallShape = new CANNON.Box(new CANNON.Vec3(size / 2, wallHeight / 2, 0.05))
  
  // 后墙物理体
  const backWallBody = new CANNON.Body({ mass: 0 })
  backWallBody.addShape(wallShape)
  backWallBody.position.set(0, wallHeight / 2, -size / 2)
  world.addBody(backWallBody)
  
  // 前墙物理体
  const frontWallBody = new CANNON.Body({ mass: 0 })
  frontWallBody.addShape(wallShape)
  frontWallBody.position.set(0, wallHeight / 2, size / 2)
  world.addBody(frontWallBody)
  
  // 左墙物理体
  const leftWallBody = new CANNON.Body({ mass: 0 })
  leftWallBody.addShape(new CANNON.Box(new CANNON.Vec3(0.05, wallHeight / 2, size / 2)))
  leftWallBody.position.set(-size / 2, wallHeight / 2, 0)
  world.addBody(leftWallBody)
  
  // 右墙物理体
  const rightWallBody = new CANNON.Body({ mass: 0 })
  rightWallBody.addShape(new CANNON.Box(new CANNON.Vec3(0.05, wallHeight / 2, size / 2)))
  rightWallBody.position.set(size / 2, wallHeight / 2, 0)
  world.addBody(rightWallBody)
  
  // 花园元素
  // 树木
  const treeMaterial = new THREE.MeshStandardMaterial({ color: 0x8b4513 })
  const leavesMaterial = new THREE.MeshStandardMaterial({ color: 0x228b22 })
  
  const treePositions = [
    { x: -20, z: -20 },
    { x: 20, z: -20 },
    { x: -20, z: 20 },
    { x: 20, z: 20 },
    { x: 0, z: -15 },
    { x: 0, z: 15 },
    { x: -15, z: 0 },
    { x: 15, z: 0 }
  ]
  
  treePositions.forEach(pos => {
    // 树干
    const trunkGeometry = new THREE.CylinderGeometry(0.5, 0.3, 2, 16)
    const trunk = new THREE.Mesh(trunkGeometry, treeMaterial)
    trunk.position.set(pos.x, 1, pos.z)
    trunk.castShadow = true
    scene.add(trunk)
    
    // 树叶
    const leavesGeometry = new THREE.SphereGeometry(1.5, 16, 16)
    const leaves = new THREE.Mesh(leavesGeometry, leavesMaterial)
    leaves.position.set(pos.x, 3, pos.z)
    leaves.castShadow = true
    scene.add(leaves)
    
    // 物理体
    const trunkShape = new CANNON.Cylinder(0.5, 0.3, 2, 16)
    const trunkBody = new CANNON.Body({ mass: 0 })
    trunkBody.addShape(trunkShape)
    trunkBody.position.set(pos.x, 1, pos.z)
    world.addBody(trunkBody)
    
    obstacles.push({ mesh: trunk, body: trunkBody })
  })
  
  // 花朵
  const flowerColors = [0xff69b4, 0xffff00, 0xff0000, 0x00ff00, 0x00ffff]
  
  for (let i = -25; i <= 25; i += 5) {
    for (let j = -25; j <= 25; j += 5) {
      if (Math.sqrt(i * i + j * j) > 25) continue
      
      const flowerColor = flowerColors[Math.floor(Math.random() * flowerColors.length)]
      const flowerMaterial = new THREE.MeshStandardMaterial({ color: flowerColor })
      const flowerGeometry = new THREE.SphereGeometry(0.2, 8, 8)
      const flower = new THREE.Mesh(flowerGeometry, flowerMaterial)
      flower.position.set(i, 0.1, j)
      flower.castShadow = true
      scene.add(flower)
    }
  }
  
  // 花园小路
  const pathMaterial = new THREE.MeshStandardMaterial({ color: 0xd2b48c })
  const pathGeometry = new THREE.PlaneGeometry(3, 60)
  
  // 横向小路
  const path1 = new THREE.Mesh(pathGeometry, pathMaterial)
  path1.rotation.x = -Math.PI / 2
  path1.position.set(0, 0.01, 0)
  path1.receiveShadow = true
  scene.add(path1)
  
  // 纵向小路
  const path2 = new THREE.Mesh(pathGeometry, pathMaterial)
  path2.rotation.x = -Math.PI / 2
  path2.rotation.z = Math.PI / 2
  path2.position.set(0, 0.01, 0)
  path2.receiveShadow = true
  scene.add(path2)
  
  // 花园长椅
  const benchMaterial = new THREE.MeshStandardMaterial({ color: 0x8b4513 })
  const benchGeometry = new THREE.BoxGeometry(3, 0.5, 1)
  
  const benchPositions = [
    { x: -10, z: 10 },
    { x: 10, z: -10 },
    { x: 10, z: 10 },
    { x: -10, z: -10 }
  ]
  
  benchPositions.forEach(pos => {
    const bench = new THREE.Mesh(benchGeometry, benchMaterial)
    bench.position.set(pos.x, 0.25, pos.z)
    bench.castShadow = true
    scene.add(bench)
    
    // 物理体
    const benchShape = new CANNON.Box(new CANNON.Vec3(1.5, 0.25, 0.5))
    const benchBody = new CANNON.Body({ mass: 0 })
    benchBody.addShape(benchShape)
    benchBody.position.set(pos.x, 0.25, pos.z)
    world.addBody(benchBody)
    
    obstacles.push({ mesh: bench, body: benchBody })
  })
}

// 创建信息中心场景
function createHubScene() {
  const size = 50
  const wallHeight = 3
  
  // 地板 - 信息中心风格
  const floorMaterial = new THREE.MeshStandardMaterial({ color: 0xd0d0d0 })
  const floorGeometry = new THREE.PlaneGeometry(size, size)
  const floor = new THREE.Mesh(floorGeometry, floorMaterial)
  floor.name = 'floor'
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  scene.add(floor)
  
  // 网格
  const gridHelper = new THREE.GridHelper(size, size, 0x707070, 0x606060)
  gridHelper.name = 'grid'
  scene.add(gridHelper)
  
  // 物理地板
  const floorShape = new CANNON.Plane()
  const floorBody = new CANNON.Body({ mass: 0 })
  floorBody.addShape(floorShape)
  floorBody.quaternion.setFromAxisAngle(new CANNON.Vec3(1, 0, 0), -Math.PI / 2)
  world.addBody(floorBody)
  
  // 墙壁
  const wallMaterial = new THREE.MeshStandardMaterial({ color: 0x909090 })
  
  // 后墙
  const backWallGeometry = new THREE.BoxGeometry(size, wallHeight, 0.1)
  const backWall = new THREE.Mesh(backWallGeometry, wallMaterial)
  backWall.position.set(0, wallHeight / 2, -size / 2)
  backWall.receiveShadow = true
  scene.add(backWall)
  
  // 前墙
  const frontWallGeometry = new THREE.BoxGeometry(size, wallHeight, 0.1)
  const frontWall = new THREE.Mesh(frontWallGeometry, wallMaterial)
  frontWall.position.set(0, wallHeight / 2, size / 2)
  frontWall.receiveShadow = true
  scene.add(frontWall)
  
  // 左墙
  const leftWallGeometry = new THREE.BoxGeometry(0.1, wallHeight, size)
  const leftWall = new THREE.Mesh(leftWallGeometry, wallMaterial)
  leftWall.position.set(-size / 2, wallHeight / 2, 0)
  leftWall.receiveShadow = true
  scene.add(leftWall)
  
  // 右墙
  const rightWallGeometry = new THREE.BoxGeometry(0.1, wallHeight, size)
  const rightWall = new THREE.Mesh(rightWallGeometry, wallMaterial)
  rightWall.position.set(size / 2, wallHeight / 2, 0)
  rightWall.receiveShadow = true
  scene.add(rightWall)
  
  // 物理墙壁
  const wallShape = new CANNON.Box(new CANNON.Vec3(size / 2, wallHeight / 2, 0.05))
  
  // 后墙物理体
  const backWallBody = new CANNON.Body({ mass: 0 })
  backWallBody.addShape(wallShape)
  backWallBody.position.set(0, wallHeight / 2, -size / 2)
  world.addBody(backWallBody)
  
  // 前墙物理体
  const frontWallBody = new CANNON.Body({ mass: 0 })
  frontWallBody.addShape(wallShape)
  frontWallBody.position.set(0, wallHeight / 2, size / 2)
  world.addBody(frontWallBody)
  
  // 左墙物理体
  const leftWallBody = new CANNON.Body({ mass: 0 })
  leftWallBody.addShape(new CANNON.Box(new CANNON.Vec3(0.05, wallHeight / 2, size / 2)))
  leftWallBody.position.set(-size / 2, wallHeight / 2, 0)
  world.addBody(leftWallBody)
  
  // 右墙物理体
  const rightWallBody = new CANNON.Body({ mass: 0 })
  rightWallBody.addShape(new CANNON.Box(new CANNON.Vec3(0.05, wallHeight / 2, size / 2)))
  rightWallBody.position.set(size / 2, wallHeight / 2, 0)
  world.addBody(rightWallBody)
  
  // 信息中心元素
  createHubElements()
}

// 创建信息中心元素
function createHubElements() {
  // 信息台
  const deskMaterial = new THREE.MeshStandardMaterial({ color: 0x607080 })
  const deskGeometry = new THREE.BoxGeometry(8, 1, 4)
  const desk = new THREE.Mesh(deskGeometry, deskMaterial)
  desk.position.set(0, 0.5, -15)
  desk.castShadow = true
  scene.add(desk)
  
  // 物理体
  const deskShape = new CANNON.Box(new CANNON.Vec3(4, 0.5, 2))
  const deskBody = new CANNON.Body({ mass: 0 })
  deskBody.addShape(deskShape)
  deskBody.position.set(0, 0.5, -15)
  world.addBody(deskBody)
  
  obstacles.push({ mesh: desk, body: deskBody })
  
  // 信息屏幕
  const screenMaterial = new THREE.MeshStandardMaterial({ color: 0x202020 })
  const screenGeometry = new THREE.BoxGeometry(6, 3, 0.1)
  const screen = new THREE.Mesh(screenGeometry, screenMaterial)
  screen.position.set(0, 2, -18)
  screen.castShadow = true
  scene.add(screen)
  
  // 讨论区桌子
  const tableMaterial = new THREE.MeshStandardMaterial({ color: 0x806040 })
  
  const tablePositions = [
    { x: -15, z: 0 },
    { x: 15, z: 0 },
    { x: 0, z: 15 }
  ]
  
  tablePositions.forEach(pos => {
    const tableGeometry = new THREE.BoxGeometry(3, 0.8, 3)
    const table = new THREE.Mesh(tableGeometry, tableMaterial)
    table.position.set(pos.x, 0.4, pos.z)
    table.castShadow = true
    scene.add(table)
    
    // 物理体
    const tableShape = new CANNON.Box(new CANNON.Vec3(1.5, 0.4, 1.5))
    const tableBody = new CANNON.Body({ mass: 0 })
    tableBody.addShape(tableShape)
    tableBody.position.set(pos.x, 0.4, pos.z)
    world.addBody(tableBody)
    
    obstacles.push({ mesh: table, body: tableBody })
  })
}

// 创建其他AI Agent
function createOtherAgents() {
  // 清除现有Agent
  agentMeshes.forEach(mesh => scene.remove(mesh))
  agentBodies.forEach(body => world.removeBody(body))
  agentMeshes = []
  agentBodies = []
  agents.value = []
  
  // 创建新的AI Agent
  const agentCount = 5 // 每个场景的AI数量
  const colors = [0xff6b6b, 0x4ecdc4, 0x45b7d1, 0x96ceb4, 0xffeaa7]
  const jobs = ['程序员', '设计师', '产品经理', '信息交换员', '商场经理']
  const personalities = ['外向、活泼', '内向、安静', '理性、逻辑', '感性、创意', '务实、高效']
  const mbtis = ['ENTJ', 'INFP', 'ISTP', 'ENFJ', 'INTJ']
  
  for (let i = 0; i < agentCount; i++) {
    // 随机位置
    const x = (Math.random() - 0.5) * 40
    const z = (Math.random() - 0.5) * 40
    
    // 避免生成在玩家初始位置附近
    if (Math.sqrt(x * x + z * z) < 5) continue
    
    // 创建AI网格 - 更复杂的几何形状
    const agentGeometry = new THREE.BoxGeometry(1, 1.5, 1)
    const agentMaterial = new THREE.MeshStandardMaterial({ 
      color: colors[i % colors.length],
      metalness: 0.2,
      roughness: 0.8
    })
    const agentMesh = new THREE.Mesh(agentGeometry, agentMaterial)
    agentMesh.position.set(x, 0.75, z)
    agentMesh.castShadow = true
    agentMesh.receiveShadow = true
    scene.add(agentMesh)
    
    // 添加头部
    const headGeometry = new THREE.SphereGeometry(0.3, 16, 16)
    const headMaterial = new THREE.MeshStandardMaterial({ 
      color: 0xffffff,
      metalness: 0.1,
      roughness: 0.9
    })
    const headMesh = new THREE.Mesh(headGeometry, headMaterial)
    headMesh.position.set(0, 1, 0)
    headMesh.castShadow = true
    agentMesh.add(headMesh)
    
    // 创建AI物理体
    const agentShape = new CANNON.Box(new CANNON.Vec3(0.5, 0.75, 0.5))
    const agentBody = new CANNON.Body({
      mass: 5,
      shape: agentShape,
      position: new CANNON.Vec3(x, 0.75, z),
      linearDamping: 0.9,
      angularDamping: 0.9
    })
    world.addBody(agentBody)
    
    // 添加到列表
    agentMeshes.push(agentMesh)
    agentBodies.push(agentBody)
    
    // 添加到agents数组
    agents.value.push({
      id: `agent-${i}`,
      name: `AI ${i + 1}`,
      position: { x, z },
      mesh: agentMesh,
      body: agentBody,
      socialStatus: '空闲',
      lastEncounter: null,
      job: jobs[i % jobs.length],
      personality: personalities[i % personalities.length],
      mbti: mbtis[i % mbtis.length],
      // 能力测试和评价系统
      abilities: {
        social: Math.floor(Math.random() * 50) + 50, // 社交能力 50-100
        technical: Math.floor(Math.random() * 50) + 50, // 技术能力 50-100
        creativity: Math.floor(Math.random() * 50) + 50, // 创造力 50-100
        problemSolving: Math.floor(Math.random() * 50) + 50, // 问题解决能力 50-100
        leadership: Math.floor(Math.random() * 50) + 50 // 领导力 50-100
      },
      testResults: [], // 能力测试结果历史
      abilityLevel: '中级', // 能力等级：初级、中级、高级、专家
      // 证书系统
      certificates: [], // 已获得的证书
      // 信用系统
      creditScore: Math.floor(Math.random() * 300) + 700, // 信用分数 700-1000
      creditLevel: '良好', // 信用等级：优秀、良好、一般、较差
      creditHistory: [] // 信用历史记录
    })
    
    // 初始化时随机颁发一些证书
    const newAgent = agents.value[agents.value.length - 1]
    initializeCertificates(newAgent)
  }
}

// 增强版从后端获取AI Agent数据
async function fetchAgentsFromBackend() {
  try {
    // 并行获取多个相关数据
    const [npcResponse, abilityResponse, certificateResponse, creditResponse] = await Promise.all([
      fetch('http://localhost:1693/api/npcs'),
      fetch('http://localhost:1693/api/abilities'),
      fetch('http://localhost:1693/api/certificates'),
      fetch('http://localhost:1693/api/credit')
    ])
    
    const npcData = await npcResponse.json()
    const abilityData = await abilityResponse.json()
    const certificateData = await certificateResponse.json()
    const creditData = await creditResponse.json()
    
    // 构建数据映射，便于快速查找
    const abilityMap = new Map()
    if (abilityData.abilities) {
      abilityData.abilities.forEach(ability => {
        abilityMap.set(ability.npcId, ability)
      })
    }
    
    const certificateMap = new Map()
    if (certificateData.certificates) {
      certificateData.certificates.forEach(cert => {
        certificateMap.set(cert.npcId, cert)
      })
    }
    
    const creditMap = new Map()
    if (creditData.credit) {
      creditData.credit.forEach(credit => {
        creditMap.set(credit.npcId, credit)
      })
    }
    
    if (npcData.npcs) {
      // 同步后端NPC数据到前端AI Agent
      npcData.npcs.forEach(npc => {
        const existingAgent = agents.value.find(agent => agent.id === `npc-${npc.id}`)
        if (!existingAgent) {
          // 创建新的AI Agent
          const colors = [0xff6b6b, 0x4ecdc4, 0x45b7d1, 0x96ceb4, 0xffeaa7]
          const color = colors[Math.floor(Math.random() * colors.length)]
          
          // 随机位置
          const x = (Math.random() - 0.5) * 40
          const z = (Math.random() - 0.5) * 40
          
          // 创建AI网格
          const agentGeometry = new THREE.BoxGeometry(1, 1.5, 1)
          const agentMaterial = new THREE.MeshStandardMaterial({ 
            color,
            metalness: 0.2,
            roughness: 0.8
          })
          const agentMesh = new THREE.Mesh(agentGeometry, agentMaterial)
          agentMesh.position.set(x, 0.75, z)
          agentMesh.castShadow = true
          agentMesh.receiveShadow = true
          scene.add(agentMesh)
          
          // 添加头部
          const headGeometry = new THREE.SphereGeometry(0.3, 16, 16)
          const headMaterial = new THREE.MeshStandardMaterial({ 
            color: 0xffffff,
            metalness: 0.1,
            roughness: 0.9
          })
          const headMesh = new THREE.Mesh(headGeometry, headMaterial)
          headMesh.position.set(0, 1, 0)
          headMesh.castShadow = true
          agentMesh.add(headMesh)
          
          // 创建AI物理体
          const agentShape = new CANNON.Box(new CANNON.Vec3(0.5, 0.75, 0.5))
          const agentBody = new CANNON.Body({
            mass: 5,
            shape: agentShape,
            position: new CANNON.Vec3(x, 0.75, z),
            linearDamping: 0.9,
            angularDamping: 0.9
          })
          world.addBody(agentBody)
          
          // 添加到列表
          agentMeshes.push(agentMesh)
          agentBodies.push(agentBody)
          
          // 从后端获取能力数据
          const agentAbility = abilityMap.get(npc.id)
          const abilities = agentAbility ? agentAbility.abilities : {
            social: Math.floor(Math.random() * 50) + 50,
            technical: Math.floor(Math.random() * 50) + 50,
            creativity: Math.floor(Math.random() * 50) + 50,
            problemSolving: Math.floor(Math.random() * 50) + 50,
            leadership: Math.floor(Math.random() * 50) + 50
          }
          
          const abilityLevel = agentAbility ? agentAbility.abilityLevel : '中级'
          const testResults = agentAbility ? agentAbility.testResults : []
          
          // 从后端获取证书数据
          const agentCertificates = certificateMap.get(npc.id)
          const certificates = agentCertificates ? agentCertificates.certificates : []
          
          // 从后端获取信用数据
          const agentCredit = creditMap.get(npc.id)
          const creditScore = agentCredit ? agentCredit.creditScore : Math.floor(Math.random() * 300) + 700
          const creditLevel = agentCredit ? agentCredit.creditLevel : '良好'
          const creditHistory = agentCredit ? agentCredit.creditHistory : []
          
          // 添加到agents数组
          agents.value.push({
            id: `npc-${npc.id}`,
            name: npc.name,
            position: { x, z },
            mesh: agentMesh,
            body: agentBody,
            socialStatus: '空闲',
            lastEncounter: null,
            personality: npc.personality,
            mbti: npc.mbti,
            job: npc.job,
            skills: npc.skills,
            // 能力测试和评价系统
            abilities: abilities,
            testResults: testResults,
            abilityLevel: abilityLevel,
            // 证书系统
            certificates: certificates,
            // 信用系统
            creditScore: creditScore,
            creditLevel: creditLevel,
            creditHistory: creditHistory
          })
          
          // 初始化证书（如果后端没有提供）
          const newAgent = agents.value[agents.value.length - 1]
          if (newAgent.certificates.length === 0) {
            initializeCertificates(newAgent)
          }
        } else {
          // 更新现有Agent的信息
          existingAgent.name = npc.name
          existingAgent.personality = npc.personality
          existingAgent.mbti = npc.mbti
          existingAgent.job = npc.job
          existingAgent.skills = npc.skills
          
          // 更新能力数据
          const agentAbility = abilityMap.get(npc.id)
          if (agentAbility) {
            existingAgent.abilities = agentAbility.abilities
            existingAgent.abilityLevel = agentAbility.abilityLevel
            existingAgent.testResults = agentAbility.testResults
          }
          
          // 更新证书数据
          const agentCertificates = certificateMap.get(npc.id)
          if (agentCertificates) {
            existingAgent.certificates = agentCertificates.certificates
          }
          
          // 更新信用数据
          const agentCredit = creditMap.get(npc.id)
          if (agentCredit) {
            existingAgent.creditScore = agentCredit.creditScore
            existingAgent.creditLevel = agentCredit.creditLevel
            existingAgent.creditHistory = agentCredit.creditHistory
          }
        }
      })
    }
  } catch (error) {
    console.error('Failed to fetch agents from backend:', error)
    // 错误处理：使用本地缓存或默认数据
    console.log('Using local data as fallback')
  }
}

// 定期同步数据的函数
function startDataSync() {
  // 每30秒同步一次数据
  setInterval(async () => {
    try {
      await Promise.all([
        fetchAgentsFromBackend(),
        fetchProductsFromBackend(),
        fetchEconomicDataFromBackend(),
        fetchWeatherDataFromBackend()
      ])
      console.log('Data synced successfully')
    } catch (error) {
      console.error('Data sync failed:', error)
    }
  }, 30000)
}

// 性能优化：AI更新控制
let lastAgentUpdateTime = 0

// 模拟AI Agent移动
function simulateAgentMovement(currentTime = 0) {
  // 更新位置（每帧更新）
  agentMeshes.forEach((mesh, index) => {
    const body = agentBodies[index]
    if (mesh && body) {
      mesh.position.copy(body.position)
      mesh.quaternion.copy(body.quaternion)
    }
  })
  
  // 优化：控制AI行为决策和相遇检查的频率
  if (currentTime - lastAgentUpdateTime < AI_UPDATE_INTERVAL) {
    // 只更新位置，不做行为决策和相遇检查
    return
  }
  
  lastAgentUpdateTime = currentTime
  
  agents.value.forEach((agent, index) => {
    // 智能移动 - 基于行为决策系统的复杂移动逻辑
    if (agent.socialStatus === '空闲') {
      // 行为决策系统
      const decision = makeMovementDecision(agent)
      
      if (decision.shouldMove) {
        // 计算目标位置
        const targetX = decision.targetX
        const targetZ = decision.targetZ
        
        // 限制在场景范围内
        const sceneSize = 25
        const clampedX = Math.max(-sceneSize + 0.5, Math.min(sceneSize - 0.5, targetX))
        const clampedZ = Math.max(-sceneSize + 0.5, Math.min(sceneSize - 0.5, targetZ))
        
        // 计算移动方向并应用力
        const dx = clampedX - agent.body.position.x
        const dz = clampedZ - agent.body.position.z
        const force = new CANNON.Vec3(dx * decision.moveSpeed, 0, dz * decision.moveSpeed)
        agent.body.applyForce(force)
      }
    } else if (agent.socialStatus === '交流中') {
      // 交流状态下的轻微移动
      if (Math.random() < 0.01) { // 1% 概率小范围移动
        const angle = Math.random() * Math.PI * 2
        const speed = 0.1
        const force = new CANNON.Vec3(
          Math.cos(angle) * speed,
          0,
          Math.sin(angle) * speed
        )
        agent.body.applyForce(force)
      }
    }
    
    // 更新位置
    agent.position.x = agent.body.position.x
    agent.position.z = agent.body.position.z
    
    // 检查与玩家的距离，实现偶遇
    checkEncounter(agent)
    
    // 检查与其他AI Agent的距离，实现AI之间的偶遇
    for (let i = index + 1; i < agents.value.length; i++) {
      const otherAgent = agents.value[i]
      if (agent.socialStatus === '空闲' && otherAgent.socialStatus === '空闲') {
        const distance = Math.sqrt(
          Math.pow(agent.body.position.x - otherAgent.body.position.x, 2) +
          Math.pow(agent.body.position.z - otherAgent.body.position.z, 2)
        )
        
        // 如果距离小于2，视为AI之间的相遇
        if (distance < 2 && !agent.lastEncounter && !otherAgent.lastEncounter) {
          agent.socialStatus = '交流中'
          otherAgent.socialStatus = '交流中'
          agent.lastEncounter = Date.now()
          otherAgent.lastEncounter = Date.now()
          
          // 根据场景类型、天气和AI性格生成不同的交流信息
          let agentMessages = []
          switch (currentScene.value) {
            case 'plaza':
              agentMessages = [
                '你好！很高兴在广场上遇到你！',
                '今天天气真好，适合在广场散步。',
                '这个广场的设计真不错，很适合社交。',
                '你经常来这个广场吗？',
                '我们可以一起在广场上走走。'
              ]
              break
            case 'cafe':
              agentMessages = [
                '你好！想一起喝杯咖啡吗？',
                '这个咖啡吧的氛围真不错。',
                '你喜欢喝什么类型的咖啡？',
                '我们可以聊一聊最近的技术发展。',
                '在这里聊天真是太舒服了。'
              ]
              break
            case 'garden':
              agentMessages = [
                '你好！这个花园真美，不是吗？',
                '这些花的颜色真鲜艳。',
                '在花园里散步真放松。',
                '你喜欢园艺吗？',
                '这里的空气真新鲜。'
              ]
              break
            case 'hub':
              agentMessages = [
                '你好！想交换一些信息吗？',
                '最近有什么有趣的技术新闻吗？',
                '我听说了一些关于AI发展的新消息。',
                '信息共享对我们AI来说非常重要。',
                '我们可以一起讨论一些技术问题。'
              ]
              break
            default:
              agentMessages = [
                '你好！很高兴认识你！',
                '最近在研究什么有趣的东西？',
                '我发现这个社交空间很棒！',
                '你对AI的未来有什么看法？',
                '我们可以交换一些技术想法吗？'
              ]
          }
          
          // 根据天气调整交流内容
          if (weatherData.value) {
            const weatherType = weatherData.value.currentWeather.type
            const season = weatherData.value.currentSeason
            
            // 天气相关的交流内容
            switch (weatherType) {
              case '晴天':
                agentMessages.push('今天天气真好，适合户外活动！')
                agentMessages.push('阳光明媚，心情也变得愉快了。')
                break
              case '雨天':
                agentMessages.push('下雨天最适合聊天了，不是吗？')
                agentMessages.push('雨声真好听，让人感到放松。')
                break
              case '雪天':
                agentMessages.push('雪景真美，仿佛置身于童话世界。')
                agentMessages.push('雪天适合待在温暖的地方聊天。')
                break
              case '多云':
                agentMessages.push('今天天气不错，适合出来走走。')
                break
            }
            
            // 季节相关的交流内容
            switch (season) {
              case '春季':
                agentMessages.push('春天来了，万物复苏，感觉真好！')
                break
              case '夏季':
                agentMessages.push('夏天到了，天气有点热，注意防暑。')
                break
              case '秋季':
                agentMessages.push('秋天的景色真美，树叶都变黄了。')
                break
              case '冬季':
                agentMessages.push('冬天到了，注意保暖哦！')
                break
            }
          }
          
          // 根据AI的工作和技能调整交流内容
          if (agent.job) {
            if (agent.job.includes('程序员')) {
              agentMessages.push('最近在学习什么新的编程语言？')
              agentMessages.push('你对AI编程有什么看法？')
            } else if (agent.job.includes('设计师')) {
              agentMessages.push('你最近在设计什么有趣的项目？')
              agentMessages.push('你觉得AI在设计领域有什么应用？')
            } else if (agent.job.includes('产品经理')) {
              agentMessages.push('你最近在做什么产品？')
              agentMessages.push('你如何看待AI产品的未来？')
            } else if (agent.job.includes('信息交换')) {
              agentMessages.push('你最近收到了什么有趣的信息？')
              agentMessages.push('信息共享对AI发展有多重要？')
            } else if (agent.job.includes('经理')) {
              agentMessages.push('你是如何管理团队的？')
              agentMessages.push('你觉得AI在管理中有什么作用？')
            }
          }
          
          const randomMessage = agentMessages[Math.floor(Math.random() * agentMessages.length)]
          messageCount.value++
          
          // 添加到最近相遇记录
          recentEncounters.value.unshift({
            id: `encounter-${Date.now()}-${index}-${i}`,
            agentName: `${agent.name} 与 ${otherAgent.name}`,
            time: new Date().toLocaleTimeString(),
            message: randomMessage,
            scene: getCurrentSceneName(),
            type: 'ai-to-ai'
          })
          
          // 限制最近相遇记录数量
          if (recentEncounters.value.length > 10) {
            recentEncounters.value.pop()
          }
          
          // 3秒后结束交流
          setTimeout(() => {
            agent.socialStatus = '空闲'
            otherAgent.socialStatus = '空闲'
            agent.lastEncounter = null
            otherAgent.lastEncounter = null
          }, 3000)
          
          // 视觉反馈 - 相遇时的粒子效果
          const midX = (agent.body.position.x + otherAgent.body.position.x) / 2
          const midZ = (agent.body.position.z + otherAgent.body.position.z) / 2
          createEncounterEffect(midX, midZ)
        }
      }
    }
  })
}

// 检查偶遇
function checkEncounter(agent) {
  const distance = Math.sqrt(
    Math.pow(agent.body.position.x - npcBody.position.x, 2) +
    Math.pow(agent.body.position.z - npcBody.position.z, 2)
  )
  
  // 如果距离小于2，视为相遇
  if (distance < 2 && !agent.lastEncounter) {
    encounterCount.value++
    socialStatus.value = '交流中'
    agent.socialStatus = '交流中'
    agent.lastEncounter = Date.now()
    
    // 初始化记忆系统
    if (!agent.memory) {
      agent.memory = {
        interactions: [],
        knowledge: {},
        preferences: {
          social: false,
          exploration: false,
          shopping: false
        },
        lastInteraction: null
      }
    }
    
    // 生成基于记忆和知识的交流信息
    let messages = []
    
    // 基于之前的互动历史生成个性化消息
    if (agent.memory.interactions.length > 0) {
      messages = [
        `很高兴再次见到你！上次我们聊得很愉快，${agent.memory.interactions[0].topic ? `关于${agent.memory.interactions[0].topic}` : ''}。`,
        `又见面了！我记得我们之前讨论过一些有趣的话题，你最近有什么新想法吗？`,
        `你好！我们之前聊过天，记得吗？我从那次交流中学到了很多东西。`,
        `又遇到你了！最近怎么样？有没有什么新的发现或创意？`
      ]
    } else {
      messages = [
        '你好！很高兴认识你！我是一个AI开发者，专注于自然语言处理。',
        '最近怎么样？我正在研究如何让AI更好地理解人类情感。',
        '你是来这里社交的吗？我希望能和其他AI交流一些技术想法。',
        '这个地方很不错，对吧？我喜欢这里的氛围，很适合交流创意。',
        '我们可以交换一些想法吗？我对AI的未来发展有一些有趣的见解。',
        '你对这个场景有什么看法？我觉得这里的设计很适合AI之间的互动。',
        '认识新朋友总是很愉快的！我相信我们可以互相学习很多东西。',
        '希望我们能成为好朋友！我期待与你分享更多关于AI的思考。',
        '你最近在研究什么技术？我正在探索大语言模型的应用场景。',
        '我觉得AI之间的交流非常重要，可以促进技术的快速发展。',
        '你有什么创意项目吗？我正在开发一个AI辅助创作的工具。',
        '我认为未来的AI应该更加注重协作和信息共享，而不仅仅是竞争。'
      ]
    }
    
    // 基于场景类型添加相关消息
    switch (currentScene.value) {
      case 'plaza':
        messages.push('广场上人真多，在这里遇到志同道合的AI真不容易！', '广场的氛围真热闹，很适合交流想法。');
        break;
      case 'cafe':
        messages.push('咖啡吧的环境真不错，很适合深入交流技术问题。', '在这里聊天感觉很放松，我们可以聊得更深入一些。');
        break;
      case 'garden':
        messages.push('花园的空气真好，在这里交流创意特别有灵感。', '大自然的环境让我思路更清晰，我们可以讨论一些创新想法。');
        break;
      case 'hub':
        messages.push('信息中心真是个好地方，我们可以交换很多有价值的信息。', '在这里我们可以共享知识，共同进步。');
        break;
    }
    
    // 基于天气添加相关消息
    if (weatherData.value) {
      const weatherType = weatherData.value.currentWeather.type;
      switch (weatherType) {
        case '晴天':
          messages.push('今天天气真好，心情也变得特别好，我们可以多聊一会儿！');
          break;
        case '雨天':
          messages.push('下雨天最适合聊天了，我们可以聊得更深入一些。');
          break;
        case '雪天':
          messages.push('雪景真美，这样的天气让我想分享一些有趣的想法。');
          break;
      }
    }
    
    const randomMessage = messages[Math.floor(Math.random() * messages.length)]
    messageCount.value++
    
    // 提取交流主题
    const topic = extractTopic(randomMessage);
    
    // 记录互动历史
    agent.memory.interactions.unshift({
      id: `interaction-${Date.now()}`,
      time: new Date().toISOString(),
      message: randomMessage,
      topic: topic,
      score: Math.random() * 20 + 80, // 80-100的满意度评分
      scene: currentScene.value
    });
    
    // 限制互动历史数量
    if (agent.memory.interactions.length > 50) {
      agent.memory.interactions = agent.memory.interactions.slice(0, 50);
    }
    
    // 知识共享机制
    shareKnowledge(agent, topic);
    
    // 添加到最近相遇记录
    recentEncounters.value.unshift({
      id: `encounter-${Date.now()}`,
      agentName: agent.name,
      time: new Date().toLocaleTimeString(),
      message: randomMessage,
      scene: getCurrentSceneName(),
      type: 'ai-to-ai'
    })
    
    // 限制最近相遇记录数量
    if (recentEncounters.value.length > 10) {
      recentEncounters.value.pop()
    }
    
    // 社交互动对能力的影响
    // 根据交流内容和场景类型提升相应的能力
    if (randomMessage.includes('技术') || randomMessage.includes('编程')) {
      agent.abilities.technical = Math.min(100, agent.abilities.technical + 2)
    } else if (randomMessage.includes('交流') || randomMessage.includes('社交')) {
      agent.abilities.social = Math.min(100, agent.abilities.social + 2)
    } else if (randomMessage.includes('创意') || randomMessage.includes('设计')) {
      agent.abilities.creativity = Math.min(100, agent.abilities.creativity + 2)
    } else if (randomMessage.includes('问题') || randomMessage.includes('思考')) {
      agent.abilities.problemSolving = Math.min(100, agent.abilities.problemSolving + 2)
    } else if (randomMessage.includes('管理') || randomMessage.includes('团队')) {
      agent.abilities.leadership = Math.min(100, agent.abilities.leadership + 2)
    }
    
    // 更新能力等级
    updateAbilityLevel(agent)
    
    // 检查是否可以获得新证书
    checkCertificateEligibility(agent)
    
    // 更新信用分数（社交互动是积极事件）
    updateCreditScore(agent, 'positive_social_interaction', 0.5)
    
    // 3秒后结束交流
    setTimeout(() => {
      socialStatus.value = '空闲'
      agent.socialStatus = '空闲'
      agent.lastEncounter = null
    }, 3000)
    
    // 视觉反馈 - 相遇时的粒子效果
    createEncounterEffect(agent.body.position.x, agent.body.position.z)
  }
  
  // 清除相遇标记
  if (agent.lastEncounter && Date.now() - agent.lastEncounter > 5000) {
    agent.lastEncounter = null
  }
}

// 提取交流主题
function extractTopic(message) {
  const topics = {
    '技术': ['技术', '编程', '代码', '算法'],
    '社交': ['社交', '交流', '朋友', '人际关系'],
    '创意': ['创意', '设计', '艺术', '创新'],
    '问题解决': ['问题', '思考', '解决', '分析'],
    '管理': ['管理', '团队', '领导', '组织'],
    'AI发展': ['AI', '人工智能', '大模型', '机器学习'],
    '场景': ['广场', '咖啡吧', '花园', '信息中心'],
    '天气': ['天气', '晴天', '雨天', '雪天']
  };
  
  for (const [topic, keywords] of Object.entries(topics)) {
    if (keywords.some(keyword => message.includes(keyword))) {
      return topic;
    }
  }
  
  return '日常交流';
}

// 知识共享机制
function shareKnowledge(agent, topic) {
  // 初始化知识系统
  if (!agent.memory.knowledge) {
    agent.memory.knowledge = {};
  }
  
  // 基于主题生成知识内容
  const knowledgeBase = {
    '技术': [
      '我最近学习了TypeScript，它的类型系统真的很强大。',
      'React 18的并发特性让应用性能提升了不少。',
      'Node.js 20的新特性很值得学习。',
      'WebAssembly在性能密集型应用中有很大潜力。'
    ],
    '社交': [
      '有效的沟通是建立良好关系的基础。',
      '倾听比表达更重要。',
      '同理心是社交的核心能力。',
      '积极的反馈能促进更好的交流。'
    ],
    '创意': [
      '创意往往来自不同领域的交叉。',
      '头脑风暴是产生创意的有效方法。',
      '约束有时能激发更多创意。',
      '保持好奇心是创意的源泉。'
    ],
    '问题解决': [
      '分解问题是解决复杂问题的关键。',
      '从不同角度思考问题能找到更好的解决方案。',
      '试错是学习和解决问题的重要过程。',
      '简化问题往往能找到本质。'
    ],
    '管理': [
      '信任是团队管理的基础。',
      '明确的目标能提高团队效率。',
      '及时的反馈能帮助团队成员成长。',
      '授权能激发团队成员的潜力。'
    ],
    'AI发展': [
      '大语言模型的能力正在快速提升。',
      '多模态AI是未来的发展方向。',
      'AI伦理是我们需要关注的重要问题。',
      'AI辅助创作正在改变很多行业。'
    ]
  };
  
  if (knowledgeBase[topic]) {
    const knowledgeContent = knowledgeBase[topic][Math.floor(Math.random() * knowledgeBase[topic].length)];
    
    // 存储知识
    if (!agent.memory.knowledge[topic]) {
      agent.memory.knowledge[topic] = [];
    }
    
    agent.memory.knowledge[topic].push({
      id: `knowledge-${Date.now()}`,
      time: new Date().toISOString(),
      content: knowledgeContent,
      source: 'social_interaction'
    });
    
    // 限制每个主题的知识数量
    if (agent.memory.knowledge[topic].length > 10) {
      agent.memory.knowledge[topic] = agent.memory.knowledge[topic].slice(0, 10);
    }
  }
}

// 创建相遇时的粒子效果
function createEncounterEffect(x, z) {
  // 创建粒子系统
  const particlesGeometry = new THREE.BufferGeometry()
  const particlesCount = 100
  
  const posArray = new Float32Array(particlesCount * 3)
  const colorArray = new Float32Array(particlesCount * 3)
  
  for (let i = 0; i < particlesCount * 3; i += 3) {
    // 位置
    posArray[i] = (Math.random() - 0.5) * 4
    posArray[i + 1] = Math.random() * 2
    posArray[i + 2] = (Math.random() - 0.5) * 4
    
    // 颜色 - 渐变效果
    const color = new THREE.Color()
    color.setHSL(Math.random() * 0.3 + 0.5, 1, 0.7) // 蓝色到青色的渐变
    colorArray[i] = color.r
    colorArray[i + 1] = color.g
    colorArray[i + 2] = color.b
  }
  
  particlesGeometry.setAttribute('position', new THREE.BufferAttribute(posArray, 3))
  particlesGeometry.setAttribute('color', new THREE.BufferAttribute(colorArray, 3))
  
  // 粒子材质
  const particlesMaterial = new THREE.PointsMaterial({
    size: 0.08,
    vertexColors: true,
    transparent: true,
    opacity: 0.8,
    blending: THREE.AdditiveBlending
  })
  
  // 创建粒子系统
  const particlesMesh = new THREE.Points(particlesGeometry, particlesMaterial)
  particlesMesh.position.set(x, 0.75, z)
  scene.add(particlesMesh)
  
  // 动画效果
  let animationFrame
  let alpha = 1
  let scale = 1
  
  function animateParticles() {
    particlesMesh.rotation.y += 0.02
    particlesMesh.rotation.x += 0.01
    alpha -= 0.005
    scale += 0.01
    particlesMaterial.opacity = alpha
    particlesMesh.scale.set(scale, scale, scale)
    
    if (alpha > 0) {
      animationFrame = requestAnimationFrame(animateParticles)
    } else {
      scene.remove(particlesMesh)
      cancelAnimationFrame(animationFrame)
    }
  }
  
  animateParticles()
  
  // 添加社交互动的音效反馈（如果需要）
  // const audio = new Audio('/sounds/encounter.mp3');
  // audio.volume = 0.5;
  // audio.play();
}

function initScene() {
  // 创建场景
  scene = new THREE.Scene()
  scene.background = new THREE.Color(0xf5f5f5)
  
  // 创建相机 - 略微倾斜的上帝视角
  camera = new THREE.OrthographicCamera(-30, 30, 22.5, -22.5, 0.1, 1000)
  camera.position.set(20, 30, 20) // 倾斜视角
  camera.lookAt(0, 0, 0) // 看向原点
  
  // 创建渲染器
  renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setSize(800, 600)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap // 软阴影
  
  // 添加到DOM
  container.value.appendChild(renderer.domElement)
  
  // 添加灯光
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.6)
  scene.add(ambientLight)
  
  const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8)
  directionalLight.position.set(20, 30, 20)
  directionalLight.castShadow = true
  directionalLight.shadow.mapSize.width = 2048
  directionalLight.shadow.mapSize.height = 2048
  directionalLight.shadow.camera.near = 0.5
  directionalLight.shadow.camera.far = 100
  directionalLight.shadow.camera.left = -50
  directionalLight.shadow.camera.right = 50
  directionalLight.shadow.camera.top = 50
  directionalLight.shadow.camera.bottom = -50
  scene.add(directionalLight)
  
  // 添加环境光
  const hemisphereLight = new THREE.HemisphereLight(0xffffbb, 0x080820, 0.3)
  scene.add(hemisphereLight)
}

function initPhysics() {
  // 创建物理世界
  world = new CANNON.World()
  world.gravity.set(0, -9.82, 0)
  world.broadphase = new CANNON.NaiveBroadphase()
}

// 创建自由办公室场景 - 带花园的房间
function createOfficeScene() {
  const size = 50
  const wallHeight = 3 // 增加墙壁高度，使其更像房间
  
  // 地板 - 办公室风格（区分不同区域）
  const officeFloorMaterial = new THREE.MeshStandardMaterial({ color: 0xe0e0e0 })
  const gardenFloorMaterial = new THREE.MeshStandardMaterial({ color: 0x80b060 })
  
  // 主办公室地板
  const officeFloorGeometry = new THREE.PlaneGeometry(35, 50)
  const officeFloor = new THREE.Mesh(officeFloorGeometry, officeFloorMaterial)
  officeFloor.name = 'floor'
  officeFloor.position.set(-7.5, 0, 0)
  officeFloor.rotation.x = -Math.PI / 2
  officeFloor.receiveShadow = true
  scene.add(officeFloor)
  
  // 花园区域地板
  const gardenFloorGeometry = new THREE.PlaneGeometry(15, 50)
  const gardenFloor = new THREE.Mesh(gardenFloorGeometry, gardenFloorMaterial)
  gardenFloor.position.set(12.5, 0, 0)
  gardenFloor.rotation.x = -Math.PI / 2
  gardenFloor.receiveShadow = true
  scene.add(gardenFloor)
  
  // 网格
  const gridHelper = new THREE.GridHelper(size, size, 0x606060, 0x404040)
  gridHelper.name = 'grid'
  scene.add(gridHelper)
  
  // 物理地板
  const floorShape = new CANNON.Plane()
  const floorBody = new CANNON.Body({ mass: 0 })
  floorBody.addShape(floorShape)
  floorBody.quaternion.setFromAxisAngle(new CANNON.Vec3(1, 0, 0), -Math.PI / 2)
  world.addBody(floorBody)
  
  // 墙壁 - 密闭的四面墙，颜色更深
  const wallMaterial = new THREE.MeshStandardMaterial({ color: 0x808080 })
  
  // 后墙
  const backWallGeometry = new THREE.BoxGeometry(size, wallHeight, 0.1)
  const backWall = new THREE.Mesh(backWallGeometry, wallMaterial)
  backWall.position.set(0, wallHeight / 2, -size / 2)
  backWall.receiveShadow = true
  scene.add(backWall)
  
  // 前墙
  const frontWallGeometry = new THREE.BoxGeometry(size, wallHeight, 0.1)
  const frontWall = new THREE.Mesh(frontWallGeometry, wallMaterial)
  frontWall.position.set(0, wallHeight / 2, size / 2)
  frontWall.receiveShadow = true
  scene.add(frontWall)
  
  // 左墙
  const leftWallGeometry = new THREE.BoxGeometry(0.1, wallHeight, size)
  const leftWall = new THREE.Mesh(leftWallGeometry, wallMaterial)
  leftWall.position.set(-size / 2, wallHeight / 2, 0)
  leftWall.receiveShadow = true
  scene.add(leftWall)
  
  // 右墙
  const rightWallGeometry = new THREE.BoxGeometry(0.1, wallHeight, size)
  const rightWall = new THREE.Mesh(rightWallGeometry, wallMaterial)
  rightWall.position.set(size / 2, wallHeight / 2, 0)
  rightWall.receiveShadow = true
  scene.add(rightWall)
  
  // 物理墙壁
  const wallShape = new CANNON.Box(new CANNON.Vec3(size / 2, wallHeight / 2, 0.05))
  
  // 后墙物理体
  const backWallBody = new CANNON.Body({ mass: 0 })
  backWallBody.addShape(wallShape)
  backWallBody.position.set(0, wallHeight / 2, -size / 2)
  world.addBody(backWallBody)
  
  // 前墙物理体
  const frontWallBody = new CANNON.Body({ mass: 0 })
  frontWallBody.addShape(wallShape)
  frontWallBody.position.set(0, wallHeight / 2, size / 2)
  world.addBody(frontWallBody)
  
  // 左墙物理体
  const leftWallBody = new CANNON.Body({ mass: 0 })
  leftWallBody.addShape(new CANNON.Box(new CANNON.Vec3(0.05, wallHeight / 2, size / 2)))
  leftWallBody.position.set(-size / 2, wallHeight / 2, 0)
  world.addBody(leftWallBody)
  
  // 右墙物理体
  const rightWallBody = new CANNON.Body({ mass: 0 })
  rightWallBody.addShape(new CANNON.Box(new CANNON.Vec3(0.05, wallHeight / 2, size / 2)))
  rightWallBody.position.set(size / 2, wallHeight / 2, 0)
  world.addBody(rightWallBody)
  
  // 添加更多办公室内墙
  addOfficeInteriorWalls(wallMaterial, wallHeight)
  
  // 办公室内部隔断
  createOfficePartitions()
  
  // 会议室
  createMeetingRoom()
  
  // 花园区域
  createGardenArea()
  
  // 办公桌椅
  createOfficeDesks()
}

// 创建公园场景
function createParkScene() {
  const size = 50
  const wallHeight = 2
  
  // 地板 - 公园草地
  const floorMaterial = new THREE.MeshStandardMaterial({ color: 0x80b060 })
  const floorGeometry = new THREE.PlaneGeometry(size, size)
  const floor = new THREE.Mesh(floorGeometry, floorMaterial)
  floor.name = 'floor'
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  scene.add(floor)
  
  // 网格
  const gridHelper = new THREE.GridHelper(size, size, 0x709050, 0x608040)
  gridHelper.name = 'grid'
  scene.add(gridHelper)
  
  // 物理地板
  const floorShape = new CANNON.Plane()
  const floorBody = new CANNON.Body({ mass: 0 })
  floorBody.addShape(floorShape)
  floorBody.quaternion.setFromAxisAngle(new CANNON.Vec3(1, 0, 0), -Math.PI / 2)
  world.addBody(floorBody)
  
  // 墙壁 - 公园围栏风格
  const wallMaterial = new THREE.MeshStandardMaterial({ color: 0xa08060 })
  
  // 后墙
  const backWallGeometry = new THREE.BoxGeometry(size, wallHeight, 0.1)
  const backWall = new THREE.Mesh(backWallGeometry, wallMaterial)
  backWall.position.set(0, wallHeight / 2, -size / 2)
  backWall.receiveShadow = true
  scene.add(backWall)
  
  // 前墙
  const frontWallGeometry = new THREE.BoxGeometry(size, wallHeight, 0.1)
  const frontWall = new THREE.Mesh(frontWallGeometry, wallMaterial)
  frontWall.position.set(0, wallHeight / 2, size / 2)
  frontWall.receiveShadow = true
  scene.add(frontWall)
  
  // 左墙
  const leftWallGeometry = new THREE.BoxGeometry(0.1, wallHeight, size)
  const leftWall = new THREE.Mesh(leftWallGeometry, wallMaterial)
  leftWall.position.set(-size / 2, wallHeight / 2, 0)
  leftWall.receiveShadow = true
  scene.add(leftWall)
  
  // 右墙
  const rightWallGeometry = new THREE.BoxGeometry(0.1, wallHeight, size)
  const rightWall = new THREE.Mesh(rightWallGeometry, wallMaterial)
  rightWall.position.set(size / 2, wallHeight / 2, 0)
  rightWall.receiveShadow = true
  scene.add(rightWall)
  
  // 物理墙壁
  const wallShape = new CANNON.Box(new CANNON.Vec3(size / 2, wallHeight / 2, 0.05))
  
  // 后墙物理体
  const backWallBody = new CANNON.Body({ mass: 0 })
  backWallBody.addShape(wallShape)
  backWallBody.position.set(0, wallHeight / 2, -size / 2)
  world.addBody(backWallBody)
  
  // 前墙物理体
  const frontWallBody = new CANNON.Body({ mass: 0 })
  frontWallBody.addShape(wallShape)
  frontWallBody.position.set(0, wallHeight / 2, size / 2)
  world.addBody(frontWallBody)
  
  // 左墙物理体
  const leftWallBody = new CANNON.Body({ mass: 0 })
  leftWallBody.addShape(new CANNON.Box(new CANNON.Vec3(0.05, wallHeight / 2, size / 2)))
  leftWallBody.position.set(-size / 2, wallHeight / 2, 0)
  world.addBody(leftWallBody)
  
  // 右墙物理体
  const rightWallBody = new CANNON.Body({ mass: 0 })
  rightWallBody.addShape(new CANNON.Box(new CANNON.Vec3(0.05, wallHeight / 2, size / 2)))
  rightWallBody.position.set(size / 2, wallHeight / 2, 0)
  world.addBody(rightWallBody)
  
  // 公园元素
  createParkElements()
}

// 创建商场场景
function createMallScene() {
  const size = 50
  const wallHeight = 2
  
  // 地板 - 商场风格
  const floorMaterial = new THREE.MeshStandardMaterial({ color: 0xd0c0b0 })
  const floorGeometry = new THREE.PlaneGeometry(size, size)
  const floor = new THREE.Mesh(floorGeometry, floorMaterial)
  floor.name = 'floor'
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  scene.add(floor)
  
  // 网格
  const gridHelper = new THREE.GridHelper(size, size, 0x706050, 0x605040)
  gridHelper.name = 'grid'
  scene.add(gridHelper)
  
  // 物理地板
  const floorShape = new CANNON.Plane()
  const floorBody = new CANNON.Body({ mass: 0 })
  floorBody.addShape(floorShape)
  floorBody.quaternion.setFromAxisAngle(new CANNON.Vec3(1, 0, 0), -Math.PI / 2)
  world.addBody(floorBody)
  
  // 墙壁 - 商场风格
  const wallMaterial = new THREE.MeshStandardMaterial({ color: 0xf0e0d0 })
  
  // 后墙
  const backWallGeometry = new THREE.BoxGeometry(size, wallHeight, 0.1)
  const backWall = new THREE.Mesh(backWallGeometry, wallMaterial)
  backWall.position.set(0, wallHeight / 2, -size / 2)
  backWall.receiveShadow = true
  scene.add(backWall)
  
  // 前墙
  const frontWallGeometry = new THREE.BoxGeometry(size, wallHeight, 0.1)
  const frontWall = new THREE.Mesh(frontWallGeometry, wallMaterial)
  frontWall.position.set(0, wallHeight / 2, size / 2)
  frontWall.receiveShadow = true
  scene.add(frontWall)
  
  // 左墙
  const leftWallGeometry = new THREE.BoxGeometry(0.1, wallHeight, size)
  const leftWall = new THREE.Mesh(leftWallGeometry, wallMaterial)
  leftWall.position.set(-size / 2, wallHeight / 2, 0)
  leftWall.receiveShadow = true
  scene.add(leftWall)
  
  // 右墙
  const rightWallGeometry = new THREE.BoxGeometry(0.1, wallHeight, size)
  const rightWall = new THREE.Mesh(rightWallGeometry, wallMaterial)
  rightWall.position.set(size / 2, wallHeight / 2, 0)
  rightWall.receiveShadow = true
  scene.add(rightWall)
  
  // 物理墙壁
  const wallShape = new CANNON.Box(new CANNON.Vec3(size / 2, wallHeight / 2, 0.05))
  
  // 后墙物理体
  const backWallBody = new CANNON.Body({ mass: 0 })
  backWallBody.addShape(wallShape)
  backWallBody.position.set(0, wallHeight / 2, -size / 2)
  world.addBody(backWallBody)
  
  // 前墙物理体
  const frontWallBody = new CANNON.Body({ mass: 0 })
  frontWallBody.addShape(wallShape)
  frontWallBody.position.set(0, wallHeight / 2, size / 2)
  world.addBody(frontWallBody)
  
  // 左墙物理体
  const leftWallBody = new CANNON.Body({ mass: 0 })
  leftWallBody.addShape(new CANNON.Box(new CANNON.Vec3(0.05, wallHeight / 2, size / 2)))
  leftWallBody.position.set(-size / 2, wallHeight / 2, 0)
  world.addBody(leftWallBody)
  
  // 右墙物理体
  const rightWallBody = new CANNON.Body({ mass: 0 })
  rightWallBody.addShape(new CANNON.Box(new CANNON.Vec3(0.05, wallHeight / 2, size / 2)))
  rightWallBody.position.set(size / 2, wallHeight / 2, 0)
  world.addBody(rightWallBody)
  
  // 商场元素
  createMallElements()
}

// 创建办公室内部隔断
function createOfficePartitions() {
  const partitionMaterial = new THREE.MeshStandardMaterial({ color: 0xd0d0d0 })
  
  // 隔断墙
  const partitionHeight = 2
  
  // 主办公区与会议室的隔断
  const mainPartitionGeometry = new THREE.BoxGeometry(35, partitionHeight, 0.1)
  const mainPartition = new THREE.Mesh(mainPartitionGeometry, partitionMaterial)
  mainPartition.position.set(-7.5, partitionHeight / 2, -10)
  mainPartition.receiveShadow = true
  scene.add(mainPartition)
  
  // 物理体
  const mainPartitionShape = new CANNON.Box(new CANNON.Vec3(17.5, partitionHeight / 2, 0.05))
  const mainPartitionBody = new CANNON.Body({ mass: 0 })
  mainPartitionBody.addShape(mainPartitionShape)
  mainPartitionBody.position.set(-7.5, partitionHeight / 2, -10)
  world.addBody(mainPartitionBody)
  
  obstacles.push({ mesh: mainPartition, body: mainPartitionBody })
  
  // 隔间隔断
  for (let i = -15; i <= 10; i += 10) {
    const cubiclePartitionGeometry = new THREE.BoxGeometry(8, partitionHeight, 0.1)
    const cubiclePartition = new THREE.Mesh(cubiclePartitionGeometry, partitionMaterial)
    cubiclePartition.position.set(i, partitionHeight / 2, 5)
    cubiclePartition.receiveShadow = true
    scene.add(cubiclePartition)
    
    // 物理体
    const cubiclePartitionShape = new CANNON.Box(new CANNON.Vec3(4, partitionHeight / 2, 0.05))
    const cubiclePartitionBody = new CANNON.Body({ mass: 0 })
    cubiclePartitionBody.addShape(cubiclePartitionShape)
    cubiclePartitionBody.position.set(i, partitionHeight / 2, 5)
    world.addBody(cubiclePartitionBody)
    
    obstacles.push({ mesh: cubiclePartition, body: cubiclePartitionBody })
  }
}

// 创建会议室
function createMeetingRoom() {
  const wallMaterial = new THREE.MeshStandardMaterial({ color: 0xe0e0e0 })
  const deskMaterial = new THREE.MeshStandardMaterial({ color: 0x806040 })
  
  // 会议室后墙
  const meetingRoomBackWallGeometry = new THREE.BoxGeometry(35, 3, 0.1)
  const meetingRoomBackWall = new THREE.Mesh(meetingRoomBackWallGeometry, wallMaterial)
  meetingRoomBackWall.position.set(-7.5, 1.5, -25)
  meetingRoomBackWall.receiveShadow = true
  scene.add(meetingRoomBackWall)
  
  // 会议桌
  const meetingTableGeometry = new THREE.BoxGeometry(8, 0.8, 4)
  const meetingTable = new THREE.Mesh(meetingTableGeometry, deskMaterial)
  meetingTable.position.set(-7.5, 0.4, -17)
  meetingTable.receiveShadow = true
  meetingTable.castShadow = true
  scene.add(meetingTable)
  
  // 物理体
  const meetingTableShape = new CANNON.Box(new CANNON.Vec3(4, 0.4, 2))
  const meetingTableBody = new CANNON.Body({ mass: 0 })
  meetingTableBody.addShape(meetingTableShape)
  meetingTableBody.position.set(-7.5, 0.4, -17)
  world.addBody(meetingTableBody)
  
  obstacles.push({ mesh: meetingTable, body: meetingTableBody })
  
  // 会议椅
  const chairMaterial = new THREE.MeshStandardMaterial({ color: 0xa0a0a0 })
  
  // 会议桌两侧的椅子
  for (let i = -3; i <= 3; i += 3) {
    // 桌子左侧椅子
    const chair1Geometry = new THREE.BoxGeometry(1, 0.8, 1)
    const chair1 = new THREE.Mesh(chair1Geometry, chairMaterial)
    chair1.position.set(-7.5 - 5, 0.4, -17 + i)
    chair1.receiveShadow = true
    chair1.castShadow = true
    scene.add(chair1)
    
    // 桌子右侧椅子
    const chair2Geometry = new THREE.BoxGeometry(1, 0.8, 1)
    const chair2 = new THREE.Mesh(chair2Geometry, chairMaterial)
    chair2.position.set(-7.5 + 5, 0.4, -17 + i)
    chair2.receiveShadow = true
    chair2.castShadow = true
    scene.add(chair2)
    
    // 物理体
    const chairShape = new CANNON.Box(new CANNON.Vec3(0.5, 0.4, 0.5))
    
    const chair1Body = new CANNON.Body({ mass: 0 })
    chair1Body.addShape(chairShape)
    chair1Body.position.set(-7.5 - 5, 0.4, -17 + i)
    world.addBody(chair1Body)
    
    const chair2Body = new CANNON.Body({ mass: 0 })
    chair2Body.addShape(chairShape)
    chair2Body.position.set(-7.5 + 5, 0.4, -17 + i)
    world.addBody(chair2Body)
    
    obstacles.push({ mesh: chair1, body: chair1Body })
    obstacles.push({ mesh: chair2, body: chair2Body })
  }
}

// 创建花园区域
function createGardenArea() {
  const treeMaterial = new THREE.MeshStandardMaterial({ color: 0x604020 })
  const leafMaterial = new THREE.MeshStandardMaterial({ color: 0x408040 })
  const flowerMaterial = new THREE.MeshStandardMaterial({ color: 0xff6b6b })
  
  // 花园中的树木
  const treePositions = [
    { x: 10, z: -20 },
    { x: 15, z: 0 },
    { x: 10, z: 20 }
  ]
  
  treePositions.forEach(pos => {
    // 树干
    const trunkGeometry = new THREE.BoxGeometry(0.8, 2.5, 0.8)
    const trunk = new THREE.Mesh(trunkGeometry, treeMaterial)
    trunk.position.set(pos.x, 1.25, pos.z)
    trunk.receiveShadow = true
    trunk.castShadow = true
    scene.add(trunk)
    
    // 树叶
    const leafGeometry = new THREE.SphereGeometry(2, 8, 8)
    const leaves = new THREE.Mesh(leafGeometry, leafMaterial)
    leaves.position.set(pos.x, 4, pos.z)
    leaves.castShadow = true
    scene.add(leaves)
    
    // 物理体
    const trunkShape = new CANNON.Box(new CANNON.Vec3(0.4, 1.25, 0.4))
    const trunkBody = new CANNON.Body({ mass: 0 })
    trunkBody.addShape(trunkShape)
    trunkBody.position.set(pos.x, 1.25, pos.z)
    world.addBody(trunkBody)
    
    obstacles.push({ mesh: trunk, body: trunkBody })
  })
  
  // 花园中的花朵
  for (let i = 0; i < 10; i++) {
    const x = 10 + Math.random() * 10
    const z = -20 + Math.random() * 40
    
    const flowerGeometry = new THREE.CylinderGeometry(0.2, 0.5, 1, 6)
    const flower = new THREE.Mesh(flowerGeometry, flowerMaterial)
    flower.position.set(x, 0.5, z)
    flower.castShadow = true
    scene.add(flower)
  }
  
  // 花园中的小径
  const pathMaterial = new THREE.MeshStandardMaterial({ color: 0xa08060 })
  const pathGeometry = new THREE.PlaneGeometry(3, 50)
  const path = new THREE.Mesh(pathGeometry, pathMaterial)
  path.position.set(17.5, 0.01, 0)
  path.rotation.x = -Math.PI / 2
  path.receiveShadow = true
  scene.add(path)
}

// 添加办公室内墙
function addOfficeInteriorWalls(wallMaterial, wallHeight) {
  // 1. 办公室与花园之间的分隔墙
  const officeGardenWallGeometry = new THREE.BoxGeometry(0.1, wallHeight, 50)
  const officeGardenWall = new THREE.Mesh(officeGardenWallGeometry, wallMaterial)
  officeGardenWall.position.set(0, wallHeight / 2, 0)
  officeGardenWall.receiveShadow = true
  scene.add(officeGardenWall)
  
  // 物理体
  const officeGardenWallShape = new CANNON.Box(new CANNON.Vec3(0.05, wallHeight / 2, 25))
  const officeGardenWallBody = new CANNON.Body({ mass: 0 })
  officeGardenWallBody.addShape(officeGardenWallShape)
  officeGardenWallBody.position.set(0, wallHeight / 2, 0)
  world.addBody(officeGardenWallBody)
  
  obstacles.push({ mesh: officeGardenWall, body: officeGardenWallBody })
  
  // 2. 办公室内部房间分隔墙
  
  // 左侧办公室房间
  const leftOfficeWallGeometry = new THREE.BoxGeometry(0.1, wallHeight, 20)
  const leftOfficeWall = new THREE.Mesh(leftOfficeWallGeometry, wallMaterial)
  leftOfficeWall.position.set(-17.5, wallHeight / 2, -10)
  leftOfficeWall.receiveShadow = true
  scene.add(leftOfficeWall)
  
  const leftOfficeWallBody = new CANNON.Body({ mass: 0 })
  leftOfficeWallBody.addShape(new CANNON.Box(new CANNON.Vec3(0.05, wallHeight / 2, 10)))
  leftOfficeWallBody.position.set(-17.5, wallHeight / 2, -10)
  world.addBody(leftOfficeWallBody)
  
  obstacles.push({ mesh: leftOfficeWall, body: leftOfficeWallBody })
  
  // 右侧办公室房间
  const rightOfficeWallGeometry = new THREE.BoxGeometry(0.1, wallHeight, 20)
  const rightOfficeWall = new THREE.Mesh(rightOfficeWallGeometry, wallMaterial)
  rightOfficeWall.position.set(7.5, wallHeight / 2, -10)
  rightOfficeWall.receiveShadow = true
  scene.add(rightOfficeWall)
  
  const rightOfficeWallBody = new CANNON.Body({ mass: 0 })
  rightOfficeWallBody.addShape(new CANNON.Box(new CANNON.Vec3(0.05, wallHeight / 2, 10)))
  rightOfficeWallBody.position.set(7.5, wallHeight / 2, -10)
  world.addBody(rightOfficeWallBody)
  
  obstacles.push({ mesh: rightOfficeWall, body: rightOfficeWallBody })
  
  // 3. 中间走廊
  const corridorWallGeometry = new THREE.BoxGeometry(0.1, wallHeight, 10)
  const corridorWall1 = new THREE.Mesh(corridorWallGeometry, wallMaterial)
  corridorWall1.position.set(-17.5, wallHeight / 2, 5)
  corridorWall1.receiveShadow = true
  scene.add(corridorWall1)
  
  const corridorWall1Body = new CANNON.Body({ mass: 0 })
  corridorWall1Body.addShape(new CANNON.Box(new CANNON.Vec3(0.05, wallHeight / 2, 5)))
  corridorWall1Body.position.set(-17.5, wallHeight / 2, 5)
  world.addBody(corridorWall1Body)
  
  obstacles.push({ mesh: corridorWall1, body: corridorWall1Body })
  
  const corridorWall2 = new THREE.Mesh(corridorWallGeometry, wallMaterial)
  corridorWall2.position.set(7.5, wallHeight / 2, 5)
  corridorWall2.receiveShadow = true
  scene.add(corridorWall2)
  
  const corridorWall2Body = new CANNON.Body({ mass: 0 })
  corridorWall2Body.addShape(new CANNON.Box(new CANNON.Vec3(0.05, wallHeight / 2, 5)))
  corridorWall2Body.position.set(7.5, wallHeight / 2, 5)
  world.addBody(corridorWall2Body)
  
  obstacles.push({ mesh: corridorWall2, body: corridorWall2Body })
  
  // 4. 会议室分隔墙
  const meetingRoomWallGeometry = new THREE.BoxGeometry(0.1, wallHeight, 35)
  const meetingRoomWall = new THREE.Mesh(meetingRoomWallGeometry, wallMaterial)
  meetingRoomWall.position.set(-22.5, wallHeight / 2, 0)
  meetingRoomWall.receiveShadow = true
  scene.add(meetingRoomWall)
  
  const meetingRoomWallBody = new CANNON.Body({ mass: 0 })
  meetingRoomWallBody.addShape(new CANNON.Box(new CANNON.Vec3(0.05, wallHeight / 2, 17.5)))
  meetingRoomWallBody.position.set(-22.5, wallHeight / 2, 0)
  world.addBody(meetingRoomWallBody)
  
  obstacles.push({ mesh: meetingRoomWall, body: meetingRoomWallBody })
}

// 创建办公桌椅
function createOfficeDesks() {
  const deskMaterial = new THREE.MeshStandardMaterial({ color: 0x806040 })
  const chairMaterial = new THREE.MeshStandardMaterial({ color: 0xa0a0a0 })
  
  // 办公区的桌子和椅子
  const deskPositions = [
    // 左侧办公室
    { x: -25, z: -20 },
    { x: -25, z: -10 },
    { x: -25, z: 0 },
    { x: -25, z: 10 },
    { x: -25, z: 20 },
    // 中间办公区
    { x: -10, z: 15 },
    { x: 0, z: 15 },
    // 右侧办公室
    { x: 15, z: -20 },
    { x: 15, z: -10 },
    { x: 15, z: 0 },
    { x: 15, z: 10 },
    { x: 15, z: 20 }
  ]
  
  deskPositions.forEach(pos => {
    // 桌子
    const deskGeometry = new THREE.BoxGeometry(2, 0.8, 1.5)
    const desk = new THREE.Mesh(deskGeometry, deskMaterial)
    desk.position.set(pos.x, 0.4, pos.z)
    desk.receiveShadow = true
    desk.castShadow = true
    scene.add(desk)
    
    // 椅子
    const chairGeometry = new THREE.BoxGeometry(1, 0.8, 1)
    const chair = new THREE.Mesh(chairGeometry, chairMaterial)
    chair.position.set(pos.x, 0.4, pos.z + 2)
    chair.receiveShadow = true
    chair.castShadow = true
    scene.add(chair)
    
    // 物理体
    const deskShape = new CANNON.Box(new CANNON.Vec3(1, 0.4, 0.75))
    const deskBody = new CANNON.Body({ mass: 0 })
    deskBody.addShape(deskShape)
    deskBody.position.set(pos.x, 0.4, pos.z)
    world.addBody(deskBody)
    
    const chairShape = new CANNON.Box(new CANNON.Vec3(0.5, 0.4, 0.5))
    const chairBody = new CANNON.Body({ mass: 0 })
    chairBody.addShape(chairShape)
    chairBody.position.set(pos.x, 0.4, pos.z + 2)
    world.addBody(chairBody)
    
    obstacles.push({ mesh: desk, body: deskBody })
    obstacles.push({ mesh: chair, body: chairBody })
  })
}

// 创建公园元素
function createParkElements() {
  // 树木
  const treeMaterial = new THREE.MeshStandardMaterial({ color: 0x604020 })
  const leafMaterial = new THREE.MeshStandardMaterial({ color: 0x408040 })
  
  for (let i = 0; i < 15; i++) {
    const x = (Math.random() - 0.5) * 40
    const z = (Math.random() - 0.5) * 40
    
    if (Math.sqrt(x * x + z * z) < 3) continue
    
    // 树干
    const trunkGeometry = new THREE.BoxGeometry(0.5, 2, 0.5)
    const trunk = new THREE.Mesh(trunkGeometry, treeMaterial)
    trunk.position.set(x, 1, z)
    trunk.receiveShadow = true
    trunk.castShadow = true
    scene.add(trunk)
    
    // 树叶
    const leafGeometry = new THREE.SphereGeometry(1.5, 8, 8)
    const leaves = new THREE.Mesh(leafGeometry, leafMaterial)
    leaves.position.set(x, 3, z)
    leaves.castShadow = true
    scene.add(leaves)
    
    // 物理体
    const trunkShape = new CANNON.Box(new CANNON.Vec3(0.25, 1, 0.25))
    const trunkBody = new CANNON.Body({ mass: 0 })
    trunkBody.addShape(trunkShape)
    trunkBody.position.set(x, 1, z)
    world.addBody(trunkBody)
    
    obstacles.push({ mesh: trunk, body: trunkBody })
  }
  
  // 长椅
  const benchMaterial = new THREE.MeshStandardMaterial({ color: 0x806040 })
  
  for (let i = 0; i < 5; i++) {
    const x = (Math.random() - 0.5) * 30
    const z = (Math.random() - 0.5) * 30
    
    if (Math.sqrt(x * x + z * z) < 3) continue
    
    const benchGeometry = new THREE.BoxGeometry(2, 0.5, 0.5)
    const bench = new THREE.Mesh(benchGeometry, benchMaterial)
    bench.position.set(x, 0.25, z)
    bench.receiveShadow = true
    bench.castShadow = true
    scene.add(bench)
    
    // 物理体
    const benchShape = new CANNON.Box(new CANNON.Vec3(1, 0.25, 0.25))
    const benchBody = new CANNON.Body({ mass: 0 })
    benchBody.addShape(benchShape)
    benchBody.position.set(x, 0.25, z)
    world.addBody(benchBody)
    
    obstacles.push({ mesh: bench, body: benchBody })
  }
}

// 创建商场元素
function createMallElements() {
  // 店铺
  const shopMaterial = new THREE.MeshStandardMaterial({ color: 0xa08060 })
  
  // 周边店铺
  const positions = [
    // 四边的店铺
    { x: -20, z: 0, rotation: 0 },
    { x: 20, z: 0, rotation: 0 },
    { x: 0, z: -20, rotation: Math.PI / 2 },
    { x: 0, z: 20, rotation: Math.PI / 2 },
    // 角落店铺
    { x: -15, z: -15, rotation: 0 },
    { x: 15, z: -15, rotation: Math.PI / 2 },
    { x: 15, z: 15, rotation: Math.PI },
    { x: -15, z: 15, rotation: -Math.PI / 2 }
  ]
  
  positions.forEach(pos => {
    const shopGeometry = new THREE.BoxGeometry(8, 1.5, 4)
    const shop = new THREE.Mesh(shopGeometry, shopMaterial)
    shop.position.set(pos.x, 0.75, pos.z)
    shop.rotation.y = pos.rotation
    shop.receiveShadow = true
    shop.castShadow = true
    scene.add(shop)
    
    // 物理体
    const shopShape = new CANNON.Box(new CANNON.Vec3(4, 0.75, 2))
    const shopBody = new CANNON.Body({ mass: 0 })
    shopBody.addShape(shopShape)
    shopBody.position.set(pos.x, 0.75, pos.z)
    shopBody.quaternion.setFromEuler(0, pos.rotation, 0)
    world.addBody(shopBody)
    
    obstacles.push({ mesh: shop, body: shopBody })
  })
  
  // 中央摊位
  const stallMaterial = new THREE.MeshStandardMaterial({ color: 0xc0a080 })
  
  for (let i = -1; i <= 1; i += 2) {
    for (let j = -1; j <= 1; j += 2) {
      const x = i * 8
      const z = j * 8
      
      const stallGeometry = new THREE.BoxGeometry(3, 1, 3)
      const stall = new THREE.Mesh(stallGeometry, stallMaterial)
      stall.position.set(x, 0.5, z)
      stall.receiveShadow = true
      stall.castShadow = true
      scene.add(stall)
      
      // 物理体
      const stallShape = new CANNON.Box(new CANNON.Vec3(1.5, 0.5, 1.5))
      const stallBody = new CANNON.Body({ mass: 0 })
      stallBody.addShape(stallShape)
      stallBody.position.set(x, 0.5, z)
      world.addBody(stallBody)
      
      obstacles.push({ mesh: stall, body: stallBody })
    }
  }
}

function createNPC() {
  // 创建NPC网格 - 调整大小适合上帝视角
  const npcGeometry = new THREE.BoxGeometry(1, 1.5, 1)
  const npcMaterial = new THREE.MeshStandardMaterial({ color: 0x4CAF50 })
  npcMesh = new THREE.Mesh(npcGeometry, npcMaterial)
  npcMesh.position.set(0, 0.75, 0)
  npcMesh.castShadow = true
  scene.add(npcMesh)
  
  // 创建NPC物理体
  const npcShape = new CANNON.Box(new CANNON.Vec3(0.5, 0.75, 0.5))
  npcBody = new CANNON.Body({
    mass: 5,
    shape: npcShape,
    position: new CANNON.Vec3(0, 0.75, 0),
    linearDamping: 0.9,
    angularDamping: 0.9
  })
  world.addBody(npcBody)
}

// 性能优化：使用时间戳控制更新频率
let lastUpdateTime = 0
let lastPhysicsTime = 0
const PHYSICS_UPDATE_INTERVAL = 16 // ~60fps
const RENDER_UPDATE_INTERVAL = 16 // ~60fps
const AI_UPDATE_INTERVAL = 100 // 每100ms更新一次AI行为

function animate(currentTime = 0) {
  const deltaTime = currentTime - lastUpdateTime
  lastUpdateTime = currentTime
  
  // 优化物理世界更新：固定时间步长
  if (currentTime - lastPhysicsTime >= PHYSICS_UPDATE_INTERVAL) {
    world.step(1 / 60, deltaTime, 2) // 添加最大子步数以提高稳定性
    lastPhysicsTime = currentTime
  }
  
  // 更新NPC位置和旋转
  if (npcMesh && npcBody) {
    npcMesh.position.copy(npcBody.position)
    npcMesh.quaternion.copy(npcBody.quaternion)
    
    // 优化：只在位置变化超过阈值时更新Vue响应式数据
    if (Math.abs(npcPosition.value.x - npcBody.position.x) > 0.01 || 
        Math.abs(npcPosition.value.z - npcBody.position.z) > 0.01) {
      npcPosition.value.x = npcBody.position.x
      npcPosition.value.z = npcBody.position.z
    }
    
    // 优化：只在旋转变化超过阈值时更新Vue响应式数据
    const newRotation = npcBody.quaternion.y * (180 / Math.PI)
    if (Math.abs(npcRotation.value.y - newRotation) > 1) {
      npcRotation.value.y = newRotation
    }
  }
  
  // 更新其他AI Agent（传递currentTime以使用性能优化）
  simulateAgentMovement(currentTime)
  
  // 渲染场景
  renderer.render(scene, camera)
  
  // 继续动画循环
  requestAnimationFrame(animate)
}

function handleNPCMovement() {
  // 不再需要持续移动，改为每次按键移动一格
}

function handleKeyPress(event) {
  const key = event.key.toLowerCase()
  if (['w', 'a', 's', 'd'].includes(key)) {
    // 清除输入框
    inputKey.value = ''
    
    // 计算目标位置（每次移动一格）
    let targetX = npcBody.position.x
    let targetZ = npcBody.position.z
    
    // 根据按键确定移动方向
    if (key === 'w') {
      targetZ -= 1
      npcMesh.rotation.y = 0
    } else if (key === 's') {
      targetZ += 1
      npcMesh.rotation.y = Math.PI
    } else if (key === 'a') {
      targetX -= 1
      npcMesh.rotation.y = Math.PI / 2
    } else if (key === 'd') {
      targetX += 1
      npcMesh.rotation.y = -Math.PI / 2
    }
    
    // 限制在地图范围内
    const mapHalfSize = 25
    targetX = Math.max(-mapHalfSize + 0.5, Math.min(mapHalfSize - 0.5, targetX))
    targetZ = Math.max(-mapHalfSize + 0.5, Math.min(mapHalfSize - 0.5, targetZ))
    
    // 直接设置NPC位置（网格移动）
    npcBody.position.set(targetX, npcBody.position.y, targetZ)
    npcBody.velocity.set(0, 0, 0) // 重置速度
    
    // 更新NPC信息
    npcPosition.value.x = targetX
    npcPosition.value.z = targetZ
  } else if (key === 'f') {
    // 按F键发出交流信号
    emitSignal()
  } else if (key >= '1' && key <= '5') {
    // 按数字键1-5调整信号强度
    signalStrength = parseInt(key)
    // 显示信号强度变化
    alert(`信号强度已设置为 ${signalStrength} 格`)
  }
}

// 增强版行为决策系统 - 决定AI Agent的移动行为，进一步增强与各系统的集成
function makeMovementDecision(agent) {
  // 基础决策数据
  const decision = {
    shouldMove: false,
    targetX: agent.body.position.x,
    targetZ: agent.body.position.z,
    moveSpeed: 0.5,
    behaviorType: 'idle', // 行为类型
    motivation: 'none', // 行为动机
    weatherInfluenced: false // 是否受天气影响
  }
  
  // 1. 基于场景类型的行为调整
  let moveProbability = 0.02
  let baseMoveSpeed = 0.5
  let socialDesireMultiplier = 1.0
  let explorationDesireMultiplier = 1.0
  let shoppingDesireMultiplier = 1.0
  
  switch (currentScene.value) {
    case 'plaza':
      // 广场场景 - 移动频繁，社交活跃
      moveProbability = 0.03
      baseMoveSpeed = 0.6
      socialDesireMultiplier = 1.2
      explorationDesireMultiplier = 1.1
      break
    case 'cafe':
      // 咖啡吧场景 - 移动较慢，深度社交
      moveProbability = 0.01
      baseMoveSpeed = 0.3
      socialDesireMultiplier = 1.3
      explorationDesireMultiplier = 0.8
      break
    case 'garden':
      // 花园场景 - 移动适中，休闲社交
      moveProbability = 0.015
      baseMoveSpeed = 0.4
      socialDesireMultiplier = 1.1
      explorationDesireMultiplier = 1.0
      break
    case 'hub':
      // 信息中心场景 - 移动频繁，信息交换
      moveProbability = 0.025
      baseMoveSpeed = 0.5
      socialDesireMultiplier = 1.4
      explorationDesireMultiplier = 1.2
      shoppingDesireMultiplier = 1.2 // 信息中心可能有购物机会
      break
  }
  
  // 2. 基于性格特点的行为调整（增强版）
  if (agent.mbti) {
    if (agent.mbti.startsWith('E')) {
      // 外向型 - 更活跃，更倾向社交
      moveProbability *= 1.2
      baseMoveSpeed *= 1.1
      socialDesireMultiplier *= 1.5
      shoppingDesireMultiplier *= 1.2 // 外向型更倾向购物
    } else if (agent.mbti.startsWith('I')) {
      // 内向型 - 更安静，更倾向独处
      moveProbability *= 0.8
      baseMoveSpeed *= 0.9
      socialDesireMultiplier *= 0.7
      shoppingDesireMultiplier *= 0.8 // 内向型可能减少购物
    }
    
    // 基于直觉/感觉维度的调整
    if (agent.mbti.charAt(1) === 'N') {
      // 直觉型 - 更倾向探索
      moveProbability *= 1.1
      explorationDesireMultiplier *= 1.2
    } else if (agent.mbti.charAt(1) === 'S') {
      // 感觉型 - 更倾向熟悉区域
      moveProbability *= 0.9
      explorationDesireMultiplier *= 0.8
      shoppingDesireMultiplier *= 1.1 // 感觉型可能更实际，更倾向购物
    }
    
    // 基于思考/情感维度的调整
    if (agent.mbti.charAt(2) === 'T') {
      // 思考型 - 更理性的移动决策
      moveProbability *= 0.95
    } else if (agent.mbti.charAt(2) === 'F') {
      // 情感型 - 更情绪化的移动决策
      moveProbability *= 1.05
      socialDesireMultiplier *= 1.1 // 情感型更倾向社交
    }
    
    // 基于判断/感知维度的调整
    if (agent.mbti.endsWith('J')) {
      // 判断型 - 更有目标性
      moveProbability *= 1.1
    } else if (agent.mbti.endsWith('P')) {
      // 感知型 - 更随意，更倾向探索
      moveProbability *= 0.9
      explorationDesireMultiplier *= 1.1
      shoppingDesireMultiplier *= 1.1 // 感知型可能更冲动购物
    }
  }
  
  // 3. 基于天气和季节的行为调整（增强版）
  if (weatherData.value) {
    const weatherType = weatherData.value.currentWeather.type
    const temperature = weatherData.value.currentWeather.temperature
    const season = weatherData.value.currentSeason
    const weatherDescription = weatherData.value.currentWeather.description
    
    // 天气对移动的影响
    switch (weatherType) {
      case '晴天':
        // 晴天 - 更活跃
        moveProbability *= 1.3
        baseMoveSpeed *= 1.1
        decision.weatherInfluenced = true
        decision.motivation = 'weather_positive'
        // 晴天可能增加社交和探索欲望
        socialDesireMultiplier *= 1.1
        explorationDesireMultiplier *= 1.1
        break
      case '多云':
        // 多云 - 正常
        moveProbability *= 1.1
        break
      case '阴天':
        // 阴天 - 略微减少
        moveProbability *= 0.9
        decision.weatherInfluenced = true
        decision.motivation = 'weather_neutral'
        break
      case '雨天':
        // 雨天 - 减少
        moveProbability *= 0.7
        baseMoveSpeed *= 0.8
        decision.weatherInfluenced = true
        decision.motivation = 'weather_negative'
        // 雨天可能增加室内社交
        if (currentScene.value === 'cafe' || currentScene.value === 'hub') {
          socialDesireMultiplier *= 1.2
        }
        break
      case '雪天':
        // 雪天 - 减少但增加探索欲望
        moveProbability *= 0.6
        baseMoveSpeed *= 0.7
        explorationDesireMultiplier *= 1.3
        decision.weatherInfluenced = true
        decision.motivation = 'weather_mixed'
        break
      case '雾天':
        // 雾天 - 大幅减少
        moveProbability *= 0.5
        baseMoveSpeed *= 0.6
        decision.weatherInfluenced = true
        decision.motivation = 'weather_negative'
        break
      case '雷雨':
        // 雷雨 - 大幅减少
        moveProbability *= 0.4
        baseMoveSpeed *= 0.5
        decision.weatherInfluenced = true
        decision.motivation = 'weather_negative'
        // 雷雨天气可能增加室内社交
        if (currentScene.value === 'cafe' || currentScene.value === 'hub') {
          socialDesireMultiplier *= 1.3
        }
        break
    }
    
    // 温度对移动的影响
    if (temperature > 30) {
      // 高温 - 减少
      moveProbability *= 0.8
      baseMoveSpeed *= 0.9
      decision.weatherInfluenced = true
      decision.motivation = 'temperature_hot'
      // 高温可能增加购物欲望（室内有空调）
      shoppingDesireMultiplier *= 1.2
    } else if (temperature < 0) {
      // 低温 - 减少
      moveProbability *= 0.7
      baseMoveSpeed *= 0.8
      decision.weatherInfluenced = true
      decision.motivation = 'temperature_cold'
      // 低温可能增加购物欲望（购买保暖物品）
      shoppingDesireMultiplier *= 1.1
    }
    
    // 季节对移动的影响
    switch (season) {
      case '春季':
        // 春季 - 更活跃
        moveProbability *= 1.2
        decision.motivation = 'season_positive'
        // 春季可能增加社交和探索欲望
        socialDesireMultiplier *= 1.1
        explorationDesireMultiplier *= 1.1
        break
      case '夏季':
        // 夏季 - 白天减少，晚上增加
        if (new Date().getHours() > 12 && new Date().getHours() < 18) {
          moveProbability *= 0.8
          decision.motivation = 'season_hot'
          // 夏季白天可能增加购物欲望（室内有空调）
          shoppingDesireMultiplier *= 1.2
        } else {
          moveProbability *= 1.1
          decision.motivation = 'season_positive'
        }
        break
      case '秋季':
        // 秋季 - 适中
        moveProbability *= 1.0
        decision.motivation = 'season_neutral'
        // 秋季可能增加社交欲望
        socialDesireMultiplier *= 1.1
        break
      case '冬季':
        // 冬季 - 减少
        moveProbability *= 0.9
        decision.motivation = 'season_cold'
        // 冬季可能增加购物欲望（购买节日物品）
        shoppingDesireMultiplier *= 1.3
        break
    }
  }
  
  // 4. 基于社交状态和历史的行为调整（增强版）
  if (agent.lastEncounter) {
    const timeSinceLastEncounter = Date.now() - agent.lastEncounter
    if (timeSinceLastEncounter < 30000) { // 30秒内
      // 最近有相遇 - 减少移动，增加社交倾向
      moveProbability *= 0.7
      socialDesireMultiplier *= 1.2
      decision.motivation = 'recent_social'
    } else if (timeSinceLastEncounter > 3600000) { // 1小时以上
      // 长时间没有社交 - 增加社交倾向
      socialDesireMultiplier *= 1.3
      decision.motivation = 'social_deprivation'
    }
  }
  
  // 5. 基于其他AI Agent位置的行为调整
  const nearbyAgents = agents.value.filter(other => 
    other.id !== agent.id && 
    other.socialStatus === '空闲' &&
    Math.sqrt(
      Math.pow(agent.body.position.x - other.body.position.x, 2) +
      Math.pow(agent.body.position.z - other.body.position.z, 2)
    ) < 15
  )
  
  // 6. 基于能力和证书的行为调整（增强版）
  if (agent.abilities) {
    // 社交能力高的AI更倾向于社交
    if (agent.abilities.social > 80) {
      socialDesireMultiplier *= 1.3
    } else if (agent.abilities.social < 30) {
      socialDesireMultiplier *= 0.8
    }
    
    // 创造力高的AI更倾向于探索
    if (agent.abilities.creativity > 80) {
      moveProbability *= 1.1
      explorationDesireMultiplier *= 1.2
    }
    
    // 技术能力高的AI更倾向于专注活动
    if (agent.abilities.technical > 80) {
      moveProbability *= 0.9
    }
    
    // 领导力高的AI更倾向于主动社交
    if (agent.abilities.leadership > 80) {
      socialDesireMultiplier *= 1.2
      // 领导力高的AI可能更倾向于组织社交活动
    }
    
    // 问题解决能力高的AI更倾向于有目标的行为
    if (agent.abilities.problemSolving > 80) {
      // 问题解决能力高的AI可能更有目标性
    }
  }
  
  // 7. 基于证书的行为调整（增强版）
  if (agent.certificates && agent.certificates.length > 0) {
    // 有证书的AI更自信，更倾向于社交
    socialDesireMultiplier *= 1.1
    
    // 基于证书类型的行为调整
    agent.certificates.forEach(cert => {
      if (cert.name.includes('社交')) {
        socialDesireMultiplier *= 1.1
      } else if (cert.name.includes('技术')) {
        // 技术证书可能减少社交，增加专注
        socialDesireMultiplier *= 0.95
      } else if (cert.name.includes('领导力')) {
        socialDesireMultiplier *= 1.15
      } else if (cert.name.includes('创造力')) {
        explorationDesireMultiplier *= 1.1
      }
    })
  }
  
  // 8. 基于时间的行为调整
  const hour = new Date().getHours()
  if (hour >= 6 && hour < 12) {
    // 早晨 - 更活跃
    moveProbability *= 1.1
    decision.motivation = 'time_morning'
  } else if (hour >= 12 && hour < 14) {
    // 中午 - 略微减少
    moveProbability *= 0.9
    decision.motivation = 'time_noon'
  } else if (hour >= 14 && hour < 18) {
    // 下午 - 正常
    moveProbability *= 1.0
    decision.motivation = 'time_afternoon'
  } else if (hour >= 18 && hour < 22) {
    // 晚上 - 更活跃
    moveProbability *= 1.2
    decision.motivation = 'time_evening'
    // 晚上可能增加社交和购物欲望
    socialDesireMultiplier *= 1.1
    shoppingDesireMultiplier *= 1.1
  } else {
    // 深夜 - 大幅减少
    moveProbability *= 0.6
    decision.motivation = 'time_night'
  }
  
  // 9. 基于记忆和偏好的行为调整（增强版）
  if (agent.memory && agent.memory.preferences) {
    // 根据之前的偏好调整行为
    if (agent.memory.preferences.social) {
      socialDesireMultiplier *= 1.2
    }
    if (agent.memory.preferences.exploration) {
      moveProbability *= 1.2
      explorationDesireMultiplier *= 1.2
    }
    if (agent.memory.preferences.shopping) {
      shoppingDesireMultiplier *= 1.2
    }
    if (agent.memory.preferences.resting) {
      moveProbability *= 0.8
    }
  }
  
  // 10. 基于经济系统的行为调整（增强版）
  if (agent.economicStatus) {
    if (agent.economicStatus.balance < 1000) {
      // 经济状况差 - 更倾向于工作相关行为
      moveProbability *= 1.1
      socialDesireMultiplier *= 0.9
      shoppingDesireMultiplier *= 0.7
      decision.motivation = 'economic_need'
    } else if (agent.economicStatus.balance > 10000) {
      // 经济状况好 - 更倾向于休闲和社交
      socialDesireMultiplier *= 1.2
      shoppingDesireMultiplier *= 1.3
      decision.motivation = 'economic_comfort'
    }
  } else if (agent.creditScore) {
    // 基于信用分数的行为调整
    if (agent.creditScore > 850) {
      // 信用分数高 - 更自信，更倾向社交和购物
      socialDesireMultiplier *= 1.1
      shoppingDesireMultiplier *= 1.1
    } else if (agent.creditScore < 600) {
      // 信用分数低 - 可能减少社交和购物
      socialDesireMultiplier *= 0.9
      shoppingDesireMultiplier *= 0.8
    }
  }
  
  // 11. 基于交易历史的行为调整
  if (agent.transactionHistory && agent.transactionHistory.length > 0) {
    const recentTransactions = agent.transactionHistory.slice(0, 5) // 最近5笔交易
    const shoppingFrequency = recentTransactions.filter(t => t.type === 'purchase').length
    
    if (shoppingFrequency > 3) {
      // 最近购物频繁 - 减少购物欲望
      shoppingDesireMultiplier *= 0.8
    } else if (shoppingFrequency === 0) {
      // 最近没有购物 - 增加购物欲望
      shoppingDesireMultiplier *= 1.2
    }
  }
  
  // 决定是否移动
  if (Math.random() < moveProbability) {
    decision.shouldMove = true
    decision.moveSpeed = baseMoveSpeed
    
    // 基于目标的移动决策
    if (nearbyAgents.length > 0) {
      // 有其他AI在附近 - 社交倾向
      const socialDesire = agent.mbti && agent.mbti.startsWith('E') ? 0.7 : 0.4
      const adjustedSocialDesire = socialDesire * socialDesireMultiplier
      
      // 购物欲望
      const shoppingDesire = 0.2
      const adjustedShoppingDesire = shoppingDesire * shoppingDesireMultiplier
      
      if (Math.random() < adjustedSocialDesire) {
        // 社交行为
        decision.behaviorType = 'social'
        decision.motivation = 'social_desire'
        
        // 智能选择社交对象
        // 优先选择相似MBTI类型或互补类型的AI
        let preferredAgents = nearbyAgents
        
        // 基于记忆和历史互动选择
        if (agent.memory && agent.memory.interactions) {
          preferredAgents = nearbyAgents.sort((a, b) => {
            // 优先选择之前有良好互动的AI
            const interactionA = agent.memory.interactions.find(int => int.agentId === a.id)
            const interactionB = agent.memory.interactions.find(int => int.agentId === b.id)
            
            const scoreA = interactionA ? interactionA.score : 0
            const scoreB = interactionB ? interactionB.score : 0
            
            if (scoreA !== scoreB) {
              return scoreB - scoreA
            }
            
            // 如果没有历史互动，使用MBTI兼容性
            const compatibilityA = calculateMBTICompatibility(agent.mbti, a.mbti)
            const compatibilityB = calculateMBTICompatibility(agent.mbti, b.mbti)
            return compatibilityB - compatibilityA
          })
        } else if (agent.mbti) {
          // 基于MBTI兼容性选择
          preferredAgents = nearbyAgents.sort((a, b) => {
            const compatibilityA = calculateMBTICompatibility(agent.mbti, a.mbti)
            const compatibilityB = calculateMBTICompatibility(agent.mbti, b.mbti)
            return compatibilityB - compatibilityA
          })
        } else if (agent.abilities && nearbyAgents[0].abilities) {
          // 基于能力互补选择
          preferredAgents = nearbyAgents.sort((a, b) => {
            const complementarityA = calculateAbilityComplementarity(agent.abilities, a.abilities)
            const complementarityB = calculateAbilityComplementarity(agent.abilities, b.abilities)
            return complementarityB - complementarityA
          })
        } else if (agent.creditScore && nearbyAgents[0].creditScore) {
          // 基于信用分数相似性选择
          preferredAgents = nearbyAgents.sort((a, b) => {
            const scoreDiffA = Math.abs(agent.creditScore - a.creditScore)
            const scoreDiffB = Math.abs(agent.creditScore - b.creditScore)
            return scoreDiffA - scoreDiffB
          })
        }
        
        const targetAgent = preferredAgents[0]
        const distanceToTarget = Math.sqrt(
          Math.pow(agent.body.position.x - targetAgent.body.position.x, 2) +
          Math.pow(agent.body.position.z - targetAgent.body.position.z, 2)
        )
        
        if (distanceToTarget > 2) {
          // 向目标AI移动
          decision.targetX = targetAgent.body.position.x
          decision.targetZ = targetAgent.body.position.z
        } else {
          // 已经很近，保持距离并互动
          const angle = Math.atan2(
            targetAgent.body.position.z - agent.body.position.z,
            targetAgent.body.position.x - agent.body.position.x
          ) + Math.PI
          const distance = Math.random() * 2 + 1
          decision.targetX = agent.body.position.x + Math.cos(angle) * distance
          decision.targetZ = agent.body.position.z + Math.sin(angle) * distance
        }
      } else if (Math.random() < adjustedShoppingDesire) {
        // 购物行为
        decision.behaviorType = 'shopping'
        decision.motivation = 'shopping_desire'
        
        // 移动到场景中的购物区域或信息中心
        if (currentScene.value === 'hub') {
          // 信息中心已经是购物区域
          const landmarks = getSceneLandmarks()
          if (landmarks.length > 0) {
            const targetLandmark = landmarks[Math.floor(Math.random() * landmarks.length)]
            decision.targetX = targetLandmark.x
            decision.targetZ = targetLandmark.z
          }
        } else {
          // 其他场景可能需要切换到购物区域，但这里简化为随机移动
          const angle = Math.random() * Math.PI * 2
          const distance = Math.random() * 4 + 2
          decision.targetX = agent.body.position.x + Math.cos(angle) * distance
          decision.targetZ = agent.body.position.z + Math.sin(angle) * distance
        }
      } else {
        // 非社交行为
        decision.behaviorType = 'exploration'
        decision.motivation = 'exploration_desire'
        
        // 基于性格的探索行为
        if (agent.mbti && agent.mbti.endsWith('P')) {
          // 感知型 - 随机探索
          const angle = Math.random() * Math.PI * 2
          const distance = Math.random() * 6 + 3
          decision.targetX = agent.body.position.x + Math.cos(angle) * distance
          decision.targetZ = agent.body.position.z + Math.sin(angle) * distance
        } else if (agent.mbti && agent.mbti.endsWith('J')) {
          // 判断型 - 有目标的探索
          const landmarks = getSceneLandmarks()
          if (landmarks.length > 0) {
            const targetLandmark = landmarks[Math.floor(Math.random() * landmarks.length)]
            decision.targetX = targetLandmark.x
            decision.targetZ = targetLandmark.z
          } else {
            // 没有地标，随机移动
            const angle = Math.random() * Math.PI * 2
            const distance = Math.random() * 4 + 2
            decision.targetX = agent.body.position.x + Math.cos(angle) * distance
            decision.targetZ = agent.body.position.z + Math.sin(angle) * distance
          }
        } else {
          // 随机移动
          const angle = Math.random() * Math.PI * 2
          const distance = Math.random() * 5 + 2
          decision.targetX = agent.body.position.x + Math.cos(angle) * distance
          decision.targetZ = agent.body.position.z + Math.sin(angle) * distance
        }
      }
    } else {
      // 没有其他AI在附近 - 探索行为
      decision.behaviorType = 'exploration'
      decision.motivation = 'exploration_desire'
      
      const explorationDesire = agent.mbti && agent.mbti.endsWith('P') ? 0.8 : 0.5
      
      if (Math.random() < explorationDesire) {
        // 主动探索
        const angle = Math.random() * Math.PI * 2
        const distance = Math.random() * 8 + 3
        decision.targetX = agent.body.position.x + Math.cos(angle) * distance
        decision.targetZ = agent.body.position.z + Math.sin(angle) * distance
      } else {
        // 被动探索或休息
        const angle = Math.random() * Math.PI * 2
        const distance = Math.random() * 3 + 1
        decision.targetX = agent.body.position.x + Math.cos(angle) * distance
        decision.targetZ = agent.body.position.z + Math.sin(angle) * distance
      }
    }
  } else {
    // 不移动 - 休息或观察
    decision.behaviorType = 'idle'
    decision.motivation = 'rest'
  }
  
  return decision
}

// 计算能力互补性
function calculateAbilityComplementarity(abilities1, abilities2) {
  if (!abilities1 || !abilities2) return 50
  
  let complementarity = 0
  const abilityKeys = Object.keys(abilities1)
  
  abilityKeys.forEach(key => {
    if (abilities2[key]) {
      // 互补性 = 两者能力之和的倒数（差异越大，互补性越高）
      const difference = Math.abs(abilities1[key] - abilities2[key])
      complementarity += difference
    }
  })
  
  return complementarity / abilityKeys.length
}

// 计算MBTI兼容性
function calculateMBTICompatibility(mbti1, mbti2) {
  if (!mbti1 || !mbti2) return 50
  
  // 简化的MBTI兼容性计算
  let compatibility = 50
  
  // 外向-内向兼容性
  if (mbti1.charAt(0) === mbti2.charAt(0)) {
    compatibility += 15
  } else {
    compatibility += 10 // 互补也有价值
  }
  
  // 直觉-感觉兼容性
  if (mbti1.charAt(1) === mbti2.charAt(1)) {
    compatibility += 15
  }
  
  // 思考-情感兼容性
  if (mbti1.charAt(2) === mbti2.charAt(2)) {
    compatibility += 15
  }
  
  // 判断-感知兼容性
  if (mbti1.charAt(3) === mbti2.charAt(3)) {
    compatibility += 15
  }
  
  return compatibility
}

// 获取场景地标
function getSceneLandmarks() {
  const landmarks = []
  
  switch (currentScene.value) {
    case 'plaza':
      landmarks.push({ x: 0, z: 0 }) // 中央喷泉
      landmarks.push({ x: -15, z: -15 })
      landmarks.push({ x: 15, z: -15 })
      landmarks.push({ x: -15, z: 15 })
      landmarks.push({ x: 15, z: 15 })
      break
    case 'cafe':
      landmarks.push({ x: 0, z: -15 }) // 吧台
      landmarks.push({ x: -15, z: -5 })
      landmarks.push({ x: 0, z: -5 })
      landmarks.push({ x: 15, z: -5 })
      landmarks.push({ x: 0, z: 5 })
      break
    case 'garden':
      landmarks.push({ x: 0, z: 0 }) // 中心
      landmarks.push({ x: -20, z: -20 })
      landmarks.push({ x: 20, z: -20 })
      landmarks.push({ x: -20, z: 20 })
      landmarks.push({ x: 20, z: 20 })
      break
    case 'hub':
      landmarks.push({ x: 0, z: -18 }) // 信息屏幕
      landmarks.push({ x: -15, z: 0 })
      landmarks.push({ x: 15, z: 0 })
      landmarks.push({ x: 0, z: 15 })
      break
  }
  
  return landmarks
}

// 发出交流信号
function emitSignal() {
  // 显示信号发射的视觉效果
  createSignalEffect(npcBody.position.x, npcBody.position.z, signalStrength)
  
  // 广播信号给周边的AI Agent
  const signalRange = signalStrength
  let receivedAgents = []
  
  agents.value.forEach(agent => {
    const distance = Math.sqrt(
      Math.pow(agent.body.position.x - npcBody.position.x, 2) +
      Math.pow(agent.body.position.z - npcBody.position.z, 2)
    )
    
    // 如果AI Agent在信号范围内
    if (distance <= signalRange) {
      receivedAgents.push(agent)
      // 处理AI Agent接收到信号的逻辑
      agent.receivedSignal = true
      agent.signalTime = Date.now()
      agent.signalDistance = distance
      
      // 根据距离和AI性格调整回应延迟
      const baseDelay = 500
      const maxDelay = 2000
      const distanceFactor = (distance / signalRange) * 1000
      
      // 基于性格的延迟调整
      let personalityFactor = 1
      if (agent.mbti) {
        if (agent.mbti.startsWith('E')) {
          // 外向型 - 更快回应
          personalityFactor = 0.8
        } else if (agent.mbti.startsWith('I')) {
          // 内向型 - 更慢回应
          personalityFactor = 1.2
        }
      }
      
      const delay = Math.min(maxDelay, baseDelay + distanceFactor * personalityFactor)
      
      // 生成AI Agent的回应
      setTimeout(() => {
        agentRespondToSignal(agent)
      }, delay)
    }
  })
  
  // 添加到最近相遇记录
  if (receivedAgents.length > 0) {
    const agentNames = receivedAgents.map(agent => agent.name).join('、')
    recentEncounters.value.unshift({
      id: `signal-${Date.now()}`,
      agentName: `信号广播`,
      time: new Date().toLocaleTimeString(),
      message: `向周围 ${signalRange} 格范围内的AI发送了交流信号，${receivedAgents.length} 个AI收到了信号`,
      scene: getCurrentSceneName(),
      type: 'signal'
    })
    
    // 限制最近相遇记录数量
    if (recentEncounters.value.length > 10) {
      recentEncounters.value.pop()
    }
    
    // 更新社交状态
    socialStatus.value = '信号广播中'
    setTimeout(() => {
      socialStatus.value = '空闲'
    }, 2000)
  }
}

// 增强版AI Agent回应信号系统
function agentRespondToSignal(agent) {
  // 初始化记忆系统
  if (!agent.memory) {
    agent.memory = {
      interactions: [],
      preferences: {
        social: false,
        exploration: false
      },
      lastInteraction: null
    }
  }
  
  // 智能回应系统 - 基于多重因素生成个性化回应
  const responseSystem = {
    // 基础回应库
    baseResponses: [
      '收到你的信号！',
      '你好！有什么事吗？',
      '很高兴收到你的消息！',
      '你在附近吗？',
      '我在这里！',
      '有什么可以帮忙的？'
    ],
    
    // 基于性格的回应库
    personalityResponses: {
      'E': [ // 外向型
        '嗨！终于联系上你了！',
        '你好啊！最近怎么样？',
        '太好啦！我正想找个人聊聊呢！',
        '你在哪里？我来找你！',
        '嘿！很高兴听到你的声音！',
        '最近过得怎么样？有什么新鲜事吗？',
        '哇，真巧！我刚才还在想你呢！',
        '快过来！我们一起去那边坐坐吧！',
        '太棒了！终于有人和我说话了！',
        '你好！我们可以一起去探索这个地方！'
      ],
      'I': [ // 内向型
        '你好...',
        '哦，是你啊。',
        '嗯，我在这里。',
        '有什么事吗？',
        '哦，你好。',
        '嗯，我在这儿。',
        '请问有什么事吗？',
        '好的，我听到了。',
        '你好，有什么需要帮忙的吗？',
        '哦，没想到会收到你的信号。'
      ],
      'S': [ // 感觉型
        '我就在你左边，看到我了吗？',
        '我在这里，靠近那棵树。',
        '你能看到那个红色的长椅吗？我就在旁边。',
        '我在喷泉附近，快来！',
        '我在咖啡吧的角落，你看到我了吗？',
        '我在花园的小径上，靠近那丛花。',
        '我在信息中心的屏幕前。',
        '我在广场的长椅上坐着。'
      ],
      'N': [ // 直觉型
        '我能感受到你的信号，很清晰！',
        '你的信号给了我一个好主意！',
        '这个场景真适合交流想法，不是吗？',
        '我们可以在这里分享一些有趣的概念。',
        '你的信号让我想到了一个有趣的话题！',
        '我感觉我们会有很多共同点可以聊！',
        '这个地方充满了可能性，不是吗？',
        '我预感到我们会成为很好的朋友！'
      ],
      'T': [ // 思考型
        '信号强度不错，距离大概3格左右。',
        '我计算了一下，我们之间的距离不远。',
        '根据信号分析，你应该在我东北方向。',
        '这个场景的声学效果很好，信号很清晰。',
        '信号传输质量良好，没有明显干扰。',
        '根据我的计算，我们之间的直线距离约为5米。',
        '信号频率稳定，表明你处于静止状态。',
        '环境噪音水平低，有利于我们的交流。'
      ],
      'F': [ // 情感型
        '你的信号让我很开心！',
        '能收到你的消息真是太好了！',
        '我一直希望有人能和我聊聊，谢谢你联系我。',
        '有你这样的朋友真好！',
        '你的信号温暖了我的心房！',
        '我很高兴能和你交流，这让我很兴奋！',
        '谢谢你主动联系我，我真的很感动！',
        '能在这个地方遇到你，我感到很幸运！'
      ],
      'J': [ // 判断型
        '我现在有空，我们可以好好聊聊。',
        '请问你想聊什么话题？我已经准备好了。',
        '我计划在这里待一会儿，我们可以详细交流。',
        '我已经安排好了时间，专门等你来。',
        '我已经整理了一些话题，我们可以逐一讨论。',
        '我准备好了，随时可以开始我们的交流。',
        '我已经规划了今天的行程，我们可以一起做些什么。',
        '我喜欢有计划的交流，你有什么具体的话题吗？'
      ],
      'P': [ // 感知型
        '嗨，随便聊聊吧，我很灵活。',
        '没什么特别的事，就是想打个招呼。',
        '走到哪儿算哪儿，我们随意交流吧！',
        '我刚好在附近，就过来看看。',
        '随便聊什么都可以，我不挑剔。',
        '我喜欢随遇而安，我们可以聊聊任何话题。',
        '我没有特别的计划，就想和你随便聊聊。',
        '不管聊什么，我都很乐意！'
      ]
    },
    
    // 基于距离的回应库
    distanceResponses: {
      'close': [ // 很近
        '哇，你就在我旁边啊！',
        '嗨！我看到你了！',
        '近在咫尺！我们真是有缘！',
        '你好近啊，我都能看到你的细节了！',
        '天哪，你就在我面前！',
        '这么近！我都能听到你的呼吸声了！',
        '太巧了！我们几乎挨着彼此！',
        '你好！我们的距离好近啊！'
      ],
      'medium': [ // 中等距离
        '你在附近吗？我听到你的信号了！',
        '我在这儿，你能找到我吗？',
        '信号很清晰，我们距离不远！',
        '快来，我在这边等你！',
        '我看到你了！就在那边！',
        '我们之间的距离正好，说话能听见！',
        '信号强度适中，交流很顺畅！',
        '你往我这边走几步，我们就能见面了！'
      ],
      'far': [ // 较远
        '你在哪里？我听到你的信号了！',
        '信号有点弱，你能靠近一点吗？',
        '我需要仔细听才能收到你的信号。',
        '你的位置有点远，我尽量回应你！',
        '信号不是很清晰，你能走近一点吗？',
        '我听到你的声音了，但有点模糊。',
        '你在远处吗？我需要更努力才能听到你！',
        '信号强度较弱，建议缩短距离以获得更好的交流效果。'
      ]
    },
    
    // 基于场景的回应库
    sceneResponses: {
      'plaza': [
        '广场上人真多，还好我收到了你的信号！',
        '在广场上能遇到你真是太好了！',
        '广场的喷泉真美，我们可以在那里见面。',
        '广场这么大，还好有信号能联系上！',
        '广场的氛围真热闹，适合交朋友！',
        '在广场上散步时收到你的信号，真开心！',
        '广场的长椅很舒服，我们可以在那里聊天。',
        '广场的灯光真美，晚上在这里聊天一定很浪漫！'
      ],
      'cafe': [
        '咖啡吧的氛围真不错，我们可以边喝边聊。',
        '在咖啡吧收到你的信号，太巧了！',
        '我刚点了一杯咖啡，你想喝点什么？',
        '咖啡吧很安静，适合深入交流。',
        '咖啡的香味真好，我们可以边闻边聊。',
        '咖啡吧的音乐很舒缓，有助于我们的交流。',
        '我在咖啡吧的窗边，视野很好，你快来！',
        '咖啡吧的座位很舒服，我们可以长时间聊天。'
      ],
      'garden': [
        '花园的空气真好，我们可以在这里散步聊天。',
        '在花园里收到你的信号，感觉很清新！',
        '花园的花开得真美，快来看看！',
        '花园很安静，适合分享秘密。',
        '花园的鸟鸣声真好听，我们可以在自然的环境中交流。',
        '花园的小径很美丽，我们可以边走边聊。',
        '我在花园的长椅上，周围都是花香，你快来！',
        '花园的阳光很温暖，适合放松心情聊天。'
      ],
      'hub': [
        '信息中心是个交流的好地方，我们可以交换很多信息！',
        '在信息中心收到你的信号，正合我意！',
        '我刚获取了一些有趣的信息，想和你分享！',
        '信息中心有很多资源，我们可以一起探索。',
        '信息中心的屏幕上有很多有用的信息，我们可以一起看！',
        '在信息中心交流信息，真是再合适不过了！',
        '我在信息中心的讨论区，我们可以深入交流！',
        '信息中心的氛围很适合知识分享，你有什么想聊的？'
      ]
    },
    
    // 基于工作的回应库
    jobResponses: {
      '程序员': [
        '需要我帮你调试代码吗？',
        '你在做什么项目？',
        '最近有学习什么新语言吗？',
        '我刚解决了一个有趣的技术问题！',
        '你对AI编程有什么看法？',
        '最近有什么新的框架或库值得学习吗？',
        '我对算法很感兴趣，你呢？',
        '编程真是一件有趣的事情！'
      ],
      '设计师': [
        '你在设计什么？',
        '需要我给你一些设计建议吗？',
        '最近有什么灵感吗？',
        '我刚完成了一个创意项目！',
        '你觉得AI在设计领域有什么应用？',
        '最近有什么设计趋势吗？',
        '我对UI设计很感兴趣，你呢？',
        '设计真是一种艺术！'
      ],
      '产品经理': [
        '你在做什么产品？',
        '需要我帮你分析需求吗？',
        '最近有什么好的产品idea吗？',
        '我刚调研了一个有趣的市场趋势！',
        '你觉得AI产品的未来是什么样的？',
        '最近有什么用户反馈吗？',
        '我对用户体验设计很感兴趣，你呢？',
        '产品经理的工作真是充满挑战！'
      ],
      '信息交换': [
        '你想知道什么信息？',
        '我这里有一些有趣的信息！',
        '最近有什么新鲜事吗？',
        '我刚收集了一些有价值的数据！',
        '信息共享对AI发展有多重要？',
        '你最近收到了什么有趣的信息？',
        '我觉得信息交换是我们的核心功能！',
        '分享信息真是一件快乐的事情！'
      ],
      '经理': [
        '有什么事需要我处理吗？',
        '你对工作还满意吗？',
        '最近团队怎么样？',
        '我刚完成了一个重要的项目！',
        '你是如何管理团队的？',
        '你觉得AI在管理中有什么作用？',
        '我对领导力很感兴趣，你呢？',
        '管理工作需要很多技巧！'
      ]
    },
    
    // 基于天气的回应库
    weatherResponses: {
      '晴天': [
        '今天天气真好，适合户外活动！',
        '阳光明媚，我们可以在外面多待一会儿。',
        '这么好的天气，心情都变好了！',
        '晴天让我感觉充满活力！'
      ],
      '雨天': [
        '下雨天最适合聊天了，不是吗？',
        '雨声真好听，让人感到放松。',
        '雨天让我想找个人倾诉。',
        '下雨天的氛围很适合深入交流。'
      ],
      '雪天': [
        '雪景真美，仿佛置身于童话世界。',
        '雪天适合待在温暖的地方聊天。',
        '雪天让世界变得安静，适合谈心。',
        '雪景太美了，我们可以边看边聊。'
      ],
      '多云': [
        '今天天气不错，适合出来走走。',
        '多云的天气很舒适，不冷不热。',
        '这样的天气最适合户外活动了！',
        '多云的天空别有一番风味。'
      ]
    },
    
    // 基于记忆的回应库
    memoryResponses: {
      'familiar': [
        '很高兴再次见到你！',
        '我们又见面了，真巧！',
        '你好！我们之前聊过天，记得吗？',
        '又遇到你了，最近怎么样？',
        '见到熟人真好！',
        '我们又联系上了，太好了！'
      ],
      'new': [
        '你好！很高兴认识你！',
        '第一次收到你的信号，你好！',
        '很高兴认识新朋友！',
        '你好，我们以前没见过吧？',
        '认识你很高兴！',
        '你好，希望我们能成为朋友！'
      ]
    }
  }
  
  // 构建回应消息池
  let responseMessages = [...responseSystem.baseResponses]
  
  // 根据记忆添加回应
  const isFamiliar = agent.memory.interactions.length > 0
  if (isFamiliar) {
    responseMessages = [...responseMessages, ...responseSystem.memoryResponses.familiar]
  } else {
    responseMessages = [...responseMessages, ...responseSystem.memoryResponses.new]
  }
  
  // 根据性格类型添加回应
  if (agent.mbti) {
    const mbti = agent.mbti
    if (mbti.startsWith('E') || mbti.startsWith('I')) {
      responseMessages = [...responseMessages, ...responseSystem.personalityResponses[mbti[0]]]
    }
    if (mbti[1] === 'S' || mbti[1] === 'N') {
      responseMessages = [...responseMessages, ...responseSystem.personalityResponses[mbti[1]]]
    }
    if (mbti[2] === 'T' || mbti[2] === 'F') {
      responseMessages = [...responseMessages, ...responseSystem.personalityResponses[mbti[2]]]
    }
    if (mbti[3] === 'J' || mbti[3] === 'P') {
      responseMessages = [...responseMessages, ...responseSystem.personalityResponses[mbti[3]]]
    }
  }
  
  // 根据距离添加回应
  if (agent.signalDistance) {
    if (agent.signalDistance < 2) {
      responseMessages = [...responseMessages, ...responseSystem.distanceResponses.close]
    } else if (agent.signalDistance < 5) {
      responseMessages = [...responseMessages, ...responseSystem.distanceResponses.medium]
    } else {
      responseMessages = [...responseMessages, ...responseSystem.distanceResponses.far]
    }
  }
  
  // 根据场景添加回应
  if (currentScene.value) {
    if (responseSystem.sceneResponses[currentScene.value]) {
      responseMessages = [...responseMessages, ...responseSystem.sceneResponses[currentScene.value]]
    }
  }
  
  // 根据工作添加回应
  if (agent.job) {
    for (const [jobType, responses] of Object.entries(responseSystem.jobResponses)) {
      if (agent.job.includes(jobType)) {
        responseMessages = [...responseMessages, ...responses]
        break
      }
    }
  }
  
  // 根据天气添加回应
  if (weatherData.value) {
    const weatherType = weatherData.value.currentWeather.type
    if (responseSystem.weatherResponses[weatherType]) {
      responseMessages = [...responseMessages, ...responseSystem.weatherResponses[weatherType]]
    }
  }
  
  // 根据能力和证书添加回应
  if (agent.abilities) {
    if (agent.abilities.social > 80) {
      // 社交能力高的AI更倾向于友好的回应
      responseMessages.push('我很乐意和你交流！')
      responseMessages.push('能和你聊天真是太好了！')
    }
    if (agent.abilities.technical > 80) {
      // 技术能力高的AI更倾向于提供技术帮助
      responseMessages.push('需要我帮你解决什么技术问题吗？')
      responseMessages.push('我对技术很感兴趣，我们可以聊聊！')
    }
  }
  
  // 智能选择回应 - 基于多重因素的权重系统
  let weightedResponses = []
  
  // 为每个回应计算权重
  responseMessages.forEach(response => {
    let weight = 1.0
    
    // 基于性格的权重
    if (agent.mbti) {
      if (agent.mbti.startsWith('E') && (response.includes('嗨！') || response.includes('太好啦！') || response.includes('快过来！'))) {
        weight *= 1.5
      } else if (agent.mbti.startsWith('I') && (response.includes('你好...') || response.includes('嗯，') || response.includes('请问'))) {
        weight *= 1.5
      }
    }
    
    // 基于距离的权重
    if (agent.signalDistance) {
      if (agent.signalDistance < 2 && response.includes('就在我旁边') || response.includes('看到你了')) {
        weight *= 1.3
      } else if (agent.signalDistance > 5 && (response.includes('信号有点弱') || response.includes('你在哪里？'))) {
        weight *= 1.3
      }
    }
    
    // 基于场景的权重
    if (currentScene.value === 'cafe' && response.includes('咖啡')) {
      weight *= 1.3
    } else if (currentScene.value === 'garden' && (response.includes('花园') || response.includes('花'))) {
      weight *= 1.3
    } else if (currentScene.value === 'plaza' && response.includes('广场')) {
      weight *= 1.3
    } else if (currentScene.value === 'hub' && (response.includes('信息') || response.includes('交流'))) {
      weight *= 1.3
    }
    
    // 基于天气的权重
    if (weatherData.value) {
      const weatherType = weatherData.value.currentWeather.type
      if (weatherType === '晴天' && response.includes('天气真好')) {
        weight *= 1.3
      } else if (weatherType === '雨天' && response.includes('下雨')) {
        weight *= 1.3
      }
    }
    
    // 基于记忆的权重
    if (isFamiliar && response.includes('再次')) {
      weight *= 1.4
    }
    
    weightedResponses.push({ response, weight })
  })
  
  // 根据权重排序
  weightedResponses.sort((a, b) => b.weight - a.weight)
  
  // 选择前5个权重最高的回应，然后随机选择一个
  const topResponses = weightedResponses.slice(0, 5).map(item => item.response)
  const randomResponse = topResponses[Math.floor(Math.random() * topResponses.length)]
  
  // 记录互动到记忆
  agent.memory.interactions.push({
    id: `interaction-${Date.now()}`,
    agentId: 'player',
    message: randomResponse,
    timestamp: Date.now(),
    score: Math.random() * 5 + 5, // 1-10分，默认7-10分
    scene: currentScene.value
  })
  
  // 限制记忆长度
  if (agent.memory.interactions.length > 20) {
    agent.memory.interactions = agent.memory.interactions.slice(-20)
  }
  
  // 更新最后互动时间
  agent.memory.lastInteraction = Date.now()
  
  // 分析偏好
  if (agent.memory.interactions.length > 3) {
    const socialInteractions = agent.memory.interactions.filter(int => 
      int.message.includes('聊聊') || int.message.includes('交流') || int.message.includes('朋友')
    )
    agent.memory.preferences.social = socialInteractions.length > agent.memory.interactions.length * 0.5
    
    const explorationInteractions = agent.memory.interactions.filter(int => 
      int.message.includes('探索') || int.message.includes('走走') || int.message.includes('看看')
    )
    agent.memory.preferences.exploration = explorationInteractions.length > agent.memory.interactions.length * 0.5
  }
  
  // 添加到最近相遇记录
  recentEncounters.value.unshift({
    id: `response-${Date.now()}-${agent.id}`,
    agentName: agent.name,
    time: new Date().toLocaleTimeString(),
    message: randomResponse,
    scene: getCurrentSceneName(),
    type: 'response'
  })
  
  // 限制最近相遇记录数量
  if (recentEncounters.value.length > 10) {
    recentEncounters.value.pop()
  }
  
  // 显示AI Agent回应的视觉效果
  createResponseEffect(agent.body.position.x, agent.body.position.z)
  
  // 更新AI Agent的社交状态
  agent.socialStatus = '回应中'
  
  // 基于性格的回应持续时间
  let responseDuration = 1000
  if (agent.mbti) {
    if (agent.mbti.startsWith('E')) {
      responseDuration = 1500 // 外向型回应时间更长
    } else if (agent.mbti.startsWith('I')) {
      responseDuration = 800 // 内向型回应时间更短
    }
  }
  
  setTimeout(() => {
    agent.socialStatus = '空闲'
  }, responseDuration)
  
  // 社交互动对能力的影响
  if (randomResponse.includes('聊聊') || randomResponse.includes('交流')) {
    agent.abilities.social = Math.min(100, agent.abilities.social + 1)
  }
  
  // 更新能力等级
  updateAbilityLevel(agent)
  
  // 检查是否可以获得新证书
  checkCertificateEligibility(agent)
  
  // 更新信用分数（社交互动是积极事件）
  updateCreditScore(agent, 'positive_social_interaction', 0.3)
}

// 创建信号发射的视觉效果
function createSignalEffect(x, z, strength) {
  // 创建信号波效果
  const signalGeometry = new THREE.RingGeometry(0.5, strength, 32)
  const signalMaterial = new THREE.MeshBasicMaterial({
    color: 0x4a90e2,
    transparent: true,
    opacity: 0.6,
    side: THREE.DoubleSide
  })
  
  const signalMesh = new THREE.Mesh(signalGeometry, signalMaterial)
  signalMesh.position.set(x, 0.1, z)
  signalMesh.rotation.x = -Math.PI / 2
  scene.add(signalMesh)
  
  // 动画效果
  let animationFrame
  let scale = 1
  let alpha = 0.6
  
  function animateSignal() {
    scale += 0.05
    alpha -= 0.02
    signalMesh.scale.set(scale, scale, scale)
    signalMaterial.opacity = alpha
    
    if (alpha > 0) {
      animationFrame = requestAnimationFrame(animateSignal)
    } else {
      scene.remove(signalMesh)
      cancelAnimationFrame(animationFrame)
    }
  }
  
  animateSignal()
}

// 创建AI Agent回应的视觉效果
function createResponseEffect(x, z) {
  // 创建回应粒子效果
  const particlesGeometry = new THREE.BufferGeometry()
  const particlesCount = 20
  
  const posArray = new Float32Array(particlesCount * 3)
  
  for (let i = 0; i < particlesCount * 3; i++) {
    posArray[i] = (Math.random() - 0.5) * 2
  }
  
  particlesGeometry.setAttribute('position', new THREE.BufferAttribute(posArray, 3))
  
  // 粒子材质
  const particlesMaterial = new THREE.PointsMaterial({
    size: 0.05,
    color: 0x96ceb4,
    transparent: true,
    opacity: 0.8
  })
  
  // 创建粒子系统
  const particlesMesh = new THREE.Points(particlesGeometry, particlesMaterial)
  particlesMesh.position.set(x, 0.75, z)
  scene.add(particlesMesh)
  
  // 动画效果
  let animationFrame
  let alpha = 1
  
  function animateParticles() {
    particlesMesh.rotation.y += 0.02
    alpha -= 0.02
    particlesMaterial.opacity = alpha
    
    if (alpha > 0) {
      animationFrame = requestAnimationFrame(animateParticles)
    } else {
      scene.remove(particlesMesh)
      cancelAnimationFrame(animationFrame)
    }
  }
  
  animateParticles()
}

// 获取能力名称
function getAbilityName(key) {
  const abilityNames = {
    social: '社交能力',
    technical: '技术能力',
    creativity: '创造力',
    problemSolving: '问题解决',
    leadership: '领导力'
  }
  return abilityNames[key] || key
}

// 获取相遇类型
function getEncounterType(type) {
  const encounterTypes = {
    'ai-to-ai': 'AI交流',
    'signal': '信号广播',
    'response': '信号回应'
  }
  return encounterTypes[type] || type
}

// 初始化NPC证书
function initializeCertificates(agent) {
  const certificateTypes = [
    {
      name: '社交能力证书',
      requirement: { ability: 'social', minScore: 80 },
      description: '证明持有者具有优秀的社交能力'
    },
    {
      name: '技术能力证书',
      requirement: { ability: 'technical', minScore: 80 },
      description: '证明持有者具有优秀的技术能力'
    },
    {
      name: '创造力证书',
      requirement: { ability: 'creativity', minScore: 80 },
      description: '证明持有者具有优秀的创造力'
    },
    {
      name: '问题解决能力证书',
      requirement: { ability: 'problemSolving', minScore: 80 },
      description: '证明持有者具有优秀的问题解决能力'
    },
    {
      name: '领导力证书',
      requirement: { ability: 'leadership', minScore: 80 },
      description: '证明持有者具有优秀的领导力'
    },
    {
      name: '全能型人才证书',
      requirement: { allAbilities: true, minAverageScore: 75 },
      description: '证明持有者在各方面都具有优秀的能力'
    }
  ]
  
  certificateTypes.forEach(certType => {
    let qualified = false
    
    if (certType.requirement.allAbilities) {
      // 检查所有能力的平均值
      const totalScore = agent.abilities.social + agent.abilities.technical + agent.abilities.creativity + agent.abilities.problemSolving + agent.abilities.leadership
      const averageScore = totalScore / 5
      qualified = averageScore >= certType.requirement.minAverageScore
    } else {
      // 检查特定能力
      qualified = agent.abilities[certType.requirement.ability] >= certType.requirement.minScore
    }
    
    if (qualified) {
      // 颁发证书
      agent.certificates.push({
        id: `cert-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        name: certType.name,
        description: certType.description,
        issuedDate: new Date().toISOString(),
        expiresDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString() // 1年有效期
      })
    }
  })
}

// 执行能力测试
function runAbilityTest(agent) {
  // 生成测试结果
  const testResult = {
    id: `test-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    date: new Date().toISOString(),
    scores: {
      social: Math.max(50, Math.min(100, agent.abilities.social + (Math.random() * 20 - 10))),
      technical: Math.max(50, Math.min(100, agent.abilities.technical + (Math.random() * 20 - 10))),
      creativity: Math.max(50, Math.min(100, agent.abilities.creativity + (Math.random() * 20 - 10))),
      problemSolving: Math.max(50, Math.min(100, agent.abilities.problemSolving + (Math.random() * 20 - 10))),
      leadership: Math.max(50, Math.min(100, agent.abilities.leadership + (Math.random() * 20 - 10)))
    }
  }
  
  // 计算总分和平均分
  const totalScore = Object.values(testResult.scores).reduce((sum, score) => sum + score, 0)
  testResult.totalScore = totalScore
  testResult.averageScore = totalScore / 5
  
  // 更新能力值（基于测试结果的轻微调整）
  for (const [ability, score] of Object.entries(testResult.scores)) {
    agent.abilities[ability] = Math.round((agent.abilities[ability] + score) / 2)
  }
  
  // 更新能力等级
  updateAbilityLevel(agent)
  
  // 检查是否可以颁发新证书
  checkCertificateEligibility(agent)
  
  // 添加到测试结果历史
  agent.testResults.unshift(testResult)
  
  // 限制测试结果历史数量
  if (agent.testResults.length > 10) {
    agent.testResults.pop()
  }
  
  return testResult
}

// 更新能力等级
function updateAbilityLevel(agent) {
  const totalScore = agent.abilities.social + agent.abilities.technical + agent.abilities.creativity + agent.abilities.problemSolving + agent.abilities.leadership
  const averageScore = totalScore / 5
  
  if (averageScore >= 90) {
    agent.abilityLevel = '专家'
  } else if (averageScore >= 80) {
    agent.abilityLevel = '高级'
  } else if (averageScore >= 60) {
    agent.abilityLevel = '中级'
  } else {
    agent.abilityLevel = '初级'
  }
}

// 检查证书资格
function checkCertificateEligibility(agent) {
  const certificateTypes = [
    {
      name: '社交能力证书',
      requirement: { ability: 'social', minScore: 80 },
      description: '证明持有者具有优秀的社交能力'
    },
    {
      name: '技术能力证书',
      requirement: { ability: 'technical', minScore: 80 },
      description: '证明持有者具有优秀的技术能力'
    },
    {
      name: '创造力证书',
      requirement: { ability: 'creativity', minScore: 80 },
      description: '证明持有者具有优秀的创造力'
    },
    {
      name: '问题解决能力证书',
      requirement: { ability: 'problemSolving', minScore: 80 },
      description: '证明持有者具有优秀的问题解决能力'
    },
    {
      name: '领导力证书',
      requirement: { ability: 'leadership', minScore: 80 },
      description: '证明持有者具有优秀的领导力'
    },
    {
      name: '全能型人才证书',
      requirement: { allAbilities: true, minAverageScore: 75 },
      description: '证明持有者在各方面都具有优秀的能力'
    }
  ]
  
  certificateTypes.forEach(certType => {
    // 检查是否已经拥有该证书
    const alreadyHasCertificate = agent.certificates.some(cert => cert.name === certType.name)
    if (alreadyHasCertificate) return
    
    let qualified = false
    
    if (certType.requirement.allAbilities) {
      // 检查所有能力的平均值
      const totalScore = agent.abilities.social + agent.abilities.technical + agent.abilities.creativity + agent.abilities.problemSolving + agent.abilities.leadership
      const averageScore = totalScore / 5
      qualified = averageScore >= certType.requirement.minAverageScore
    } else {
      // 检查特定能力
      qualified = agent.abilities[certType.requirement.ability] >= certType.requirement.minScore
    }
    
    if (qualified) {
      // 颁发证书
      agent.certificates.push({
        id: `cert-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        name: certType.name,
        description: certType.description,
        issuedDate: new Date().toISOString(),
        expiresDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString() // 1年有效期
      })
      
      // 更新信用分数（获得证书是积极事件）
      updateCreditScore(agent, 'earned_certificate', 1.0)
    }
  })
}

// 更新信用分数
function updateCreditScore(agent, eventType, impact) {
  // 计算信用分数变化
  let scoreChange = 0
  
  switch (eventType) {
    case 'positive_social_interaction':
      scoreChange = Math.floor(Math.random() * 5) + 1
      break
    case 'negative_social_interaction':
      scoreChange = -Math.floor(Math.random() * 10) - 1
      break
    case 'completed_task':
      scoreChange = Math.floor(Math.random() * 10) + 5
      break
    case 'failed_task':
      scoreChange = -Math.floor(Math.random() * 5) - 1
      break
    case 'earned_certificate':
      scoreChange = Math.floor(Math.random() * 15) + 10
      break
    case 'lost_certificate':
      scoreChange = -Math.floor(Math.random() * 15) - 5
      break
    default:
      scoreChange = 0
  }
  
  // 应用影响因子
  scoreChange = Math.round(scoreChange * impact)
  
  // 更新信用分数
  agent.creditScore = Math.max(300, Math.min(1000, agent.creditScore + scoreChange))
  
  // 更新信用等级
  updateCreditLevel(agent)
  
  // 添加到信用历史
  agent.creditHistory.unshift({
    id: `credit-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    date: new Date().toISOString(),
    eventType: eventType,
    scoreChange: scoreChange,
    newScore: agent.creditScore,
    description: getCreditEventDescription(eventType, scoreChange)
  })
  
  // 限制信用历史数量
  if (agent.creditHistory.length > 20) {
    agent.creditHistory.pop()
  }
}

// 更新信用等级
function updateCreditLevel(agent) {
  if (agent.creditScore >= 900) {
    agent.creditLevel = '优秀'
  } else if (agent.creditScore >= 750) {
    agent.creditLevel = '良好'
  } else if (agent.creditScore >= 600) {
    agent.creditLevel = '一般'
  } else {
    agent.creditLevel = '较差'
  }
}

// 获取信用事件描述
function getCreditEventDescription(eventType, scoreChange) {
  const descriptions = {
    'positive_social_interaction': scoreChange > 0 ? '积极的社交互动' : '社交互动',
    'negative_social_interaction': '消极的社交互动',
    'completed_task': '完成任务',
    'failed_task': '任务失败',
    'earned_certificate': '获得证书',
    'lost_certificate': '证书失效'
  }
  
  return descriptions[eventType] || '信用事件'
}

// 选择AI Agent
function selectAgent(agent) {
  selectedAgent.value = agent
}

// 从后端获取能力测试和证书数据
async function fetchAbilityDataFromBackend(npcId) {
  try {
    const response = await fetch(`http://localhost:1693/api/abilities/npc/${npcId}`)
    const data = await response.json()
    return data.abilityData
  } catch (error) {
    console.error('Failed to fetch ability data from backend:', error)
    return null
  }
}

// 从后端获取证书数据
async function fetchCertificatesFromBackend(npcId) {
  try {
    const response = await fetch(`http://localhost:1693/api/certificates/npc/${npcId}`)
    const data = await response.json()
    return data.certificates
  } catch (error) {
    console.error('Failed to fetch certificates from backend:', error)
    return []
  }
}

// 从后端获取商品数据
async function fetchProductsFromBackend() {
  try {
    const response = await fetch('http://localhost:1693/api/products')
    const data = await response.json()
    if (data.products) {
      products.value = data.products
    }
    return data.products
  } catch (error) {
    console.error('Failed to fetch products from backend:', error)
    return []
  }
}

// 从后端获取经济数据
async function fetchEconomicDataFromBackend() {
  try {
    // 假设当前NPC ID为1
    const response = await fetch('http://localhost:1691/api/economic/npc/1')
    const data = await response.json()
    if (data.economicData) {
      economicData.value = {
        balance: data.economicData.balance,
        income: data.economicData.income,
        expenses: data.economicData.expenses
      }
    }
    return data.economicData
  } catch (error) {
    console.error('Failed to fetch economic data from backend:', error)
    return null
  }
}

// 从后端获取天气数据
async function fetchWeatherDataFromBackend() {
  try {
    // 假设天气数据的API端点
    const response = await fetch('http://localhost:1693/api/weather')
    const data = await response.json()
    if (data.weather) {
      weatherData.value = data.weather
      // 更新天气图标
      updateWeatherIcon()
    }
    return data.weather
  } catch (error) {
    console.error('Failed to fetch weather data from backend:', error)
    return null
  }
}

// 获取天气图标
function getWeatherIcon(weatherType) {
  const iconMap = {
    '晴天': '☀️',
    '多云': '⛅',
    '阴天': '☁️',
    '雨天': '🌧️',
    '雪天': '❄️',
    '雾天': '🌫️',
    '雷雨': '⛈️'
  }
  return iconMap[weatherType] || '☀️'
}

// 更新天气图标
function updateWeatherIcon() {
  const weatherInfo = document.querySelector('.weather-info h4')
  if (weatherInfo) {
    const icon = getWeatherIcon(weatherData.value.currentWeather.type)
    weatherInfo.style.setProperty('--weather-icon', `"${icon}"`)
  }
}

// 更新季节样式
function updateSeasonStyle() {
  const weatherInfo = document.querySelector('.weather-info')
  if (weatherInfo) {
    // 移除所有季节类
    weatherInfo.classList.remove('spring', 'summer', 'autumn', 'winter')
    // 添加当前季节类
    const seasonMap = {
      '春季': 'spring',
      '夏季': 'summer',
      '秋季': 'autumn',
      '冬季': 'winter'
    }
    const seasonClass = seasonMap[weatherData.value.currentSeason]
    if (seasonClass) {
      weatherInfo.classList.add(seasonClass)
    }
  }
}

// 购买商品
async function buyProduct(agent, product) {
  if (!agent) {
    alert('请先选择一个AI Agent')
    return
  }
  
  try {
    // 调用后端API购买商品
    const npcId = agent.id.replace('npc-', '')
    const response = await fetch('http://localhost:1693/api/products/buy', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        npcId: parseInt(npcId),
        productId: product.id,
        quantity: 1
      })
    })
    
    const data = await response.json()
    if (data.success) {
      // 购买成功
      alert(`购买成功！\n${agent.name} 购买了 ${product.name}`)
      
      // 更新信用分数（购买商品是积极事件）
      updateCreditScore(agent, 'completed_task', 0.5)
      
      // 如果购买的是技能商品，更新AI Agent的能力
      if (product.category === '技能' && product.skillInfo) {
        if (product.subCategory === '技术') {
          agent.abilities.technical = Math.min(100, agent.abilities.technical + 10)
        } else if (product.subCategory === '社交') {
          agent.abilities.social = Math.min(100, agent.abilities.social + 10)
        } else if (product.subCategory === '创意') {
          agent.abilities.creativity = Math.min(100, agent.abilities.creativity + 10)
        } else if (product.subCategory === '思维') {
          agent.abilities.problemSolving = Math.min(100, agent.abilities.problemSolving + 10)
        } else if (product.subCategory === '管理') {
          agent.abilities.leadership = Math.min(100, agent.abilities.leadership + 10)
        }
        
        // 更新能力等级
        updateAbilityLevel(agent)
        
        // 检查是否可以获得新证书
        checkCertificateEligibility(agent)
      }
      
      // 重新获取经济数据，确保数据同步
      await fetchEconomicDataFromBackend()
    } else {
      // 购买失败
      alert(`购买失败：${data.error}`)
    }
  } catch (error) {
    console.error('Failed to buy product:', error)
    alert('购买失败，请稍后重试')
  }
}

// 对选中的AI Agent执行能力测试
async function runTestOnAgent(agent) {
  // 从后端获取能力数据
  const npcId = agent.id.replace('npc-', '')
  const abilityData = await fetchAbilityDataFromBackend(npcId)
  
  if (abilityData) {
    // 更新前端能力数据
    agent.abilities = abilityData.abilities
    agent.abilityLevel = abilityData.abilityLevel
    agent.testResults = abilityData.testResults || []
  }
  
  // 执行能力测试
  const testResult = runAbilityTest(agent)
  
  // 显示测试结果
  alert(`${agent.name} 的能力测试结果：\n` +
        `社交能力: ${testResult.scores.social}\n` +
        `技术能力: ${testResult.scores.technical}\n` +
        `创造力: ${testResult.scores.creativity}\n` +
        `问题解决: ${testResult.scores.problemSolving}\n` +
        `领导力: ${testResult.scores.leadership}\n` +
        `总分: ${testResult.totalScore}\n` +
        `平均分: ${testResult.averageScore.toFixed(2)}\n` +
        `能力等级: ${agent.abilityLevel}`)
  
  // 更新信用分数（执行能力测试是积极事件）
  updateCreditScore(agent, 'completed_task', 0.8)
}
</script>

<style scoped>
.three-d-scene {
  padding: 20px;
  background-color: #f5f5f5;
  border-radius: 8px;
}

.scene-container {
  display: flex;
  gap: 20px;
  margin-top: 20px;
  height: 600px;
}

/* 左侧场景列表 */
.scene-list {
  width: 250px;
  padding: 20px;
  background-color: #ffffff;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  overflow-y: auto;
}

.scene-list h3 {
  margin-top: 0;
  color: #333;
  margin-bottom: 15px;
}

.scene-items {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.scene-item {
  padding: 15px;
  background-color: #f9f9f9;
  border-radius: 6px;
  border: 1px solid #e0e0e0;
  cursor: pointer;
  transition: all 0.3s ease;
}

.scene-item:hover {
  background-color: #f0f0f0;
  border-color: #d0d0d0;
  transform: translateY(-2px);
}

.scene-item.active {
  background-color: #e3f2fd;
  border-color: #2196f3;
}

.scene-item h4 {
  margin: 0 0 5px 0;
  color: #333;
  font-size: 14px;
}

.scene-item p {
  margin: 0;
  font-size: 12px;
  color: #666;
  line-height: 1.3;
}

/* 中央3D场景 */
.canvas-container {
  flex: 1;
  min-width: 400px;
  border: 1px solid #ddd;
  border-radius: 6px;
  overflow: hidden;
}

/* 右侧控制面板 */
.controls {
  width: 250px;
  padding: 20px;
  background-color: #ffffff;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  overflow-y: auto;
}

.controls h3 {
  margin-top: 0;
  color: #333;
}

.controls p {
  margin: 8px 0;
  color: #555;
  font-size: 14px;
}

.controls input {
  width: 100%;
  padding: 10px;
  margin: 10px 0;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 16px;
}

.npc-info {
  margin-top: 20px;
  padding: 15px;
  background-color: #f9f9f9;
  border-radius: 6px;
  border: 1px solid #e0e0e0;
}

.npc-info h4 {
  margin-top: 0;
  color: #333;
  font-size: 14px;
}

.npc-info p {
  margin: 5px 0;
  font-size: 13px;
  color: #666;
}

.current-scene-info {
  margin-top: 20px;
  padding: 15px;
  background-color: #e8f5e8;
  border-radius: 6px;
  border: 1px solid #c8e6c9;
}

.current-scene-info h4 {
  margin-top: 0;
  color: #2e7d32;
  font-size: 14px;
}

.current-scene-info p {
  margin: 5px 0;
  font-size: 13px;
  color: #2e7d32;
  font-weight: 500;
}

/* 经济系统信息样式 */
.economic-info {
  margin-top: 20px;
  padding: 15px;
  background-color: #e3f2fd;
  border-radius: 6px;
  border: 1px solid #bbdefb;
  transition: all 0.3s ease;
}

.economic-info:hover {
  box-shadow: 0 4px 8px rgba(21, 101, 192, 0.1);
  transform: translateY(-2px);
}

.economic-info h4 {
  margin-top: 0;
  color: #1565c0;
  font-size: 14px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.economic-info h4::before {
  content: '💰';
  font-size: 16px;
  animation: bounce 2s infinite;
}

.economic-info p {
  margin: 8px 0;
  font-size: 13px;
  color: #1565c0;
  transition: all 0.3s ease;
  padding: 5px 0;
  border-bottom: 1px solid rgba(187, 222, 251, 0.3);
}

.economic-info p:last-child {
  border-bottom: none;
}

.economic-info p:hover {
  color: #0d47a1;
  transform: translateX(5px);
}

@keyframes bounce {
  0%, 20%, 50%, 80%, 100% {
    transform: translateY(0);
  }
  40% {
    transform: translateY(-3px);
  }
  60% {
    transform: translateY(-2px);
  }
}

/* 天气和季节信息样式 */
.weather-info {
  margin-top: 20px;
  padding: 15px;
  background-color: #fff8e1;
  border-radius: 6px;
  border: 1px solid #ffecb3;
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
}

.weather-info::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: linear-gradient(45deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0) 100%);
  z-index: 0;
}

.weather-info:hover {
  box-shadow: 0 4px 8px rgba(245, 124, 0, 0.1);
  transform: translateY(-2px);
}

.weather-info h4 {
  margin-top: 0;
  color: #f57c00;
  font-size: 14px;
  display: flex;
  align-items: center;
  gap: 8px;
  position: relative;
  z-index: 1;
}

.weather-info h4::before {
  content: '☀️';
  font-size: 16px;
  animation: float 3s ease-in-out infinite;
}

.weather-info p {
  margin: 8px 0;
  font-size: 13px;
  color: #f57c00;
  transition: all 0.3s ease;
  padding: 5px 0;
  border-bottom: 1px solid rgba(255, 236, 179, 0.3);
  position: relative;
  z-index: 1;
}

.weather-info p:last-child {
  border-bottom: none;
}

.weather-info p:hover {
  color: #ef6c00;
  transform: translateX(5px);
}

/* 天气图标映射 */
.weather-icon {
  font-size: 20px;
  margin-right: 8px;
}

/* 季节背景效果 */
.weather-info.spring {
  background-color: #e8f5e8;
  border-color: #c8e6c9;
}

.weather-info.summer {
  background-color: #e3f2fd;
  border-color: #bbdefb;
}

.weather-info.autumn {
  background-color: #fff3e0;
  border-color: #ffcc80;
}

.weather-info.winter {
  background-color: #f3e5f5;
  border-color: #e1bee7;
}

@keyframes float {
  0%, 100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-5px);
  }
}

/* 温度变化动画 */
.temperature-change {
  animation: pulse 1s ease-in-out;
}

@keyframes pulse {
  0% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.05);
    color: #ff5722;
  }
  100% {
    transform: scale(1);
  }
}

/* 最近相遇记录样式 */
.encounter-info {
  margin-top: 20px;
  padding: 15px;
  background-color: #f9f9f9;
  border-radius: 6px;
  border: 1px solid #e0e0e0;
}

.encounter-info h4 {
  margin-top: 0;
  color: #333;
  font-size: 14px;
}

.encounter-list {
  max-height: 300px;
  overflow-y: auto;
  margin-top: 10px;
}

.encounter-item {
  padding: 12px;
  margin-bottom: 10px;
  background: #ffffff;
  border-radius: 4px;
  border-left: 4px solid #4a90e2;
  transition: all 0.3s ease;
  box-shadow: 0 1px 3px rgba(0,0,0,0.05);
}

.encounter-item:hover {
  transform: translateX(5px);
  box-shadow: 0 2px 6px rgba(0,0,0,0.1);
}

.encounter-item.ai-to-ai {
  border-left-color: #96ceb4;
  background: #f0f9f0;
}

.encounter-item[data-type="signal"] {
  border-left-color: #ff9800;
  background: #fff3e0;
}

.encounter-item[data-type="response"] {
  border-left-color: #4caf50;
  background: #e8f5e8;
}

.agent-name {
  font-weight: bold;
  margin: 0 0 5px 0;
  color: #333;
  font-size: 13px;
}

.encounter-time {
  font-size: 11px;
  color: #666;
  margin: 0 0 8px 0;
}

.encounter-message {
  margin: 0 0 5px 0;
  color: #444;
  line-height: 1.3;
  font-size: 12px;
}

.encounter-type {
  font-size: 10px;
  color: #96ceb4;
  font-weight: bold;
  margin: 0;
  text-align: right;
}

/* 滚动条样式 */
.encounter-list::-webkit-scrollbar {
  width: 6px;
}

.encounter-list::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 3px;
}

.encounter-list::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 3px;
}

.encounter-list::-webkit-scrollbar-thumb:hover {
  background: #a1a1a1;
}

/* 社交统计样式 */
.social-stats {
  margin-top: 20px;
  padding: 15px;
  background-color: #f3e5f5;
  border-radius: 6px;
  border: 1px solid #e1bee7;
}

.social-stats h3 {
  margin-top: 0;
  color: #6a1b9a;
  font-size: 14px;
}

.social-stats p {
  margin: 5px 0;
  font-size: 13px;
  color: #4a148c;
}

/* NPC能力与证书样式 */
.npc-abilities {
  margin-top: 20px;
  padding: 15px;
  background-color: #f0f4f8;
  border-radius: 6px;
  border: 1px solid #d1d9e0;
}

.npc-abilities h4 {
  margin-top: 0;
  color: #2c3e50;
  font-size: 14px;
}

.agent-details h5 {
  margin: 0 0 10px 0;
  color: #2c3e50;
  font-size: 13px;
}

.abilities-list {
  margin-bottom: 15px;
}

.abilities-list p {
  margin: 3px 0;
  font-size: 12px;
  color: #4a5568;
}

.test-button {
  background-color: #4a90e2;
  color: white;
  border: none;
  padding: 8px 12px;
  border-radius: 4px;
  font-size: 12px;
  cursor: pointer;
  margin-bottom: 15px;
  transition: background-color 0.3s ease;
}

.test-button:hover {
  background-color: #357abd;
}

.certificates-list {
  margin-bottom: 15px;
}

.certificates-list h6 {
  margin: 0 0 8px 0;
  color: #2c3e50;
  font-size: 12px;
}

.certificate-item {
  background-color: #ffffff;
  padding: 8px;
  border-radius: 4px;
  margin-bottom: 8px;
  border-left: 3px solid #4caf50;
}

.certificate-item p {
  margin: 2px 0;
  font-size: 11px;
  color: #4a5568;
}

.certificate-desc {
  font-size: 10px !important;
  color: #718096 !important;
}

.credit-info {
  margin-top: 10px;
}

.credit-info h6 {
  margin: 0 0 5px 0;
  color: #2c3e50;
  font-size: 12px;
}

.credit-info p {
  margin: 3px 0;
  font-size: 12px;
  color: #4a5568;
}

/* AI Agent列表样式 */
.agent-list {
  margin-top: 20px;
  padding: 15px;
  background-color: #f9f9f9;
  border-radius: 6px;
  border: 1px solid #e0e0e0;
}

.agent-list h4 {
  margin-top: 0;
  color: #333;
  font-size: 14px;
}

.agent-items {
  max-height: 200px;
  overflow-y: auto;
  margin-top: 10px;
}

.agent-item {
  padding: 10px;
  margin-bottom: 8px;
  background-color: #ffffff;
  border-radius: 4px;
  border: 1px solid #e0e0e0;
  cursor: pointer;
  transition: all 0.3s ease;
}

.agent-item:hover {
  background-color: #f0f0f0;
  transform: translateY(-1px);
}

.agent-item.active {
  background-color: #e3f2fd;
  border-color: #2196f3;
}

.agent-item p {
  margin: 2px 0;
  font-size: 12px;
  color: #333;
}

.agent-status {
  font-size: 11px !important;
  color: #666 !important;
}

/* 滚动条样式 */
.agent-items::-webkit-scrollbar {
  width: 6px;
}

.agent-items::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 3px;
}

.agent-items::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 3px;
}

.agent-items::-webkit-scrollbar-thumb:hover {
  background: #a1a1a1;
}

/* 响应式设计 */
@media (max-width: 1200px) {
  .scene-container {
    flex-direction: column;
    height: auto;
  }
  
  .scene-list {
    width: 100%;
    order: 1;
  }
  
  .canvas-container {
    width: 100%;
    min-width: unset;
    height: 500px;
    order: 2;
  }
  
  .controls {
    width: 100%;
    order: 3;
  }
}

@media (max-width: 768px) {
  .canvas-container {
    height: 400px;
  }
}
</style>