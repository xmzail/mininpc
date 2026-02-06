# Mininpc 微服务架构设计

## 1. 架构概述

### 1.1 设计原则

- **单一职责**：每个微服务只负责一个特定的业务领域
- **松耦合**：微服务之间通过API网关进行通信，减少直接依赖
- **高内聚**：相关功能和数据模型聚合在同一个微服务中
- **可扩展性**：每个微服务可以独立部署和扩展
- **容错性**：单个微服务的故障不影响整个系统的运行

### 1.2 架构图

```
┌─────────────────────┐
│     API Gateway     │
└─────────┬───────────┘
          │
┌─────────▼───────────┐
│                     │
├─────────────────────┤
│  Service Discovery  │
├─────────────────────┤
│                     │
└─────────┬───────────┘
          │
┌─────────┴───────────┐ ┌───────────────────┐ ┌───────────────────┐
│                     │ │                   │ │                   │
├─────────────────────┤ ├───────────────────┤ ├───────────────────┤
│  NPC Management     │ │  AI Generation    │ │  Scene Management  │
│  Service            │ │  Service          │ │  Service           │
├─────────────────────┤ ├───────────────────┤ ├───────────────────┤
│                     │ │                   │ │                   │
└─────────┬───────────┘ └─────────┬─────────┘ └─────────┬─────────┘
          │                       │                       │
┌─────────▼───────────┐ ┌─────────▼───────────┐ ┌─────────▼───────────┐
│                     │ │                     │ │                     │
├─────────────────────┤ ├─────────────────────┤ ├─────────────────────┤
│  Social Relations   │ │  Growth System      │ │  Task Management    │
│  Service            │ │  Service            │ │  Service            │
├─────────────────────┤ ├─────────────────────┤ ├─────────────────────┤
│                     │ │                     │ │                     │
└─────────┬───────────┘ └─────────┬───────────┘ └─────────┬───────────┘
          │                       │                       │
┌─────────▼───────────┐ ┌─────────▼───────────┐ ┌─────────▼───────────┐
│                     │ │                     │ │                     │
├─────────────────────┤ ├─────────────────────┤ ├─────────────────────┤
│  Shopping System    │ │  Economic System    │ │  Account Management │
│  Service            │ │  Service            │ │  Service            │
├─────────────────────┤ ├─────────────────────┤ ├─────────────────────┤
│                     │ │                     │ │                     │
└─────────┬───────────┘ └─────────┬───────────┘ └─────────┬───────────┘
          │                       │                       │
┌─────────▼───────────┐ ┌─────────▼───────────┐ ┌─────────▼───────────┐
│                     │ │                     │ │                     │
├─────────────────────┤ ├─────────────────────┤ ├─────────────────────┤
│  Entertainment      │ │  Memory System      │ │  Weather System     │
│  Service            │ │  Service            │ │  Service            │
├─────────────────────┤ ├─────────────────────┤ ├─────────────────────┤
│                     │ │                     │ │                     │
└─────────────────────┘ └─────────────────────┘ └─────────────────────┘
```

## 2. 微服务详细设计

### 2.1 API Gateway

**职责**：
- 路由请求到相应的微服务
- 负载均衡
- 认证和授权
- 请求和响应转换
- 限流和熔断

**技术栈**：
- Express.js
- Express Gateway
- JWT 认证

### 2.2 NPC Management Service

**职责**：
- NPC 基本信息管理
- NPC 状态管理
- NPC 查询和过滤

**API 接口**：
- `GET /api/npcs` - 获取 NPC 列表
- `GET /api/npcs/:id` - 获取单个 NPC 详情

**技术栈**：
- Express.js
- MongoDB
- Mongoose

### 2.3 AI Generation Service

**职责**：
- 生成 NPC 行为
- 生成 NPC 互动
- 调用 AI 大模型

**API 接口**：
- `POST /api/ai/generate-behavior` - 生成 NPC 行为
- `POST /api/ai/generate-interaction` - 生成 NPC 互动

**技术栈**：
- Express.js
- OpenAI API
- Redis 缓存

### 2.4 Scene Management Service

**职责**：
- 场景信息管理
- 场景状态更新
- 场景设施管理

**API 接口**：
- `GET /api/scenes` - 获取场景列表
- `GET /api/scenes/:name` - 获取单个场景详情

**技术栈**：
- Express.js
- MongoDB
- Mongoose

### 2.5 Social Relations Service

**职责**：
- 社交关系管理
- 互动历史记录
- 亲密度计算

**API 接口**：
- `GET /api/social-relations` - 获取所有社交关系
- `GET /api/social-relations/npc/:npcId` - 获取指定 NPC 的社交关系
- `POST /api/social-relations/interaction` - 创建互动记录

**技术栈**：
- Express.js
- MongoDB
- Mongoose

### 2.6 Growth System Service

**职责**：
- NPC 等级管理
- 经验值计算
- 技能系统

**API 接口**：
- `GET /api/growth/:npcId` - 获取 NPC 成长数据
- `POST /api/growth/:npcId/experience` - 更新经验值
- `POST /api/growth/:npcId/skill-experience` - 更新技能经验
- `POST /api/growth/:npcId/skills` - 添加新技能

**技术栈**：
- Express.js
- MongoDB
- Mongoose

### 2.7 Task Management Service

**职责**：
- 任务创建和管理
- 任务分配
- 任务状态更新

**API 接口**：
- `GET /api/tasks` - 获取任务列表
- `GET /api/tasks/npc/:npcId` - 获取指定 NPC 的任务
- `GET /api/tasks/:id` - 获取单个任务详情
- `POST /api/tasks` - 创建新任务
- `PUT /api/tasks/:id/status` - 更新任务状态
- `PUT /api/tasks/:id/assign` - 分配任务

**技术栈**：
- Express.js
- MongoDB
- Mongoose

### 2.8 Shopping System Service

**职责**：
- 商品管理
- 购买记录
- 自动购买逻辑

**API 接口**：
- `GET /api/products` - 获取商品列表
- `POST /api/products/buy` - 购买商品
- `POST /api/products/auto-buy-skill` - 自动购买技能
- `GET /api/shopping-records/npc/:npcId` - 获取购买记录

**技术栈**：
- Express.js
- MongoDB
- Mongoose

### 2.9 Economic System Service

**职责**：
- 经济数据管理
- 收支记录
- 财富计算

**API 接口**：
- `GET /api/economic/npc/:npcId` - 获取 NPC 经济数据
- `PUT /api/economic/npc/:npcId` - 更新 NPC 经济数据

**技术栈**：
- Express.js
- MongoDB
- Mongoose

### 2.10 Account Management Service

**职责**：
- 账号创建和管理
- 登录和认证
- 权限控制

**API 接口**：
- `GET /api/accounts/npc/:npcId` - 获取 NPC 账号信息
- `POST /api/accounts` - 创建新账号
- `PUT /api/accounts/npc/:npcId/status` - 更新账号状态
- `POST /api/accounts/npc/:npcId/reset-password` - 重置密码
- `POST /api/accounts/login` - 用户登录
- `GET /api/accounts/npc/:npcId/login-history` - 获取登录历史
- `POST /api/accounts/npc/:npcId/login` - NPC 登录

**技术栈**：
- Express.js
- MongoDB
- Mongoose
- bcrypt 加密

### 2.11 Entertainment Service

**职责**：
- 娱乐活动管理
- 参与记录
- 活动效果计算

**API 接口**：
- `GET /api/entertainment-activities` - 获取娱乐活动列表
- `POST /api/entertainment-activities/participate` - 参与娱乐活动
- `GET /api/entertainment-records/npc/:npcId` - 获取娱乐记录

**技术栈**：
- Express.js
- MongoDB
- Mongoose

### 2.12 Memory System Service

**职责**：
- 记忆存储和管理
- 记忆检索
- 记忆关联

**API 接口**：
- `GET /api/memory/npc/:npcId` - 获取 NPC 记忆
- `POST /api/memory/npc/:npcId` - 添加新记忆
- `GET /api/memory/npc/:npcId/retrieve` - 检索记忆

**技术栈**：
- Express.js
- MongoDB
- Mongoose

### 2.13 Weather System Service

**职责**：
- 天气状态管理
- 天气效果计算
- 季节变化

**API 接口**：
- `GET /api/weather` - 获取当前天气
- `POST /api/weather/update` - 更新天气

**技术栈**：
- Express.js
- MongoDB
- Mongoose

## 3. 服务间通信

### 3.1 同步通信

- 使用 RESTful API 进行服务间调用
- 使用 HTTP/HTTPS 协议
- 使用 JSON 格式传输数据

### 3.2 异步通信

- 使用 RabbitMQ 或 Kafka 进行消息传递
- 用于事件通知和批量处理
- 保证服务间的松耦合

## 4. 数据管理

### 4.1 数据库设计

- **NPC Management Service**：存储 NPC 基本信息和状态
- **AI Generation Service**：存储 AI 生成的结果和缓存
- **Scene Management Service**：存储场景信息和状态
- **Social Relations Service**：存储社交关系和互动历史
- **Growth System Service**：存储成长数据和技能信息
- **Task Management Service**：存储任务信息和状态
- **Shopping System Service**：存储商品信息和购买记录
- **Economic System Service**：存储经济数据和交易记录
- **Account Management Service**：存储账号信息和登录历史
- **Entertainment Service**：存储娱乐活动和参与记录
- **Memory System Service**：存储记忆数据和检索结果
- **Weather System Service**：存储天气状态和季节信息

### 4.2 数据一致性

- 使用 Saga 模式处理分布式事务
- 使用事件溯源保证数据一致性
- 使用最终一致性模型

## 5. 部署和运维

### 5.1 容器化

- 使用 Docker 容器化每个微服务
- 使用 Docker Compose 本地开发和测试
- 使用 Kubernetes 进行集群管理

### 5.2 监控和日志

- 使用 Prometheus 进行监控
- 使用 Grafana 进行可视化
- 使用 ELK Stack 进行日志管理

### 5.3 持续集成和部署

- 使用 GitHub Actions 进行 CI/CD
- 自动构建和测试
- 自动部署到测试和生产环境

## 6. 安全考虑

### 6.1 认证和授权

- 使用 JWT 进行服务间认证
- 使用 OAuth 2.0 进行用户认证
- 使用 RBAC 进行权限控制

### 6.2 数据安全

- 加密敏感数据
- 防止 SQL 注入和 XSS 攻击
- 定期安全审计

### 6.3 网络安全

- 使用 HTTPS 进行通信
- 配置网络防火墙
- 定期安全扫描

## 7. 性能优化

### 7.1 缓存策略

- 使用 Redis 缓存频繁访问的数据
- 使用 CDN 缓存静态资源
- 实现多级缓存

### 7.2 数据库优化

- 索引优化
- 读写分离
- 分片策略

### 7.3 服务优化

- 异步处理
- 批量操作
- 负载均衡

## 8. 迁移策略

### 8.1 逐步迁移

1. 保持现有单体应用运行
2. 逐步将功能迁移到微服务
3. 使用 API Gateway 进行路由
4. 验证每个微服务的功能

### 8.2 数据迁移

1. 设计新的数据模型
2. 编写数据迁移脚本
3. 测试数据迁移
4. 执行数据迁移

### 8.3 回滚策略

1. 保持现有功能可用
2. 实现灰度发布
3. 准备回滚计划
4. 定期备份数据

## 9. 结论

通过微服务架构的设计，Mininpc 系统将获得以下好处：

- **可扩展性**：每个微服务可以独立扩展
- **可维护性**：代码库更小，更易于理解和维护
- **容错性**：单个微服务的故障不影响整个系统
- **灵活性**：可以使用不同的技术栈为每个微服务
- **快速迭代**：每个微服务可以独立部署和更新

微服务架构的实现需要投入一定的时间和资源，但从长期来看，它将为系统的可持续发展提供坚实的基础。