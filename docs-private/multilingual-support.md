# Mininpc 多语言支持系统设计

## 1. 系统概述

### 1.1 设计目标

- **国际化支持**：支持多语言界面和内容，满足不同国家和地区用户的需求
- **本地化体验**：提供符合当地文化和习惯的界面和内容
- **易于扩展**：设计灵活的语言包管理系统，方便添加新语言
- **性能优化**：确保多语言支持不影响系统性能
- **用户友好**：提供简单的语言切换机制，提升用户体验

### 1.2 支持语言

- **中文**：简体中文和繁体中文
- **英文**：美国英语和英国英语
- **日语**：标准日语
- **韩语**：标准韩语
- **西班牙语**：卡斯蒂利亚西班牙语
- **法语**：标准法语
- **德语**：标准德语
- **俄语**：标准俄语

### 1.3 架构图

```
┌─────────────────────┐
│     语言包管理      │
├─────────────────────┤
│  语言文件结构       │
│  语言包加载机制     │
│  语言包更新机制     │
└─────────┬───────────┘
          │
┌─────────▼───────────┐
│     国际化核心      │
├─────────────────────┤
│  i18n 配置          │
│  语言切换机制       │
│  本地化格式化       │
└─────────┬───────────┘
          │
┌─────────▼───────────┐
│     前端集成        │
├─────────────────────┤
│  组件国际化         │
│  动态内容国际化     │
│  日期时间国际化     │
│  数字货币国际化     │
└─────────┬───────────┘
          │
┌─────────▼───────────┐
│     后端支持        │
├─────────────────────┤
│  API 响应国际化     │
│  AI 生成内容国际化  │
│  错误消息国际化     │
└─────────┬───────────┘
          │
┌─────────▼───────────┐
│     管理工具        │
├─────────────────────┤
│  语言包编辑器       │
│  翻译管理系统       │
│  语言包同步工具     │
└─────────────────────┘
```

## 2. 技术实现

### 2.1 前端国际化

#### 2.1.1 技术栈

- **Vue I18n**：Vue 3 官方推荐的国际化插件
- **Intl.js**：国际化标准库，用于日期、时间、数字等格式化
- **Vue Router**：支持多语言路由
- **Pinia**：状态管理，存储当前语言设置

#### 2.1.2 语言文件结构

```
frontend/src/locales/
├── index.js          # 语言包配置和加载
├── zh-CN.json        # 简体中文
├── zh-TW.json        # 繁体中文
├── en-US.json        # 美国英语
├── en-GB.json        # 英国英语
├── ja-JP.json        # 日语
├── ko-KR.json        # 韩语
├── es-ES.json        # 西班牙语
├── fr-FR.json        # 法语
├── de-DE.json        # 德语
└── ru-RU.json        # 俄语
```

#### 2.1.3 语言文件示例 (zh-CN.json)

```json
{
  "common": {
    "hello": "你好",
    "welcome": "欢迎来到 Mininpc",
    "logout": "退出登录",
    "login": "登录",
    "register": "注册",
    "save": "保存",
    "cancel": "取消",
    "delete": "删除",
    "edit": "编辑",
    "add": "添加",
    "search": "搜索",
    "loading": "加载中...",
    "success": "操作成功",
    "error": "操作失败",
    "warning": "警告",
    "info": "信息"
  },
  "header": {
    "title": "Mininpc - AI NPC家园",
    "menu": "菜单",
    "dashboard": "仪表盘",
    "settings": "设置",
    "profile": "个人资料"
  },
  "sidebar": {
    "aiCenter": "AI交流中心",
    "aiControl": "AI控制中心",
    "aiChat": "AI聊天",
    "aiAgents": "AI Agent管理",
    "infoExchange": "信息交换",
    "npcSystem": "NPC系统",
    "social": "社交系统",
    "growth": "成长系统",
    "tasks": "任务系统",
    "memory": "记忆系统",
    "identity": "数字身份系统",
    "sceneSystem": "场景系统",
    "threeD": "3D房间场景",
    "office": "办公室场景",
    "home": "家的场景",
    "mall": "商场场景",
    "entertainment": "娱乐中心",
    "party": "派对场所",
    "lifeSystem": "生活系统",
    "shopping": "购物系统",
    "entertainmentSystem": "娱乐系统",
    "partySystem": "派对系统",
    "weather": "天气系统",
    "family": "家庭系统",
    "economy": "经济系统",
    "citySystem": "城市系统",
    "cityPlanning": "智能城市规划",
    "ecoCity": "智能生态城市",
    "bci": "脑机接口技术"
  },
  "scenes": {
    "office": {
      "title": "办公室场景",
      "description": "一个现代化的办公场所，有多个工位和会议室，NPC们在这里工作和交流。",
      "facilities": "设施",
      "workstations": "工位",
      "meetingRooms": "会议室",
      "pantry": "茶水间",
      "restArea": "休息区"
    },
    "home": {
      "title": "家的场景",
      "description": "NPC们居住的地方，有多个公寓，NPC们在这里休息和生活。",
      "facilities": "设施",
      "apartments": "公寓",
      "gym": "健身房",
      "garden": "花园",
      "convenienceStore": "便利店"
    }
  },
  "npc": {
    "name": "姓名",
    "job": "职业",
    "status": "状态",
    "energy": "精力",
    "happiness": "快乐",
    "hunger": "饥饿",
    "social": "社交",
    "behavior": "行为",
    "generateBehavior": "生成新行为"
  },
  "social": {
    "title": "社交系统",
    "relations": "社交关系",
    "intimacy": "亲密度",
    "interactions": "互动历史",
    "generateInteraction": "生成新互动",
    "dialogue": "对话",
    "cooperation": "合作",
    "conflict": "冲突",
    "noRelations": "暂无社交关系"
  },
  "growth": {
    "title": "成长系统",
    "level": "等级",
    "experience": "经验值",
    "skills": "技能",
    "updateExperience": "更新经验值",
    "skillExperience": "技能经验",
    "addSkill": "添加技能"
  },
  "tasks": {
    "title": "任务系统",
    "assignTask": "分配任务",
    "taskStatus": "任务状态",
    "inProgress": "进行中",
    "completed": "已完成",
    "failed": "失败",
    "taskReward": "任务奖励"
  },
  "shopping": {
    "title": "购物系统",
    "products": "商品",
    "price": "价格",
    "buy": "购买",
    "shoppingRecords": "购买记录"
  },
  "economy": {
    "title": "经济系统",
    "balance": "余额",
    "income": "收入",
    "expenses": "支出",
    "transfer": "转账",
    "companies": "公司",
    "investments": "投资"
  },
  "account": {
    "title": "账号系统",
    "accountId": "账号ID",
    "username": "用户名",
    "email": "邮箱",
    "password": "密码",
    "createAccount": "创建账号",
    "resetPassword": "重置密码",
    "loginHistory": "登录历史",
    "accountLevel": "账号等级",
    "permissions": "权限"
  },
  "entertainment": {
    "title": "娱乐系统",
    "activities": "娱乐活动",
    "participate": "参与",
    "entertainmentRecords": "娱乐记录"
  },
  "party": {
    "title": "派对系统",
    "parties": "派对",
    "joinParty": "加入派对",
    "createParty": "创建派对"
  },
  "memory": {
    "title": "记忆系统",
    "memories": "记忆",
    "addMemory": "添加记忆",
    "retrieveMemory": "检索记忆"
  },
  "weather": {
    "title": "天气系统",
    "currentWeather": "当前天气",
    "updateWeather": "更新天气"
  },
  "family": {
    "title": "家庭系统",
    "familyMembers": "家庭成员",
    "familyActivities": "家庭活动"
  },
  "city": {
    "title": "城市系统",
    "cityPlanning": "城市规划",
    "ecoCity": "生态城市",
    "bci": "脑机接口"
  }
}
```

#### 2.1.4 Vue I18n 配置

**frontend/src/locales/index.js**：

```javascript
import { createI18n } from 'vue-i18n'
import zhCN from './zh-CN.json'
import zhTW from './zh-TW.json'
import enUS from './en-US.json'
import enGB from './en-GB.json'
import jaJP from './ja-JP.json'
import koKR from './ko-KR.json'
import esES from './es-ES.json'
import frFR from './fr-FR.json'
import deDE from './de-DE.json'
import ruRU from './ru-RU.json'

const messages = {
  'zh-CN': zhCN,
  'zh-TW': zhTW,
  'en-US': enUS,
  'en-GB': enGB,
  'ja-JP': jaJP,
  'ko-KR': koKR,
  'es-ES': esES,
  'fr-FR': frFR,
  'de-DE': deDE,
  'ru-RU': ruRU
}

const i18n = createI18n({
  locale: localStorage.getItem('language') || 'zh-CN',
  fallbackLocale: 'en-US',
  messages,
  legacy: false,
  globalInjection: true
})

export default i18n
```

#### 2.1.5 集成到 Vue 应用

**frontend/src/main.js**：

```javascript
import { createApp } from 'vue'
import App from './App.vue'
import i18n from './locales'

const app = createApp(App)
app.use(i18n)
app.mount('#app')
```

#### 2.1.6 组件中使用

```vue
<template>
  <div class="app">
    <header class="app-header">
      <h1>{{ $t('header.title') }}</h1>
      <div class="header-actions">
        <div class="language-selector">
          <select v-model="currentLanguage" @change="changeLanguage">
            <option value="zh-CN">简体中文</option>
            <option value="zh-TW">繁体中文</option>
            <option value="en-US">English (US)</option>
            <option value="en-GB">English (UK)</option>
            <option value="ja-JP">日本語</option>
            <option value="ko-KR">한국어</option>
            <option value="es-ES">Español</option>
            <option value="fr-FR">Français</option>
            <option value="de-DE">Deutsch</option>
            <option value="ru-RU">Русский</option>
          </select>
        </div>
        <button @click="toggleSidebar" class="sidebar-toggle">
          {{ $t('sidebar.menu') }}
        </button>
      </div>
    </header>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from 'vue-i18n'

const { locale } = useI18n()
const currentLanguage = ref(locale.value)

const changeLanguage = () => {
  locale.value = currentLanguage.value
  localStorage.setItem('language', currentLanguage.value)
}

// 监听语言变化
watch(locale, (newLocale) => {
  currentLanguage.value = newLocale
})
</script>
```

### 2.2 后端国际化

#### 2.2.1 技术栈

- **i18n-js**：Node.js 国际化库
- **express-i18n**：Express.js 国际化中间件
- **Intl.js**：国际化标准库

#### 2.2.2 语言文件结构

```
backend/locales/
├── index.js          # 语言包配置和加载
├── zh-CN.json        # 简体中文
├── zh-TW.json        # 繁体中文
├── en-US.json        # 美国英语
├── en-GB.json        # 英国英语
├── ja-JP.json        # 日语
├── ko-KR.json        # 韩语
├── es-ES.json        # 西班牙语
├── fr-FR.json        # 法语
├── de-DE.json        # 德语
└── ru-RU.json        # 俄语
```

#### 2.2.3 后端配置

**backend/locales/index.js**：

```javascript
const i18n = require('i18n')
const path = require('path')

const localesPath = path.join(__dirname)

i18n.configure({
  locales: ['zh-CN', 'zh-TW', 'en-US', 'en-GB', 'ja-JP', 'ko-KR', 'es-ES', 'fr-FR', 'de-DE', 'ru-RU'],
  defaultLocale: 'zh-CN',
  directory: localesPath,
  objectNotation: true,
  api: {
    __: 't',  // 用于模板中的翻译
    __n: 'tn' // 用于复数形式
  }
})

module.exports = i18n
```

#### 2.2.4 集成到 Express 应用

**backend/server.js**：

```javascript
const express = require('express')
const i18n = require('./locales')

const app = express()

// 使用 i18n 中间件
app.use(i18n.init)

// 语言切换中间件
app.use((req, res, next) => {
  const lang = req.headers['accept-language'] || 'zh-CN'
  const locale = lang.split(',')[0].split(';')[0]
  req.setLocale(locale)
  next()
})

// API 响应国际化
app.get('/api/npcs', (req, res) => {
  const npcs = [
    {
      id: 1,
      name: req.t('npc.name') + ' 1',
      job: req.t('npc.job') + ' 1',
      status: req.t('npc.status') + ' 1'
    }
  ]
  res.json({
    success: true,
    message: req.t('common.success'),
    data: { npcs }
  })
})

// 错误消息国际化
app.use((err, req, res, next) => {
  res.status(500).json({
    success: false,
    message: req.t('common.error'),
    error: req.t('common.internalError')
  })
})
```

### 2.3 AI 生成内容国际化

#### 2.3.1 实现方案

- **多语言提示模板**：为不同语言准备对应的提示模板
- **语言检测**：自动检测用户语言，生成对应语言的内容
- **翻译服务**：集成翻译 API，实现内容的多语言转换
- **文化适应**：根据不同语言和文化背景，调整 AI 生成内容

#### 2.3.2 示例实现

```javascript
// 多语言提示模板
const prompts = {
  'zh-CN': {
    behavior: '请为这个NPC生成一个自然的行为描述，场景是{{scene}}，NPC的职业是{{job}}，性格是{{personality}}。',
    interaction: '请为这两个NPC生成一个互动场景，NPC1的职业是{{job1}}，性格是{{personality1}}，NPC2的职业是{{job2}}，性格是{{personality2}}，互动类型是{{type}}。'
  },
  'en-US': {
    behavior: 'Please generate a natural behavior description for this NPC, the scene is {{scene}}, the NPC\'s job is {{job}}, and personality is {{personality}}.',
    interaction: 'Please generate an interaction scene for these two NPCs, NPC1\'s job is {{job1}}, personality is {{personality1}}, NPC2\'s job is {{job2}}, personality is {{personality2}}, and the interaction type is {{type}}.'
  }
}

// 生成多语言内容
async function generateMultilingualContent(locale, type, params) {
  const promptTemplate = prompts[locale]?.[type] || prompts['en-US'][type]
  let prompt = promptTemplate
  
  // 替换参数
  Object.entries(params).forEach(([key, value]) => {
    prompt = prompt.replace(`{{${key}}}`, value)
  })
  
  // 调用 AI 模型
  const response = await openai.chat.completions.create({
    model: 'gpt-4',
    messages: [
      {
        role: 'system',
        content: `You are a helpful assistant that generates content in ${locale}. Please respond in ${locale} only.`
      },
      {
        role: 'user',
        content: prompt
      }
    ],
    temperature: 0.7
  })
  
  return response.choices[0].message.content
}
```

## 3. 本地化格式化

### 3.1 日期时间格式化

- **不同语言的日期格式**：中文 (2023年12月25日)、英文 (December 25, 2023)、日语 (2023年12月25日)
- **时间格式**：12小时制和24小时制
- **时区处理**：根据用户所在时区显示正确时间

### 3.2 数字货币格式化

- **不同语言的数字格式**：中文 (1,234,567.89)、德语 (1.234.567,89)、法语 (1 234 567,89)
- **货币符号**：人民币 (¥)、美元 ($)、欧元 (€)、日元 (¥)、韩元 (₩)
- **货币名称**：根据语言显示正确的货币名称

### 3.3 单位换算

- **长度单位**：米/厘米 vs 英尺/英寸
- **重量单位**：千克/克 vs 磅/盎司
- **温度单位**：摄氏度 vs 华氏度

## 4. 管理工具

### 4.1 语言包编辑器

- **可视化编辑**：提供网页界面，方便编辑语言包
- **实时预览**：编辑时实时预览翻译效果
- **批量操作**：支持批量导入和导出语言包
- **版本控制**：记录语言包的修改历史

### 4.2 翻译管理系统

- **翻译工作流**：管理翻译任务的分配和审核
- **翻译记忆库**：存储和重用翻译内容
- **术语管理**：维护统一的术语表
- **机器翻译集成**：集成机器翻译 API，提高翻译效率

### 4.3 语言包同步工具

- **自动同步**：自动同步不同环境的语言包
- **冲突解决**：解决语言包同步中的冲突
- **部署管理**：管理语言包的部署和回滚

## 5. 性能优化

### 5.1 前端优化

- **懒加载语言包**：只加载当前语言的语言包
- **缓存语言包**：将语言包缓存到本地存储
- **按需加载**：根据路由按需加载语言包
- **压缩语言包**：使用 JSON 压缩，减少文件大小

### 5.2 后端优化

- **缓存翻译**：缓存常用的翻译结果
- **预加载语言包**：启动时预加载语言包到内存
- **CDN 加速**：使用 CDN 分发语言包
- **服务器端渲染**：支持服务器端渲染，减少客户端加载时间

## 6. 实施计划

### 6.1 阶段一：基础架构搭建

- 安装和配置 Vue I18n 和相关依赖
- 创建语言文件结构
- 实现基本的语言切换功能
- 集成到 Vue 应用

### 6.2 阶段二：前端国际化

- 翻译前端组件内容
- 实现动态内容国际化
- 配置日期时间和数字格式化
- 测试多语言切换效果

### 6.3 阶段三：后端国际化

- 安装和配置后端国际化库
- 实现 API 响应国际化
- 配置错误消息国际化
- 测试后端国际化效果

### 6.4 阶段四：AI 内容国际化

- 准备多语言提示模板
- 实现语言检测和内容生成
- 测试不同语言的 AI 生成效果
- 优化生成质量

### 6.5 阶段五：管理工具开发

- 开发语言包编辑器
- 实现翻译管理系统
- 测试管理工具功能
- 优化用户体验

### 6.6 阶段六：测试和优化

- 进行多语言兼容性测试
- 优化性能和用户体验
- 收集用户反馈
- 持续改进和更新

## 7. 预期收益

### 7.1 用户群体扩大

- **全球用户**：支持多语言，吸引全球用户
- **本地化体验**：提供符合当地文化的体验，提高用户满意度
- **用户留存**：改善用户体验，提高用户留存率

### 7.2 业务价值

- **市场扩展**：支持多语言，便于进入国际市场
- **品牌形象**：国际化的产品形象，提升品牌价值
- **竞争优势**：多语言支持成为产品的竞争优势

### 7.3 技术价值

- **代码质量**：国际化设计提高代码的可维护性
- **架构优化**：国际化架构使系统更加灵活和可扩展
- **技术积累**：积累国际化开发经验，为后续项目提供参考

## 8. 结论

通过实现多语言支持系统，Mininpc 项目将能够：

- 支持全球用户，扩大市场覆盖范围
- 提供本地化的用户体验，提高用户满意度
- 提升产品的国际化水平和品牌形象
- 为后续的国际市场拓展做好准备

多语言支持系统的实施将使 Mininpc 项目更加完善和专业，为用户提供更加优质的虚拟世界体验。