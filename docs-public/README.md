# Mininpc - AI NPC家园

Mininpc是一个基于AI大模型的NPC家园系统，让NPC能够在办公室和家的场景中有意识地工作和生活。

## 项目架构

- **前端**：Vue 3 + Vite
- **后端**：Node.js + Express
- **AI大模型**：OpenAI API

## 功能特点

1. **场景切换**：支持办公室场景和家的场景之间的切换
2. **NPC智能行为**：基于AI大模型生成NPC的行为和活动
3. **NPC状态管理**：实时显示NPC的精力、快乐、饥饿和社交状态
4. **场景设施**：每个场景都有相应的设施和描述

## 快速开始

### 后端启动

1. 进入后端目录
```bash
cd backend
```

2. 安装依赖
```bash
npm install
```

3. 配置环境变量
在`.env`文件中设置OpenAI API密钥：
```
OPENAI_API_KEY=your-openai-api-key-here
```

4. 启动后端服务器
```bash
npm run dev
```

### 前端启动

1. 进入前端目录
```bash
cd frontend
```

2. 安装依赖
```bash
npm install
```

3. 启动前端开发服务器
```bash
npm run dev
```

## 项目结构

```
mininpc/
├── backend/           # 后端代码
│   ├── server.js      # 后端服务器
│   ├── package.json   # 后端依赖
│   └── .env           # 环境变量
├── frontend/          # 前端代码
│   ├── src/           # 前端源码
│   │   ├── App.vue    # 主组件
│   │   └── main.js    # 入口文件
│   ├── package.json   # 前端依赖
│   ├── vite.config.js # Vite配置
│   └── index.html     # 入口HTML
└── docs-public/       # 公开文档
    ├── docs-public-list.json # 公开文档列表
    └── README.md      # 项目说明
```

## API接口

### 获取NPC列表
- **URL**: `/api/npcs`
- **Method**: GET
- **Response**:
```json
{
  "npcs": [
    {
      "id": 1,
      "name": "张三",
      "job": "程序员",
      "status": "正在编码",
      "activity": "正在休息",
      "personality": "内向、技术宅",
      "skills": ["编程", "算法", "调试"],
      "home": "公寓A-101",
      "office": "工位3-12",
      "energy": 80,
      "happiness": 70,
      "hunger": 30,
      "social": 50
    },
    ...
  ]
}
```

### 生成NPC行为
- **URL**: `/api/ai/generate-behavior`
- **Method**: POST
- **Request Body**:
```json
{
  "npcId": 1,
  "context": "office"
}
```
- **Response**:
```json
{
  "behavior": "正在编写代码，解决一个复杂的技术问题"
}
```

## 后续规划

1. 添加更多场景类型（如公园、商场等）
2. 实现NPC之间的交互
3. 添加NPC的成长和学习系统
4. 优化AI大模型的调用方式，提高响应速度
5. 增加更多的NPC属性和行为模式
