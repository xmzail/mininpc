# Mininpc API 文档

本文档描述了Mininpc项目的所有API接口。

## 基础信息

- **API基础URL**：`http://localhost:8000/api`
- **请求方法**：GET, POST
- **响应格式**：JSON

## 接口列表

### 1. 获取NPC列表

- **URL**: `/npcs`
- **方法**: GET
- **功能**: 获取所有NPC的详细信息
- **响应示例**:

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
    {
      "id": 2,
      "name": "李四",
      "job": "设计师",
      "status": "正在设计",
      "activity": "正在看电视",
      "personality": "外向、创意",
      "skills": ["UI设计", "插画", "动效"],
      "home": "公寓B-202",
      "office": "工位2-08",
      "energy": 75,
      "happiness": 85,
      "hunger": 25,
      "social": 70
    },
    {
      "id": 3,
      "name": "王五",
      "job": "产品经理",
      "status": "正在开会",
      "activity": "正在做饭",
      "personality": "沟通能力强、有条理",
      "skills": ["需求分析", "项目管理", "用户研究"],
      "home": "公寓C-303",
      "office": "工位1-05",
      "energy": 90,
      "happiness": 75,
      "hunger": 35,
      "social": 80
    }
  ]
}
```

### 2. 获取单个NPC信息

- **URL**: `/npcs/:id`
- **方法**: GET
- **功能**: 根据ID获取单个NPC的详细信息
- **参数**:
  - `id`: NPC的唯一标识符
- **响应示例**:

```json
{
  "npc": {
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
  }
}
```

### 3. AI生成NPC行为

- **URL**: `/ai/generate-behavior`
- **方法**: POST
- **功能**: 基于AI大模型生成NPC的行为描述
- **请求体**:

```json
{
  "npcId": 1,
  "context": "office"
}
```

- **参数说明**:
  - `npcId`: NPC的唯一标识符
  - `context`: 场景上下文，可选值: "office" (办公室), "home" (家)
- **响应示例**:

```json
{
  "behavior": "正在编写代码，解决一个复杂的技术问题"
}
```

### 4. 获取场景数据

- **URL**: `/scenes`
- **方法**: GET
- **功能**: 获取所有场景的详细信息
- **响应示例**:

```json
{
  "scenes": {
    "office": {
      "name": "办公室",
      "description": "一个现代化的办公场所，有多个工位和会议室",
      "facilities": ["工位", "会议室", "茶水间", "休息区"],
      "npcs": [1, 2, 3]
    },
    "home": {
      "name": "家园",
      "description": "NPC们居住的地方，有多个公寓",
      "facilities": ["公寓", "健身房", "花园", "便利店"],
      "npcs": [1, 2, 3]
    }
  }
}
```

### 5. 获取单个场景信息

- **URL**: `/scenes/:name`
- **方法**: GET
- **功能**: 根据名称获取单个场景的详细信息
- **参数**:
  - `name`: 场景名称，可选值: "office" (办公室), "home" (家)
- **响应示例**:

```json
{
  "scene": {
    "name": "办公室",
    "description": "一个现代化的办公场所，有多个工位和会议室",
    "facilities": ["工位", "会议室", "茶水间", "休息区"],
    "npcs": [1, 2, 3]
  }
}
```

### 6. 健康检查

- **URL**: `/health`
- **方法**: GET
- **功能**: 检查API服务是否正常运行
- **响应示例**:

```json
{
  "status": "ok"
}
```

## 错误处理

当API请求失败时，会返回以下错误格式：

```json
{
  "error": "错误描述"
}
```

常见错误代码：

- `404 Not Found`: 请求的资源不存在
- `500 Internal Server Error`: 服务器内部错误

## 注意事项

1. 所有API接口都需要在后端服务器运行的情况下才能访问
2. 使用`/ai/generate-behavior`接口时，需要确保已经在`.env`文件中配置了有效的OpenAI API密钥
3. API响应时间可能会因网络状况和AI模型处理时间而有所不同
