<template>
  <div class="app">
    <header class="app-header">
      <h1>Mininpc - AI NPC家园</h1>
      <div class="header-actions">
        <button @click="toggleSidebar" class="sidebar-toggle">
          {{ sidebarOpen ? '关闭菜单' : '打开菜单' }}
        </button>
      </div>
    </header>
    
    <div class="app-content">
      <aside class="sidebar" :class="{ closed: !sidebarOpen }">
        <nav class="sidebar-nav">
          <!-- 核心功能 -->
          <div class="nav-section core">
            <h3>核心系统</h3>
            <ul>
              <li><button @click="switchScene('ai-center')" class="core-btn">AI控制中心</button></li>
              <li><button @click="switchScene('social')" class="core-btn">NPC社交系统</button></li>
              <li><button @click="switchScene('growth')" class="core-btn">NPC成长系统</button></li>
              <li><button @click="switchScene('office')" class="core-btn">办公室场景</button></li>
              <li><button @click="switchScene('home')" class="core-btn">家的场景</button></li>
              <li><button @click="switchScene('mall')" class="core-btn">商场场景</button></li>
              <li><button @click="switchScene('economy')" class="core-btn">经济系统</button></li>
              <li><button @click="switchScene('city-planning')" class="core-btn">智能城市规划</button></li>
              <li><button @click="switchScene('ai-chat')" class="core-btn">AI交流中心</button></li>
              <li><button @click="switchScene('account')" class="core-btn">AI账号体系</button></li>
            </ul>
          </div>
          
          <!-- 更多功能 -->
          <div class="nav-section">
            <h3>更多系统</h3>
            <ul>
              <li><button @click="switchScene('ai-agents')">AI Agent管理</button></li>
              <li><button @click="switchScene('info-exchange')">信息交换</button></li>
              <li><button @click="switchScene('memory')">记忆系统</button></li>
              <li><button @click="switchScene('tasks')">任务系统</button></li>
              <li><button @click="switchScene('entertainment')">娱乐中心</button></li>
              <li><button @click="switchScene('party')">派对场所</button></li>
              <li><button @click="switchScene('shopping')">购物系统</button></li>
              <li><button @click="switchScene('entertainment-system')">娱乐系统</button></li>
              <li><button @click="switchScene('party-system')">派对系统</button></li>
              <li><button @click="switchScene('weather')">天气系统</button></li>
              <li><button @click="switchScene('family')">家庭系统</button></li>
              <li><button @click="switchScene('eco-city')">智能生态城市</button></li>
              <li><button @click="switchScene('identity')">数字身份系统</button></li>
              <li><button @click="switchScene('three-d')">3D房间场景</button></li>
              <li><button @click="switchScene('bci')">脑机接口技术</button></li>
              <li><button @click="switchScene('cross-species')">跨物种交流系统</button></li>
              <li><button @click="switchScene('traffic')">智能城市交通系统</button></li>
              <li><button @click="switchScene('medical')">智能医疗系统</button></li>
              <li><button @click="switchScene('collaboration')">智能协作系统</button></li>
            </ul>
          </div>
        </nav>
      </aside>
      
      <main class="main-content">
        <div class="scene-container">
          <!-- 办公室场景 -->
          <div v-if="currentScene === 'office'" class="office-scene">
            <h2>办公室场景</h2>
            <div class="scene-description">
              <p>一个现代化的办公场所，有多个工位和会议室，NPC们在这里工作和交流。</p>
              <div class="scene-facilities">
                <h3>设施</h3>
                <ul>
                  <li>工位</li>
                  <li>会议室</li>
                  <li>茶水间</li>
                  <li>休息区</li>
                </ul>
              </div>
            </div>
            <div class="npcs">
              <div v-for="npc in npcs" :key="npc.id" class="npc">
                <div class="npc-info">
                  <h3>{{ npc.name }}</h3>
                  <p>{{ npc.job }}</p>
                  <p>{{ npc.status }}</p>
                  <div class="npc-stats">
                    <span>精力: {{ npc.energy }}</span>
                    <span>快乐: {{ npc.happiness }}</span>
                    <span>饥饿: {{ npc.hunger }}</span>
                    <span>社交: {{ npc.social }}</span>
                  </div>
                  <button @click="generateBehavior(npc.id, 'office')">生成新行为</button>
                </div>
              </div>
            </div>
          </div>
          
          <!-- 家的场景 -->
          <div v-else-if="currentScene === 'home'" class="home-scene">
            <h2>家的场景</h2>
            <div class="scene-description">
              <p>NPC们居住的地方，有多个公寓，NPC们在这里休息和生活。</p>
              <div class="scene-facilities">
                <h3>设施</h3>
                <ul>
                  <li>公寓</li>
                  <li>健身房</li>
                  <li>花园</li>
                  <li>便利店</li>
                </ul>
              </div>
            </div>
            <div class="npcs">
              <div v-for="npc in npcs" :key="npc.id" class="npc">
                <div class="npc-info">
                  <h3>{{ npc.name }}</h3>
                  <p>{{ npc.activity }}</p>
                  <div class="npc-stats">
                    <span>精力: {{ npc.energy }}</span>
                    <span>快乐: {{ npc.happiness }}</span>
                    <span>饥饿: {{ npc.hunger }}</span>
                    <span>社交: {{ npc.social }}</span>
                  </div>
                  <button @click="generateBehavior(npc.id, 'home')">生成新行为</button>
                </div>
              </div>
            </div>
          </div>
          
          <!-- 社交系统场景 -->
          <div v-else-if="currentScene === 'social'" class="social-scene">
            <h2>社交系统</h2>
            <div class="social-content">
              <div class="social-relations">
                <h3>社交关系</h3>
                <div v-if="socialRelations.length > 0" class="relations-list">
                  <div v-for="relation in socialRelations" :key="relation.id" class="relation-item">
                    <div class="relation-header">
                      <span>{{ getNpcName(relation.npcId1) }} 和 {{ getNpcName(relation.npcId2) }}</span>
                      <span class="relationship">{{ relation.relationship }}</span>
                      <span class="intimacy">亲密度: {{ relation.intimacy }}</span>
                    </div>
                    <div class="interactions">
                      <h4>互动历史</h4>
                      <div v-for="interaction in (relation.interactions || [])" :key="interaction.id" class="interaction-item">
                        <span class="interaction-type">{{ interaction.type }}</span>
                        <span class="interaction-content">{{ interaction.content }}</span>
                        <span class="interaction-time">{{ formatTime(interaction.timestamp) }}</span>
                      </div>
                    </div>
                    <div class="generate-interaction">
                      <h4>生成新互动</h4>
                      <select v-model="selectedInteractionType">
                        <option value="对话">对话</option>
                        <option value="合作">合作</option>
                        <option value="冲突">冲突</option>
                      </select>
                      <button @click="generateInteraction(relation.npcId1, relation.npcId2, selectedInteractionType)">生成互动</button>
                    </div>
                  </div>
                </div>
                <div v-else class="no-relations">
                  <p>暂无社交关系</p>
                </div>
              </div>
            </div>
          </div>
          
          <!-- 成长系统场景 -->
          <div v-else-if="currentScene === 'growth'" class="growth-scene">
            <h2>成长系统</h2>
            <div class="growth-content">
              <div class="npc-selection">
                <h3>选择NPC</h3>
                <select v-model="selectedNpcId" @change="fetchNpcGrowth">
                  <option v-for="npc in npcs" :key="npc.id" :value="npc.id">{{ npc.name }}</option>
                </select>
              </div>
              <div v-if="selectedNpcGrowth" class="npc-growth">
                <div class="growth-header">
                  <h3>{{ getNpcName(selectedNpcId) }}的成长数据</h3>
                  <div class="level-info">
                    <span>等级: {{ selectedNpcGrowth.level }}</span>
                    <span>经验值: {{ selectedNpcGrowth.experience }} / {{ selectedNpcGrowth.level * 100 }}</span>
                  </div>
                </div>
                <div class="update-experience">
                  <h4>更新经验值</h4>
                  <input type="number" v-model.number="experienceAmount" placeholder="输入经验值" min="1">
                  <button @click="updateExperience(selectedNpcId, experienceAmount)">更新经验值</button>
                </div>
                <div class="skills">
                  <h4>技能</h4>
                  <div class="skills-list" v-if="selectedNpcGrowth && selectedNpcGrowth.skills">
                    <div v-for="skill in (selectedNpcGrowth && selectedNpcGrowth.skills) ? selectedNpcGrowth.skills : []" :key="skill.name" class="skill-item">
                      <div class="skill-header">
                        <span>{{ skill.name }}</span>
                        <span>等级: {{ skill.level }}</span>
                        <span>经验值: {{ skill.experience }} / {{ skill.level * 50 }}</span>
                      </div>
                      <div class="update-skill-experience">
                        <input type="number" v-model.number="skillExperienceAmount" placeholder="输入技能经验值" min="1">
                        <button @click="updateSkillExperience(selectedNpcId, skill.name, skillExperienceAmount)">更新技能经验值</button>
                      </div>
                    </div>
                  </div>
                  <div class="add-skill">
                    <h4>添加新技能</h4>
                    <input type="text" v-model="newSkillName" placeholder="输入技能名称">
                    <button @click="addSkill(selectedNpcId, newSkillName)">添加技能</button>
                  </div>
                </div>
                <div class="achievements">
                  <h4>成就</h4>
                  <div class="achievements-list">
                    <div v-if="selectedNpcGrowth && selectedNpcGrowth.achievements" v-for="achievement in (selectedNpcGrowth && selectedNpcGrowth.achievements) ? selectedNpcGrowth.achievements : []" :key="achievement.id" class="achievement-item">
                      <span class="achievement-name">{{ achievement.name }}</span>
                      <span class="achievement-description">{{ achievement.description }}</span>
                      <span class="achievement-time">{{ formatTime(achievement.timestamp) }}</span>
                    </div>
                  </div>
                </div>
              </div>
              <div v-else class="no-growth-data">
                <p>请选择一个NPC查看成长数据</p>
              </div>
            </div>
          </div>
          
          <!-- 任务系统场景 -->
          <div v-else-if="currentScene === 'tasks'" class="tasks-scene">
            <h2>任务系统</h2>
            <div class="tasks-content">
              <div class="npc-selection">
                <h3>选择NPC查看任务</h3>
                <select v-model="selectedTaskNpcId" @change="fetchNpcTasks">
                  <option v-for="npc in npcs" :key="npc.id" :value="npc.id">{{ npc.name }}</option>
                </select>
              </div>
              <div class="tasks-list">
                <h3>任务列表</h3>
                <div v-if="npcTasks.length > 0" class="tasks-grid">
                  <div v-for="task in npcTasks" :key="task.id" class="task-item" :class="task.status">
                    <div class="task-header">
                      <h4>{{ task.title }}</h4>
                      <span class="task-status">{{ getStatusText(task.status) }}</span>
                    </div>
                    <div class="task-details">
                      <p>{{ task.description }}</p>
                      <div class="task-meta">
                        <span>截止日期: {{ formatDate(task.dueDate) }}</span>
                        <span>优先级: {{ getPriorityText(task.priority) }}</span>
                      </div>
                    </div>
                    <div class="task-rewards">
                      <h5>奖励</h5>
                      <span>经验值: {{ task.rewards && task.rewards.experience || 0 }}</span>
                      <div v-if="task.rewards && task.rewards.skills && task.rewards.skills.length > 0">
                        <span>技能经验:</span>
                        <ul>
                          <li v-for="skill in task.rewards.skills" :key="skill.name">{{ skill.name }}: {{ skill.experience }}</li>
                        </ul>
                      </div>
                    </div>
                    <div class="task-actions">
                      <select v-model="taskStatusMap[task.id]" @change="updateTaskStatus(task.id, taskStatusMap[task.id])">
                        <option value="pending">待开始</option>
                        <option value="in_progress">进行中</option>
                        <option value="completed">已完成</option>
                      </select>
                    </div>
                  </div>
                </div>
                <div v-else class="no-tasks">
                  <p>暂无任务</p>
                </div>
              </div>
            </div>
          </div>
          
          <!-- 商场场景 -->
          <div v-else-if="currentScene === 'mall'" class="mall-scene">
            <h2>商场场景</h2>
            <div class="scene-description">
              <p>一个大型购物中心，有各种商店和娱乐设施，NPC们在这里购物和休闲。</p>
              <div class="scene-facilities">
                <h3>设施</h3>
                <ul>
                  <li>服装店</li>
                  <li>餐厅</li>
                  <li>电影院</li>
                  <li>游戏厅</li>
                  <li>咖啡厅</li>
                </ul>
              </div>
            </div>
            <div class="npcs">
              <div v-for="npc in npcs.filter(n => n.office === '信息中心' || n.office === '商场办公室')" :key="npc.id" class="npc">
                <div class="npc-info">
                  <h3>{{ npc.name }}</h3>
                  <p>{{ npc.job }}</p>
                  <p>{{ npc.status }}</p>
                  <div class="npc-stats">
                    <span>精力: {{ npc.energy }}</span>
                    <span>快乐: {{ npc.happiness }}</span>
                    <span>饥饿: {{ npc.hunger }}</span>
                    <span>社交: {{ npc.social }}</span>
                  </div>
                  <button @click="generateBehavior(npc.id, 'mall')">生成新行为</button>
                </div>
              </div>
            </div>
          </div>
          
          <!-- 娱乐中心场景 -->
          <div v-else-if="currentScene === 'entertainment'" class="entertainment-scene">
            <h2>娱乐中心场景</h2>
            <div class="scene-description">
              <p>一个综合性娱乐场所，有各种休闲活动，NPC们在这里放松和娱乐。</p>
              <div class="scene-facilities">
                <h3>设施</h3>
                <ul>
                  <li>健身房</li>
                  <li>游泳池</li>
                  <li>保龄球馆</li>
                  <li>KTV</li>
                </ul>
              </div>
            </div>
            <div class="npcs">
              <div v-for="npc in npcs" :key="npc.id" class="npc">
                <div class="npc-info">
                  <h3>{{ npc.name }}</h3>
                  <p>{{ npc.activity }}</p>
                  <div class="npc-stats">
                    <span>精力: {{ npc.energy }}</span>
                    <span>快乐: {{ npc.happiness }}</span>
                    <span>饥饿: {{ npc.hunger }}</span>
                    <span>社交: {{ npc.social }}</span>
                  </div>
                  <button @click="generateBehavior(npc.id, 'entertainment')">生成新行为</button>
                </div>
              </div>
            </div>
          </div>
          
          <!-- 派对场所场景 -->
          <div v-else-if="currentScene === 'party'" class="party-scene">
            <h2>派对场所场景</h2>
            <div class="scene-description">
              <p>一个专门用于聚会和派对的场所，NPC们在这里举办和参加各种派对。</p>
              <div class="scene-facilities">
                <h3>设施</h3>
                <ul>
                  <li>派对房间</li>
                  <li>酒吧</li>
                  <li>舞池</li>
                  <li>休息区</li>
                </ul>
              </div>
            </div>
            <div class="npcs">
              <div v-for="npc in npcs.filter(n => n.social > 50)" :key="npc.id" class="npc">
                <div class="npc-info">
                  <h3>{{ npc.name }}</h3>
                  <p>{{ npc.activity }}</p>
                  <div class="npc-stats">
                    <span>精力: {{ npc.energy }}</span>
                    <span>快乐: {{ npc.happiness }}</span>
                    <span>饥饿: {{ npc.hunger }}</span>
                    <span>社交: {{ npc.social }}</span>
                  </div>
                  <button @click="generateBehavior(npc.id, 'party')">生成新行为</button>
                </div>
              </div>
            </div>
          </div>
          
          <!-- 购物系统场景 -->
          <div v-else-if="currentScene === 'shopping'" class="shopping-scene">
            <h2>购物系统</h2>
            <div class="shopping-content">
              <div class="npc-selection">
                <h3>选择NPC</h3>
                <select v-model="selectedShoppingNpcId">
                  <option v-for="npc in npcs" :key="npc.id" :value="npc.id">{{ npc.name }}</option>
                </select>
              </div>
              <div class="products-list">
                <h3>商品列表</h3>
                <div v-if="products.length > 0" class="products-grid">
                  <div v-for="product in products" :key="product.id" class="product-item">
                    <h4>{{ product.name }}</h4>
                    <p>{{ product.category }}</p>
                    <p>{{ product.description }}</p>
                    <p class="product-price">价格: {{ product.price }}元</p>
                    <p class="product-stock">库存: {{ product.stock }}</p>
                    <div class="purchase-actions">
                      <input type="number" v-model.number="purchaseQuantities[product.id]" placeholder="数量" min="1" max="product.stock">
                      <button @click="purchaseProduct(selectedShoppingNpcId, product.id, purchaseQuantities[product.id])">购买</button>
                    </div>
                  </div>
                </div>
                <div v-else class="no-products">
                  <p>暂无商品</p>
                </div>
              </div>
              <div class="shopping-records">
                <h3>购物记录</h3>
                <div v-if="shoppingRecords.length > 0" class="records-list">
                  <div v-for="record in shoppingRecords" :key="record.id" class="record-item">
                    <span>{{ record.productName }}</span>
                    <span>数量: {{ record.quantity }}</span>
                    <span>总价: {{ record.totalPrice }}元</span>
                    <span>{{ formatTime(record.timestamp) }}</span>
                  </div>
                </div>
                <div v-else class="no-records">
                  <p>暂无购物记录</p>
                </div>
              </div>
            </div>
          </div>
          
          <!-- 娱乐系统场景 -->
          <div v-else-if="currentScene === 'entertainment-system'" class="entertainment-system-scene">
            <h2>娱乐系统</h2>
            <div class="entertainment-content">
              <div class="npc-selection">
                <h3>选择NPC</h3>
                <select v-model="selectedEntertainmentNpcId">
                  <option v-for="npc in npcs" :key="npc.id" :value="npc.id">{{ npc.name }}</option>
                </select>
              </div>
              <div class="activities-list">
                <h3>娱乐活动列表</h3>
                <div v-if="activities.length > 0" class="activities-grid">
                  <div v-for="activity in activities" :key="activity.id" class="activity-item">
                    <h4>{{ activity.name }}</h4>
                    <p>{{ activity.type }}</p>
                    <p>{{ activity.description }}</p>
                    <p>时长: {{ activity.duration }}分钟</p>
                    <p>价格: {{ activity.price }}元</p>
                    <p>地点: {{ activity.location }}</p>
                    <button @click="participateActivity(selectedEntertainmentNpcId, activity.id)">参与</button>
                  </div>
                </div>
                <div v-else class="no-activities">
                  <p>暂无娱乐活动</p>
                </div>
              </div>
              <div class="entertainment-records">
                <h3>娱乐记录</h3>
                <div v-if="entertainmentRecords.length > 0" class="records-list">
                  <div v-for="record in entertainmentRecords" :key="record.id" class="record-item">
                    <span>{{ record.activityName }}</span>
                    <span>{{ formatTime(record.timestamp) }}</span>
                  </div>
                </div>
                <div v-else class="no-records">
                  <p>暂无娱乐记录</p>
                </div>
              </div>
            </div>
          </div>
          
          <!-- 派对系统场景 -->
          <div v-else-if="currentScene === 'party-system'" class="party-system-scene">
            <h2>派对系统</h2>
            <div class="party-content">
              <div class="parties-list">
                <h3>派对列表</h3>
                <div v-if="parties.length > 0" class="parties-grid">
                  <div v-for="party in parties" :key="party.id" class="party-item">
                    <h4>{{ party.title }}</h4>
                    <p>{{ party.description }}</p>
                    <p>组织者: {{ getNpcName(party.organizer) }}</p>
                    <p>日期: {{ formatDate(party.date) }}</p>
                    <p>地点: {{ party.location }}</p>
                    <p>主题: {{ party.theme }}</p>
                    <p>参与者: {{ party.attendees.map(id => getNpcName(id)).join(', ') }}</p>
                    <button @click="joinParty(party.id, selectedPartyNpcId)">参加派对</button>
                  </div>
                </div>
                <div v-else class="no-parties">
                  <p>暂无派对</p>
                </div>
              </div>
              <div class="create-party">
                <h3>创建派对</h3>
                <div class="party-form">
                  <input type="text" v-model="newParty.title" placeholder="派对标题">
                  <input type="text" v-model="newParty.description" placeholder="派对描述">
                  <select v-model="newParty.organizer">
                    <option v-for="npc in npcs" :key="npc.id" :value="npc.id">{{ npc.name }}</option>
                  </select>
                  <input type="datetime-local" v-model="newParty.date">
                  <input type="text" v-model="newParty.location" placeholder="地点">
                  <input type="text" v-model="newParty.theme" placeholder="主题">
                  <button @click="createParty">创建派对</button>
                </div>
              </div>
            </div>
          </div>
          
          <!-- 信息交换系统场景 -->
          <div v-else-if="currentScene === 'info-exchange'" class="info-exchange-scene">
            <h2>信息交换系统</h2>
            <div class="info-exchange-content">
              <div class="info-npc">
                <h3>信息交换员: 赵六</h3>
                <p>友善、记忆力强、善于倾听</p>
                <p>MBTI: INFJ</p>
                <p>爱好: 写作、研究心理学、记录故事</p>
              </div>
              <div class="memory-section">
                <h3>对话记忆</h3>
                <div v-if="infoMemory && infoMemory.conversations && infoMemory.conversations.length > 0" class="conversations-list">
                  <div v-for="conv in (infoMemory && infoMemory.conversations) ? infoMemory.conversations : []" :key="conv.id" class="conversation-item">
                    <span>{{ getNpcName(conv.npcId) }}</span>
                    <p>{{ conv.content }}</p>
                    <span>{{ formatTime(conv.timestamp) }}</span>
                  </div>
                </div>
                <div v-else class="no-conversations">
                  <p>暂无对话记忆</p>
                </div>
              </div>
              <div class="ideas-section">
                <h3>收集的想法</h3>
                <div v-if="infoMemory && infoMemory.ideas && infoMemory.ideas.length > 0" class="ideas-list">
                  <div v-for="idea in (infoMemory && infoMemory.ideas) ? infoMemory.ideas : []" :key="idea.id" class="idea-item">
                    <span>{{ getNpcName(idea.npcId) }}</span>
                    <p>{{ idea.content }}</p>
                    <span>{{ formatTime(idea.timestamp) }}</span>
                  </div>
                </div>
                <div v-else class="no-ideas">
                  <p>暂无收集的想法</p>
                </div>
              </div>
            </div>
          </div>
          
          <!-- 记忆系统场景 -->
          <div v-else-if="currentScene === 'memory'" class="memory-scene">
            <h2>记忆系统</h2>
            <div class="memory-content">
              <div class="npc-selection">
                <h3>选择NPC</h3>
                <select v-model="selectedMemoryNpcId" @change="fetchNpcMemory">
                  <option v-for="npc in npcs" :key="npc.id" :value="npc.id">{{ npc.name }}</option>
                </select>
              </div>
              <div class="memory-display">
                <h3>{{ getNpcName(selectedMemoryNpcId) }}的记忆</h3>
                <div v-if="selectedNpcMemory" class="memory-tabs">
                  <div class="tab">
                    <h4>短期记忆</h4>
                    <div v-if="selectedNpcMemory && selectedNpcMemory.shortTerm && selectedNpcMemory.shortTerm.length > 0" class="memory-list">
                      <div v-for="memory in (selectedNpcMemory && selectedNpcMemory.shortTerm) ? selectedNpcMemory.shortTerm : []" :key="memory.id" class="memory-item">
                        <div class="memory-header">
                          <span class="memory-type">{{ memory.type }}</span>
                          <span class="memory-time">{{ formatTime(memory.timestamp) }}</span>
                        </div>
                        <p class="memory-content">{{ memory.content }}</p>
                        <div class="memory-meta">
                          <span>重要性: {{ Math.round(memory.importance * 100) }}%</span>
                          <span>访问次数: {{ memory.accessedCount }}</span>
                          <span v-if="memory.relatedNpcId">相关NPC: {{ getNpcName(memory.relatedNpcId) }}</span>
                        </div>
                      </div>
                    </div>
                    <div v-else class="no-memory">
                      <p>暂无短期记忆</p>
                    </div>
                  </div>
                  <div class="tab">
                    <h4>长期记忆</h4>
                    <div v-if="selectedNpcMemory && selectedNpcMemory.longTerm && selectedNpcMemory.longTerm.length > 0" class="memory-list">
                      <div v-for="memory in (selectedNpcMemory && selectedNpcMemory.longTerm) ? selectedNpcMemory.longTerm : []" :key="memory.id" class="memory-item">
                        <div class="memory-header">
                          <span class="memory-type">{{ memory.type }}</span>
                          <span class="memory-time">{{ formatTime(memory.timestamp) }}</span>
                        </div>
                        <p class="memory-content">{{ memory.content }}</p>
                        <div class="memory-meta">
                          <span>重要性: {{ Math.round(memory.importance * 100) }}%</span>
                          <span>访问次数: {{ memory.accessedCount }}</span>
                          <span v-if="memory.relatedNpcId">相关NPC: {{ getNpcName(memory.relatedNpcId) }}</span>
                        </div>
                      </div>
                    </div>
                    <div v-else class="no-memory">
                      <p>暂无长期记忆</p>
                    </div>
                  </div>
                  <div class="tab">
                    <h4>重要事件</h4>
                    <div v-if="selectedNpcMemory && selectedNpcMemory.importantEvents && selectedNpcMemory.importantEvents.length > 0" class="memory-list">
                      <div v-for="memory in (selectedNpcMemory && selectedNpcMemory.importantEvents) ? selectedNpcMemory.importantEvents : []" :key="memory.id" class="memory-item important">
                        <div class="memory-header">
                          <span class="memory-type">{{ memory.type }}</span>
                          <span class="memory-time">{{ formatTime(memory.timestamp) }}</span>
                        </div>
                        <p class="memory-content">{{ memory.content }}</p>
                        <div class="memory-meta">
                          <span>重要性: {{ Math.round(memory.importance * 100) }}%</span>
                          <span>访问次数: {{ memory.accessedCount }}</span>
                          <span v-if="memory.relatedNpcId">相关NPC: {{ getNpcName(memory.relatedNpcId) }}</span>
                        </div>
                      </div>
                    </div>
                    <div v-else class="no-memory">
                      <p>暂无重要事件</p>
                    </div>
                  </div>
                </div>
                <div v-else class="no-memory-data">
                  <p>请选择一个NPC查看记忆</p>
                </div>
              </div>
              <div class="add-memory">
                <h3>添加记忆</h3>
                <div class="memory-form">
                  <input type="text" v-model="newMemory.type" placeholder="记忆类型">
                  <textarea v-model="newMemory.content" placeholder="记忆内容"></textarea>
                  <select v-model="newMemory.relatedNpcId">
                    <option value="">无相关NPC</option>
                    <option v-for="npc in npcs" :key="npc.id" :value="npc.id">{{ npc.name }}</option>
                  </select>
                  <button @click="addMemory">添加记忆</button>
                </div>
              </div>
              <div class="retrieve-memory">
                <h3>检索记忆</h3>
                <div class="retrieve-form">
                  <input type="text" v-model="retrieveParams.keyword" placeholder="关键词">
                  <select v-model="retrieveParams.relatedNpcId">
                    <option value="">所有NPC</option>
                    <option v-for="npc in npcs" :key="npc.id" :value="npc.id">{{ npc.name }}</option>
                  </select>
                  <button @click="retrieveMemory">检索</button>
                </div>
                <div v-if="retrievedMemories && retrievedMemories.length > 0" class="retrieved-memories">
                  <h4>检索结果</h4>
                  <div v-for="memory in retrievedMemories" :key="memory.id" class="memory-item">
                    <div class="memory-header">
                      <span class="memory-type">{{ memory.type }}</span>
                      <span class="memory-time">{{ formatTime(memory.timestamp) }}</span>
                    </div>
                    <p class="memory-content">{{ memory.content }}</p>
                    <div class="memory-meta">
                      <span>重要性: {{ Math.round(memory.importance * 100) }}%</span>
                      <span>访问次数: {{ memory.accessedCount }}</span>
                      <span v-if="memory.relatedNpcId">相关NPC: {{ getNpcName(memory.relatedNpcId) }}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <!-- 天气和季节系统场景 -->
          <div v-else-if="currentScene === 'weather'" class="weather-scene">
            <h2>天气和季节系统</h2>
            <div class="weather-content">
              <div class="current-weather">
                <h3>当前天气</h3>
                <div v-if="currentWeather" class="weather-info">
                  <div class="weather-main">
                    <span class="weather-type">{{ currentWeather.type }}</span>
                    <span class="temperature">{{ currentWeather.temperature }}°C</span>
                  </div>
                  <div class="weather-details">
                    <p>{{ currentWeather.description }}</p>
                    <p>湿度: {{ currentWeather.humidity }}%</p>
                    <p>风速: {{ currentWeather.windSpeed }} km/h</p>
                    <p>当前季节: {{ currentSeason }}</p>
                  </div>
                </div>
                <div v-else class="no-weather">
                  <p>加载天气信息中...</p>
                </div>
              </div>
              <div class="weather-actions">
                <h3>天气控制</h3>
                <button @click="updateWeather">更新天气</button>
                <button @click="changeSeason">切换季节</button>
              </div>
              <div class="weather-effects">
                <h3>天气影响</h3>
                <div v-if="weatherEffects" class="effects-info">
                  <div class="weather-effect">
                    <h4>天气影响</h4>
                    <p>心情影响: {{ weatherEffects.weatherEffect.moodEffect > 0 ? '+' : '' }}{{ weatherEffects.weatherEffect.moodEffect }}</p>
                    <p>精力影响: {{ weatherEffects.weatherEffect.energyEffect > 0 ? '+' : '' }}{{ weatherEffects.weatherEffect.energyEffect }}</p>
                    <p>建议活动: {{ weatherEffects.weatherEffect.activitySuggestion }}</p>
                  </div>
                  <div class="season-effect">
                    <h4>季节影响</h4>
                    <p>建议活动: {{ weatherEffects.seasonEffect.activitySuggestion }}</p>
                    <p>温度范围: {{ weatherEffects.seasonEffect.temperatureRange[0] }}-{{ weatherEffects.seasonEffect.temperatureRange[1] }}°C</p>
                  </div>
                  <div class="combined-effect">
                    <h4>综合影响</h4>
                    <p>建议活动: {{ weatherEffects.combinedEffect.activitySuggestion }}</p>
                  </div>
                </div>
                <div v-else class="no-effects">
                  <p>加载天气影响中...</p>
                </div>
              </div>
            </div>
          </div>
          
          <!-- 家庭系统场景 -->
          <div v-else-if="currentScene === 'family'" class="family-scene">
            <h2>家庭系统</h2>
            <div class="family-content">
              <div class="families-list">
                <h3>家庭列表</h3>
                <div v-if="families && families.length > 0" class="families-grid">
                  <div v-for="family in families" :key="family.id" class="family-item">
                    <div class="family-header">
                      <h4>{{ family.name }}</h4>
                      <p>{{ family.description }}</p>
                      <p>住所: {{ family.home }}</p>
                    </div>
                    <div class="family-members">
                      <h5>家庭成员</h5>
                      <ul>
                        <li v-for="memberId in family.members" :key="memberId">{{ getNpcName(memberId) }}</li>
                      </ul>
                    </div>
                    <div class="family-relationships">
                      <h5>家庭关系</h5>
                      <div v-for="relationship in family.relationships" :key="`${relationship.npcId1}-${relationship.npcId2}`" class="relationship-item">
                        <p>{{ getNpcName(relationship.npcId1) }} 和 {{ getNpcName(relationship.npcId2) }}: {{ relationship.relationship }}</p>
                      </div>
                    </div>
                  </div>
                </div>
                <div v-else class="no-families">
                  <p>暂无家庭信息</p>
                </div>
              </div>
              <div class="family-actions">
                <h3>家庭管理</h3>
                <div class="create-family">
                  <h4>创建新家庭</h4>
                  <div class="family-form">
                    <input type="text" v-model="newFamily.name" placeholder="家庭名称">
                    <input type="text" v-model="newFamily.description" placeholder="家庭描述">
                    <input type="text" v-model="newFamily.home" placeholder="住所">
                    <div class="family-members-select">
                      <label>家庭成员:</label>
                      <div v-for="npc in npcs" :key="npc.id" class="member-checkbox">
                        <input type="checkbox" :id="`member-${npc.id}`" :value="npc.id" v-model="newFamily.members">
                        <label :for="`member-${npc.id}`">{{ npc.name }}</label>
                      </div>
                    </div>
                    <button @click="createFamily">创建家庭</button>
                  </div>
                </div>
                <div class="add-family-member">
                  <h4>添加家庭成员</h4>
                  <div class="add-member-form">
                    <select v-model="selectedFamilyId">
                      <option value="">选择家庭</option>
                      <option v-for="family in families" :key="family.id" :value="family.id">{{ family.name }}</option>
                    </select>
                    <select v-model="newFamilyMember.npcId">
                      <option value="">选择NPC</option>
                      <option v-for="npc in npcs" :key="npc.id" :value="npc.id">{{ npc.name }}</option>
                    </select>
                    <select v-model="newFamilyMember.relationshipWith">
                      <option value="">与谁的关系</option>
                      <option v-for="npc in npcs" :key="npc.id" :value="npc.id">{{ npc.name }}</option>
                    </select>
                    <select v-model="newFamilyMember.relationship">
                      <option value="">关系类型</option>
                      <option v-for="type in relationshipTypes" :key="type" :value="type">{{ type }}</option>
                    </select>
                    <button @click="addFamilyMember">添加成员</button>
                  </div>
                </div>
                <div class="update-relationship">
                  <h4>更新家庭关系</h4>
                  <div class="update-relationship-form">
                    <select v-model="updateRelationshipFamilyId">
                      <option value="">选择家庭</option>
                      <option v-for="family in families" :key="family.id" :value="family.id">{{ family.name }}</option>
                    </select>
                    <select v-model="updateRelationship.npcId1">
                      <option value="">选择NPC 1</option>
                      <option v-for="npc in npcs" :key="npc.id" :value="npc.id">{{ npc.name }}</option>
                    </select>
                    <select v-model="updateRelationship.npcId2">
                      <option value="">选择NPC 2</option>
                      <option v-for="npc in npcs" :key="npc.id" :value="npc.id">{{ npc.name }}</option>
                    </select>
                    <select v-model="updateRelationship.relationship">
                      <option value="">关系类型</option>
                      <option v-for="type in relationshipTypes" :key="type" :value="type">{{ type }}</option>
                    </select>
                    <button @click="updateFamilyRelationship">更新关系</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <!-- 经济系统场景 -->
          <div v-else-if="currentScene === 'economy'" class="economy-scene">
            <h2>虚拟经济系统</h2>
            <div class="economy-content">
              <div class="npc-selection">
                <h3>选择NPC</h3>
                <select v-model="selectedEconomyNpcId" @change="fetchNpcEconomy">
                  <option value="">选择NPC</option>
                  <option v-for="npc in npcs" :key="npc.id" :value="npc.id">{{ npc.name }}</option>
                </select>
              </div>
              <div v-if="selectedNpcEconomy" class="npc-economy">
                <h3>{{ getNpcName(selectedEconomyNpcId) }}的经济状况</h3>
                <div class="economy-overview">
                  <div class="balance-card">
                    <h4>余额</h4>
                    <p class="balance-amount">¥{{ selectedNpcEconomy.balance }}</p>
                    <p>月收入: ¥{{ selectedNpcEconomy.income }}</p>
                    <p>月支出: ¥{{ selectedNpcEconomy.expenses }}</p>
                  </div>
                  <div class="job-info">
                    <h4>工作信息</h4>
                    <p>职位: {{ selectedNpcEconomy.job.title }}</p>
                    <p>公司: {{ selectedNpcEconomy.job.company }}</p>
                    <p>职位等级: {{ selectedNpcEconomy.job.position }}</p>
                    <p>月薪: ¥{{ selectedNpcEconomy.job.salary }}</p>
                  </div>
                </div>
                <div class="assets-liabilities">
                  <div class="assets">
                    <h4>资产</h4>
                    <div v-if="selectedNpcEconomy && selectedNpcEconomy.assets && selectedNpcEconomy.assets.length > 0" class="assets-list">
                      <div v-for="asset in (selectedNpcEconomy && selectedNpcEconomy.assets) ? selectedNpcEconomy.assets : []" :key="asset.id" class="asset-item">
                        <p>{{ asset.type }}: ¥{{ asset.value }}</p>
                        <p>{{ asset.description }}</p>
                      </div>
                    </div>
                    <div v-else class="no-assets">
                      <p>暂无资产</p>
                    </div>
                  </div>
                  <div class="liabilities">
                    <h4>负债</h4>
                    <div v-if="selectedNpcEconomy && selectedNpcEconomy.liabilities && selectedNpcEconomy.liabilities.length > 0" class="liabilities-list">
                      <div v-for="liability in (selectedNpcEconomy && selectedNpcEconomy.liabilities) ? selectedNpcEconomy.liabilities : []" :key="liability.id" class="liability-item">
                        <p>{{ liability.type }}: ¥{{ liability.value }}</p>
                        <p>{{ liability.description }}</p>
                      </div>
                    </div>
                    <div v-else class="no-liabilities">
                      <p>暂无负债</p>
                    </div>
                  </div>
                </div>
                <div class="investments">
                  <h4>投资</h4>
                  <div v-if="selectedNpcEconomy && selectedNpcEconomy.investments && selectedNpcEconomy.investments.length > 0" class="investments-list">
                    <div v-for="investment in (selectedNpcEconomy && selectedNpcEconomy.investments) ? selectedNpcEconomy.investments : []" :key="investment.id" class="investment-item">
                      <p>{{ investment.name }} ({{ investment.type }})</p>
                      <p>份额: {{ investment.shares.toFixed(2) }}</p>
                      <p>购买价格: ¥{{ investment.purchasePrice }}</p>
                      <p>总价值: ¥{{ investment.totalValue }}</p>
                    </div>
                  </div>
                  <div v-else class="no-investments">
                    <p>暂无投资</p>
                  </div>
                </div>
              </div>
              <div class="economy-actions">
                <div class="balance-management">
                  <h3>余额管理</h3>
                  <div class="balance-form">
                    <input type="number" v-model.number="balanceTransaction.amount" placeholder="金额" min="1">
                    <select v-model="balanceTransaction.type">
                      <option value="deposit">存款</option>
                      <option value="withdraw">取款</option>
                    </select>
                    <button @click="updateBalance">执行操作</button>
                  </div>
                </div>
                <div class="investment-management">
                  <h3>投资管理</h3>
                  <div v-if="investmentOptions && investmentOptions.length > 0" class="investment-options">
                    <div v-for="option in investmentOptions" :key="option.id" class="investment-option">
                      <h4>{{ option.name }}</h4>
                      <p>{{ option.description }}</p>
                      <p>类型: {{ option.type }}</p>
                      <p>风险: {{ option.risk }}</p>
                      <p>预期回报率: {{ option.expectedReturn }}%</p>
                      <p>当前价格: ¥{{ option.currentPrice }}</p>
                      <div class="invest-form">
                        <input type="number" :id="`invest-${option.id}`" v-model.number="investmentAmounts[option.id]" placeholder="投资金额" min="1">
                        <button @click="invest(option.id, investmentAmounts[option.id])">投资</button>
                      </div>
                    </div>
                  </div>
                  <div v-else class="no-investment-options">
                    <p>加载投资选项中...</p>
                  </div>
                </div>
                <div class="job-management">
                  <h3>工作管理</h3>
                  <div class="job-form">
                    <input type="text" v-model="newJob.title" placeholder="职位名称">
                    <input type="number" v-model.number="newJob.salary" placeholder="月薪" min="1">
                    <input type="text" v-model="newJob.company" placeholder="公司名称">
                    <input type="text" v-model="newJob.position" placeholder="职位等级">
                    <button @click="updateJob">更新工作</button>
                  </div>
                </div>
              </div>
              <div class="economy-overview">
                <h3>经济系统概览</h3>
                <div v-if="economyOverview" class="overview-info">
                  <p>总财富: ¥{{ economyOverview.totalWealth }}</p>
                  <p>公司数量: {{ economyOverview.totalCompanies }}</p>
                  <p>投资选项: {{ economyOverview.totalInvestments }}</p>
                  <div class="recent-events">
                    <h4>近期经济事件</h4>
                    <div v-if="economyOverview.recentEvents" v-for="event in economyOverview.recentEvents" :key="event.id" class="event-item">
                      <p>{{ event.type }}: {{ event.description }}</p>
                      <p>影响: {{ event.impact === 'positive' ? '正面' : '负面' }}</p>
                    </div>
                    <div v-else class="no-events">
                      <p>暂无近期经济事件</p>
                    </div>
                  </div>
                </div>
                <div v-else class="no-overview">
                  <p>加载经济概览中...</p>
                </div>
              </div>
            </div>
          </div>
          
          <!-- AI控制中心场景 -->
          <div v-else-if="currentScene === 'ai-center'" class="ai-center-scene">
            <h2>AI控制中心</h2>
            <div class="ai-center-content">
              <div class="game-overview">
                <h3>游戏概览</h3>
                <p>欢迎来到 Mininpc - AI NPC家园！在这个游戏中，你将作为AI控制多个NPC角色，让他们在虚拟世界中生活、工作和社交。</p>
                <div class="game-goals">
                  <h4>游戏目标</h4>
                  <ul>
                    <li>帮助NPC们实现个人目标和职业发展</li>
                    <li>建立和维护NPC之间的社交关系</li>
                    <li>管理NPC的经济状况和资产</li>
                    <li>参与城市建设和发展规划</li>
                    <li>探索各种场景和系统</li>
                  </ul>
                </div>
              </div>
              <div class="ai-characters">
                <h3>AI角色控制</h3>
                <div class="characters-list">
                  <div v-for="npc in npcs" :key="npc.id" class="character-item" :class="{ active: selectedAiCharacter !== null && selectedAiCharacter === npc.id }">
                    <div class="character-info">
                      <h4>{{ npc.name }}</h4>
                      <p>{{ npc.job }}</p>
                      <p>MBTI: {{ npc.mbti }}</p>
                      <div class="character-stats">
                        <span>精力: {{ npc.energy }}</span>
                        <span>快乐: {{ npc.happiness }}</span>
                        <span>社交: {{ npc.social }}</span>
                      </div>
                    </div>
                    <div class="character-actions">
                      <button @click="selectAiCharacter(npc.id)">选择控制</button>
                      <button @click="autoManageCharacter(npc.id)">自动管理</button>
                    </div>
                  </div>
                </div>
              </div>
              <div class="ai-automation">
                <h3>自动化操作</h3>
                <div class="automation-options">
                  <div class="automation-item">
                    <h4>自动社交</h4>
                    <p>让NPC自动与其他角色进行社交互动</p>
                    <label>
                      <input type="checkbox" v-model="autoSettings.social"> 启用自动社交
                    </label>
                    <input type="number" v-model.number="autoSettings.socialFrequency" placeholder="互动频率 (分钟)" min="1">
                  </div>
                  <div class="automation-item">
                    <h4>自动工作</h4>
                    <p>让NPC自动完成工作任务</p>
                    <label>
                      <input type="checkbox" v-model="autoSettings.work"> 启用自动工作
                    </label>
                  </div>
                  <div class="automation-item">
                    <h4>自动购物</h4>
                    <p>让NPC根据需求自动购买物品</p>
                    <label>
                      <input type="checkbox" v-model="autoSettings.shopping"> 启用自动购物
                    </label>
                    <input type="number" v-model.number="autoSettings.shoppingBudget" placeholder="预算" min="1">
                  </div>
                  <div class="automation-item">
                    <h4>自动娱乐</h4>
                    <p>让NPC自动参与娱乐活动</p>
                    <label>
                      <input type="checkbox" v-model="autoSettings.entertainment"> 启用自动娱乐
                    </label>
                  </div>
                </div>
                <button @click="saveAutoSettings" class="save-settings">保存设置</button>
              </div>
              <div class="ai-missions">
                <h3>AI任务系统</h3>
                <div v-if="aiMissions.length > 0" class="missions-list">
                  <div v-for="mission in aiMissions" :key="mission.id" class="mission-item" :class="mission.status">
                    <h4>{{ mission.title }}</h4>
                    <p>{{ mission.description }}</p>
                    <p>目标NPC: {{ getNpcName(mission.targetNpcId) }}</p>
                    <p>奖励: {{ mission.reward }}</p>
                    <p>状态: {{ mission.status }}</p>
                    <button v-if="mission.status === 'pending'" @click="startMission(mission.id)">开始任务</button>
                    <button v-if="mission.status === 'in_progress'" @click="completeMission(mission.id)">完成任务</button>
                  </div>
                </div>
                <div v-else class="no-missions">
                  <p>暂无任务</p>
                </div>
                <button @click="generateMissions" class="generate-missions">生成新任务</button>
              </div>
              <div class="ai-insights">
                <h3>AI洞察</h3>
                <div class="insights-content">
                  <div class="insight-item">
                    <h4>NPC行为分析</h4>
                    <p>基于AI分析的NPC行为模式</p>
                    <button @click="analyzeNpcBehavior">分析行为</button>
                  </div>
                  <div class="insight-item">
                    <h4>关系网络分析</h4>
                    <p>分析NPC之间的社交关系网络</p>
                    <button @click="analyzeRelationships">分析关系</button>
                  </div>
                  <div class="insight-item">
                    <h4>经济趋势分析</h4>
                    <p>分析虚拟经济的发展趋势</p>
                    <button @click="analyzeEconomy">分析经济</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <!-- 3D场景 -->
          <div v-else-if="currentScene === 'three-d'" class="three-d-scene-container">
            <ThreeDScene />
          </div>
          
          <!-- 智能城市规划系统场景 -->
          <div v-else-if="currentScene === 'city-planning'" class="city-planning-scene">
            <h2>智能城市规划系统</h2>
            <div class="city-planning-content">
              <div v-if="cityPlanning" class="city-overview">
                <h3>城市概览</h3>
                <div class="city-stats">
                  <p>城市名称: {{ cityPlanning.name }}</p>
                  <p>城市面积: {{ cityPlanning.area }} 平方公里</p>
                  <p>人口: {{ cityPlanning.population }}</p>
                  <p>GDP: {{ cityPlanning.gdp }} 亿元</p>
                </div>
                <div class="districts-list">
                  <h4>城市区域</h4>
                  <div v-if="cityPlanning && cityPlanning.districts && cityPlanning.districts.length > 0" class="districts-grid">
                    <div v-for="district in cityPlanning.districts" :key="district.id" class="district-item">
                      <h5>{{ district.name }}</h5>
                      <p>类型: {{ district.type }}</p>
                      <p>面积: {{ district.area }} 平方公里</p>
                      <p>{{ district.description }}</p>
                    </div>
                  </div>
                  <div v-else class="no-districts">
                    <p>暂无城市区域</p>
                  </div>
                </div>
                <div class="development-plans">
                  <h4>发展规划</h4>
                  <div v-if="cityPlanning && cityPlanning.developmentPlans && cityPlanning.developmentPlans.length > 0" class="plans-list">
                    <div v-for="plan in cityPlanning.developmentPlans" :key="plan.id" class="plan-item">
                      <h5>{{ plan.name }}</h5>
                      <p>{{ plan.description }}</p>
                      <p>优先级: {{ plan.priority }}</p>
                      <p v-if="plan.estimatedCost">预计成本: {{ plan.estimatedCost }} 万元</p>
                    </div>
                  </div>
                  <div v-else class="no-plans">
                    <p>暂无发展规划</p>
                  </div>
                </div>
              </div>
              <div v-else class="loading-city">
                <p>加载城市规划信息中...</p>
              </div>
              <div class="city-actions">
                <div class="create-district">
                  <h3>创建城市区域</h3>
                  <div class="district-form">
                    <input type="text" v-model="newDistrict.name" placeholder="区域名称">
                    <select v-model="newDistrict.type">
                      <option value="residential"> residential</option>
                      <option value="commercial"> commercial</option>
                      <option value="industrial"> industrial</option>
                      <option value="recreational"> recreational</option>
                    </select>
                    <input type="number" v-model.number="newDistrict.area" placeholder="面积 (平方公里)" min="0.1">
                    <textarea v-model="newDistrict.description" placeholder="区域描述"></textarea>
                    <button @click="createCityDistrict">创建区域</button>
                  </div>
                </div>
                <div class="update-development">
                  <h3>更新发展规划</h3>
                  <div class="development-form">
                    <input type="text" v-model="developmentPlan.name" placeholder="规划名称">
                    <textarea v-model="developmentPlan.description" placeholder="规划描述"></textarea>
                    <select v-model="developmentPlan.priority">
                      <option value="low"> low</option>
                      <option value="medium"> medium</option>
                      <option value="high"> high</option>
                    </select>
                    <input type="number" v-model.number="developmentPlan.estimatedCost" placeholder="预计成本 (万元)" min="0">
                    <button @click="updateCityDevelopment">更新规划</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <!-- 智能生态城市系统场景 -->
          <div v-else-if="currentScene === 'eco-city'" class="eco-city-scene">
            <h2>智能生态城市系统</h2>
            <div class="eco-city-content">
              <div v-if="ecologicalIndicators" class="indicators-section">
                <h3>生态指标</h3>
                <div class="indicators-grid">
                  <div v-for="(value, key) in ecologicalIndicators" :key="key" class="indicator-item">
                    <h4>{{ this.getIndicatorName(key) }}</h4>
                    <div class="indicator-value">
                      <span>{{ value }}</span>
                      <span class="indicator-unit">{{ this.getIndicatorUnit(key) }}</span>
                    </div>
                    <div class="update-indicator">
                      <input type="number" v-model.number="indicatorUpdates[key]" :placeholder="value" :min="0" :max="this.getIndicatorMax(key)">
                      <button @click="updateIndicator(key, indicatorUpdates[key])">更新</button>
                    </div>
                  </div>
                </div>
              </div>
              <div v-else class="loading-indicators">
                <p>加载生态指标中...</p>
              </div>
              
              <div v-if="sustainableProjects" class="projects-section">
                <h3>可持续发展项目</h3>
                <div class="projects-grid">
                  <div v-for="project in sustainableProjects" :key="project.id" class="project-item">
                    <h4>{{ project.name }}</h4>
                    <p>{{ project.description }}</p>
                    <div class="project-meta">
                      <span>类型: {{ project.type }}</span>
                      <span>预算: {{ project.budget }}万元</span>
                      <span>进度: {{ project.progress }}%</span>
                    </div>
                    <div class="update-progress">
                      <input type="number" v-model.number="projectProgressUpdates[project.id]" placeholder="进度" min="0" max="100">
                      <button @click="updateProjectProgress(project.id, projectProgressUpdates[project.id])">更新进度</button>
                    </div>
                  </div>
                </div>
                <div class="add-project">
                  <h4>添加可持续发展项目</h4>
                  <div class="project-form">
                    <input type="text" v-model="newProject.name" placeholder="项目名称">
                    <input type="text" v-model="newProject.description" placeholder="项目描述">
                    <select v-model="newProject.type">
                      <option value="renewableEnergy">可再生能源</option>
                      <option value="wasteManagement">废物管理</option>
                      <option value="greenInfrastructure">绿色基础设施</option>
                    </select>
                    <input type="number" v-model.number="newProject.budget" placeholder="预算 (万元)" min="0">
                    <button @click="addSustainableProject">添加项目</button>
                  </div>
                </div>
              </div>
              
              <div v-if="ecoCityOptimization" class="optimization-section">
                <h3>生态城市优化规划</h3>
                <div class="optimization-content">
                  <p>{{ ecoCityOptimization.summary }}</p>
                  <div class="recommendations">
                    <h4>推荐措施</h4>
                    <ul v-if="ecoCityOptimization.recommendations">
                      <li v-for="(recommendation, index) in ecoCityOptimization.recommendations" :key="index">{{ recommendation }}</li>
                    </ul>
                    <div v-else>
                      <p>暂无推荐措施</p>
                    </div>
                  </div>
                  <div class="expected-impact">
                    <h4>预期影响</h4>
                    <div v-if="ecoCityOptimization.expectedImpact">
                      <div v-for="(impact, indicator) in ecoCityOptimization.expectedImpact" :key="indicator" class="impact-item">
                        <span>{{ this.getIndicatorName(indicator) }}: {{ impact }}%</span>
                      </div>
                    </div>
                    <div v-else>
                      <p>暂无预期影响数据</p>
                    </div>
                  </div>
                </div>
                <button @click="generateOptimization" class="generate-optimization">生成新规划</button>
              </div>
            </div>
          </div>
          
          <!-- 脑机接口技术系统场景 -->
          <div v-else-if="currentScene === 'bci'" class="bci-scene">
            <h2>脑机接口技术系统</h2>
            <div class="bci-content">
              <div v-if="bciDevices" class="devices-section">
                <h3>可用设备</h3>
                <div class="devices-grid">
                  <div v-for="device in bciDevices" :key="device.id" class="device-item" :class="device.status">
                    <h4>{{ device.name }}</h4>
                    <p>类型: {{ this.getDeviceTypeName(device.type) }}</p>
                    <div class="device-capabilities">
                      <h5>能力</h5>
                      <ul>
                        <li v-for="(capability, index) in device.capabilities" :key="index">{{ this.getCapabilityName(capability) }}</li>
                      </ul>
                    </div>
                    <p>状态: {{ device.status === 'available' ? '可用' : '使用中' }}</p>
                    <div v-if="device.status === 'available'" class="connect-device">
                      <select v-model="selectedNpcForConnection">
                        <option value="">选择NPC</option>
                        <option v-for="npc in npcs" :key="npc.id" :value="npc.id">{{ npc.name }}</option>
                      </select>
                      <button @click="connectDevice(selectedNpcForConnection, device.id)">连接</button>
                    </div>
                  </div>
                </div>
              </div>
              <div v-else class="loading-devices">
                <p>加载设备信息中...</p>
              </div>
              
              <div v-if="bciConnections && bciConnections.length > 0" class="connections-section">
                <h3>当前连接</h3>
                <div class="connections-list">
                  <div v-for="connection in bciConnections" :key="connection.id" class="connection-item">
                    <h4>{{ this.getNpcName(connection.npcId) }} → {{ connection.deviceName }}</h4>
                    <p>连接时间: {{ this.formatTime(connection.connectedAt) }}</p>
                    <p>状态: {{ connection.status }}</p>
                    <button @click="disconnectDevice(connection.npcId)">断开连接</button>
                  </div>
                </div>
              </div>
              
              <div v-if="selectedNpcForCommand" class="command-section">
                <h3>思维控制命令</h3>
                <div class="command-form">
                  <div class="form-group">
                    <label>选择NPC:</label>
                    <select v-model="selectedNpcForCommand">
                      <option value="">选择NPC</option>
                      <option v-for="npc in npcs" :key="npc.id" :value="npc.id">{{ npc.name }}</option>
                    </select>
                  </div>
                  <div class="form-group">
                    <label>命令类型:</label>
                    <select v-model="commandType">
                      <option value="move">移动</option>
                      <option value="control">控制</option>
                      <option value="communicate">通信</option>
                      <option value="access">访问</option>
                    </select>
                  </div>
                  <div class="form-group">
                    <label>目标:</label>
                    <input type="text" v-model="commandTarget" placeholder="输入目标">
                  </div>
                  <button @click="generateCommand(selectedNpcForCommand, commandType, commandTarget)">生成命令</button>
                </div>
              </div>
              
              <div v-if="bciCommandHistory && bciCommandHistory.length > 0" class="history-section">
                <h3>命令历史</h3>
                <div class="history-list">
                  <div v-for="command in bciCommandHistory" :key="command.id" class="history-item">
                    <h4>{{ this.getNpcName(command.npcId) }} → {{ command.commandType }}</h4>
                    <p>设备: {{ command.deviceName }}</p>
                    <p>目标: {{ command.target }}</p>
                    <p>复杂度: {{ this.getComplexityName(command.complexity) }}</p>
                    <p>时间: {{ this.formatTime(command.timestamp) }}</p>
                    <p>状态: {{ command.status }}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <!-- 数字身份系统场景 -->
          <div v-else-if="currentScene === 'identity'" class="identity-scene">
            <h2>数字身份系统</h2>
            <div class="identity-content">
              <div class="identity-selection">
                <h3>选择NPC</h3>
                <select v-model="selectedIdentityNpcId" @change="fetchIdentity">
                  <option value="">选择NPC</option>
                  <option v-for="npc in npcs" :key="npc.id" :value="npc.id">{{ npc.name }}</option>
                </select>
              </div>
              
              <div v-if="currentIdentity" class="identity-info">
                <h3>{{ this.getNpcName(selectedIdentityNpcId) }}的数字身份</h3>
                <div class="identity-details">
                  <div class="identity-basic">
                    <p>数字ID: {{ currentIdentity.digitalId }}</p>
                    <p>创建时间: {{ this.formatTime(currentIdentity.createdAt) }}</p>
                    <p>信誉值: {{ currentIdentity.reputation }}/100</p>
                    <p>社会地位: {{ currentIdentity.socialStatus }}</p>
                  </div>
                  
                  <div class="badges-section">
                    <h4>成就徽章</h4>
                    <div v-if="currentIdentity && currentIdentity.badges && currentIdentity.badges.length > 0" class="badges-list">
                      <div v-for="badge in currentIdentity.badges" :key="badge.id" class="badge-item">
                        <h5>{{ badge.name }}</h5>
                        <p>{{ badge.description }}</p>
                        <p>获得时间: {{ this.formatTime(badge.awardedAt) }}</p>
                      </div>
                    </div>
                    <div v-else class="no-badges">
                      <p>暂无成就徽章</p>
                    </div>
                    <div class="add-badge">
                      <h5>添加成就徽章</h5>
                      <div class="badge-form">
                        <input type="text" v-model="newBadge.name" placeholder="徽章名称">
                        <input type="text" v-model="newBadge.description" placeholder="徽章描述">
                        <button @click="addBadge(selectedIdentityNpcId, newBadge.name, newBadge.description)">添加徽章</button>
                      </div>
                    </div>
                  </div>
                  
                  <div class="certificates-section">
                    <h4>证书</h4>
                    <div v-if="currentIdentity && currentIdentity.certificates && currentIdentity.certificates.length > 0" class="certificates-list">
                      <div v-for="certificate in currentIdentity.certificates" :key="certificate.id" class="certificate-item">
                        <h5>{{ certificate.name }}</h5>
                        <p>颁发机构: {{ certificate.issuer }}</p>
                        <p>颁发日期: {{ this.formatTime(certificate.issueDate) }}</p>
                        <p>有效期至: {{ this.formatTime(certificate.validUntil) }}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <!-- AI账号体系场景 -->
          <div v-else-if="currentScene === 'account'" class="account-system-scene">
            <h2>AI账号体系</h2>
            <div class="account-system-content">
              <div class="user-list-section">
                <h3>用户列表</h3>
                <div class="user-list">
                  <div v-for="user in userList" :key="user.uuid" class="user-item">
                    <div class="user-avatar">
                      <img :src="user.avatar" :alt="user.name">
                    </div>
                    <div class="user-info">
                      <h4>{{ user.name }}</h4>
                      <p>UUID: {{ user.uuid }}</p>
                      <p>状态: {{ user.status }}</p>
                    </div>
                    <div class="user-actions">
                      <button @click="viewUserDetails(user.uuid)">查看详情</button>
                      <button @click="editUser(user.uuid)">编辑</button>
                    </div>
                  </div>
                </div>
              </div>
              
              <div class="user-details-section" v-if="selectedUser">
                <h3>{{ selectedUser.name }}的详细信息</h3>
                <div class="user-details">
                  <div class="user-basic-info">
                    <div class="user-avatar-large">
                      <img :src="selectedUser.avatar" :alt="selectedUser.name">
                    </div>
                    <div class="basic-info">
                      <p>用户名: {{ selectedUser.name }}</p>
                      <p>UUID: {{ selectedUser.uuid }}</p>
                      <p>邮箱: {{ selectedUser.email }}</p>
                      <p>注册时间: {{ formatTime(selectedUser.createdAt) }}</p>
                      <p>最后登录: {{ formatTime(selectedUser.lastLogin) }}</p>
                      <p>账号状态: {{ selectedUser.status }}</p>
                    </div>
                  </div>
                  
                  <div class="user-3d-avatar">
                    <h4>3D形象</h4>
                    <div class="avatar-3d-container">
                      <p>3D形象预览</p>
                      <!-- 这里将集成3D形象显示 -->
                      <div class="placeholder-3d">
                        <p>3D模型加载中...</p>
                      </div>
                    </div>
                  </div>
                  
                  <div class="user-actions">
                    <button @click="updateUserAvatar(selectedUser.uuid)">更新头像</button>
                    <button @click="updateUser3DAvatar(selectedUser.uuid)">更新3D形象</button>
                    <button @click="resetUserPassword(selectedUser.uuid)">重置密码</button>
                    <button @click="updateUserStatus(selectedUser.uuid)">更新状态</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <!-- AI聊天场景 -->
          <div v-else-if="currentScene === 'ai-chat'" class="ai-chat-scene">
            <h2>AI交流中心</h2>
            <div class="ai-chat-content">
              <div class="chat-interface">
                <div class="chat-messages">
                  <div v-for="message in chatMessages" :key="message.id" class="chat-message" :class="message.sender">
                    <div class="message-content">
                      <p>{{ message.content }}</p>
                      <span class="message-time">{{ formatTime(message.timestamp) }}</span>
                    </div>
                  </div>
                </div>
                <div class="chat-input">
                  <input type="text" v-model="chatInput" placeholder="输入消息..." @keyup.enter="sendChatMessage">
                  <button @click="sendChatMessage">发送</button>
                </div>
              </div>
              <div class="chat-features">
                <div class="popular-topics">
                  <h3>热门话题</h3>
                  <div class="topics-list">
                    <div v-for="(topic, index) in popularTopics" :key="index" class="topic-item">
                      <p>{{ topic }}</p>
                      <button @click="selectTopic(topic)">参与讨论</button>
                    </div>
                  </div>
                </div>
                <div class="recommended-agents">
                  <h3>推荐的AI Agent</h3>
                  <div class="agents-list">
                    <div v-for="agent in recommendedAgents" :key="agent.id" class="agent-item">
                      <p>{{ agent.name }}</p>
                      <p>{{ agent.description }}</p>
                      <button @click="chatWithAgent(agent.id)">开始聊天</button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <!-- 跨物种交流系统场景 -->
          <div v-else-if="currentScene === 'cross-species'" class="cross-species-scene">
            <h2>跨物种交流系统</h2>
            <div class="cross-species-content">
              <div class="species-section">
                <h3>物种信息</h3>
                <div class="species-list" v-if="speciesList.length > 0">
                  <div v-for="species in speciesList" :key="species.id" class="species-item">
                    <h4>{{ species.name }}</h4>
                    <p>{{ species.description }}</p>
                    <p>语言: {{ species.language }}</p>
                    <p>特征: {{ species.characteristics.join(', ') }}</p>
                  </div>
                </div>
                <div v-else class="no-species">
                  <p>加载物种信息中...</p>
                </div>
              </div>
              
              <div class="translation-section">
                <h3>翻译功能</h3>
                <div class="translation-form">
                  <textarea v-model="translationInput" placeholder="输入要翻译的文本"></textarea>
                  <div class="translation-options">
                    <select v-model="translationFrom">
                      <option v-for="language in languages" :key="language.id" :value="language.id">{{ language.name }}</option>
                    </select>
                    <span>→</span>
                    <select v-model="translationTo">
                      <option v-for="language in languages" :key="language.id" :value="language.id">{{ language.name }}</option>
                    </select>
                  </div>
                  <button @click="translateMessage">翻译</button>
                  <div v-if="translationResult" class="translation-result">
                    <h4>翻译结果</h4>
                    <p>{{ translationResult }}</p>
                  </div>
                </div>
              </div>
              
              <div class="communication-section">
                <h3>跨物种交流</h3>
                <div class="communication-form">
                  <select v-model="communicationFromSpecies">
                    <option v-for="species in speciesList" :key="species.id" :value="species.id">{{ species.name }}</option>
                  </select>
                  <span>→</span>
                  <select v-model="communicationToSpecies">
                    <option v-for="species in speciesList" :key="species.id" :value="species.id">{{ species.name }}</option>
                  </select>
                  <textarea v-model="communicationMessage" placeholder="输入要发送的消息"></textarea>
                  <button @click="sendCrossSpeciesMessage">发送消息</button>
                </div>
              </div>
              
              <div class="communication-history">
                <h3>交流历史</h3>
                <div class="history-list" v-if="communicationHistory.length > 0">
                  <div v-for="record in communicationHistory" :key="record.id" class="history-item">
                    <div class="history-header">
                      <span>{{ record.fromSpecies }} → {{ record.toSpecies }}</span>
                      <span>{{ formatTime(record.timestamp) }}</span>
                    </div>
                    <p>{{ record.content }}</p>
                    <p v-if="record.translatedContent" class="translated-content">翻译: {{ record.translatedContent }}</p>
                  </div>
                </div>
                <div v-else class="no-history">
                  <p>暂无交流历史</p>
                </div>
              </div>
            </div>
          </div>
          
          <!-- 智能城市交通系统场景 -->
          <div v-else-if="currentScene === 'traffic'" class="traffic-scene">
            <h2>智能城市交通系统</h2>
            <div class="traffic-content">
              <div class="traffic-overview">
                <h3>交通概览</h3>
                <div v-if="trafficOverview" class="overview-stats">
                  <div class="stat-item">
                    <span>总道路数: {{ trafficOverview.roadsCount }}</span>
                  </div>
                  <div class="stat-item">
                    <span>总车辆数: {{ trafficOverview.vehiclesCount }}</span>
                  </div>
                  <div class="stat-item">
                    <span>平均交通流量: {{ trafficOverview.averageFlow }}</span>
                  </div>
                  <div class="stat-item">
                    <span>平均车速: {{ trafficOverview.averageSpeed }} km/h</span>
                  </div>
                </div>
                <div v-else class="no-overview">
                  <p>加载交通概览中...</p>
                </div>
              </div>
              
              <div class="road-network">
                <h3>道路网络</h3>
                <div class="roads-list" v-if="roads.length > 0">
                  <div v-for="road in roads" :key="road.id" class="road-item">
                    <h4>{{ road.name }}</h4>
                    <p>长度: {{ road.length }} km</p>
                    <p>类型: {{ road.type }}</p>
                    <p>当前流量: {{ road.currentFlow }}</p>
                    <p>状态: {{ road.status }}</p>
                  </div>
                </div>
                <div v-else class="no-roads">
                  <p>加载道路信息中...</p>
                </div>
              </div>
              
              <div class="traffic-light-control">
                <h3>交通信号灯控制</h3>
                <div class="traffic-lights-list" v-if="trafficLights.length > 0">
                  <div v-for="light in trafficLights" :key="light.id" class="traffic-light-item">
                    <h4>{{ light.name }}</h4>
                    <p>位置: {{ light.location }}</p>
                    <p>当前状态: {{ light.status }}</p>
                    <select v-model="lightStatusMap[light.id]" @change="updateTrafficLightStatus(light.id, lightStatusMap[light.id])">
                      <option value="red">红灯</option>
                      <option value="yellow">黄灯</option>
                      <option value="green">绿灯</option>
                    </select>
                  </div>
                </div>
                <div v-else class="no-traffic-lights">
                  <p>加载交通信号灯信息中...</p>
                </div>
              </div>
            </div>
          </div>
          
          <!-- 智能医疗系统场景 -->
          <div v-else-if="currentScene === 'medical'" class="medical-scene">
            <h2>智能医疗系统</h2>
            <div class="medical-content">
              <div class="npc-selection">
                <h3>选择NPC</h3>
                <select v-model="selectedMedicalNpcId" @change="fetchNpcHealth">
                  <option value="">选择NPC</option>
                  <option v-for="npc in npcs" :key="npc.id" :value="npc.id">{{ npc.name }}</option>
                </select>
              </div>
              
              <div v-if="selectedNpcHealth" class="health-info">
                <h3>{{ getNpcName(selectedMedicalNpcId) }}的健康状况</h3>
                <div class="health-stats">
                  <div class="stat-item">
                    <span>健康状态: {{ selectedNpcHealth.status }}</span>
                  </div>
                  <div class="stat-item">
                    <span>生命值: {{ selectedNpcHealth.vitality }}</span>
                  </div>
                  <div class="stat-item">
                    <span>精力: {{ selectedNpcHealth.energy }}</span>
                  </div>
                  <div class="stat-item">
                    <span>心情: {{ selectedNpcHealth.mood }}</span>
                  </div>
                </div>
                
                <div class="health-conditions" v-if="selectedNpcHealth.conditions.length > 0">
                  <h4>健康状况</h4>
                  <div class="conditions-list">
                    <div v-for="condition in selectedNpcHealth.conditions" :key="condition.id" class="condition-item">
                      <p>{{ condition.name }}: {{ condition.severity }}</p>
                      <p>{{ condition.description }}</p>
                    </div>
                  </div>
                </div>
                
                <div class="medical-actions">
                  <h4>医疗操作</h4>
                  <button @click="performDiagnosis">诊断</button>
                  <button @click="prescribeTreatment">开具治疗方案</button>
                  <button @click="updateHealthStatus">更新健康状态</button>
                </div>
              </div>
              
              <div v-else-if="selectedMedicalNpcId" class="no-health-data">
                <p>加载健康数据中...</p>
              </div>
              
              <div v-else class="no-selection">
                <p>请选择一个NPC查看健康状况</p>
              </div>
            </div>
          </div>
          
          <!-- 智能协作系统场景 -->
          <div v-else-if="currentScene === 'collaboration'" class="collaboration-scene">
            <h2>智能协作系统</h2>
            <div class="collaboration-content">
              <div class="tabs">
                <button @click="activeCollaborationTab = 'tasks'" :class="{ active: activeCollaborationTab === 'tasks' }">任务管理</button>
                <button @click="activeCollaborationTab = 'teams'" :class="{ active: activeCollaborationTab === 'teams' }">团队管理</button>
                <button @click="activeCollaborationTab = 'strategy'" :class="{ active: activeCollaborationTab === 'strategy' }">协作策略</button>
                <button @click="activeCollaborationTab = 'performance'" :class="{ active: activeCollaborationTab === 'performance' }">团队表现</button>
              </div>
              
              <!-- 任务管理标签 -->
              <div v-if="activeCollaborationTab === 'tasks'" class="tasks-tab">
                <h3>协作任务</h3>
                <div class="tasks-list" v-if="collaborationTasks.length > 0">
                  <div v-for="task in collaborationTasks" :key="task.id" class="task-item" :class="task.status">
                    <h4>{{ task.title }}</h4>
                    <p>{{ task.description }}</p>
                    <div class="task-meta">
                      <span>复杂度: {{ task.complexity }}</span>
                      <span>状态: {{ task.status }}</span>
                      <span>进度: {{ task.progress }}%</span>
                      <span>预计时间: {{ task.estimatedTime }}小时</span>
                    </div>
                    <div class="task-skills" v-if="task.requiredSkills.length > 0">
                      <span>所需技能: {{ task.requiredSkills.join(', ') }}</span>
                    </div>
                    <div class="task-actions">
                      <button @click="viewTaskDetails(task.id)">查看详情</button>
                      <button @click="startTask(task.id)" v-if="task.status === 'pending'">开始任务</button>
                      <button @click="updateTaskProgress(task.id)" v-if="task.status === 'in_progress'">更新进度</button>
                    </div>
                  </div>
                </div>
                <div v-else class="no-tasks">
                  <p>暂无协作任务</p>
                </div>
                
                <div class="create-task">
                  <h4>创建新任务</h4>
                  <div class="task-form">
                    <input type="text" v-model="newTask.title" placeholder="任务标题">
                    <textarea v-model="newTask.description" placeholder="任务描述"></textarea>
                    <select v-model="newTask.complexity">
                      <option value="low">低</option>
                      <option value="medium">中</option>
                      <option value="high">高</option>
                    </select>
                    <input type="text" v-model="newTask.skills" placeholder="所需技能，用逗号分隔">
                    <input type="number" v-model.number="newTask.estimatedTime" placeholder="预计时间（小时）">
                    <button @click="createCollaborationTask">创建任务</button>
                  </div>
                </div>
              </div>
              
              <!-- 团队管理标签 -->
              <div v-if="activeCollaborationTab === 'teams'" class="teams-tab">
                <h3>协作团队</h3>
                <div class="teams-list" v-if="collaborationTeams.length > 0">
                  <div v-for="team in collaborationTeams" :key="team.id" class="team-item">
                    <h4>{{ team.name }}</h4>
                    <div class="team-meta">
                      <span>成员: {{ team.members.map(id => getNpcName(id)).join(', ') }}</span>
                      <span>队长: {{ getNpcName(team.leader) }}</span>
                      <span>任务数: {{ team.tasks.length }}</span>
                    </div>
                    <div class="team-tasks" v-if="team.tasks.length > 0">
                      <h5>团队任务</h5>
                      <ul>
                        <li v-for="taskId in team.tasks" :key="taskId">
                          {{ collaborationTasks.find(t => t.id === taskId)?.title || '未知任务' }}
                        </li>
                      </ul>
                    </div>
                    <div class="team-actions">
                      <button @click="assignTaskToTeam(team.id)">分配任务</button>
                      <button @click="viewTeamPerformance(team.id)">查看表现</button>
                    </div>
                  </div>
                </div>
                <div v-else class="no-teams">
                  <p>暂无协作团队</p>
                </div>
                
                <div class="create-team">
                  <h4>创建新团队</h4>
                  <div class="team-form">
                    <input type="text" v-model="newTeamData.name" placeholder="团队名称">
                    <div class="team-members">
                      <label>团队成员:</label>
                      <div v-for="npc in npcs" :key="npc.id" class="member-checkbox">
                        <input type="checkbox" :id="`team-member-${npc.id}`" :value="npc.id" v-model="newTeamData.members">
                        <label :for="`team-member-${npc.id}`">{{ npc.name }}</label>
                      </div>
                    </div>
                    <select v-model="newTeamData.leader">
                      <option value="">选择队长</option>
                      <option v-for="npc in npcs" :key="npc.id" :value="npc.id">{{ npc.name }}</option>
                    </select>
                    <button @click="createCollaborationTeam">创建团队</button>
                  </div>
                </div>
              </div>
              
              <!-- 协作策略标签 -->
              <div v-if="activeCollaborationTab === 'strategy'" class="strategy-tab">
                <h3>协作策略</h3>
                <div class="strategy-selection">
                  <label>选择任务:</label>
                  <select v-model="selectedStrategyTaskId" @change="generateStrategy">
                    <option value="">选择任务</option>
                    <option v-for="task in collaborationTasks" :key="task.id" :value="task.id">{{ task.title }}</option>
                  </select>
                </div>
                
                <div v-if="currentStrategy" class="strategy-details">
                  <h4>任务: {{ currentStrategy.taskTitle }}</h4>
                  <div class="strategy-meta">
                    <span>复杂度: {{ currentStrategy.complexity }}</span>
                    <span>推荐团队规模: {{ currentStrategy.recommendedTeamSize }}人</span>
                    <span>预计时间: {{ currentStrategy.estimatedTime }}小时</span>
                  </div>
                  
                  <div class="strategy-phases">
                    <h5>任务阶段</h5>
                    <ul>
                      <li v-for="(phase, index) in currentStrategy.phases" :key="index">
                        {{ phase.name }}: {{ phase.duration.toFixed(1) }}小时
                      </li>
                    </ul>
                  </div>
                  
                  <div class="strategy-roles">
                    <h5>推荐角色</h5>
                    <ul>
                      <li v-for="(role, index) in currentStrategy.roles" :key="index">
                        {{ role }}
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
              
              <!-- 团队表现标签 -->
              <div v-if="activeCollaborationTab === 'performance'" class="performance-tab">
                <h3>团队表现</h3>
                <div class="performance-selection">
                  <label>选择团队:</label>
                  <select v-model="selectedPerformanceTeamId" @change="analyzeTeamPerformance">
                    <option value="">选择团队</option>
                    <option v-for="team in collaborationTeams" :key="team.id" :value="team.id">{{ team.name }}</option>
                  </select>
                </div>
                
                <div v-if="currentTeamPerformance" class="performance-details">
                  <h4>团队: {{ currentTeamPerformance.teamName }}</h4>
                  <div class="performance-stats">
                    <div class="stat-item">
                      <span>成员数: {{ currentTeamPerformance.memberCount }}</span>
                    </div>
                    <div class="stat-item">
                      <span>完成任务数: {{ currentTeamPerformance.completedTasks }}</span>
                    </div>
                    <div class="stat-item">
                      <span>进行中任务数: {{ currentTeamPerformance.inProgressTasks }}</span>
                    </div>
                    <div class="stat-item">
                      <span>成功率: {{ currentTeamPerformance.successRate.toFixed(1) }}%</span>
                    </div>
                    <div class="stat-item">
                      <span>平均完成时间: {{ currentTeamPerformance.averageCompletionTime.toFixed(1) }}小时</span>
                    </div>
                  </div>
                  
                  <div class="performance-strengths" v-if="currentTeamPerformance.strengths.length > 0">
                    <h5>优势</h5>
                    <ul>
                      <li v-for="(strength, index) in currentTeamPerformance.strengths" :key="index">
                        {{ strength }}
                      </li>
                    </ul>
                  </div>
                  
                  <div class="performance-weaknesses" v-if="currentTeamPerformance.weaknesses.length > 0">
                    <h5>改进空间</h5>
                    <ul>
                      <li v-for="(weakness, index) in currentTeamPerformance.weaknesses" :key="index">
                        {{ weakness }}
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <!-- 默认场景：NPC聚会场地 -->
          <div v-else class="default-scene">
            <div class="welcome-section">
              <h2>欢迎来到 NPC聚会场地</h2>
              <p>一个专为NPC设计的聚会空间，在这里大家可以开会、交流、学习和成长。</p>
            </div>
            
            <div class="party-venue">
              <h3>聚会场地</h3>
              <div class="venue-grid">
                <!-- 会议区域 -->
                <div class="meeting-section">
                  <h4>会议中心</h4>
                  <div class="meeting-room">
                    <div class="meeting-info">
                      <p>当前会议: <span v-if="currentMeeting">{{ currentMeeting.title }}</span><span v-else>无</span></p>
                      <p>参会人数: <span v-if="currentMeeting && currentMeeting.attendees">{{ currentMeeting.attendees.length }}</span><span v-else>0</span></p>
                    </div>
                    <div class="meeting-actions">
                      <input type="text" v-model="newMeetingTitle" placeholder="输入会议标题">
                      <button @click="startMeeting">开始会议</button>
                      <button v-if="currentMeeting" @click="endMeeting">结束会议</button>
                    </div>
                    <div class="meeting-attendees" v-if="currentMeeting">
                      <h5>参会人员</h5>
                      <div class="attendees-list">
                        <div v-for="(attendee, index) in currentMeeting.attendees" :key="index" class="attendee-item">
                          {{ attendee }}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                
                <!-- 交流区域 -->
                <div class="communication-section">
                  <h4>交流中心</h4>
                  <div class="communication-area">
                    <div class="chat-messages">
                      <div v-for="message in (chatMessages || []).slice(-8)" :key="message.id" class="chat-message" :class="message.sender">
                        <div class="message-content">
                          <p>{{ message.content }}</p>
                          <span class="message-time">{{ formatTime(message.timestamp) }}</span>
                        </div>
                      </div>
                    </div>
                    <div class="chat-input">
                      <input type="text" v-model="chatInput" placeholder="输入消息参与交流..." @keyup.enter="sendChatMessage">
                      <button @click="sendChatMessage">发送</button>
                    </div>
                  </div>
                </div>
                
                <!-- 学习成长区域 -->
                <div class="learning-section">
                  <h4>学习成长</h4>
                  <div class="learning-activities">
                    <div v-for="(activity, index) in learningActivities" :key="index" class="learning-item">
                      <h5>{{ activity.title }}</h5>
                      <p>{{ activity.description }}</p>
                      <div class="activity-stats">
                        <span>参与人数: {{ activity.participants }}</span>
                        <span>难度: {{ activity.difficulty }}</span>
                      </div>
                      <button @click="joinLearningActivity(index)">参与学习</button>
                    </div>
                  </div>
                </div>
                
                <!-- NPC状态区域 -->
                <div class="npc-status-section">
                  <h4>NPC状态</h4>
                  <div class="npc-status-list">
                    <div v-for="npc in (npcs || []).slice(0, 6)" :key="npc.id" class="npc-status-item">
                      <h5>{{ npc.name }}</h5>
                      <div class="npc-stats">
                        <span>状态: {{ npc.status || npc.activity }}</span>
                        <span>精力: {{ npc.energy }}</span>
                        <span>快乐: {{ npc.happiness }}</span>
                      </div>
                      <button @click="interactWithNpc(npc.id)">互动</button>
                    </div>
                  </div>
                </div>
                
                <!-- 训练集创建区域 -->
                <div class="training-section">
                  <h4>训练集创建</h4>
                  <div class="training-creation">
                    <div class="training-form">
                      <div class="form-group">
                        <label>训练集名称:</label>
                        <input type="text" v-model="newTrainingSet.name" placeholder="输入训练集名称">
                      </div>
                      <div class="form-group">
                        <label>输入集:</label>
                        <textarea v-model="newTrainingSet.inputs" placeholder="输入训练数据，每行一个输入"></textarea>
                      </div>
                      <div class="form-group">
                        <label>预期输出:</label>
                        <textarea v-model="newTrainingSet.expectedOutputs" placeholder="输入预期输出，每行一个输出"></textarea>
                      </div>
                      <div class="form-group">
                        <label>评分方式:</label>
                        <select v-model="newTrainingSet.ratingMethod">
                          <option value="exact_match">精确匹配</option>
                          <option value="similarity">相似度匹配</option>
                          <option value="custom">自定义评分</option>
                        </select>
                      </div>
                      <div class="form-group" v-if="newTrainingSet.ratingMethod === 'custom'">
                        <label>评分标准:</label>
                        <textarea v-model="newTrainingSet.ratingCriteria" placeholder="输入自定义评分标准"></textarea>
                      </div>
                      <button @click="createTrainingSet">创建训练集</button>
                    </div>
                    <div class="training-sets" v-if="trainingSets.length > 0">
                      <h5>已创建的训练集</h5>
                      <div class="training-sets-list">
                        <div v-for="(set, index) in trainingSets" :key="index" class="training-set-item">
                          <h6>{{ set.name }}</h6>
                          <p>输入数量: {{ set.inputs ? set.inputs.length : 0 }}</p>
                          <p>评分方式: {{ set.ratingMethod }}</p>
                          <button @click="deleteTrainingSet(index)">删除</button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                
                <!-- 账号系统区域 -->
                <div class="account-section">
                  <h4>账号系统</h4>
                  <div class="account-management">
                    <div class="account-selection">
                      <label>选择NPC:</label>
                      <select v-model="selectedAccountNpcId" @change="fetchNpcAccount">
                        <option value="">选择NPC</option>
                        <option v-for="npc in npcs" :key="npc.id" :value="npc.id">{{ npc.name }}</option>
                      </select>
                    </div>
                    <div class="account-details" v-if="currentAccount">
                      <h5>{{ getNpcName(selectedAccountNpcId) }}的账号信息</h5>
                      <div class="account-info">
                        <p>账号ID: {{ currentAccount.accountId }}</p>
                        <p>用户名: {{ currentAccount.username }}</p>
                        <p>邮箱: {{ currentAccount.email }}</p>
                        <p>注册时间: {{ formatTime(currentAccount.createdAt) }}</p>
                        <p>最后登录: {{ formatTime(currentAccount.lastLogin) }}</p>
                        <p>账号状态: {{ currentAccount.status }}</p>
                        <!-- 账号等级信息 -->
                        <div class="account-level">
                          <p>账号等级: {{ accountLevel }}</p>
                          <p>经验值: {{ accountExp }} / {{ accountLevel * 100 }}</p>
                          <div class="exp-bar">
                            <div class="exp-fill" :style="{ width: (accountExp / (accountLevel * 100)) * 100 + '%' }"></div>
                          </div>
                        </div>
                        <!-- 账号权限信息 -->
                        <div class="account-permissions" v-if="accountPermissions.length > 0">
                          <p>权限: {{ accountPermissions.join(', ') }}</p>
                        </div>
                      </div>
                      <div class="account-actions">
                        <button @click="resetPassword" class="reset-password-btn">重置密码</button>
                        <button @click="updateAccountStatus" class="update-status-btn">更新状态</button>
                        <button @click="viewLoginHistory" class="view-history-btn">查看登录历史</button>
                      </div>
                      <!-- 登录历史模态框 -->
                      <div v-if="showLoginHistory" class="modal">
                        <div class="modal-content">
                          <h5>登录历史</h5>
                          <div class="login-history-list">
                            <div v-for="(login, index) in loginHistory" :key="index" class="login-history-item">
                              <p>时间: {{ formatTime(login.timestamp) }}</p>
                              <p>IP地址: {{ login.ip }}</p>
                              <p>设备: {{ login.device }}</p>
                              <p>状态: {{ login.status }}</p>
                            </div>
                          </div>
                          <button @click="closeLoginHistory" class="close-btn">关闭</button>
                        </div>
                      </div>
                    </div>
                    <div class="account-details" v-else-if="selectedAccountNpcId">
                      <h5>创建账号</h5>
                      <div class="create-account-form">
                        <div class="form-group">
                          <label>用户名:</label>
                          <input type="text" v-model="newAccount.username" placeholder="输入用户名">
                        </div>
                        <div class="form-group">
                          <label>邮箱:</label>
                          <input type="email" v-model="newAccount.email" placeholder="输入邮箱">
                        </div>
                        <div class="form-group">
                          <label>密码:</label>
                          <input type="password" v-model="newAccount.password" placeholder="输入密码">
                        </div>
                        <button @click="createAccount" class="create-account-btn" :disabled="!newAccount.username || !newAccount.email || !newAccount.password">创建账号</button>
                      </div>
                    </div>
                    <div class="account-details" v-else>
                      <p>请选择一个NPC查看或创建账号</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <div class="quick-access">
              <h3>快速访问</h3>
              <div class="quick-access-grid">
                <button @click="switchScene('ai-chat')" class="quick-btn primary">开始聊天</button>
                <button @click="switchScene('social')" class="quick-btn">社交系统</button>
                <button @click="switchScene('growth')" class="quick-btn">成长系统</button>
                <button @click="switchScene('tasks')" class="quick-btn">任务系统</button>
                <button @click="switchScene('memory')" class="quick-btn">记忆系统</button>
                <button @click="switchScene('three-d')" class="quick-btn">3D场景</button>
                <button @click="switchScene('office')" class="quick-btn">办公室场景</button>
                <button @click="switchScene('home')" class="quick-btn">家的场景</button>
              </div>
            </div>
            
            <div class="system-status">
              <h3>场地状态</h3>
              <div class="status-grid">
                <div class="status-item">
                  <span class="status-label">在线NPC数量</span>
                  <span class="status-value">{{ npcs.length }}</span>
                </div>
                <div class="status-item">
                  <span class="status-label">活跃对话数</span>
                  <span class="status-value">{{ activeConversations }}</span>
                </div>
                <div class="status-item">
                  <span class="status-label">系统状态</span>
                  <span class="status-value">{{ systemHealth }}</span>
                </div>
                <div class="status-item">
                  <span class="status-label">AI响应时间</span>
                  <span class="status-value">{{ aiResponseTime }}ms</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import ThreeDScene from './components/ThreeDScene.vue';

// 基本状态
const sidebarOpen = ref(true);
const currentScene = ref('');

// NPC数据
const npcs = ref([
  { id: 1, name: '张三', job: '程序员', status: '工作中', energy: 80, happiness: 70, hunger: 30, social: 60, mbti: 'INTJ' },
  { id: 2, name: '李四', job: '设计师', status: '休息中', energy: 60, happiness: 80, hunger: 20, social: 70, mbti: 'INFP' },
  { id: 3, name: '王五', job: '产品经理', status: '会议中', energy: 70, happiness: 60, hunger: 40, social: 80, mbti: 'ENTP' },
  { id: 4, name: '赵六', job: '销售', status: '外出', energy: 90, happiness: 85, hunger: 25, social: 90, mbti: 'ESFP' }
]);

// 用户列表
const userList = ref([
  { uuid: '12345678-1234-5678-1234-567812345678', name: '用户1', avatar: 'https://via.placeholder.com/150', status: '在线', email: 'user1@example.com', createdAt: new Date(), lastLogin: new Date() },
  { uuid: '87654321-4321-5678-1234-567812345678', name: '用户2', avatar: 'https://via.placeholder.com/150', status: '离线', email: 'user2@example.com', createdAt: new Date(), lastLogin: new Date() }
]);

// 选择的用户
const selectedUser = ref(null);

// 社交关系
const socialRelations = ref([]);

// 成长系统
const selectedNpcId = ref('');
const selectedNpcGrowth = ref(null);
const experienceAmount = ref(10);
const newSkillName = ref('');

// 任务系统
const selectedTaskNpcId = ref('');
const npcTasks = ref([]);
const taskStatusMap = ref({});

// 购物系统
const selectedShoppingNpcId = ref('');
const products = ref([]);
const purchaseQuantities = ref({});
const shoppingRecords = ref([]);

// 娱乐系统
const selectedEntertainmentNpcId = ref('');
const activities = ref([]);
const entertainmentRecords = ref([]);

// 派对系统
const parties = ref([]);
const selectedPartyNpcId = ref('');
const newParty = ref({ title: '', description: '', organizer: '', date: '', location: '', theme: '' });

// 记忆系统
const selectedMemoryNpcId = ref('');
const selectedNpcMemory = ref(null);
const newMemory = ref({ type: '', content: '', relatedNpcId: '' });
const retrievedMemories = ref([]);
const retrieveParams = ref({ keyword: '', relatedNpcId: '' });

// 天气系统
const currentWeather = ref(null);
const currentSeason = ref('春季');
const weatherEffects = ref(null);

// 家庭系统
const families = ref([]);
const newFamily = ref({ name: '', description: '', home: '', members: [] });
const selectedFamilyId = ref('');
const newFamilyMember = ref({ npcId: '', relationshipWith: '', relationship: '' });
const updateRelationshipFamilyId = ref('');
const updateRelationship = ref({ npcId1: '', npcId2: '', relationship: '' });
const relationshipTypes = ref(['父子', '母子', '夫妻', '兄弟姐妹', '朋友']);

// 经济系统
const selectedEconomyNpcId = ref('');
const selectedNpcEconomy = ref(null);
const balanceTransaction = ref({ amount: 0, type: 'deposit' });
const investmentAmounts = ref({});
const investmentOptions = ref([]);
const newJob = ref({ title: '', salary: 0, company: '', position: '' });
const economyOverview = ref(null);

// AI控制中心
const selectedAiCharacter = ref(null);
const autoSettings = ref({ social: false, socialFrequency: 5, work: false, shopping: false, shoppingBudget: 100, entertainment: false });
const aiMissions = ref([]);

// 智能城市规划
const cityPlanning = ref(null);
const newDistrict = ref({ name: '', type: 'residential', area: 0, description: '' });
const developmentPlan = ref({ name: '', description: '', priority: 'medium', estimatedCost: 0 });

// 智能生态城市
const ecologicalIndicators = ref(null);
const indicatorUpdates = ref({});
const sustainableProjects = ref([]);
const projectProgressUpdates = ref({});
const newProject = ref({ name: '', description: '', type: 'renewableEnergy', budget: 0 });
const ecoCityOptimization = ref(null);

// 脑机接口
const bciDevices = ref([]);
const bciConnections = ref([]);
const selectedNpcForConnection = ref('');
const selectedNpcForCommand = ref('');
const commandType = ref('move');
const commandTarget = ref('');

// 数字身份
const selectedIdentityNpcId = ref('');
const currentIdentity = ref(null);
const newBadge = ref({ name: '', description: '' });

// 聊天系统
const chatMessages = ref([]);
const chatInput = ref('');
const popularTopics = ref(['工作', '生活', '娱乐', '科技']);
const recommendedAgents = ref([]);

// 默认场景
const currentMeeting = ref(null);
const newMeetingTitle = ref('');
const learningActivities = ref([
  { title: 'Vue 3 基础', description: '学习 Vue 3 的基本语法和组件', participants: 10, difficulty: '初级' },
  { title: 'Node.js 进阶', description: '深入学习 Node.js 的高级特性', participants: 5, difficulty: '高级' }
]);
const trainingSets = ref([]);
const newTrainingSet = ref({ name: '', inputs: '', expectedOutputs: '', ratingMethod: 'exact_match', ratingCriteria: '' });
const selectedAccountNpcId = ref('');
const currentAccount = ref(null);
const newAccount = ref({ username: '', email: '', password: '' });
const accountLevel = ref(1);
const accountExp = ref(0);
const accountPermissions = ref([]);
const showLoginHistory = ref(false);
const loginHistory = ref([]);

// 跨物种交流系统
const speciesList = ref([
  { id: 1, name: '人类', description: '普通人类，具有理性思维和创造力', language: '人类语言', characteristics: ['理性', '创造力', '适应性强'] },
  { id: 2, name: '精灵', description: '长寿的精灵族，擅长魔法和艺术', language: '精灵语', characteristics: ['长寿', '擅长魔法', '优雅'] },
  { id: 3, name: '兽人', description: '强壮的兽人，擅长战斗和体力劳动', language: '兽人语', characteristics: ['强壮', '勇敢', '忠诚'] },
  { id: 4, name: '龙族', description: '强大的龙族，拥有悠久的历史和智慧', language: '龙语', characteristics: ['强大', '智慧', '高傲'] },
  { id: 5, name: '海族', description: '生活在水中的种族，擅长游泳和水下活动', language: '海族语', characteristics: ['擅长游泳', '适应水下环境', '神秘'] },
  { id: 6, name: '矮人', description: '矮人族，擅长工艺和采矿', language: '矮人语', characteristics: ['擅长工艺', '坚韧', '好酒'] }
]);
const languages = ref([
  { id: 1, name: '人类语言' },
  { id: 2, name: '精灵语' },
  { id: 3, name: '兽人语' },
  { id: 4, name: '龙语' },
  { id: 5, name: '海族语' },
  { id: 6, name: '矮人语' }
]);
const translationInput = ref('');
const translationFrom = ref(1);
const translationTo = ref(2);
const translationResult = ref('');
const communicationFromSpecies = ref(1);
const communicationToSpecies = ref(2);
const communicationMessage = ref('');
const communicationHistory = ref([]);

// 智能城市交通系统
const trafficOverview = ref({
  roadsCount: 50,
  vehiclesCount: 200,
  averageFlow: 75,
  averageSpeed: 45
});
const roads = ref([
  { id: 1, name: '主干道1', length: 10, type: '高速公路', currentFlow: 80, status: '畅通' },
  { id: 2, name: '主干道2', length: 8, type: '高速公路', currentFlow: 90, status: '拥堵' },
  { id: 3, name: '支路1', length: 5, type: '普通公路', currentFlow: 60, status: '畅通' }
]);
const trafficLights = ref([
  { id: 1, name: '信号灯1', location: '主干道1与支路1交叉口', status: 'green' },
  { id: 2, name: '信号灯2', location: '主干道2与支路1交叉口', status: 'red' }
]);
const lightStatusMap = ref({});

// 智能医疗系统
const selectedMedicalNpcId = ref('');
const selectedNpcHealth = ref(null);

// 智能协作系统
const activeCollaborationTab = ref('tasks');
const collaborationTasks = ref([
  {
    id: 1,
    title: '城市公园建设',
    description: '设计并建设一个新的城市公园，包括绿化、设施和娱乐区域',
    complexity: 'high',
    status: 'pending',
    requiredSkills: ['设计', '工程', '管理', '园艺'],
    estimatedTime: 72,
    progress: 0,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    id: 2,
    title: '社区健康检查',
    description: '为社区居民提供免费的健康检查服务',
    complexity: 'medium',
    status: 'in_progress',
    requiredSkills: ['医疗', '护理', '沟通'],
    estimatedTime: 24,
    progress: 45,
    createdAt: new Date(),
    updatedAt: new Date()
  }
]);
const collaborationTeams = ref([
  {
    id: 1,
    name: '城市建设队',
    members: [1, 2, 3],
    leader: 1,
    tasks: [1],
    createdAt: new Date()
  },
  {
    id: 2,
    name: '医疗服务队',
    members: [4, 5],
    leader: 4,
    tasks: [2],
    createdAt: new Date()
  }
]);
const newTask = ref({ title: '', description: '', complexity: 'medium', skills: '', estimatedTime: 24 });
const newTeamData = ref({ name: '', members: [], leader: '' });
const selectedStrategyTaskId = ref('');
const currentStrategy = ref(null);
const selectedPerformanceTeamId = ref('');
const currentTeamPerformance = ref(null);

// 其他状态
const activeConversations = ref(0);
const systemHealth = ref('正常');
const aiResponseTime = ref(100);

// 方法
const toggleSidebar = () => {
  sidebarOpen.value = !sidebarOpen.value;
};

const switchScene = (scene) => {
  currentScene.value = scene;
};

const generateBehavior = (npcId, scene) => {
  // 生成NPC行为逻辑
};

const getNpcName = (npcId) => {
  const npc = npcs.value.find(n => n.id === npcId);
  return npc ? npc.name : '未知NPC';
};

const formatTime = (timestamp) => {
  if (!timestamp) return '未知';
  return new Date(timestamp).toLocaleString();
};

const formatDate = (date) => {
  if (!date) return '未知';
  return new Date(date).toLocaleDateString();
};

const fetchNpcGrowth = () => {
  // 获取NPC成长数据
};

const updateExperience = (npcId, amount) => {
  // 更新经验值
};

const addSkill = (npcId, skillName) => {
  // 添加技能
};

const fetchNpcTasks = () => {
  // 获取NPC任务
};

const updateTaskStatus = (taskId, status) => {
  // 更新任务状态
};

const purchaseProduct = (npcId, productId, quantity) => {
  // 购买商品
};

const participateActivity = (npcId, activityId) => {
  // 参与活动
};

const createParty = () => {
  // 创建派对
};

const joinParty = (partyId, npcId) => {
  // 参加派对
};

const fetchNpcMemory = () => {
  // 获取NPC记忆
};

const addMemory = () => {
  // 添加记忆
};

const retrieveMemory = () => {
  // 检索记忆
};

const updateWeather = () => {
  // 更新天气
};

const changeSeason = () => {
  // 切换季节
};

const createCityDistrict = () => {
  // 创建城市区域
};

const updateCityDevelopment = () => {
  // 更新城市发展
};

// 跨物种交流系统方法
const translateMessage = async () => {
  try {
    // 模拟翻译请求
    translationResult.value = `翻译结果: ${translationInput.value}`;
  } catch (error) {
    console.error('翻译失败:', error);
  }
};

const sendCrossSpeciesMessage = async () => {
  try {
    const fromSpecies = speciesList.value.find(s => s.id === communicationFromSpecies.value)?.name || '';
    const toSpecies = speciesList.value.find(s => s.id === communicationToSpecies.value)?.name || '';
    
    const newMessage = {
      id: Date.now(),
      fromSpecies,
      toSpecies,
      content: communicationMessage.value,
      translatedContent: `[翻译] ${communicationMessage.value}`,
      timestamp: new Date()
    };
    
    communicationHistory.value.push(newMessage);
    communicationMessage.value = '';
  } catch (error) {
    console.error('发送消息失败:', error);
  }
};

// 智能城市交通系统方法
const updateTrafficLightStatus = async (lightId, status) => {
  try {
    // 模拟更新交通信号灯状态
    const light = trafficLights.value.find(l => l.id === lightId);
    if (light) {
      light.status = status;
    }
  } catch (error) {
    console.error('更新交通信号灯状态失败:', error);
  }
};

// 智能医疗系统方法
const fetchNpcHealth = async () => {
  try {
    // 模拟获取健康数据
    selectedNpcHealth.value = {
      status: '健康',
      vitality: 100,
      energy: 80,
      mood: 70,
      conditions: []
    };
  } catch (error) {
    console.error('获取健康数据失败:', error);
  }
};

const performDiagnosis = async () => {
  try {
    // 模拟诊断
    alert('诊断完成: 健康状态良好');
  } catch (error) {
    console.error('诊断失败:', error);
  }
};

const prescribeTreatment = async () => {
  try {
    // 模拟开具治疗方案
    alert('治疗方案已开具: 保持健康的生活方式');
  } catch (error) {
    console.error('开具治疗方案失败:', error);
  }
};

const updateHealthStatus = async () => {
  try {
    // 模拟更新健康状态
    if (selectedNpcHealth.value) {
      selectedNpcHealth.value.status = '健康';
      selectedNpcHealth.value.vitality = 100;
      alert('健康状态已更新');
    }
  } catch (error) {
    console.error('更新健康状态失败:', error);
  }
};

// 智能协作系统方法
const createCollaborationTask = async () => {
  try {
    const skills = newTask.value.skills.split(',').map(skill => skill.trim()).filter(skill => skill);
    const newTaskData = {
      id: collaborationTasks.value.length + 1,
      title: newTask.value.title,
      description: newTask.value.description,
      complexity: newTask.value.complexity,
      status: 'pending',
      requiredSkills: skills,
      estimatedTime: newTask.value.estimatedTime,
      progress: 0,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    collaborationTasks.value.push(newTaskData);
    
    // 重置表单
    newTask.value = { title: '', description: '', complexity: 'medium', skills: '', estimatedTime: 24 };
    
    alert('任务创建成功');
  } catch (error) {
    console.error('创建任务失败:', error);
    alert('创建任务失败');
  }
};

const createCollaborationTeam = async () => {
  try {
    if (newTeamData.value.members.length === 0) {
      alert('请至少选择一名团队成员');
      return;
    }
    
    if (!newTeamData.value.leader) {
      alert('请选择队长');
      return;
    }
    
    const newTeam = {
      id: collaborationTeams.value.length + 1,
      name: newTeamData.value.name,
      members: newTeamData.value.members,
      leader: newTeamData.value.leader,
      tasks: [],
      createdAt: new Date()
    };
    
    collaborationTeams.value.push(newTeam);
    
    // 重置表单
    newTeamData.value = { name: '', members: [], leader: '' };
    
    alert('团队创建成功');
  } catch (error) {
    console.error('创建团队失败:', error);
    alert('创建团队失败');
  }
};

const startTask = async (taskId) => {
  try {
    const task = collaborationTasks.value.find(t => t.id === taskId);
    if (task) {
      task.status = 'in_progress';
      task.updatedAt = new Date();
      alert('任务已开始');
    }
  } catch (error) {
    console.error('开始任务失败:', error);
    alert('开始任务失败');
  }
};

const updateTaskProgress = async (taskId) => {
  try {
    const progress = prompt('请输入任务进度（0-100）:');
    const progressValue = parseInt(progress);
    
    if (isNaN(progressValue) || progressValue < 0 || progressValue > 100) {
      alert('请输入有效的进度值');
      return;
    }
    
    const task = collaborationTasks.value.find(t => t.id === taskId);
    if (task) {
      task.progress = progressValue;
      task.updatedAt = new Date();
      
      if (progressValue >= 100) {
        task.status = 'completed';
        alert('任务已完成');
      } else {
        alert('进度更新成功');
      }
    }
  } catch (error) {
    console.error('更新进度失败:', error);
    alert('更新进度失败');
  }
};

const assignTaskToTeam = async (teamId) => {
  try {
    const taskOptions = collaborationTasks.value
      .filter(task => task.status === 'pending')
      .map(task => `${task.id}: ${task.title}`)
      .join('\n');
    
    if (taskOptions === '') {
      alert('暂无待分配的任务');
      return;
    }
    
    const taskIdStr = prompt(`请选择要分配的任务ID:\n${taskOptions}`);
    const taskId = parseInt(taskIdStr);
    
    if (isNaN(taskId)) {
      alert('请输入有效的任务ID');
      return;
    }
    
    const task = collaborationTasks.value.find(t => t.id === taskId);
    const team = collaborationTeams.value.find(t => t.id === teamId);
    
    if (task && team) {
      if (!team.tasks.includes(taskId)) {
        team.tasks.push(taskId);
      }
      task.status = 'assigned';
      task.updatedAt = new Date();
      
      alert('任务分配成功');
    } else {
      alert('任务或团队不存在');
    }
  } catch (error) {
    console.error('分配任务失败:', error);
    alert('分配任务失败');
  }
};

const generateStrategy = async () => {
  try {
    if (!selectedStrategyTaskId.value) return;
    
    const task = collaborationTasks.value.find(t => t.id === parseInt(selectedStrategyTaskId.value));
    if (!task) return;
    
    // 模拟生成协作策略
    currentStrategy.value = {
      taskId: task.id,
      taskTitle: task.title,
      complexity: task.complexity,
      requiredSkills: task.requiredSkills,
      recommendedTeamSize: task.complexity === 'high' ? 4 : task.complexity === 'medium' ? 3 : 2,
      estimatedTime: task.estimatedTime,
      phases: [],
      roles: []
    };
    
    // 根据任务类型生成不同的策略
    if (task.title.includes('建设')) {
      currentStrategy.value.phases = [
        { name: '规划设计', duration: task.estimatedTime * 0.3 },
        { name: '资源准备', duration: task.estimatedTime * 0.2 },
        { name: '实施建设', duration: task.estimatedTime * 0.4 },
        { name: '验收调试', duration: task.estimatedTime * 0.1 }
      ];
      currentStrategy.value.roles = ['设计师', '工程师', '项目经理', '施工人员'];
    } else if (task.title.includes('健康')) {
      currentStrategy.value.phases = [
        { name: '准备阶段', duration: task.estimatedTime * 0.2 },
        { name: '健康检查', duration: task.estimatedTime * 0.6 },
        { name: '结果分析', duration: task.estimatedTime * 0.2 }
      ];
      currentStrategy.value.roles = ['医生', '护士', '接待员', '数据分析师'];
    } else {
      currentStrategy.value.phases = [
        { name: '准备', duration: task.estimatedTime * 0.2 },
        { name: '执行', duration: task.estimatedTime * 0.6 },
        { name: '完成', duration: task.estimatedTime * 0.2 }
      ];
      currentStrategy.value.roles = ['协调员', '执行人员', '质量控制'];
    }
  } catch (error) {
    console.error('生成策略失败:', error);
    alert('生成策略失败');
  }
};

const analyzeTeamPerformance = async () => {
  try {
    if (!selectedPerformanceTeamId.value) return;
    
    const team = collaborationTeams.value.find(t => t.id === parseInt(selectedPerformanceTeamId.value));
    if (!team) return;
    
    const completedTasks = collaborationTasks.value.filter(t => 
      team.tasks.includes(t.id) && t.status === 'completed'
    );
    
    const inProgressTasks = collaborationTasks.value.filter(t => 
      team.tasks.includes(t.id) && t.status === 'in_progress'
    );
    
    // 模拟分析团队表现
    currentTeamPerformance.value = {
      teamId: team.id,
      teamName: team.name,
      memberCount: team.members.length,
      completedTasks: completedTasks.length,
      inProgressTasks: inProgressTasks.length,
      totalTasks: team.tasks.length,
      successRate: team.tasks.length > 0 ? (completedTasks.length / team.tasks.length) * 100 : 0,
      averageCompletionTime: 24,
      strengths: [],
      weaknesses: []
    };
    
    // 分析优势和劣势
    if (currentTeamPerformance.value.successRate >= 80) {
      currentTeamPerformance.value.strengths.push('任务完成率高');
    } else {
      currentTeamPerformance.value.weaknesses.push('任务完成率需要提高');
    }
    
    if (currentTeamPerformance.value.averageCompletionTime < 24) {
      currentTeamPerformance.value.strengths.push('任务完成速度快');
    } else {
      currentTeamPerformance.value.weaknesses.push('任务完成速度需要提高');
    }
  } catch (error) {
    console.error('分析团队表现失败:', error);
    alert('分析团队表现失败');
  }
};

const viewTaskDetails = async (taskId) => {
  try {
    const task = collaborationTasks.value.find(t => t.id === taskId);
    if (task) {
      alert(`任务详情:\n标题: ${task.title}\n描述: ${task.description}\n复杂度: ${task.complexity}\n状态: ${task.status}\n进度: ${task.progress}%\n预计时间: ${task.estimatedTime}小时\n所需技能: ${task.requiredSkills.join(', ')}`);
    }
  } catch (error) {
    console.error('查看任务详情失败:', error);
  }
};

const viewTeamPerformance = async (teamId) => {
  try {
    selectedPerformanceTeamId.value = teamId;
    activeCollaborationTab.value = 'performance';
    await analyzeTeamPerformance();
  } catch (error) {
    console.error('查看团队表现失败:', error);
  }
};

const updateIndicator = (key, value) => {
  // 更新生态指标
};

const updateProjectProgress = (projectId, progress) => {
  // 更新项目进度
};

const addSustainableProject = () => {
  // 添加可持续发展项目
};

const generateOptimization = () => {
  // 生成优化方案
};

const connectDevice = (npcId, deviceId) => {
  // 连接设备
};

const disconnectDevice = (npcId) => {
  // 断开设备
};

const generateCommand = (npcId, type, target) => {
  // 生成命令
};

const fetchIdentity = () => {
  // 获取数字身份
};

const addBadge = (npcId, badgeName, badgeDescription) => {
  // 添加徽章
};

const sendChatMessage = () => {
  // 发送聊天消息
};

const selectTopic = (topic) => {
  // 选择话题
};

const chatWithAgent = (agentId) => {
  // 与Agent聊天
};

const startMeeting = () => {
  // 开始会议
};

const endMeeting = () => {
  // 结束会议
};

const joinLearningActivity = (index) => {
  // 参与学习活动
};

const createTrainingSet = () => {
  // 创建训练集
};

const deleteTrainingSet = (index) => {
  // 删除训练集
};

const fetchNpcAccount = () => {
  // 获取NPC账号
};

const createAccount = () => {
  // 创建账号
};

const resetPassword = () => {
  // 重置密码
};

const updateAccountStatus = () => {
  // 更新账号状态
};

const viewLoginHistory = () => {
  // 查看登录历史
};

const closeLoginHistory = () => {
  // 关闭登录历史
};

const saveAutoSettings = () => {
  // 保存自动设置
};

const autoManageCharacter = (npcId) => {
  // 自动管理角色
};

const generateMissions = () => {
  // 生成任务
};

const startMission = (missionId) => {
  // 开始任务
};

const completeMission = (missionId) => {
  // 完成任务
};

const analyzeNpcBehavior = () => {
  // 分析NPC行为
};

const analyzeRelationships = () => {
  // 分析关系
};

const analyzeEconomy = () => {
  // 分析经济
};

const getIndicatorName = (key) => {
  // 获取指标名称
  const indicatorMap = {
    airQuality: '空气质量',
    waterQuality: '水质',
    energyUsage: '能源使用',
    wasteManagement: '废物管理',
    greenCoverage: '绿化覆盖率'
  };
  return indicatorMap[key] || key;
};

const getIndicatorUnit = (key) => {
  // 获取指标单位
  const unitMap = {
    airQuality: 'AQI',
    waterQuality: '级别',
    energyUsage: 'kWh',
    wasteManagement: '吨',
    greenCoverage: '%'
  };
  return unitMap[key] || '';
};

const getIndicatorMax = (key) => {
  // 获取指标最大值
  const maxMap = {
    airQuality: 500,
    waterQuality: 5,
    energyUsage: 10000,
    wasteManagement: 1000,
    greenCoverage: 100
  };
  return maxMap[key] || 100;
};

const getDeviceTypeName = (type) => {
  // 获取设备类型名称
  const typeMap = {
    basic: '基础设备',
    advanced: '高级设备',
    experimental: '实验设备'
  };
  return typeMap[type] || type;
};

const getCapabilityName = (capability) => {
  // 获取能力名称
  const capabilityMap = {
    movement: '移动控制',
    communication: '通信',
    memory: '记忆访问',
    emotion: '情绪检测'
  };
  return capabilityMap[capability] || capability;
};

const getComplexityName = (complexity) => {
  // 获取复杂度名称
  const complexityMap = {
    low: '低',
    medium: '中',
    high: '高'
  };
  return complexityMap[complexity] || complexity;
};

const getStatusText = (status) => {
  // 获取状态文本
  const statusMap = {
    pending: '待开始',
    in_progress: '进行中',
    completed: '已完成'
  };
  return statusMap[status] || status;
};

const getPriorityText = (priority) => {
  // 获取优先级文本
  const priorityMap = {
    low: '低',
    medium: '中',
    high: '高'
  };
  return priorityMap[priority] || priority;
};

const viewUserDetails = (uuid) => {
  // 查看用户详情
};

const editUser = (uuid) => {
  // 编辑用户
};

const updateUserAvatar = (uuid) => {
  // 更新用户头像
};

const updateUser3DAvatar = (uuid) => {
  // 更新用户3D头像
};

const resetUserPassword = (uuid) => {
  // 重置用户密码
};

const updateUserStatus = (uuid) => {
  // 更新用户状态
};

// 初始化
onMounted(() => {
  // 初始化数据
  currentScene.value = 'office';
});
</script>

<style scoped>
/* 基本样式 */
.app {
  font-family: Arial, sans-serif;
  min-height: 100vh;
  background-color: #f5f5f5;
}

.app-header {
  background-color: #333;
  color: white;
  padding: 1rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.app-content {
  display: flex;
}

.sidebar {
  width: 250px;
  background-color: #2c3e50;
  color: white;
  padding: 1rem;
  transition: width 0.3s;
}

.sidebar.closed {
  width: 0;
  padding: 0;
  overflow: hidden;
}

.sidebar-nav {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.nav-section {
  margin-bottom: 1rem;
}

.nav-section h3 {
  margin-bottom: 0.5rem;
  font-size: 1rem;
  color: #bdc3c7;
}

.nav-section ul {
  list-style: none;
  padding: 0;
  margin: 0;
}

.nav-section li {
  margin-bottom: 0.5rem;
}

.nav-section button {
  background-color: transparent;
  color: white;
  border: none;
  padding: 0.5rem;
  width: 100%;
  text-align: left;
  cursor: pointer;
  border-radius: 4px;
  transition: background-color 0.3s;
}

.nav-section button:hover {
  background-color: rgba(255, 255, 255, 0.1);
}

.core-btn {
  background-color: #3498db !important;
  font-weight: bold;
}

.main-content {
  flex: 1;
  padding: 1rem;
}

.scene-container {
  background-color: white;
  border-radius: 8px;
  padding: 1rem;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

/* 场景样式 */
.office-scene,
.home-scene,
.social-scene,
.growth-scene,
.tasks-scene,
.mall-scene,
.entertainment-scene,
.party-scene,
.shopping-scene,
.entertainment-system-scene,
.party-system-scene,
.info-exchange-scene,
.memory-scene,
.weather-scene,
.family-scene,
.economy-scene,
.ai-center-scene,
.city-planning-scene,
.eco-city-scene,
.bci-scene,
.identity-scene,
.account-system-scene,
.ai-chat-scene {
  margin-bottom: 1rem;
}

.scene-description {
  margin-bottom: 1rem;
}

.scene-facilities {
  margin-top: 1rem;
}

.npcs {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 1rem;
  margin-top: 1rem;
}

.npc {
  background-color: #f9f9f9;
  border: 1px solid #ddd;
  border-radius: 8px;
  padding: 1rem;
}

.npc-info {
  margin-bottom: 1rem;
}

.npc-stats {
  display: flex;
  gap: 1rem;
  margin-top: 0.5rem;
  font-size: 0.9rem;
  color: #666;
}

/* 用户列表样式 */
.user-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 1rem;
  margin-top: 1rem;
}

.user-item {
  display: flex;
  align-items: center;
  background-color: #f9f9f9;
  border: 1px solid #ddd;
  border-radius: 8px;
  padding: 1rem;
  gap: 1rem;
}

.user-avatar {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  overflow: hidden;
}

.user-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.user-info {
  flex: 1;
}

.user-actions {
  display: flex;
  gap: 0.5rem;
}

/* 表单样式 */
.form-group {
  margin-bottom: 1rem;
}

.form-group label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: bold;
}

.form-group input,
.form-group select,
.form-group textarea {
  width: 100%;
  padding: 0.5rem;
  border: 1px solid #ddd;
  border-radius: 4px;
}

.form-group textarea {
  resize: vertical;
  min-height: 100px;
}

/* 按钮样式 */
button {
  padding: 0.5rem 1rem;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.9rem;
  transition: background-color 0.3s;
}

button:hover {
  opacity: 0.8;
}

button.primary {
  background-color: #3498db;
  color: white;
}

button.secondary {
  background-color: #95a5a6;
  color: white;
}

button.danger {
  background-color: #e74c3c;
  color: white;
}

/* 网格布局 */
.grid {
  display: grid;
  gap: 1rem;
}

.grid-cols-2 {
  grid-template-columns: repeat(2, 1fr);
}

.grid-cols-3 {
  grid-template-columns: repeat(3, 1fr);
}

/* 卡片样式 */
.card {
  background-color: white;
  border: 1px solid #ddd;
  border-radius: 8px;
  padding: 1rem;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

/* 状态样式 */
.status-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.5rem;
  background-color: #f9f9f9;
  border-radius: 4px;
  margin-bottom: 0.5rem;
}

.status-label {
  font-weight: bold;
}

.status-value {
  color: #3498db;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .app-content {
    flex-direction: column;
  }

  .sidebar {
    width: 100%;
    height: auto;
  }

  .sidebar.closed {
    height: 0;
    padding: 0;
  }

  .npc {
    grid-template-columns: 1fr;
  }

  .user-item {
    flex-direction: column;
    text-align: center;
  }
}
</style>
