require('dotenv').config();
const express = require('express');
const cors = require('cors');
const OpenAI = require('openai');
const http = require('http');
const { Server } = require('socket.io');
const redis = require('redis');
const bcrypt = require('bcrypt');
const saltRounds = 10;

// 监控和日志系统
const promClient = require('prom-client');
const winston = require('winston');
const expressWinston = require('express-winston');

// 初始化Prometheus指标
const collectDefaultMetrics = promClient.collectDefaultMetrics;
collectDefaultMetrics();

// 自定义指标
const httpRequestCounter = new promClient.Counter({
  name: 'http_requests_total',
  help: 'Total HTTP requests',
  labelNames: ['method', 'route', 'status']
});

const httpRequestDurationHistogram = new promClient.Histogram({
  name: 'http_request_duration_seconds',
  help: 'HTTP request duration in seconds',
  labelNames: ['method', 'route', 'status']
});

const npcActivityCounter = new promClient.Counter({
  name: 'npc_activity_total',
  help: 'Total NPC activities',
  labelNames: ['activity', 'npc_id', 'npc_name']
});

const errorCounter = new promClient.Counter({
  name: 'error_total',
  help: 'Total errors',
  labelNames: ['error_type', 'endpoint']
});

// 配置Winston日志系统
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    }),
    new winston.transports.File({
      filename: 'logs/error.log',
      level: 'error'
    }),
    new winston.transports.File({
      filename: 'logs/combined.log'
    })
  ]
});

// 确保日志目录存在
const fs = require('fs');
if (!fs.existsSync('logs')) {
  fs.mkdirSync('logs');
}

// Redis客户端
let redisClient;

// 初始化Redis连接
async function initRedis() {
  try {
    redisClient = redis.createClient({
      url: process.env.REDIS_URL || 'redis://localhost:6379'
    });
    
    // 只记录一次错误，不无限重试
    redisClient.once('error', (err) => {
      logger.error('Redis Client Error', {
        error: err.message,
        stack: err.stack
      });
      // 如果Redis连接失败，继续运行但不使用缓存
      redisClient = null;
    });
    
    await redisClient.connect();
    logger.info('Redis connected successfully');
  } catch (error) {
    logger.error('Failed to connect to Redis:', {
      error: error.message,
      stack: error.stack
    });
    // 如果Redis连接失败，继续运行但不使用缓存
    redisClient = null;
  }
}

// 缓存工具函数
const cache = {
  async get(key) {
    if (!redisClient) return null;
    try {
      const value = await redisClient.get(key);
      return value ? JSON.parse(value) : null;
    } catch (error) {
      console.error('Redis get error:', error);
      return null;
    }
  },
  
  async set(key, value, expire = 3600) {
    if (!redisClient) return;
    try {
      await redisClient.set(key, JSON.stringify(value), {
        EX: expire
      });
    } catch (error) {
      console.error('Redis set error:', error);
    }
  },
  
  async del(key) {
    if (!redisClient) return;
    try {
      await redisClient.del(key);
    } catch (error) {
      console.error('Redis del error:', error);
    }
  },
  
  async clear(pattern) {
    if (!redisClient) return;
    try {
      const keys = await redisClient.keys(pattern);
      if (keys.length > 0) {
        await redisClient.del(keys);
      }
    } catch (error) {
      console.error('Redis clear error:', error);
    }
  },
  
  // 批量获取
  async mget(keys) {
    if (!redisClient) return [];
    try {
      const values = await redisClient.mget(keys);
      return values.map(value => value ? JSON.parse(value) : null);
    } catch (error) {
      console.error('Redis mget error:', error);
      return [];
    }
  },
  
  // 批量设置
  async mset(keyValuePairs, expire = 3600) {
    if (!redisClient) return;
    try {
      const pipeline = redisClient.pipeline();
      Object.entries(keyValuePairs).forEach(([key, value]) => {
        pipeline.set(key, JSON.stringify(value), { EX: expire });
      });
      await pipeline.exec();
    } catch (error) {
      console.error('Redis mset error:', error);
    }
  },
  
  // 缓存预热
  async prewarm() {
    if (!redisClient) return;
    try {
      // 预热NPC数据
      await this.set('npcs', npcs, 7200);
      // 预热场景数据
      await this.set('scenes', scenes, 7200);
      // 预热商品数据
      await this.set('products', products, 7200);
      // 预热天气数据
      await this.set('weather', {
        weather: weatherSystem.currentWeather,
        season: weatherSystem.currentSeason
      }, 1800);
      console.log('Cache prewarmed successfully');
    } catch (error) {
      console.error('Cache prewarm error:', error);
    }
  },
  
  // 获取缓存统计
  async getStats() {
    if (!redisClient) return null;
    try {
      const keys = await redisClient.keys('*');
      return {
        keyCount: keys.length,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('Cache stats error:', error);
      return null;
    }
  }
};

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "http://localhost:1692",
    methods: ["GET", "POST"]
  }
});
const port = 1691;

app.use(cors());
app.use(express.json());

// 日志中间件
app.use(expressWinston.logger({
  winstonInstance: logger,
  meta: true,
  msg: "HTTP {{req.method}} {{req.url}} {{res.statusCode}} {{res.responseTime}}ms",
  expressFormat: true,
  colorize: true
}));

// 监控中间件
app.use((req, res, next) => {
  const start = Date.now();
  const route = req.path;
  
  res.on('finish', () => {
    const duration = (Date.now() - start) / 1000;
    const status = res.statusCode;
    const method = req.method;
    
    httpRequestCounter.labels(method, route, status).inc();
    httpRequestDurationHistogram.labels(method, route, status).observe(duration);
  });
  
  next();
});

// 全局错误处理中间件
app.use((err, req, res, next) => {
  const errorType = err.name || 'UnknownError';
  const endpoint = req.path;
  
  // 记录错误
  logger.error('Global error:', {
    error: err.message,
    errorType,
    endpoint,
    stack: err.stack,
    req: {
      method: req.method,
      url: req.url,
      headers: req.headers,
      body: req.body
    }
  });
  
  // 增加错误计数器
  errorCounter.labels(errorType, endpoint).inc();
  
  // 处理JSON解析错误
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      error: 'Invalid JSON format',
      code: 'INVALID_JSON',
      details: err.message
    });
  }
  
  // 处理其他错误
  res.status(500).json({
    error: 'Internal server error',
    code: 'INTERNAL_ERROR',
    details: process.env.NODE_ENV === 'production' ? 'An unexpected error occurred' : err.message
  });
});

// Prometheus监控端点
app.get('/metrics', async (req, res) => {
  try {
    const metrics = await promClient.register.metrics();
    res.set('Content-Type', promClient.register.contentType);
    res.end(metrics);
  } catch (error) {
    logger.error('Error generating metrics:', error);
    res.status(500).json(formatError('Failed to generate metrics', 'METRICS_ERROR'));
  }
});

// 健康检查端点
app.get('/health', (req, res) => {
  const healthStatus = {
    status: 'ok',
    timestamp: new Date().toISOString(),
    services: {
      redis: redisClient ? 'connected' : 'disconnected',
      openai: process.env.OPENAI_API_KEY ? 'configured' : 'not_configured',
      server: 'running'
    },
    metrics: {
      npcs: npcs.length,
      scenes: Object.keys(scenes).length,
      products: products.length,
      tasks: tasks.length
    }
  };
  res.json(healthStatus);
});

// 请求验证中间件
function validateRequest(schema) {
  return (req, res, next) => {
    const errors = [];
    
    // 验证必填字段
    Object.entries(schema).forEach(([field, rules]) => {
      const value = req.body[field];
      
      if (rules.required && (value === undefined || value === null)) {
        errors.push(`${field} is required`);
      } else if (value !== undefined && value !== null) {
        // 验证类型
        if (rules.type && typeof value !== rules.type) {
          errors.push(`${field} must be ${rules.type}`);
        }
        
        // 验证最小值
        if (rules.min !== undefined && value < rules.min) {
          errors.push(`${field} must be at least ${rules.min}`);
        }
        
        // 验证最大值
        if (rules.max !== undefined && value > rules.max) {
          errors.push(`${field} must be at most ${rules.max}`);
        }
        
        // 验证长度
        if (rules.minLength !== undefined && value.length < rules.minLength) {
          errors.push(`${field} must be at least ${rules.minLength} characters`);
        }
        
        if (rules.maxLength !== undefined && value.length > rules.maxLength) {
          errors.push(`${field} must be at most ${rules.maxLength} characters`);
        }
      }
    });
    
    if (errors.length > 0) {
      return res.status(400).json({
        error: 'Validation error',
        code: 'VALIDATION_ERROR',
        details: errors
      });
    }
    
    next();
  };
}

// API响应格式化函数
function formatResponse(data, message = 'Success') {
  return {
    success: true,
    message,
    data,
    timestamp: new Date().toISOString()
  };
}

// API错误响应格式化函数
function formatError(error, code = 'ERROR', statusCode = 400) {
  return {
    success: false,
    error,
    code,
    timestamp: new Date().toISOString()
  };
}

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// NPC数据
const npcs = [
  {
    id: 1,
    name: '张三',
    job: '程序员',
    status: '正在编码',
    activity: '正在休息',
    personality: '内向、技术宅',
    mbti: 'INTJ',
    hobbies: ['编程', '玩游戏', '看科幻电影'],
    skills: ['编程', '算法', '调试'],
    home: '公寓A-101',
    office: '工位3-12',
    energy: 80,
    happiness: 70,
    hunger: 30,
    social: 50,
    schedule: [
      { time: '09:00', activity: '上班' },
      { time: '12:00', activity: '午休' },
      { time: '18:00', activity: '下班' },
      { time: '20:00', activity: '编程学习' }
    ]
  },
  {
    id: 2,
    name: '李四',
    job: '设计师',
    status: '正在设计',
    activity: '正在看电视',
    personality: '外向、创意',
    mbti: 'ENFP',
    hobbies: ['画画', '逛街', '参加派对'],
    skills: ['UI设计', '插画', '动效'],
    home: '公寓B-202',
    office: '工位2-08',
    energy: 75,
    happiness: 85,
    hunger: 25,
    social: 70,
    schedule: [
      { time: '09:30', activity: '上班' },
      { time: '12:30', activity: '午休' },
      { time: '18:30', activity: '下班' },
      { time: '21:00', activity: '参加聚会' }
    ]
  },
  {
    id: 3,
    name: '王五',
    job: '产品经理',
    status: '正在开会',
    activity: '正在做饭',
    personality: '沟通能力强、有条理',
    mbti: 'ESTJ',
    hobbies: ['健身', '阅读', '社交活动'],
    skills: ['需求分析', '项目管理', '用户研究'],
    home: '公寓C-303',
    office: '工位1-05',
    energy: 90,
    happiness: 75,
    hunger: 35,
    social: 80,
    schedule: [
      { time: '09:00', activity: '上班' },
      { time: '12:00', activity: '商务午餐' },
      { time: '18:00', activity: '下班' },
      { time: '19:30', activity: '健身' }
    ]
  },
  {
    id: 4,
    name: '赵六',
    job: '信息交换员',
    status: '正在记录信息',
    activity: '正在整理思路',
    personality: '友善、记忆力强、善于倾听',
    mbti: 'INFJ',
    hobbies: ['写作', '研究心理学', '记录故事'],
    skills: ['沟通', '记忆', '信息整理'],
    home: '公寓D-404',
    office: '信息中心',
    energy: 85,
    happiness: 75,
    hunger: 20,
    social: 90,
    schedule: [
      { time: '10:00', activity: '开始工作' },
      { time: '12:00', activity: '午休' },
      { time: '14:00', activity: '继续工作' },
      { time: '18:00', activity: '整理当日信息' }
    ],
    memory: {
      conversations: [],
      ideas: []
    }
  },
  {
    id: 5,
    name: '钱七',
    job: '商场经理',
    status: '正在巡查商场',
    activity: '正在规划活动',
    personality: '外向、组织能力强、热情',
    mbti: 'ESFP',
    hobbies: ['购物', '组织活动', '社交'],
    skills: ['管理', '营销', '活动策划'],
    home: '公寓E-505',
    office: '商场办公室',
    energy: 80,
    happiness: 85,
    hunger: 30,
    social: 95,
    schedule: [
      { time: '08:30', activity: '上班' },
      { time: '12:00', activity: '午休' },
      { time: '14:00', activity: '巡查商场' },
      { time: '19:00', activity: '下班' }
    ]
  }
];

// 场景数据
const scenes = {
  office: {
    name: '办公室',
    description: '一个现代化的办公场所，有多个工位和会议室',
    facilities: ['工位', '会议室', '茶水间', '休息区'],
    npcs: [1, 2, 3]
  },
  home: {
    name: '家园',
    description: 'NPC们居住的地方，有多个公寓',
    facilities: ['公寓', '健身房', '花园', '便利店'],
    npcs: [1, 2, 3]
  },
  mall: {
    name: '商场',
    description: '一个大型购物中心，有各种商店和娱乐设施',
    facilities: ['服装店', '餐厅', '电影院', '游戏厅', '咖啡厅'],
    npcs: [4, 5]
  },
  entertainment: {
    name: '娱乐中心',
    description: '一个综合性娱乐场所，有各种休闲活动',
    facilities: ['健身房', '游泳池', '保龄球馆', 'KTV'],
    npcs: [1, 2, 3, 4]
  },
  party: {
    name: '派对场所',
    description: '一个专门用于聚会和派对的场所',
    facilities: ['派对房间', '酒吧', '舞池', '休息区'],
    npcs: [2, 3, 4, 5]
  }
};

// NPC社交关系数据
const socialRelations = [
  {
    id: 1,
    npcId1: 1,
    npcId2: 2,
    relationship: '同事',
    intimacy: 70,
    interactions: [
      {
        id: 1,
        type: '对话',
        content: '讨论项目进展',
        timestamp: new Date().toISOString()
      }
    ]
  },
  {
    id: 2,
    npcId1: 1,
    npcId2: 3,
    relationship: '同事',
    intimacy: 50,
    interactions: [
      {
        id: 1,
        type: '对话',
        content: '讨论需求',
        timestamp: new Date().toISOString()
      }
    ]
  },
  {
    id: 3,
    npcId1: 2,
    npcId2: 3,
    relationship: '同事',
    intimacy: 60,
    interactions: [
      {
        id: 1,
        type: '对话',
        content: '讨论设计方案',
        timestamp: new Date().toISOString()
      }
    ]
  }
];

// NPC成长系统数据
const npcGrowth = [
  {
    npcId: 1,
    level: 1,
    experience: 0,
    totalExperience: 0,
    skills: [
      {
        name: '编程',
        level: 3,
        experience: 200,
        totalExperience: 200,
        description: '编写代码的能力',
        category: '技术'
      },
      {
        name: '算法',
        level: 2,
        experience: 150,
        totalExperience: 150,
        description: '解决问题的算法能力',
        category: '技术'
      },
      {
        name: '调试',
        level: 3,
        experience: 220,
        totalExperience: 220,
        description: '查找和修复bug的能力',
        category: '技术'
      }
    ],
    achievements: [
      {
        id: 1,
        name: '初级程序员',
        description: '完成了第一个编程任务',
        timestamp: new Date().toISOString(),
        type: '职业',
        rarity: 'common',
        points: 10
      }
    ],
    titles: ['初级程序员'],
    growthPaths: ['技术专家'],
    attributes: {
      intelligence: 80,
      creativity: 60,
      diligence: 75,
      social: 50,
      leadership: 40
    },
    learningRate: 1.0,
    lastUpdated: new Date().toISOString()
  },
  {
    npcId: 2,
    level: 1,
    experience: 0,
    totalExperience: 0,
    skills: [
      {
        name: 'UI设计',
        level: 3,
        experience: 180,
        totalExperience: 180,
        description: '用户界面设计能力',
        category: '创意'
      },
      {
        name: '插画',
        level: 2,
        experience: 160,
        totalExperience: 160,
        description: '绘制插画的能力',
        category: '创意'
      },
      {
        name: '动效',
        level: 2,
        experience: 140,
        totalExperience: 140,
        description: '设计动画效果的能力',
        category: '创意'
      }
    ],
    achievements: [
      {
        id: 1,
        name: '初级设计师',
        description: '完成了第一个设计任务',
        timestamp: new Date().toISOString(),
        type: '职业',
        rarity: 'common',
        points: 10
      }
    ],
    titles: ['初级设计师'],
    growthPaths: ['创意专家'],
    attributes: {
      intelligence: 70,
      creativity: 90,
      diligence: 65,
      social: 70,
      leadership: 50
    },
    learningRate: 1.0,
    lastUpdated: new Date().toISOString()
  },
  {
    npcId: 3,
    level: 1,
    experience: 0,
    totalExperience: 0,
    skills: [
      {
        name: '需求分析',
        level: 3,
        experience: 210,
        totalExperience: 210,
        description: '分析用户需求的能力',
        category: '管理'
      },
      {
        name: '项目管理',
        level: 2,
        experience: 170,
        totalExperience: 170,
        description: '管理项目的能力',
        category: '管理'
      },
      {
        name: '用户研究',
        level: 2,
        experience: 150,
        totalExperience: 150,
        description: '研究用户行为的能力',
        category: '管理'
      }
    ],
    achievements: [
      {
        id: 1,
        name: '初级产品经理',
        description: '完成了第一个产品需求',
        timestamp: new Date().toISOString(),
        type: '职业',
        rarity: 'common',
        points: 10
      }
    ],
    titles: ['初级产品经理'],
    growthPaths: ['管理专家'],
    attributes: {
      intelligence: 75,
      creativity: 65,
      diligence: 80,
      social: 85,
      leadership: 70
    },
    learningRate: 1.0,
    lastUpdated: new Date().toISOString()
  },
  {
    npcId: 4,
    level: 1,
    experience: 0,
    totalExperience: 0,
    skills: [
      {
        name: '沟通',
        level: 4,
        experience: 250,
        totalExperience: 250,
        description: '与他人交流的能力',
        category: '社交'
      },
      {
        name: '记忆',
        level: 3,
        experience: 200,
        totalExperience: 200,
        description: '记住信息的能力',
        category: '认知'
      },
      {
        name: '信息整理',
        level: 3,
        experience: 180,
        totalExperience: 180,
        description: '整理和分析信息的能力',
        category: '认知'
      }
    ],
    achievements: [
      {
        id: 1,
        name: '初级信息交换员',
        description: '完成了第一次信息交换',
        timestamp: new Date().toISOString(),
        type: '职业',
        rarity: 'common',
        points: 10
      }
    ],
    titles: ['初级信息交换员'],
    growthPaths: ['社交专家'],
    attributes: {
      intelligence: 65,
      creativity: 55,
      diligence: 70,
      social: 95,
      leadership: 60
    },
    learningRate: 1.0,
    lastUpdated: new Date().toISOString()
  },
  {
    npcId: 5,
    level: 1,
    experience: 0,
    totalExperience: 0,
    skills: [
      {
        name: '管理',
        level: 3,
        experience: 220,
        totalExperience: 220,
        description: '管理团队和资源的能力',
        category: '管理'
      },
      {
        name: '营销',
        level: 3,
        experience: 200,
        totalExperience: 200,
        description: '推广产品和服务的能力',
        category: '商业'
      },
      {
        name: '活动策划',
        level: 2,
        experience: 160,
        totalExperience: 160,
        description: '策划和组织活动的能力',
        category: '商业'
      }
    ],
    achievements: [
      {
        id: 1,
        name: '初级商场经理',
        description: '完成了第一个商场管理任务',
        timestamp: new Date().toISOString(),
        type: '职业',
        rarity: 'common',
        points: 10
      }
    ],
    titles: ['初级商场经理'],
    growthPaths: ['商业专家'],
    attributes: {
      intelligence: 70,
      creativity: 60,
      diligence: 75,
      social: 85,
      leadership: 80
    },
    learningRate: 1.0,
    lastUpdated: new Date().toISOString()
  }
];

// 购物系统数据
const products = [
  {
    id: 1,
    name: '智能手机',
    category: '电子产品',
    price: 5999,
    description: '最新款智能手机，具有强大的性能和优秀的相机',
    stock: 50
  },
  {
    id: 2,
    name: '笔记本电脑',
    category: '电子产品',
    price: 8999,
    description: '轻薄便携的笔记本电脑，适合办公和娱乐',
    stock: 30
  },
  {
    id: 3,
    name: 'T恤衫',
    category: '服装',
    price: 99,
    description: '舒适的纯棉T恤衫，多种颜色可选',
    stock: 100
  },
  {
    id: 4,
    name: '牛仔裤',
    category: '服装',
    price: 299,
    description: '时尚的牛仔裤，修身版型',
    stock: 80
  },
  {
    id: 5,
    name: '咖啡',
    category: '食品',
    price: 35,
    description: '高品质咖啡豆，浓郁的香味',
    stock: 200
  },
  {
    id: 6,
    name: '电影票',
    category: '娱乐',
    price: 80,
    description: '最新电影的电影票',
    stock: 100
  },
  // 技能类商品
  {
    id: 7,
    name: '高级编程技能',
    category: '技能',
    subCategory: '技术',
    price: 15000,
    description: '提升编程能力，掌握高级编程技巧',
    stock: 999,
    skillInfo: {
      name: '编程',
      level: 5,
      experience: 500,
      effect: '提高技术能力评分'
    }
  },
  {
    id: 8,
    name: '社交沟通技能',
    category: '技能',
    subCategory: '社交',
    price: 12000,
    description: '提升社交能力，增强沟通技巧',
    stock: 999,
    skillInfo: {
      name: '沟通',
      level: 5,
      experience: 400,
      effect: '提高社交能力评分'
    }
  },
  {
    id: 9,
    name: '创意设计技能',
    category: '技能',
    subCategory: '创意',
    price: 13000,
    description: '提升创造力，掌握设计思维',
    stock: 999,
    skillInfo: {
      name: '设计',
      level: 5,
      experience: 450,
      effect: '提高创造力评分'
    }
  },
  {
    id: 10,
    name: '问题解决技能',
    category: '技能',
    subCategory: '思维',
    price: 14000,
    description: '提升问题解决能力，增强逻辑思维',
    stock: 999,
    skillInfo: {
      name: '问题解决',
      level: 5,
      experience: 480,
      effect: '提高问题解决能力评分'
    }
  },
  {
    id: 11,
    name: '领导力技能',
    category: '技能',
    subCategory: '管理',
    price: 16000,
    description: '提升领导力，掌握团队管理技巧',
    stock: 999,
    skillInfo: {
      name: '领导力',
      level: 5,
      experience: 520,
      effect: '提高领导力评分'
    }
  }
];

// 购物记录
const shoppingRecords = [];

// 经济系统数据 - 已在文件末尾定义

// 娱乐系统数据
const entertainmentActivities = [
  {
    id: 1,
    name: '看电影',
    type: '休闲',
    duration: 120,
    price: 80,
    description: '观看最新上映的电影',
    location: '商场电影院'
  },
  {
    id: 2,
    name: '打游戏',
    type: '游戏',
    duration: 60,
    price: 50,
    description: '在游戏厅玩各种游戏',
    location: '商场游戏厅'
  },
  {
    id: 3,
    name: '健身',
    type: '运动',
    duration: 90,
    price: 60,
    description: '在健身房进行锻炼',
    location: '娱乐中心健身房'
  },
  {
    id: 4,
    name: '唱歌',
    type: '娱乐',
    duration: 120,
    price: 150,
    description: '在KTV唱歌',
    location: '娱乐中心KTV'
  },
  {
    id: 5,
    name: '游泳',
    type: '运动',
    duration: 60,
    price: 40,
    description: '在游泳池游泳',
    location: '娱乐中心游泳池'
  }
];

// 娱乐参与记录
const entertainmentRecords = [];

// NPC能力测试和评价系统数据
const npcAbilities = [
  {
    npcId: 1,
    abilities: {
      social: 75,
      technical: 90,
      creativity: 65,
      problemSolving: 85,
      leadership: 60
    },
    testResults: [],
    abilityLevel: '高级'
  },
  {
    npcId: 2,
    abilities: {
      social: 85,
      technical: 70,
      creativity: 90,
      problemSolving: 75,
      leadership: 70
    },
    testResults: [],
    abilityLevel: '高级'
  },
  {
    npcId: 3,
    abilities: {
      social: 90,
      technical: 65,
      creativity: 70,
      problemSolving: 80,
      leadership: 85
    },
    testResults: [],
    abilityLevel: '高级'
  },
  {
    npcId: 4,
    abilities: {
      social: 95,
      technical: 75,
      creativity: 80,
      problemSolving: 70,
      leadership: 65
    },
    testResults: [],
    abilityLevel: '高级'
  },
  {
    npcId: 5,
    abilities: {
      social: 85,
      technical: 60,
      creativity: 75,
      problemSolving: 65,
      leadership: 90
    },
    testResults: [],
    abilityLevel: '高级'
  }
];

// NPC证书系统数据
const npcCertificates = [
  {
    npcId: 1,
    certificates: [
      {
        id: 1,
        name: '技术能力证书',
        description: '证明持有者具有优秀的技术能力',
        issuedDate: new Date().toISOString(),
        expiresDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()
      }
    ]
  },
  {
    npcId: 2,
    certificates: [
      {
        id: 2,
        name: '创造力证书',
        description: '证明持有者具有优秀的创造力',
        issuedDate: new Date().toISOString(),
        expiresDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()
      }
    ]
  },
  {
    npcId: 3,
    certificates: [
      {
        id: 3,
        name: '领导力证书',
        description: '证明持有者具有优秀的领导力',
        issuedDate: new Date().toISOString(),
        expiresDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()
      }
    ]
  },
  {
    npcId: 4,
    certificates: [
      {
        id: 4,
        name: '社交能力证书',
        description: '证明持有者具有优秀的社交能力',
        issuedDate: new Date().toISOString(),
        expiresDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()
      }
    ]
  },
  {
    npcId: 5,
    certificates: [
      {
        id: 5,
        name: '领导力证书',
        description: '证明持有者具有优秀的领导力',
        issuedDate: new Date().toISOString(),
        expiresDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()
      }
    ]
  }
];

// NPC信用系统数据
const npcCredit = [
  {
    npcId: 1,
    creditScore: 850,
    creditLevel: '优秀',
    creditHistory: []
  },
  {
    npcId: 2,
    creditScore: 800,
    creditLevel: '优秀',
    creditHistory: []
  },
  {
    npcId: 3,
    creditScore: 780,
    creditLevel: '良好',
    creditHistory: []
  },
  {
    npcId: 4,
    creditScore: 820,
    creditLevel: '优秀',
    creditHistory: []
  },
  {
    npcId: 5,
    creditScore: 790,
    creditLevel: '良好',
    creditHistory: []
  }
];

// 聚会和派对系统数据
const parties = [
  {
    id: 1,
    title: '周末派对',
    description: '周末放松的派对',
    organizer: 5,
    date: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
    location: '派对场所',
    theme: '休闲',
    attendees: [2, 3, 4],
    status: 'planned'
  },
  {
    id: 2,
    title: '生日派对',
    description: '为张三庆祝生日',
    organizer: 2,
    date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    location: '派对场所',
    theme: '生日',
    attendees: [1, 3, 4, 5],
    status: 'planned'
  }
];

// 派对参与记录
const partyRecords = [];

// 账号系统数据
const accounts = [];
const loginHistory = [];

// 任务系统数据
const tasks = [
  {
    id: 1,
    title: '完成登录页面开发',
    description: '开发一个包含用户名、密码输入框和登录按钮的登录页面',
    status: 'pending', // pending, in_progress, completed
    assignee: 1,
    dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    priority: 'high',
    rewards: {
      experience: 100,
      skills: [
        {
          name: '编程',
          experience: 50
        }
      ]
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 2,
    title: '设计产品logo',
    description: '为新产品设计一个简洁、现代的logo',
    status: 'pending',
    assignee: 2,
    dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
    priority: 'medium',
    rewards: {
      experience: 80,
      skills: [
        {
          name: 'UI设计',
          experience: 40
        }
      ]
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 3,
    title: '分析用户需求',
    description: '分析用户反馈，整理出产品需求文档',
    status: 'pending',
    assignee: 3,
    dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
    priority: 'high',
    rewards: {
      experience: 90,
      skills: [
        {
          name: '需求分析',
          experience: 45
        }
      ]
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];

// 获取NPC列表
app.get('/api/npcs', async (req, res) => {
  try {
    // 尝试从缓存获取
    const cachedNpcs = await cache.get('npcs');
    if (cachedNpcs) {
      return res.json(formatResponse({ npcs: cachedNpcs, cached: true }, 'NPC列表获取成功'));
    }
    
    // 缓存未命中，返回原始数据并缓存
    await cache.set('npcs', npcs, 3600); // 缓存1小时
    res.json(formatResponse({ npcs }, 'NPC列表获取成功'));
  } catch (error) {
    console.error('Error in get npcs:', error);
    res.status(500).json(formatError('获取NPC列表失败', 'INTERNAL_ERROR', 500));
  }
});

// 获取单个NPC信息
app.get('/api/npcs/:id', async (req, res) => {
  try {
    const npcId = parseInt(req.params.id);
    const cacheKey = `npc:${npcId}`;
    
    // 尝试从缓存获取
    const cachedNpc = await cache.get(cacheKey);
    if (cachedNpc) {
      return res.json(formatResponse({ npc: cachedNpc, cached: true }, 'NPC信息获取成功'));
    }
    
    // 缓存未命中，返回原始数据并缓存
    const npc = npcs.find(n => n.id === npcId);
    if (!npc) {
      return res.status(404).json(formatError('NPC不存在', 'NPC_NOT_FOUND', 404));
    }
    
    await cache.set(cacheKey, npc, 1800); // 缓存30分钟
    res.json(formatResponse({ npc }, 'NPC信息获取成功'));
  } catch (error) {
    console.error('Error in get single npc:', error);
    res.status(500).json(formatError('获取NPC信息失败', 'INTERNAL_ERROR', 500));
  }
});

// AI生成NPC行为
app.post('/api/ai/generate-behavior', async (req, res) => {
  try {
    const { npcId, context } = req.body;
    
    // 验证请求参数
    if (!npcId || !context) {
      return res.status(400).json(formatError('缺少必要参数', 'MISSING_PARAMETERS', 400));
    }
    
    const npc = npcs.find(n => n.id === npcId);
    
    if (!npc) {
      return res.status(404).json(formatError('NPC不存在', 'NPC_NOT_FOUND', 404));
    }

    const prompt = `作为${npc.name}，${npc.personality}，职业是${npc.job}，当前在${context}场景中，你会做什么？请给出具体的行为描述，不要超过50字。`;

    // 检查OpenAI API密钥是否配置
    if (!process.env.OPENAI_API_KEY) {
      return res.status(500).json(formatError('OpenAI API密钥未配置', 'API_KEY_MISSING', 500));
    }

    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        { role: 'system', content: '你是一个AI NPC模拟器，能够根据NPC的性格、职业和场景生成合理的行为描述。' },
        { role: 'user', content: prompt }
      ],
      max_tokens: 100
    });

    const behavior = response.choices[0].message.content.trim();
    res.json(formatResponse({ behavior }, 'NPC行为生成成功'));
  } catch (error) {
    console.error('AI generation error:', error);
    if (error.name === 'OpenAIError') {
      res.status(500).json(formatError('AI生成失败', 'AI_GENERATION_ERROR', 500));
    } else {
      res.status(500).json(formatError('生成NPC行为失败', 'INTERNAL_ERROR', 500));
    }
  }
});

// 获取场景数据
app.get('/api/scenes', async (req, res) => {
  try {
    // 尝试从缓存获取
    const cachedScenes = await cache.get('scenes');
    if (cachedScenes) {
      return res.json(formatResponse({ scenes: cachedScenes, cached: true }, '场景列表获取成功'));
    }
    
    // 缓存未命中，返回原始数据并缓存
    await cache.set('scenes', scenes, 7200); // 缓存2小时
    res.json(formatResponse({ scenes }, '场景列表获取成功'));
  } catch (error) {
    console.error('Error in get scenes:', error);
    res.status(500).json(formatError('获取场景列表失败', 'INTERNAL_ERROR', 500));
  }
});

// 获取单个场景信息
app.get('/api/scenes/:name', async (req, res) => {
  try {
    const sceneName = req.params.name;
    const cacheKey = `scene:${sceneName}`;
    
    // 尝试从缓存获取
    const cachedScene = await cache.get(cacheKey);
    if (cachedScene) {
      return res.json(formatResponse({ scene: cachedScene, cached: true }, '场景信息获取成功'));
    }
    
    // 缓存未命中，返回原始数据并缓存
    const scene = scenes[sceneName];
    if (!scene) {
      return res.status(404).json(formatError('场景不存在', 'SCENE_NOT_FOUND', 404));
    }
    
    await cache.set(cacheKey, scene, 3600); // 缓存1小时
    res.json(formatResponse({ scene }, '场景信息获取成功'));
  } catch (error) {
    console.error('Error in get single scene:', error);
    res.status(500).json(formatError('获取场景信息失败', 'INTERNAL_ERROR', 500));
  }
});

// 获取NPC社交关系列表
app.get('/api/social-relations', async (req, res) => {
  try {
    // 尝试从缓存获取
    const cachedRelations = await cache.get('socialRelations');
    if (cachedRelations) {
      return res.json(formatResponse({ socialRelations: cachedRelations, cached: true }, '社交关系列表获取成功'));
    }
    
    // 缓存未命中，返回原始数据并缓存
    await cache.set('socialRelations', socialRelations, 3600); // 缓存1小时
    res.json(formatResponse({ socialRelations }, '社交关系列表获取成功'));
  } catch (error) {
    console.error('Error in get social relations:', error);
    res.status(500).json(formatError('获取社交关系列表失败', 'INTERNAL_ERROR', 500));
  }
});

// 获取指定NPC的社交关系
app.get('/api/social-relations/npc/:npcId', async (req, res) => {
  try {
    const npcId = parseInt(req.params.npcId);
    
    // 验证NPC ID
    if (isNaN(npcId)) {
      return res.status(400).json(formatError('无效的NPC ID', 'INVALID_NPC_ID', 400));
    }
    
    const cacheKey = `socialRelations:npc:${npcId}`;
    
    // 尝试从缓存获取
    const cachedRelations = await cache.get(cacheKey);
    if (cachedRelations) {
      return res.json(formatResponse({ relations: cachedRelations, cached: true }, 'NPC社交关系获取成功'));
    }
    
    // 缓存未命中，返回原始数据并缓存
    const relations = socialRelations.filter(relation => 
      relation.npcId1 === npcId || relation.npcId2 === npcId
    );
    
    await cache.set(cacheKey, relations, 1800); // 缓存30分钟
    res.json(formatResponse({ relations }, 'NPC社交关系获取成功'));
  } catch (error) {
    console.error('Error in get NPC social relations:', error);
    res.status(500).json(formatError('获取NPC社交关系失败', 'INTERNAL_ERROR', 500));
  }
});

// 创建新的社交互动
app.post('/api/social-relations/interaction', async (req, res) => {
  try {
    const { npcId1, npcId2, type, content } = req.body;
    
    // 验证请求参数
    if (!npcId1 || !npcId2 || !type || !content) {
      return res.status(400).json(formatError('缺少必要参数', 'MISSING_PARAMETERS', 400));
    }
    
    // 验证NPC是否存在
    const npc1 = npcs.find(n => n.id === npcId1);
    const npc2 = npcs.find(n => n.id === npcId2);
    
    if (!npc1 || !npc2) {
      return res.status(404).json(formatError('NPC不存在', 'NPC_NOT_FOUND', 404));
    }
    
    // 查找或创建社交关系
    let relation = socialRelations.find(r => 
      (r.npcId1 === npcId1 && r.npcId2 === npcId2) || 
      (r.npcId1 === npcId2 && r.npcId2 === npcId1)
    );
    
    if (!relation) {
      // 基于MBTI性格计算初始关系
      let initialRelationship = '陌生人';
      let initialIntimacy = 30;
      
      // MBTI兼容性计算（简化版）
      const mbtiCompatibility = {
        'INTJ': { 'INFJ': 90, 'INTJ': 85, 'ENTJ': 80, 'INTP': 75, 'ENTP': 70, 'ENFJ': 65, 'ESTJ': 60, 'ISTJ': 55, 'ESFP': 50, 'ISFP': 45, 'ENFP': 40, 'INFP': 35, 'ESTP': 30, 'ISTP': 25, 'ESFJ': 20, 'ISFJ': 15 },
        'INFJ': { 'INTJ': 90, 'INFJ': 85, 'ENFJ': 80, 'INFP': 75, 'ENFP': 70, 'INTJ': 65, 'ENTJ': 60, 'ISFJ': 55, 'ESFJ': 50, 'INTP': 45, 'ENTP': 40, 'ISTP': 35, 'ESTP': 30, 'ISFP': 25, 'ESFP': 20, 'ISTJ': 15 },
        'ENTJ': { 'INTJ': 80, 'INFJ': 60, 'ENTJ': 85, 'ENTP': 75, 'ESTJ': 70, 'INTJ': 65, 'INFJ': 60, 'ISTJ': 55, 'ESTP': 50, 'ISTP': 45, 'ESFJ': 40, 'ISFJ': 35, 'ENFP': 30, 'INFP': 25, 'ESFP': 20, 'ISFP': 15 },
        'INTP': { 'INTJ': 75, 'INFJ': 45, 'ENTJ': 65, 'INTP': 85, 'ENTP': 80, 'ISTP': 70, 'ESTP': 65, 'INFJ': 60, 'INTJ': 55, 'ISFP': 50, 'ESFP': 45, 'ENFP': 40, 'INFP': 35, 'ISFJ': 30, 'ESFJ': 25, 'ISTJ': 20 },
        'ENTP': { 'INTJ': 70, 'INFJ': 40, 'ENTJ': 75, 'INTP': 80, 'ENTP': 85, 'ESTP': 75, 'ISTP': 70, 'ENTJ': 65, 'INTJ': 60, 'ESFP': 55, 'ISFP': 50, 'ENFP': 45, 'INFP': 40, 'ESFJ': 35, 'ISFJ': 30, 'ISTJ': 25 },
        'ENFJ': { 'INTJ': 65, 'INFJ': 80, 'ENTJ': 60, 'INTP': 60, 'ENTP': 45, 'ENFJ': 85, 'ESFJ': 80, 'INFP': 75, 'ENFP': 70, 'ISFJ': 65, 'ESFP': 60, 'INTJ': 55, 'INFJ': 50, 'ENTJ': 45, 'ESTJ': 40, 'ISTJ': 35 },
        'ESTJ': { 'INTJ': 60, 'INFJ': 55, 'ENTJ': 70, 'INTP': 65, 'ENTP': 35, 'ENFJ': 40, 'ESTJ': 85, 'ISTJ': 80, 'ESFJ': 75, 'ISFJ': 70, 'ESTP': 65, 'ISTP': 60, 'ESFP': 55, 'ISFP': 50, 'ENFP': 45, 'INFP': 40 },
        'ISTJ': { 'INTJ': 55, 'INFJ': 15, 'ENTJ': 55, 'INTP': 20, 'ENTP': 25, 'ENFJ': 35, 'ESTJ': 80, 'ISTJ': 85, 'ISFJ': 75, 'ESFJ': 70, 'ISTP': 65, 'ESTP': 60, 'ISFP': 55, 'ESFP': 50, 'INFP': 45, 'ENFP': 40 },
        'ESFP': { 'INTJ': 50, 'INFJ': 20, 'ENTJ': 50, 'INTP': 45, 'ENTP': 55, 'ENFJ': 60, 'ESTJ': 55, 'ISTJ': 50, 'ESFP': 85, 'ISFP': 80, 'ESTP': 75, 'ISTP': 70, 'ENFP': 65, 'INFP': 60, 'ESFJ': 55, 'ISFJ': 50 },
        'ISFP': { 'INTJ': 45, 'INFJ': 25, 'ENTJ': 15, 'INTP': 50, 'ENTP': 50, 'ENFJ': 50, 'ESTJ': 50, 'ISTJ': 55, 'ESFP': 80, 'ISFP': 85, 'ISTP': 75, 'ESTP': 70, 'INFP': 65, 'ENFP': 60, 'ISFJ': 55, 'ESFJ': 50 },
        'ENFP': { 'INTJ': 40, 'INFJ': 70, 'ENTJ': 30, 'INTP': 40, 'ENTP': 45, 'ENFJ': 70, 'ESTJ': 45, 'ISTJ': 40, 'ESFP': 65, 'ISFP': 65, 'ENFP': 85, 'INFP': 80, 'ESFJ': 75, 'ISFJ': 70, 'ENTJ': 35, 'INTJ': 30 },
        'INFP': { 'INTJ': 35, 'INFJ': 75, 'ENTJ': 25, 'INTP': 35, 'ENTP': 40, 'ENFJ': 75, 'ESTJ': 40, 'ISTJ': 45, 'ESFP': 60, 'ISFP': 65, 'ENFP': 80, 'INFP': 85, 'ISFJ': 75, 'ESFJ': 70, 'ENTJ': 30, 'INTJ': 25 },
        'ESTP': { 'INTJ': 30, 'INFJ': 30, 'ENTJ': 50, 'INTP': 45, 'ENTP': 50, 'ENFJ': 35, 'ESTJ': 65, 'ISTJ': 60, 'ESFP': 75, 'ISFP': 70, 'ENFP': 60, 'INFP': 55, 'ESTP': 85, 'ISTP': 80, 'ESFJ': 55, 'ISFJ': 50 },
        'ISTP': { 'INTJ': 25, 'INFJ': 35, 'ENTJ': 45, 'INTP': 45, 'ENTP': 40, 'ENFJ': 25, 'ESTJ': 60, 'ISTJ': 65, 'ESFP': 70, 'ISFP': 75, 'ENFP': 55, 'INFP': 50, 'ESTP': 80, 'ISTP': 85, 'ISFJ': 55, 'ESFJ': 50 },
        'ESFJ': { 'INTJ': 20, 'INFJ': 50, 'ENTJ': 40, 'INTP': 25, 'ENTP': 35, 'ENFJ': 75, 'ESTJ': 75, 'ISTJ': 70, 'ESFP': 55, 'ISFP': 50, 'ENFP': 75, 'INFP': 70, 'ESTP': 55, 'ISTP': 50, 'ESFJ': 85, 'ISFJ': 80 },
        'ISFJ': { 'INTJ': 15, 'INFJ': 55, 'ENTJ': 35, 'INTP': 30, 'ENTP': 30, 'ENFJ': 65, 'ESTJ': 70, 'ISTJ': 75, 'ESFP': 50, 'ISFP': 55, 'ENFP': 70, 'INFP': 75, 'ESTP': 50, 'ISTP': 55, 'ESFJ': 80, 'ISFJ': 85 }
      };
      
      // 计算MBTI兼容性
      if (npc1.mbti && npc2.mbti && mbtiCompatibility[npc1.mbti] && mbtiCompatibility[npc1.mbti][npc2.mbti]) {
        initialIntimacy = Math.max(30, mbtiCompatibility[npc1.mbti][npc2.mbti] / 2);
        
        // 基于兼容性设置初始关系
        if (initialIntimacy > 60) {
          initialRelationship = '朋友';
        } else if (initialIntimacy > 40) {
          initialRelationship = '熟人';
        } else {
          initialRelationship = '陌生人';
        }
      }
    
    // 创建新的社交关系
    relation = {
      id: socialRelations.length + 1,
      npcId1,
      npcId2,
      relationship: initialRelationship,
      intimacy: initialIntimacy,
      interactions: []
    };
    socialRelations.push(relation);
  }
  
  // 创建新的互动
  const newInteraction = {
    id: relation.interactions.length + 1,
    type,
    content,
    timestamp: new Date().toISOString()
  };
  
  relation.interactions.push(newInteraction);
  
  // 基于互动类型和MBTI更新亲密度
  let intimacyChange = 0;
  if (type === '对话') {
    intimacyChange = 5;
  } else if (type === '合作') {
    intimacyChange = 10;
  } else if (type === '冲突') {
    intimacyChange = -10;
  }
  
  // 基于MBTI调整亲密度变化
  if (npc1 && npc2 && npc1.mbti && npc2.mbti) {
    // 内向型NPC可能对社交互动反应不同
    const introvertedTypes = ['INTJ', 'INFJ', 'INTP', 'INFP', 'ISTJ', 'ISFJ', 'ISTP', 'ISFP'];
    const isIntroverted1 = introvertedTypes.includes(npc1.mbti);
    const isIntroverted2 = introvertedTypes.includes(npc2.mbti);
    
    if (isIntroverted1 && isIntroverted2) {
      // 两个内向型NPC之间的互动可能增加较少的亲密度
      intimacyChange *= 0.8;
    } else if (!isIntroverted1 && !isIntroverted2) {
      // 两个外向型NPC之间的互动可能增加较多的亲密度
      intimacyChange *= 1.2;
    }
  }
  
  relation.intimacy = Math.max(0, Math.min(100, relation.intimacy + intimacyChange));
  
  // 更新关系状态
  if (relation.intimacy > 80) {
    relation.relationship = '亲密朋友';
  } else if (relation.intimacy > 60) {
    relation.relationship = '好朋友';
  } else if (relation.intimacy > 40) {
    relation.relationship = '熟人';
  } else {
    relation.relationship = '陌生人';
  }
  
  // 处理信息交换NPC的记忆
  if (relation.npcId1 === 4 || relation.npcId2 === 4) {
    const infoNPC = npcs.find(n => n.id === 4);
    if (infoNPC && infoNPC.memory) {
      // 记录对话到记忆
      infoNPC.memory.conversations.push({
        id: infoNPC.memory.conversations.length + 1,
        npcId: relation.npcId1 === 4 ? relation.npcId2 : relation.npcId1,
        content: content,
        timestamp: new Date().toISOString()
      });
      
      // 提取idea
      if (content.includes('想法') || content.includes('创意') || content.includes('建议')) {
        infoNPC.memory.ideas.push({
          id: infoNPC.memory.ideas.length + 1,
          npcId: relation.npcId1 === 4 ? relation.npcId2 : relation.npcId1,
          content: content,
          timestamp: new Date().toISOString()
        });
      }
    }
  }
  
  // 清除相关缓存
  await cache.del('socialRelations');
  await cache.del(`socialRelations:npc:${npcId1}`);
  await cache.del(`socialRelations:npc:${npcId2}`);
  
  res.json(formatResponse({ relation }, '社交互动创建成功'));
} catch (error) {
  console.error('Error creating interaction:', error);
  res.status(500).json(formatError('创建社交互动失败', 'INTERNAL_ERROR', 500));
}
});

// AI生成社交互动内容
app.post('/api/ai/generate-interaction', async (req, res) => {
  try {
    const { npcId1, npcId2, type } = req.body;
    
    const npc1 = npcs.find(n => n.id === npcId1);
    const npc2 = npcs.find(n => n.id === npcId2);
    
    if (!npc1 || !npc2) {
      return res.status(404).json({ error: 'NPC not found' });
    }
    
    // 模拟AI生成的社交互动内容
    let interactionContent = '';
    if (type === '对话') {
      interactionContent = `${npc1.name}: 你好，${npc2.name}，最近工作怎么样？\n${npc2.name}: 还不错，谢谢关心。你呢？`;
    } else if (type === '合作') {
      interactionContent = `${npc1.name}和${npc2.name}正在合作完成一个项目，他们分工明确，配合默契。`;
    } else if (type === '冲突') {
      interactionContent = `${npc1.name}和${npc2.name}因为工作上的分歧发生了争执，但是他们很快就冷静下来，开始理性地讨论问题。`;
    }
    
    res.json({ content: interactionContent });
  } catch (error) {
    console.error('Error generating interaction:', error);
    // 即使出错也返回默认的社交互动内容
    res.json({ content: 'NPC之间进行了友好的交流。' });
  }
});

// 获取NPC成长数据
app.get('/api/growth/:npcId', async (req, res) => {
  try {
    const npcId = parseInt(req.params.npcId);
    const cacheKey = `growth:${npcId}`;
    
    // 尝试从缓存获取
    const cachedGrowth = await cache.get(cacheKey);
    if (cachedGrowth) {
      return res.json(formatResponse({ growth: cachedGrowth, cached: true }, 'NPC成长数据获取成功'));
    }
    
    // 缓存未命中，返回原始数据并缓存
    const growth = npcGrowth.find(g => g.npcId === npcId);
    
    if (!growth) {
      // 为新NPC创建默认成长数据
      const newGrowth = {
        npcId,
        level: 1,
        experience: 0,
        totalExperience: 0,
        skills: [],
        achievements: [],
        titles: [],
        growthPaths: [],
        attributes: {
          intelligence: 50,
          creativity: 50,
          diligence: 50,
          social: 50,
          leadership: 50
        },
        learningRate: 1.0,
        lastUpdated: new Date().toISOString()
      };
      npcGrowth.push(newGrowth);
      
      // 缓存新创建的成长数据
      await cache.set(cacheKey, newGrowth, 3600);
      return res.json(formatResponse({ growth: newGrowth }, 'NPC成长数据创建成功'));
    }
    
    // 缓存成长数据
    await cache.set(cacheKey, growth, 3600);
    res.json(formatResponse({ growth }, 'NPC成长数据获取成功'));
  } catch (error) {
    logger.error('Error getting NPC growth data:', {
      error: error.message,
      npcId: req.params.npcId
    });
    res.status(500).json(formatError('获取NPC成长数据失败', 'GROWTH_ERROR'));
  }
});

// 更新NPC经验值
app.post('/api/growth/:npcId/experience', async (req, res) => {
  try {
    const npcId = parseInt(req.params.npcId);
    const { amount, activity } = req.body;
    
    if (!amount || amount <= 0) {
      return res.status(400).json(formatError('有效的经验值数量是必需的', 'INVALID_EXPERIENCE_AMOUNT'));
    }
    
    const growth = npcGrowth.find(g => g.npcId === npcId);
    
    if (!growth) {
      return res.status(404).json(formatError('NPC成长数据不存在', 'GROWTH_DATA_NOT_FOUND'));
    }
    
    // 更新经验值
    const originalLevel = growth.level;
    growth.experience += amount;
    growth.totalExperience += amount;
    
    // 检查是否升级
    const requiredExperience = growth.level * 100;
    let leveledUp = false;
    let newAchievements = [];
    
    while (growth.experience >= requiredExperience) {
      growth.level += 1;
      growth.experience -= requiredExperience;
      leveledUp = true;
      
      // 添加升级成就
      const newAchievement = {
        id: growth.achievements.length + 1,
        name: `升级到${growth.level}级`,
        description: `成功升级到${growth.level}级`,
        timestamp: new Date().toISOString(),
        type: '等级',
        rarity: leveledUp ? 'uncommon' : 'common',
        points: 20 * growth.level
      };
      growth.achievements.push(newAchievement);
      newAchievements.push(newAchievement);
      
      // 升级时随机提升属性
      const attributes = Object.keys(growth.attributes);
      const attributeToIncrease = attributes[Math.floor(Math.random() * attributes.length)];
      growth.attributes[attributeToIncrease] = Math.min(100, growth.attributes[attributeToIncrease] + 5);
      
      // 提高学习率
      growth.learningRate = Math.min(2.0, growth.learningRate + 0.05);
      
      // 检查是否解锁新头衔
      if (growth.level % 5 === 0) {
        const newTitle = `${growth.growthPaths[0] || '冒险者'} ${Math.floor(growth.level / 5)}级`;
        if (!growth.titles.includes(newTitle)) {
          growth.titles.push(newTitle);
        }
      }
      
      // 更新所需经验值
      requiredExperience = growth.level * 100;
    }
    
    // 更新最后更新时间
    growth.lastUpdated = new Date().toISOString();
    
    // 清除相关缓存
    await cache.del(`growth:${npcId}`);
    await cache.del('npcGrowth');
    
    // 增加NPC活动计数器
    const npc = npcs.find(n => n.id === npcId);
    if (npc) {
      npcActivityCounter.labels(activity || '获得经验', npcId, npc.name).inc(amount);
    }
    
    res.json(formatResponse({
      growth,
      leveledUp,
      newLevel: leveledUp ? growth.level : originalLevel,
      newAchievements
    }, leveledUp ? 'NPC升级成功' : 'NPC经验值更新成功'));
  } catch (error) {
    logger.error('Error updating NPC experience:', {
      error: error.message,
      npcId: req.params.npcId,
      amount: req.body.amount
    });
    res.status(500).json(formatError('更新NPC经验值失败', 'INTERNAL_ERROR'));
  }
});

// 更新NPC技能经验值
app.post('/api/growth/:npcId/skill-experience', async (req, res) => {
  try {
    const npcId = parseInt(req.params.npcId);
    const { skillName, amount } = req.body;
    
    if (!skillName || !amount || amount <= 0) {
      return res.status(400).json(formatError('有效的技能名称和经验值数量是必需的', 'INVALID_SKILL_EXPERIENCE_DATA'));
    }
    
    const growth = npcGrowth.find(g => g.npcId === npcId);
    
    if (!growth) {
      return res.status(404).json(formatError('NPC成长数据不存在', 'GROWTH_DATA_NOT_FOUND'));
    }
    
    const skill = growth.skills.find(s => s.name === skillName);
    
    if (!skill) {
      return res.status(404).json(formatError('技能不存在', 'SKILL_NOT_FOUND'));
    }
    
    // 更新技能经验值
    const originalSkillLevel = skill.level;
    const adjustedAmount = amount * growth.learningRate;
    skill.experience += adjustedAmount;
    skill.totalExperience += adjustedAmount;
    
    // 检查是否升级技能
    const requiredSkillExperience = skill.level * 50;
    let skillLeveledUp = false;
    let newAchievements = [];
    
    while (skill.experience >= requiredSkillExperience) {
      skill.level += 1;
      skill.experience -= requiredSkillExperience;
      skillLeveledUp = true;
      
      // 添加技能升级成就
      const newAchievement = {
        id: growth.achievements.length + 1,
        name: `${skill.name}技能升级到${skill.level}级`,
        description: `成功将${skill.name}技能升级到${skill.level}级`,
        timestamp: new Date().toISOString(),
        type: '技能',
        rarity: skill.level >= 5 ? 'rare' : skill.level >= 3 ? 'uncommon' : 'common',
        points: 15 * skill.level
      };
      growth.achievements.push(newAchievement);
      newAchievements.push(newAchievement);
      
      // 根据技能类别提升对应属性
      if (skill.category === '技术') {
        growth.attributes.intelligence = Math.min(100, growth.attributes.intelligence + 3);
      } else if (skill.category === '创意') {
        growth.attributes.creativity = Math.min(100, growth.attributes.creativity + 3);
      } else if (skill.category === '管理') {
        growth.attributes.leadership = Math.min(100, growth.attributes.leadership + 3);
      } else if (skill.category === '社交') {
        growth.attributes.social = Math.min(100, growth.attributes.social + 3);
      } else if (skill.category === '认知') {
        growth.attributes.intelligence = Math.min(100, growth.attributes.intelligence + 2);
        growth.attributes.diligence = Math.min(100, growth.attributes.diligence + 1);
      } else if (skill.category === '商业') {
        growth.attributes.social = Math.min(100, growth.attributes.social + 2);
        growth.attributes.leadership = Math.min(100, growth.attributes.leadership + 1);
      }
      
      // 更新所需经验值
      requiredSkillExperience = skill.level * 50;
    }
    
    // 更新最后更新时间
    growth.lastUpdated = new Date().toISOString();
    
    // 清除相关缓存
    await cache.del(`growth:${npcId}`);
    await cache.del('npcGrowth');
    
    // 增加NPC活动计数器
    const npc = npcs.find(n => n.id === npcId);
    if (npc) {
      npcActivityCounter.labels(`技能练习:${skillName}`, npcId, npc.name).inc(amount);
    }
    
    res.json(formatResponse({
      growth,
      skillLeveledUp,
      originalSkillLevel,
      newSkillLevel: skill.level,
      newAchievements
    }, skillLeveledUp ? '技能升级成功' : '技能经验值更新成功'));
  } catch (error) {
    logger.error('Error updating NPC skill experience:', {
      error: error.message,
      npcId: req.params.npcId,
      skillName: req.body.skillName,
      amount: req.body.amount
    });
    res.status(500).json(formatError('更新NPC技能经验值失败', 'INTERNAL_ERROR'));
  }
});

// 添加新技能
app.post('/api/growth/:npcId/skills', async (req, res) => {
  try {
    const npcId = parseInt(req.params.npcId);
    const { skillName, description, category } = req.body;
    
    if (!skillName) {
      return res.status(400).json(formatError('技能名称是必需的', 'SKILL_NAME_REQUIRED'));
    }
    
    const growth = npcGrowth.find(g => g.npcId === npcId);
    
    if (!growth) {
      return res.status(404).json(formatError('NPC成长数据不存在', 'GROWTH_DATA_NOT_FOUND'));
    }
    
    // 检查技能是否已存在
    if (growth.skills.some(s => s.name === skillName)) {
      return res.status(400).json(formatError('技能已存在', 'SKILL_ALREADY_EXISTS'));
    }
    
    // 添加新技能
    const newSkill = {
      name: skillName,
      level: 1,
      experience: 0,
      totalExperience: 0,
      description: description || `${skillName}技能`,
      category: category || '通用'
    };
    
    growth.skills.push(newSkill);
    
    // 更新最后更新时间
    growth.lastUpdated = new Date().toISOString();
    
    // 清除相关缓存
    await cache.del(`growth:${npcId}`);
    await cache.del('npcGrowth');
    
    res.json(formatResponse({ growth, newSkill }, '技能添加成功'));
  } catch (error) {
    logger.error('Error adding new skill:', {
      error: error.message,
      npcId: req.params.npcId,
      skillName: req.body.skillName
    });
    res.status(500).json(formatError('添加新技能失败', 'INTERNAL_ERROR'));
  }
});

// 获取任务列表
app.get('/api/tasks', (req, res) => {
  res.json({ tasks });
});

// 获取指定NPC的任务
app.get('/api/tasks/npc/:npcId', (req, res) => {
  const npcId = parseInt(req.params.npcId);
  const npcTasks = tasks.filter(task => task.assignee === npcId);
  res.json({ tasks: npcTasks });
});

// 获取单个任务详情
app.get('/api/tasks/:id', (req, res) => {
  const taskId = parseInt(req.params.id);
  const task = tasks.find(t => t.id === taskId);
  
  if (!task) {
    return res.status(404).json({ error: 'Task not found' });
  }
  
  res.json({ task });
});

// 创建新任务
app.post('/api/tasks', (req, res) => {
  try {
    const { title, description, assignee, dueDate, priority, rewards } = req.body;
    
    if (!title || !description || !assignee || !dueDate || !priority || !rewards) {
      return res.status(400).json({ error: 'All required fields are required' });
    }
    
    // 创建新任务
    const newTask = {
      id: tasks.length + 1,
      title,
      description,
      status: 'pending',
      assignee,
      dueDate,
      priority,
      rewards,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    tasks.push(newTask);
    
    res.json({ task: newTask });
  } catch (error) {
    console.error('Error creating task:', error);
    res.status(500).json({ error: 'Failed to create task' });
  }
});

// 更新任务状态
app.put('/api/tasks/:id/status', (req, res) => {
  try {
    const taskId = parseInt(req.params.id);
    const { status } = req.body;
    
    if (!status || !['pending', 'in_progress', 'completed'].includes(status)) {
      return res.status(400).json({ error: 'Valid status is required' });
    }
    
    const task = tasks.find(t => t.id === taskId);
    
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }
    
    // 更新任务状态
    task.status = status;
    task.updatedAt = new Date().toISOString();
    
    // 如果任务完成，发放奖励
    if (status === 'completed') {
      // 更新NPC经验值
      const growth = npcGrowth.find(g => g.npcId === task.assignee);
      if (growth) {
        // 更新总体经验值
        growth.experience += task.rewards.experience;
        
        // 检查是否升级
        const requiredExperience = growth.level * 100;
        if (growth.experience >= requiredExperience) {
          growth.level += 1;
          growth.experience -= requiredExperience;
          
          // 添加升级成就
          const newAchievement = {
            id: growth.achievements.length + 1,
            name: `升级到${growth.level}级`,
            description: `成功升级到${growth.level}级`,
            timestamp: new Date().toISOString()
          };
          growth.achievements.push(newAchievement);
        }
        
        // 更新技能经验值
        if (task.rewards.skills && task.rewards.skills.length > 0) {
          task.rewards.skills.forEach(skillReward => {
            const skill = growth.skills.find(s => s.name === skillReward.name);
            if (skill) {
              skill.experience += skillReward.experience;
              
              // 检查是否升级技能
              const requiredSkillExperience = skill.level * 50;
              if (skill.experience >= requiredSkillExperience) {
                skill.level += 1;
                skill.experience -= requiredSkillExperience;
              }
            }
          });
        }
      }
    }
    
    res.json({ task });
  } catch (error) {
    console.error('Error updating task status:', error);
    res.status(500).json({ error: 'Failed to update task status' });
  }
});

// 分配任务
app.put('/api/tasks/:id/assign', (req, res) => {
  try {
    const taskId = parseInt(req.params.id);
    const { assignee } = req.body;
    
    if (!assignee) {
      return res.status(400).json({ error: 'Assignee is required' });
    }
    
    const task = tasks.find(t => t.id === taskId);
    
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }
    
    // 分配任务
    task.assignee = assignee;
    task.updatedAt = new Date().toISOString();
    
    res.json({ task });
  } catch (error) {
    console.error('Error assigning task:', error);
    res.status(500).json({ error: 'Failed to assign task' });
  }
});

// 购物系统API

// 获取商品列表
app.get('/api/products', (req, res) => {
  res.json({ products });
});

// 购买商品
app.post('/api/products/buy', async (req, res) => {
  try {
    const { npcId, productId, quantity } = req.body;
    
    // 数据验证
    if (!npcId || typeof npcId !== 'number') {
      return res.status(400).json({ error: 'Valid NPC ID is required', code: 'INVALID_NPC_ID' });
    }
    
    if (!productId || typeof productId !== 'number') {
      return res.status(400).json({ error: 'Valid product ID is required', code: 'INVALID_PRODUCT_ID' });
    }
    
    if (!quantity || typeof quantity !== 'number' || quantity <= 0) {
      return res.status(400).json({ error: 'Valid quantity is required', code: 'INVALID_QUANTITY' });
    }
    
    // 查找商品
    const product = products.find(p => p.id === productId);
    if (!product) {
      return res.status(404).json({ error: 'Product not found', code: 'PRODUCT_NOT_FOUND' });
    }
    
    // 检查库存
    if (product.stock < quantity) {
      return res.status(400).json({ error: 'Insufficient stock', code: 'INSUFFICIENT_STOCK', availableStock: product.stock });
    }
    
    // 计算总价
    const totalPrice = product.price * quantity;
    
    // 查找NPC的经济数据
    let economicData = economicSystem.npcs[npcId];
    if (!economicData) {
      // 为新NPC创建默认经济数据
      economicData = {
        balance: 5000,
        income: 4000,
        expenses: 2000,
        assets: [
          {
            id: Date.now(),
            type: '银行存款',
            value: 3000,
            description: '活期存款'
          }
        ],
        liabilities: [],
        investments: [],
        job: {
          title: '普通员工',
          salary: 4000,
          company: '普通公司',
          position: '初级员工'
        },
        transactionHistory: []
      };
      economicSystem.npcs[npcId] = economicData;
      console.log(`Created new economic data for NPC ${npcId}`);
    }
    
    // 检查余额是否足够
    if (economicData.balance < totalPrice) {
      return res.status(400).json({ 
        error: 'Insufficient balance', 
        code: 'INSUFFICIENT_BALANCE',
        currentBalance: economicData.balance,
        requiredBalance: totalPrice
      });
    }
    
    // 扣除余额
    economicData.balance -= totalPrice;
    
    // 更新库存
    product.stock -= quantity;
    
    // 记录交易历史
    const transaction = {
      id: Date.now(),
      type: 'purchase',
      productId: product.id,
      productName: product.name,
      quantity: quantity,
      price: product.price,
      totalPrice: totalPrice,
      timestamp: new Date().toISOString(),
      description: `购买了${quantity}个${product.name}`
    };
    economicData.transactionHistory.unshift(transaction);
    
    // 限制交易历史数量
    if (economicData.transactionHistory.length > 50) {
      economicData.transactionHistory = economicData.transactionHistory.slice(0, 50);
    }
    
    // 记录购买
    const purchaseRecord = {
      id: shoppingRecords.length + 1,
      npcId,
      productId,
      productName: product.name,
      quantity,
      totalPrice,
      timestamp: new Date().toISOString()
    };
    shoppingRecords.push(purchaseRecord);
    
    // 处理技能类商品的购买
    let skillApplied = false;
    let skillResult = null;
    
    if (product.category === '技能' && product.skillInfo) {
      // 查找NPC的成长数据
      let growth = npcGrowth.find(g => g.npcId === npcId);
      if (!growth) {
        // 为新NPC创建默认成长数据
        growth = {
          npcId,
          level: 1,
          experience: 0,
          skills: [],
          achievements: []
        };
        npcGrowth.push(growth);
      }
      
      // 检查技能是否已存在
      let existingSkill = growth.skills.find(s => s.name === product.skillInfo.name);
      if (existingSkill) {
        // 更新现有技能
        existingSkill.experience += product.skillInfo.experience;
        
        // 检查是否升级技能
        const requiredSkillExperience = existingSkill.level * 50;
        if (existingSkill.experience >= requiredSkillExperience) {
          existingSkill.level = Math.max(existingSkill.level, product.skillInfo.level);
          existingSkill.experience = Math.max(existingSkill.experience, product.skillInfo.experience);
        }
      } else {
        // 添加新技能
        const newSkill = {
          name: product.skillInfo.name,
          level: product.skillInfo.level,
          experience: product.skillInfo.experience
        };
        growth.skills.push(newSkill);
      }
      
      // 处理能力值更新
      const abilityData = npcAbilities.find(a => a.npcId === npcId);
      if (abilityData) {
        // 根据技能类型更新对应能力值
        if (product.subCategory === '技术') {
          abilityData.abilities.technical = Math.min(100, abilityData.abilities.technical + 10);
        } else if (product.subCategory === '社交') {
          abilityData.abilities.social = Math.min(100, abilityData.abilities.social + 10);
        } else if (product.subCategory === '创意') {
          abilityData.abilities.creativity = Math.min(100, abilityData.abilities.creativity + 10);
        } else if (product.subCategory === '思维') {
          abilityData.abilities.problemSolving = Math.min(100, abilityData.abilities.problemSolving + 10);
        } else if (product.subCategory === '管理') {
          abilityData.abilities.leadership = Math.min(100, abilityData.abilities.leadership + 10);
        }
        
        // 更新能力等级
        const averageScore = Object.values(abilityData.abilities).reduce((sum, score) => sum + score, 0) / 5;
        if (averageScore >= 80) {
          abilityData.abilityLevel = '高级';
        } else if (averageScore >= 60) {
          abilityData.abilityLevel = '中级';
        } else {
          abilityData.abilityLevel = '初级';
        }
      }
      
      skillApplied = true;
      skillResult = {
        skillName: product.skillInfo.name,
        skillLevel: product.skillInfo.level,
        message: `成功购买并应用了${product.name}`
      };
      
      console.log(`NPC ${npcId} purchased skill: ${product.skillInfo.name} (Level ${product.skillInfo.level})`);
    }
    
    // 清除相关缓存
    await cache.del(`npc:${npcId}`);
    await cache.del('npcs');
    
    // 成功响应
    res.json({ 
      success: true, 
      code: 'PURCHASE_SUCCESS',
      data: {
        record: purchaseRecord,
        skillApplied,
        skillResult,
        remainingBalance: economicData.balance,
        remainingStock: product.stock
      }
    });
    
    console.log(`Purchase successful: NPC ${npcId} bought ${quantity} x ${product.name} for ${totalPrice}`);
  } catch (error) {
    console.error('Error purchasing product:', error);
    res.status(500).json({ 
      error: 'Failed to purchase product', 
      code: 'INTERNAL_ERROR',
      details: error.message
    });
  }
});

// 获取购物记录
app.get('/api/shopping-records/npc/:npcId', (req, res) => {
  const npcId = parseInt(req.params.npcId);
  const records = shoppingRecords.filter(r => r.npcId === npcId);
  res.json({ records });
});

// 经济系统API

// 获取NPC经济数据
app.get('/api/economic/npc/:npcId', (req, res) => {
  try {
    const npcId = parseInt(req.params.npcId);
    const data = economicSystem.npcs[npcId];
    
    if (!data) {
      // 为新NPC创建默认经济数据
      const defaultData = {
        balance: 5000,
        income: 4000,
        expenses: 2000,
        assets: [
          {
            id: Date.now(),
            type: '银行存款',
            value: 3000,
            description: '活期存款'
          }
        ],
        liabilities: [],
        investments: [],
        job: {
          title: '普通员工',
          salary: 4000,
          company: '普通公司',
          position: '初级员工'
        },
        transactionHistory: []
      };
      economicSystem.npcs[npcId] = defaultData;
      return res.json({ economicData: defaultData });
    }
    
    res.json({ economicData: data });
  } catch (error) {
    console.error('Error getting economic data:', error);
    res.status(500).json({ error: 'Failed to get economic data' });
  }
});

// 更新NPC经济数据
app.put('/api/economic/npc/:npcId', (req, res) => {
  try {
    const npcId = parseInt(req.params.npcId);
    const updateData = req.body;
    
    let economicData = economicSystem.npcs[npcId];
    if (!economicData) {
      // 为新NPC创建默认经济数据
      economicData = {
        balance: 5000,
        income: 4000,
        expenses: 2000,
        assets: [
          {
            id: Date.now(),
            type: '银行存款',
            value: 3000,
            description: '活期存款'
          }
        ],
        liabilities: [],
        investments: [],
        job: {
          title: '普通员工',
          salary: 4000,
          company: '普通公司',
          position: '初级员工'
        },
        transactionHistory: []
      };
      economicSystem.npcs[npcId] = economicData;
    }
    
    // 更新经济数据
    Object.assign(economicData, updateData);
    
    res.json({ success: true, economicData });
  } catch (error) {
    console.error('Error updating economic data:', error);
    res.status(500).json({ error: 'Failed to update economic data' });
  }
});

// 自动购买技能的API接口
app.post('/api/products/auto-buy-skill', async (req, res) => {
  try {
    const { npcId, skillType } = req.body;
    
    // 验证请求数据
    if (!npcId) {
      return res.status(400).json(formatError('NPC ID is required', 'INVALID_REQUEST'));
    }
    
    // 查找NPC的能力数据
    let abilityData = npcAbilities.find(a => a.npcId === npcId);
    if (!abilityData) {
      // 为新NPC创建默认能力数据
      const defaultData = {
        npcId,
        abilities: {
          social: 50,
          technical: 50,
          creativity: 50,
          problemSolving: 50,
          leadership: 50
        },
        testResults: [],
        abilityLevel: '初级'
      };
      npcAbilities.push(defaultData);
      abilityData = defaultData;
    }
    
    // 查找NPC的经济数据
    let economicData = economicSystem.npcs[npcId];
    if (!economicData) {
      // 为新NPC创建默认经济数据
      economicData = {
        balance: 5000,
        income: 4000,
        expenses: 2000,
        assets: [
          {
            id: Date.now(),
            type: '银行存款',
            value: 3000,
            description: '活期存款'
          }
        ],
        liabilities: [],
        investments: [],
        job: {
          title: '普通员工',
          salary: 4000,
          company: '普通公司',
          position: '初级员工'
        },
        transactionHistory: []
      };
      economicSystem.npcs[npcId] = economicData;
    }
    
    // 查找NPC的成长数据
    let growthData = npcGrowth.find(g => g.npcId === npcId);
    if (!growthData) {
      // 为新NPC创建默认成长数据
      growthData = {
        npcId,
        level: 1,
        experience: 0,
        skills: [],
        achievements: []
      };
      npcGrowth.push(growthData);
    }
    
    // 根据技能类型和余额选择合适的技能商品
    let selectedProduct = null;
    
    // 获取所有技能类商品，并按价格从低到高排序
    const skillProducts = products.filter(p => p.category === '技能').sort((a, b) => a.price - b.price);
    
    // 首先尝试根据技能类型选择技能
    if (skillType === 'technical' || skillType === '编程') {
      // 选择技术类技能，按价格从低到高排序
      const techSkills = skillProducts.filter(p => p.subCategory === '技术');
      selectedProduct = techSkills.find(s => s.price <= economicData.balance);
    } else if (skillType === 'social' || skillType === '沟通') {
      // 选择社交类技能，按价格从低到高排序
      const socialSkills = skillProducts.filter(p => p.subCategory === '社交');
      selectedProduct = socialSkills.find(s => s.price <= economicData.balance);
    } else if (skillType === 'creativity' || skillType === '设计') {
      // 选择创意类技能，按价格从低到高排序
      const creativeSkills = skillProducts.filter(p => p.subCategory === '创意');
      selectedProduct = creativeSkills.find(s => s.price <= economicData.balance);
    } else if (skillType === 'problemSolving' || skillType === '思维') {
      // 选择思维类技能，按价格从低到高排序
      const thinkingSkills = skillProducts.filter(p => p.subCategory === '思维');
      selectedProduct = thinkingSkills.find(s => s.price <= economicData.balance);
    } else if (skillType === 'leadership' || skillType === '管理') {
      // 选择管理类技能，按价格从低到高排序
      const managementSkills = skillProducts.filter(p => p.subCategory === '管理');
      selectedProduct = managementSkills.find(s => s.price <= economicData.balance);
    } 
    
    // 如果没有根据技能类型选择到合适的技能，尝试根据最低能力选择
    if (!selectedProduct) {
      const abilities = abilityData.abilities;
      let lowestAbility = 'social';
      let lowestScore = abilities.social;
      
      if (abilities.technical < lowestScore) {
        lowestAbility = 'technical';
        lowestScore = abilities.technical;
      }
      if (abilities.creativity < lowestScore) {
        lowestAbility = 'creativity';
        lowestScore = abilities.creativity;
      }
      if (abilities.problemSolving < lowestScore) {
        lowestAbility = 'problemSolving';
        lowestScore = abilities.problemSolving;
      }
      if (abilities.leadership < lowestScore) {
        lowestAbility = 'leadership';
        lowestScore = abilities.leadership;
      }
      
      // 根据最低能力选择对应的技能，按价格从低到高排序
      if (lowestAbility === 'technical') {
        selectedProduct = skillProducts.find(s => s.subCategory === '技术' && s.price <= economicData.balance);
      } else if (lowestAbility === 'social') {
        selectedProduct = skillProducts.find(s => s.subCategory === '社交' && s.price <= economicData.balance);
      } else if (lowestAbility === 'creativity') {
        selectedProduct = skillProducts.find(s => s.subCategory === '创意' && s.price <= economicData.balance);
      } else if (lowestAbility === 'problemSolving') {
        selectedProduct = skillProducts.find(s => s.subCategory === '思维' && s.price <= economicData.balance);
      } else if (lowestAbility === 'leadership') {
        selectedProduct = skillProducts.find(s => s.subCategory === '管理' && s.price <= economicData.balance);
      }
    }
    
    // 如果仍然没有选择到合适的技能，尝试选择任何价格在余额范围内的技能
    if (!selectedProduct) {
      selectedProduct = skillProducts.find(s => s.price <= economicData.balance);
    }
    
    if (!selectedProduct) {
      return res.status(404).json(formatError('No suitable skill found within balance', 'NO_SUITABLE_SKILL'));
    }
    
    // 再次检查余额是否足够
    if (economicData.balance < selectedProduct.price) {
      return res.status(400).json(formatError('Insufficient balance', 'INSUFFICIENT_BALANCE'));
    }
    
    // 扣除余额
    economicData.balance -= selectedProduct.price;
    
    // 记录交易历史
    const transaction = {
      id: Date.now(),
      type: 'purchase',
      productId: selectedProduct.id,
      productName: selectedProduct.name,
      amount: selectedProduct.price,
      timestamp: new Date().toISOString(),
      description: `购买了${selectedProduct.name}`
    };
    economicData.transactionHistory.unshift(transaction);
    
    // 限制交易历史数量
    if (economicData.transactionHistory.length > 50) {
      economicData.transactionHistory = economicData.transactionHistory.slice(0, 50);
    }
    
    // 更新库存
    selectedProduct.stock -= 1;
    
    // 记录购买
    const purchaseRecord = {
      id: shoppingRecords.length + 1,
      npcId,
      productId: selectedProduct.id,
      productName: selectedProduct.name,
      quantity: 1,
      totalPrice: selectedProduct.price,
      timestamp: new Date().toISOString()
    };
    shoppingRecords.push(purchaseRecord);
    
    // 处理技能类商品的购买
    let skillApplied = false;
    let skillResult = null;
    
    if (selectedProduct.category === '技能' && selectedProduct.skillInfo) {
      // 检查技能是否已存在
      let existingSkill = growthData.skills.find(s => s.name === selectedProduct.skillInfo.name);
      if (existingSkill) {
        // 更新现有技能
        existingSkill.experience += selectedProduct.skillInfo.experience;
        
        // 检查是否升级技能
        const requiredSkillExperience = existingSkill.level * 50;
        if (existingSkill.experience >= requiredSkillExperience) {
          existingSkill.level = Math.max(existingSkill.level, selectedProduct.skillInfo.level);
          existingSkill.experience = Math.max(existingSkill.experience, selectedProduct.skillInfo.experience);
        }
      } else {
        // 添加新技能
        const newSkill = {
          name: selectedProduct.skillInfo.name,
          level: selectedProduct.skillInfo.level,
          experience: selectedProduct.skillInfo.experience
        };
        growthData.skills.push(newSkill);
      }
      
      // 处理能力值更新
      if (abilityData) {
        // 根据技能类型更新对应能力值
        if (selectedProduct.subCategory === '技术') {
          abilityData.abilities.technical = Math.min(100, abilityData.abilities.technical + 10);
        } else if (selectedProduct.subCategory === '社交') {
          abilityData.abilities.social = Math.min(100, abilityData.abilities.social + 10);
        } else if (selectedProduct.subCategory === '创意') {
          abilityData.abilities.creativity = Math.min(100, abilityData.abilities.creativity + 10);
        } else if (selectedProduct.subCategory === '思维') {
          abilityData.abilities.problemSolving = Math.min(100, abilityData.abilities.problemSolving + 10);
        } else if (selectedProduct.subCategory === '管理') {
          abilityData.abilities.leadership = Math.min(100, abilityData.abilities.leadership + 10);
        }
        
        // 更新能力等级
        const averageScore = Object.values(abilityData.abilities).reduce((sum, score) => sum + score, 0) / 5;
        if (averageScore >= 80) {
          abilityData.abilityLevel = '高级';
        } else if (averageScore >= 60) {
          abilityData.abilityLevel = '中级';
        } else {
          abilityData.abilityLevel = '初级';
        }
        
        // 检查是否可以获得新证书
        checkCertificateEligibility(npcId, abilityData);
      }
      
      skillApplied = true;
      skillResult = {
        skillName: selectedProduct.skillInfo.name,
        skillLevel: selectedProduct.skillInfo.level,
        message: `成功自动购买并应用了${selectedProduct.name}`
      };
    }
    
    // 清除相关缓存
    await cache.del(`npc:${npcId}`);
    await cache.del('npcs');
    
    res.json(formatResponse({
      record: purchaseRecord,
      skillApplied,
      skillResult,
      economicData: {
        balance: economicData.balance,
        transactionHistory: economicData.transactionHistory.slice(0, 5)
      },
      abilityData: {
        abilities: abilityData.abilities,
        abilityLevel: abilityData.abilityLevel
      }
    }, 'Skill purchased successfully'));
  } catch (error) {
    console.error('Error in auto-buy-skill:', error);
    res.status(500).json(formatError('Failed to auto-buy skill', 'INTERNAL_ERROR'));
  }
});

// 检查证书资格
function checkCertificateEligibility(npcId, abilityData) {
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
  ];
  
  // 查找NPC的证书数据
  let certificateData = npcCertificates.find(c => c.npcId === npcId);
  if (!certificateData) {
    // 为新NPC创建默认证书数据
    certificateData = {
      npcId,
      certificates: []
    };
    npcCertificates.push(certificateData);
  }
  
  certificateTypes.forEach(certType => {
    // 检查是否已经拥有该证书
    const alreadyHasCertificate = certificateData.certificates.some(cert => cert.name === certType.name);
    if (alreadyHasCertificate) return;
    
    let qualified = false;
    
    if (certType.requirement.allAbilities) {
      // 检查所有能力的平均值
      const totalScore = Object.values(abilityData.abilities).reduce((sum, score) => sum + score, 0);
      const averageScore = totalScore / 5;
      qualified = averageScore >= certType.requirement.minAverageScore;
    } else {
      // 检查特定能力
      qualified = abilityData.abilities[certType.requirement.ability] >= certType.requirement.minScore;
    }
    
    if (qualified) {
      // 颁发证书
      certificateData.certificates.push({
        id: Date.now(),
        name: certType.name,
        description: certType.description,
        issuedDate: new Date().toISOString(),
        expiresDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString() // 1年有效期
      });
    }
  });
}

// 账号系统API

// 获取账号信息
app.get('/api/accounts/npc/:npcId', async (req, res) => {
  try {
    const npcId = parseInt(req.params.npcId);
    const cacheKey = `account:npc:${npcId}`;
    
    // 尝试从缓存获取
    const cachedAccount = await cache.get(cacheKey);
    if (cachedAccount) {
      return res.json(formatResponse({ account: cachedAccount, cached: true }, '账号信息获取成功'));
    }
    
    // 缓存未命中，返回原始数据并缓存
    const account = accounts.find(a => a.npcId === npcId);
    if (!account) {
      return res.status(404).json(formatError('账号不存在', 'ACCOUNT_NOT_FOUND', 404));
    }
    
    await cache.set(cacheKey, account, 1800); // 缓存30分钟
    res.json(formatResponse({ account }, '账号信息获取成功'));
  } catch (error) {
    console.error('Error getting account:', error);
    res.status(500).json(formatError('获取账号信息失败', 'INTERNAL_ERROR', 500));
  }
});

// 创建账号
app.post('/api/accounts', async (req, res) => {
  try {
    const { npcId, username, email, password } = req.body;
    
    // 验证请求参数
    if (!npcId || !username || !email || !password) {
      return res.status(400).json(formatError('缺少必要参数', 'MISSING_PARAMETERS', 400));
    }
    
    // 验证NPC是否存在
    const npc = npcs.find(n => n.id === npcId);
    if (!npc) {
      return res.status(404).json(formatError('NPC不存在', 'NPC_NOT_FOUND', 404));
    }
    
    // 检查账号是否已存在
    const existingAccount = accounts.find(a => a.npcId === npcId);
    if (existingAccount) {
      return res.status(400).json(formatError('账号已存在', 'ACCOUNT_EXISTS', 400));
    }
    
    // 加密密码
    const hashedPassword = await bcrypt.hash(password, saltRounds);
    
    // 创建新账号
    const newAccount = {
      id: accounts.length + 1,
      npcId,
      accountId: `ACC-${npcId}`,
      username,
      email,
      password: hashedPassword, // 加密存储密码
      createdAt: new Date().toISOString(),
      lastLogin: new Date().toISOString(),
      status: 'active',
      level: 1,
      exp: 0,
      permissions: ['basic']
    };
    
    accounts.push(newAccount);
    
    // 为NPC初始化数字身份
    if (!digitalIdentitySystem.identities.find(id => id.npcId === npcId)) {
      digitalIdentitySystem.createIdentity(npcId);
      console.log(`Created digital identity for NPC ${npcId}`);
    }
    
    // 为NPC初始化经济数据
    if (!economicSystem.npcs[npcId]) {
      economicSystem.npcs[npcId] = {
        balance: 5000,
        income: 4000,
        expenses: 2000,
        assets: [
          {
            id: Date.now(),
            type: '银行存款',
            value: 3000,
            description: '活期存款'
          }
        ],
        liabilities: [],
        investments: [],
        job: {
          title: '普通员工',
          salary: 4000,
          company: '普通公司',
          position: '初级员工'
        },
        transactionHistory: []
      };
      console.log(`Created economic data for NPC ${npcId}`);
    }
    
    // 清除相关缓存
    await cache.del(`account:npc:${npcId}`);
    await cache.del('accounts');
    
    // 获取初始化的数字身份和经济数据
    const identity = digitalIdentitySystem.getIdentity(npcId);
    const economicData = economicSystem.npcs[npcId];
    
    res.json(formatResponse({ 
      account: newAccount,
      identity,
      economicData 
    }, '账号创建成功'));
  } catch (error) {
    console.error('Error creating account:', error);
    res.status(500).json(formatError('创建账号失败', 'INTERNAL_ERROR', 500));
  }
});

// 更新账号状态
app.put('/api/accounts/npc/:npcId/status', async (req, res) => {
  try {
    const npcId = parseInt(req.params.npcId);
    const { status } = req.body;
    
    // 验证请求参数
    if (!status || !['active', 'inactive', 'banned'].includes(status)) {
      return res.status(400).json(formatError('无效的账号状态', 'INVALID_STATUS', 400));
    }
    
    // 查找账号
    const account = accounts.find(a => a.npcId === npcId);
    if (!account) {
      return res.status(404).json(formatError('账号不存在', 'ACCOUNT_NOT_FOUND', 404));
    }
    
    // 更新账号状态
    account.status = status;
    account.updatedAt = new Date().toISOString();
    
    // 清除相关缓存
    await cache.del(`account:npc:${npcId}`);
    await cache.del('accounts');
    
    res.json(formatResponse({ account }, '账号状态更新成功'));
  } catch (error) {
    console.error('Error updating account status:', error);
    res.status(500).json(formatError('更新账号状态失败', 'INTERNAL_ERROR', 500));
  }
});

// 重置密码
app.post('/api/accounts/npc/:npcId/reset-password', async (req, res) => {
  try {
    const npcId = parseInt(req.params.npcId);
    
    // 查找账号
    const account = accounts.find(a => a.npcId === npcId);
    if (!account) {
      return res.status(404).json(formatError('账号不存在', 'ACCOUNT_NOT_FOUND', 404));
    }
    
    // 重置密码（实际生产环境中应该生成随机密码并发送邮件）
    const defaultPassword = 'password123';
    const hashedPassword = await bcrypt.hash(defaultPassword, saltRounds);
    account.password = hashedPassword;
    account.updatedAt = new Date().toISOString();
    
    // 清除相关缓存
    await cache.del(`account:npc:${npcId}`);
    await cache.del('accounts');
    
    res.json(formatResponse({ account, newPassword: defaultPassword }, '密码重置成功'));
  } catch (error) {
    console.error('Error resetting password:', error);
    res.status(500).json(formatError('重置密码失败', 'INTERNAL_ERROR', 500));
  }
});

// 用户登录验证
app.post('/api/accounts/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    // 验证请求参数
    if (!username || !password) {
      return res.status(400).json(formatError('缺少用户名或密码', 'MISSING_CREDENTIALS', 400));
    }
    
    // 查找账号
    const account = accounts.find(a => a.username === username);
    if (!account) {
      return res.status(401).json(formatError('用户名或密码错误', 'INVALID_CREDENTIALS', 401));
    }
    
    // 检查账号状态
    if (account.status !== 'active') {
      return res.status(403).json(formatError('账号已被禁用', 'ACCOUNT_DISABLED', 403));
    }
    
    // 验证密码
    const passwordMatch = await bcrypt.compare(password, account.password);
    if (!passwordMatch) {
      return res.status(401).json(formatError('用户名或密码错误', 'INVALID_CREDENTIALS', 401));
    }
    
    // 更新最后登录时间
    account.lastLogin = new Date().toISOString();
    
    // 记录登录历史
    const loginRecord = {
      id: Date.now(),
      timestamp: account.lastLogin,
      ip: req.ip,
      device: req.headers['user-agent'] || 'unknown',
      status: 'success'
    };
    
    // 确保登录历史数组存在
    if (!account.loginHistory) {
      account.loginHistory = [];
    }
    
    // 添加登录记录
    account.loginHistory.unshift(loginRecord);
    
    // 限制登录历史数量
    if (account.loginHistory.length > 50) {
      account.loginHistory = account.loginHistory.slice(0, 50);
    }
    
    // 清除相关缓存
    await cache.del(`account:npc:${account.npcId}`);
    await cache.del('accounts');
    
    // 返回登录成功响应
    res.json(formatResponse({
      account: {
        id: account.id,
        npcId: account.npcId,
        accountId: account.accountId,
        username: account.username,
        email: account.email,
        createdAt: account.createdAt,
        lastLogin: account.lastLogin,
        status: account.status,
        level: account.level,
        exp: account.exp,
        permissions: account.permissions
      },
      token: `mock-token-${account.id}` // 实际生产环境中应该生成JWT token
    }, '登录成功'));
  } catch (error) {
    console.error('Error during login:', error);
    res.status(500).json(formatError('登录失败', 'INTERNAL_ERROR', 500));
  }
});

// 获取登录历史
app.get('/api/accounts/npc/:npcId/login-history', async (req, res) => {
  try {
    const npcId = parseInt(req.params.npcId);
    const cacheKey = `loginHistory:npc:${npcId}`;
    
    // 尝试从缓存获取
    const cachedHistory = await cache.get(cacheKey);
    if (cachedHistory) {
      return res.json(formatResponse({ history: cachedHistory, cached: true }, '登录历史获取成功'));
    }
    
    // 缓存未命中，返回原始数据并缓存
    const history = loginHistory.filter(h => h.npcId === npcId);
    
    await cache.set(cacheKey, history, 1800); // 缓存30分钟
    res.json(formatResponse({ history }, '登录历史获取成功'));
  } catch (error) {
    console.error('Error getting login history:', error);
    res.status(500).json(formatError('获取登录历史失败', 'INTERNAL_ERROR', 500));
  }
});

// 记录登录
app.post('/api/accounts/npc/:npcId/login', async (req, res) => {
  try {
    const npcId = parseInt(req.params.npcId);
    const { ip, device } = req.body;
    
    // 查找账号
    const account = accounts.find(a => a.npcId === npcId);
    if (!account) {
      return res.status(404).json(formatError('账号不存在', 'ACCOUNT_NOT_FOUND', 404));
    }
    
    // 记录登录
    const loginRecord = {
      id: loginHistory.length + 1,
      npcId,
      accountId: account.accountId,
      timestamp: new Date().toISOString(),
      ip: ip || '127.0.0.1',
      device: device || 'Unknown',
      status: 'success'
    };
    
    loginHistory.push(loginRecord);
    
    // 更新账号最后登录时间
    account.lastLogin = new Date().toISOString();
    
    // 清除相关缓存
    await cache.del(`account:npc:${npcId}`);
    await cache.del(`loginHistory:npc:${npcId}`);
    await cache.del('accounts');
    await cache.del('loginHistory');
    
    res.json(formatResponse({ login: loginRecord, account }, '登录成功'));
  } catch (error) {
    console.error('Error recording login:', error);
    res.status(500).json(formatError('登录失败', 'INTERNAL_ERROR', 500));
  }
});

// 娱乐系统API

// 获取娱乐活动列表
app.get('/api/entertainment-activities', (req, res) => {
  res.json({ activities: entertainmentActivities });
});

// 参与娱乐活动
app.post('/api/entertainment-activities/participate', (req, res) => {
  try {
    const { npcId, activityId } = req.body;
    
    if (!npcId || !activityId) {
      return res.status(400).json({ error: 'Invalid participation data' });
    }
    
    const activity = entertainmentActivities.find(a => a.id === activityId);
    if (!activity) {
      return res.status(404).json({ error: 'Activity not found' });
    }
    
    // 记录参与
    const participationRecord = {
      id: entertainmentRecords.length + 1,
      npcId,
      activityId,
      activityName: activity.name,
      timestamp: new Date().toISOString()
    };
    entertainmentRecords.push(participationRecord);
    
    res.json({ success: true, record: participationRecord });
  } catch (error) {
    console.error('Error participating in activity:', error);
    res.status(500).json({ error: 'Failed to participate in activity' });
  }
});

// 获取娱乐参与记录
app.get('/api/entertainment-records/npc/:npcId', (req, res) => {
  const npcId = parseInt(req.params.npcId);
  const records = entertainmentRecords.filter(r => r.npcId === npcId);
  res.json({ records });
});

// 聚会和派对系统API

// 获取派对列表
app.get('/api/parties', (req, res) => {
  res.json({ parties });
});

// 创建派对
app.post('/api/parties', (req, res) => {
  try {
    const { title, description, organizer, date, location, theme, attendees } = req.body;
    
    if (!title || !description || !organizer || !date || !location || !theme || !attendees) {
      return res.status(400).json({ error: 'All required fields are required' });
    }
    
    // 创建新派对
    const newParty = {
      id: parties.length + 1,
      title,
      description,
      organizer,
      date,
      location,
      theme,
      attendees,
      status: 'planned'
    };
    parties.push(newParty);
    
    res.json({ party: newParty });
  } catch (error) {
    console.error('Error creating party:', error);
    res.status(500).json({ error: 'Failed to create party' });
  }
});

// 参加派对
app.post('/api/parties/:id/join', (req, res) => {
  try {
    const partyId = parseInt(req.params.id);
    const { npcId } = req.body;
    
    if (!npcId) {
      return res.status(400).json({ error: 'NPC ID is required' });
    }
    
    const party = parties.find(p => p.id === partyId);
    if (!party) {
      return res.status(404).json({ error: 'Party not found' });
    }
    
    if (!party.attendees.includes(npcId)) {
      party.attendees.push(npcId);
    }
    
    res.json({ success: true, party });
  } catch (error) {
    console.error('Error joining party:', error);
    res.status(500).json({ error: 'Failed to join party' });
  }
});

// 记忆系统API

// 获取NPC的记忆
app.get('/api/memory/npc/:npcId', (req, res) => {
  const npcId = parseInt(req.params.npcId);
  const npc = npcs.find(n => n.id === npcId);
  if (npc && npc.memory) {
    res.json({ memory: npc.memory });
  } else {
    res.status(404).json({ error: 'NPC or memory not found' });
  }
});

// 添加记忆
app.post('/api/memory/npc/:npcId', (req, res) => {
  try {
    const npcId = parseInt(req.params.npcId);
    const { type, content, relatedNpcId, timestamp } = req.body;
    
    if (!type || !content) {
      return res.status(400).json({ error: 'Type and content are required' });
    }
    
    const npc = npcs.find(n => n.id === npcId);
    if (!npc) {
      return res.status(404).json({ error: 'NPC not found' });
    }
    
    // 初始化记忆结构
    if (!npc.memory) {
      npc.memory = {
        longTerm: [],
        shortTerm: [],
        recentInteractions: [],
        importantEvents: []
      };
    }
    
    // 创建记忆条目
    const memoryItem = {
      id: npc.memory.shortTerm.length + 1,
      type,
      content,
      relatedNpcId,
      timestamp: timestamp || new Date().toISOString(),
      importance: content.length > 100 ? 0.8 : 0.5, // 基于内容长度简单评估重要性
      accessedCount: 0
    };
    
    // 添加到短期记忆
    npc.memory.shortTerm.push(memoryItem);
    
    // 如果是重要事件，添加到重要事件列表
    if (memoryItem.importance > 0.7) {
      npc.memory.importantEvents.push(memoryItem);
    }
    
    // 如果与其他NPC相关，添加到最近互动
    if (relatedNpcId) {
      npc.memory.recentInteractions.push({
        npcId: relatedNpcId,
        content: content.substring(0, 100) + '...',
        timestamp: memoryItem.timestamp
      });
    }
    
    // 管理记忆大小
    if (npc.memory.shortTerm.length > 50) {
      // 将最旧的短期记忆移到长期记忆
      const oldestMemory = npc.memory.shortTerm.shift();
      if (oldestMemory.importance > 0.6) {
        npc.memory.longTerm.push(oldestMemory);
      }
    }
    
    // 限制长期记忆大小
    if (npc.memory.longTerm.length > 200) {
      // 只保留最重要的长期记忆
      npc.memory.longTerm.sort((a, b) => b.importance - a.importance);
      npc.memory.longTerm = npc.memory.longTerm.slice(0, 200);
    }
    
    res.json({ success: true, memory: npc.memory });
  } catch (error) {
    console.error('Error adding memory:', error);
    res.status(500).json({ error: 'Failed to add memory' });
  }
});

// 检索记忆
app.get('/api/memory/npc/:npcId/retrieve', (req, res) => {
  try {
    const npcId = parseInt(req.params.npcId);
    const { keyword, relatedNpcId, limit = 10 } = req.query;
    
    const npc = npcs.find(n => n.id === npcId);
    if (!npc || !npc.memory) {
      return res.status(404).json({ error: 'NPC or memory not found' });
    }
    
    // 合并所有记忆
    const allMemories = [...(npc.memory.shortTerm || []), ...(npc.memory.longTerm || [])];
    
    // 过滤记忆
    let filteredMemories = allMemories;
    
    if (keyword) {
      filteredMemories = filteredMemories.filter(memory => 
        memory.content.toLowerCase().includes(keyword.toLowerCase())
      );
    }
    
    if (relatedNpcId) {
      filteredMemories = filteredMemories.filter(memory => 
        memory.relatedNpcId === parseInt(relatedNpcId)
      );
    }
    
    // 排序：最近的和重要的优先
    filteredMemories.sort((a, b) => {
      const timeScoreA = new Date(a.timestamp).getTime();
      const timeScoreB = new Date(b.timestamp).getTime();
      const importanceScoreA = a.importance * 1000000;
      const importanceScoreB = b.importance * 1000000;
      return (importanceScoreB + timeScoreB) - (importanceScoreA + timeScoreA);
    });
    
    // 限制结果数量
    const result = filteredMemories.slice(0, parseInt(limit));
    
    // 更新访问计数
    result.forEach(memory => {
      memory.accessedCount++;
    });
    
    res.json({ memories: result });
  } catch (error) {
    console.error('Error retrieving memory:', error);
    res.status(500).json({ error: 'Failed to retrieve memory' });
  }
});

// 信息交换系统API

// 获取信息交换NPC的记忆
app.get('/api/info-exchange/memory', (req, res) => {
  const infoNPC = npcs.find(n => n.id === 4);
  if (infoNPC && infoNPC.memory) {
    res.json({ memory: infoNPC.memory });
  } else {
    res.status(404).json({ error: 'Info exchange NPC not found' });
  }
});

// 天气系统API

// 获取当前天气
app.get('/api/weather', (req, res) => {
  try {
    res.json({ 
      weather: {
        currentWeather: weatherSystem.currentWeather,
        currentSeason: weatherSystem.currentSeason
      }
    });
  } catch (error) {
    console.error('Error getting weather:', error);
    res.status(500).json({ error: 'Failed to get weather data' });
  }
});

// 更新天气
app.post('/api/weather/update', (req, res) => {
  try {
    const { weatherType, temperature } = req.body;
    
    if (weatherType) {
      weatherSystem.currentWeather.type = weatherType;
      weatherSystem.currentWeather.description = weatherSystem.weatherEffects[weatherType]?.activitySuggestion || '天气变化';
    }
    
    if (temperature) {
      weatherSystem.currentWeather.temperature = temperature;
    }
    
    res.json({ 
      success: true, 
      weather: {
        currentWeather: weatherSystem.currentWeather,
        currentSeason: weatherSystem.currentSeason
      }
    });
  } catch (error) {
    console.error('Error updating weather:', error);
    res.status(500).json({ error: 'Failed to update weather data' });
  }
});

// 获取信息交换NPC的对话记录
app.get('/api/info-exchange/conversations', (req, res) => {
  const infoNPC = npcs.find(n => n.id === 4);
  if (infoNPC && infoNPC.memory) {
    res.json({ conversations: infoNPC.memory.conversations || [] });
  } else {
    res.status(404).json({ error: 'Info exchange NPC not found' });
  }
});

// 获取信息交换NPC的idea记录
app.get('/api/info-exchange/ideas', (req, res) => {
  const infoNPC = npcs.find(n => n.id === 4);
  if (infoNPC && infoNPC.memory) {
    res.json({ ideas: infoNPC.memory.ideas || [] });
  } else {
    res.status(404).json({ error: 'Info exchange NPC not found' });
  }
});

// 获取文档列表
app.get('/docs-public/list', (req, res) => {
  const fs = require('fs');
  const path = require('path');
  
  try {
    const docsListPath = path.join(__dirname, '../docs-public/docs-public-list.json');
    const docsList = JSON.parse(fs.readFileSync(docsListPath, 'utf8'));
    
    res.json({ 
      list: docsList, 
      manual: "如何获取文档详情内容：使用 /docs-public/docs?fileName=文件名 接口获取文档内容"
    });
  } catch (error) {
    console.error('Error reading docs list:', error);
    res.status(500).json({ error: 'Failed to read docs list' });
  }
});

// 获取文档内容
app.get('/docs-public/docs', (req, res) => {
  const fs = require('fs');
  const path = require('path');
  
  const fileName = req.query.fileName;
  
  if (!fileName) {
    return res.status(400).json({ error: 'fileName is required' });
  }
  
  try {
    const docsListPath = path.join(__dirname, '../docs-public/docs-public-list.json');
    const docsList = JSON.parse(fs.readFileSync(docsListPath, 'utf8'));
    
    const docInfo = docsList.find(doc => doc.fileName === fileName);
    if (!docInfo) {
      return res.status(404).json({ error: 'Document not found' });
    }
    
    const docPath = path.join(__dirname, '../docs-public', fileName);
    const content = fs.readFileSync(docPath, 'utf8');
    
    res.json({ 
      content: content, 
      title: docInfo.title, 
      desc: docInfo.desc 
    });
  } catch (error) {
    console.error('Error reading doc:', error);
    res.status(500).json({ error: 'Failed to read doc' });
  }
});

// 天气和季节系统数据
const weatherSystem = {
  currentWeather: {
    type: '晴天',
    temperature: 25,
    humidity: 60,
    windSpeed: 5,
    description: '晴朗的一天，适合户外活动'
  },
  currentSeason: '春季',
  seasons: ['春季', '夏季', '秋季', '冬季'],
  weatherTypes: ['晴天', '多云', '阴天', '雨天', '雪天', '雾天', '雷雨'],
  weatherEffects: {
    '晴天': {
      moodEffect: 10,
      energyEffect: 5,
      activitySuggestion: '户外活动、野餐、散步'
    },
    '多云': {
      moodEffect: 5,
      energyEffect: 3,
      activitySuggestion: '室内活动、阅读、游戏'
    },
    '阴天': {
      moodEffect: -2,
      energyEffect: -1,
      activitySuggestion: '室内活动、工作、学习'
    },
    '雨天': {
      moodEffect: -5,
      energyEffect: -3,
      activitySuggestion: '室内活动、看电影、烹饪'
    },
    '雪天': {
      moodEffect: 8,
      energyEffect: -2,
      activitySuggestion: '雪上活动、室内取暖、看雪景'
    },
    '雾天': {
      moodEffect: -3,
      energyEffect: -2,
      activitySuggestion: '室内活动、工作、学习'
    },
    '雷雨': {
      moodEffect: -8,
      energyEffect: -5,
      activitySuggestion: '室内活动、休息、听音乐'
    }
  },
  seasonEffects: {
    '春季': {
      temperatureRange: [15, 25],
      moodEffect: 10,
      activitySuggestion: '春游、赏花、户外运动'
    },
    '夏季': {
      temperatureRange: [25, 35],
      moodEffect: 5,
      activitySuggestion: '游泳、露营、夜间活动'
    },
    '秋季': {
      temperatureRange: [10, 20],
      moodEffect: 8,
      activitySuggestion: '赏秋、登山、户外活动'
    },
    '冬季': {
      temperatureRange: [-5, 10],
      moodEffect: 3,
      activitySuggestion: '滑雪、取暖、室内活动'
    }
  }
};

// 天气和季节系统API

// 获取当前天气和季节
app.get('/api/weather', async (req, res) => {
  try {
    // 尝试从缓存获取
    const cachedWeather = await cache.get('weather');
    if (cachedWeather) {
      return res.json({ 
        weather: cachedWeather.weather, 
        season: cachedWeather.season, 
        cached: true 
      });
    }
    
    // 缓存未命中，返回原始数据并缓存
    const weatherData = {
      weather: weatherSystem.currentWeather,
      season: weatherSystem.currentSeason
    };
    await cache.set('weather', weatherData, 1800); // 缓存30分钟
    res.json(weatherData);
  } catch (error) {
    console.error('Error in get weather:', error);
    res.json({ 
      weather: weatherSystem.currentWeather, 
      season: weatherSystem.currentSeason 
    });
  }
});

// 随机更新天气
app.post('/api/weather/update', async (req, res) => {
  try {
    // 随机选择天气类型
    const randomWeatherType = weatherSystem.weatherTypes[Math.floor(Math.random() * weatherSystem.weatherTypes.length)];
    
    // 根据季节和天气类型生成温度
    const seasonEffect = weatherSystem.seasonEffects[weatherSystem.currentSeason];
    const baseTemp = Math.floor(Math.random() * (seasonEffect.temperatureRange[1] - seasonEffect.temperatureRange[0] + 1)) + seasonEffect.temperatureRange[0];
    
    // 根据天气类型调整温度
    let tempAdjustment = 0;
    switch(randomWeatherType) {
      case '晴天': tempAdjustment = 3;
        break;
      case '多云': tempAdjustment = 1;
        break;
      case '阴天': tempAdjustment = -1;
        break;
      case '雨天': tempAdjustment = -3;
        break;
      case '雪天': tempAdjustment = -10;
        break;
      case '雾天': tempAdjustment = -2;
        break;
      case '雷雨': tempAdjustment = -4;
        break;
    }
    
    const finalTemp = Math.max(-10, Math.min(40, baseTemp + tempAdjustment));
    
    // 更新天气
    weatherSystem.currentWeather = {
      type: randomWeatherType,
      temperature: finalTemp,
      humidity: Math.floor(Math.random() * 40) + 40, // 40-80%
      windSpeed: Math.floor(Math.random() * 15) + 1, // 1-15 km/h
      description: generateWeatherDescription(randomWeatherType, finalTemp)
    };
    
    // 清除天气缓存
    await cache.del('weather');
    
    res.json({ success: true, weather: weatherSystem.currentWeather });
  } catch (error) {
    console.error('Error updating weather:', error);
    res.status(500).json({ error: 'Failed to update weather' });
  }
});

// 切换季节
app.post('/api/season/change', async (req, res) => {
  try {
    const currentSeasonIndex = weatherSystem.seasons.indexOf(weatherSystem.currentSeason);
    const nextSeasonIndex = (currentSeasonIndex + 1) % weatherSystem.seasons.length;
    weatherSystem.currentSeason = weatherSystem.seasons[nextSeasonIndex];
    
    // 根据新季节更新天气
    const seasonEffect = weatherSystem.seasonEffects[weatherSystem.currentSeason];
    const baseTemp = Math.floor(Math.random() * (seasonEffect.temperatureRange[1] - seasonEffect.temperatureRange[0] + 1)) + seasonEffect.temperatureRange[0];
    
    weatherSystem.currentWeather = {
      type: '晴天',
      temperature: baseTemp,
      humidity: Math.floor(Math.random() * 40) + 40,
      windSpeed: Math.floor(Math.random() * 10) + 1,
      description: generateWeatherDescription('晴天', baseTemp)
    };
    
    // 清除天气缓存
    await cache.del('weather');
    
    res.json({ success: true, season: weatherSystem.currentSeason, weather: weatherSystem.currentWeather });
  } catch (error) {
    console.error('Error changing season:', error);
    res.status(500).json({ error: 'Failed to change season' });
  }
});

// 获取天气对NPC的影响
app.get('/api/weather/effects', (req, res) => {
  const weatherEffect = weatherSystem.weatherEffects[weatherSystem.currentWeather.type] || {
    moodEffect: 0,
    energyEffect: 0,
    activitySuggestion: '普通活动'
  };
  
  const seasonEffect = weatherSystem.seasonEffects[weatherSystem.currentSeason];
  
  res.json({
    weatherEffect,
    seasonEffect,
    combinedEffect: {
      moodEffect: weatherEffect.moodEffect,
      energyEffect: weatherEffect.energyEffect,
      activitySuggestion: `${seasonEffect.activitySuggestion}、${weatherEffect.activitySuggestion}`
    }
  });
});

// 生成天气描述
function generateWeatherDescription(weatherType, temperature) {
  const descriptions = {
    '晴天': [`晴朗的一天，温度适宜，阳光明媚`, `阳光灿烂，适合外出活动`, `天气很好，蓝天白云`],
    '多云': [`天空多云，温度适中`, `云层较多，但不会下雨`, `多云的天气，适合室内活动`],
    '阴天': [`天空阴沉，可能会下雨`, `阴天，温度较低`, `天气不太好，适合待在室内`],
    '雨天': [`下着小雨，空气湿润`, `雨势较大，不适合外出`, `持续降雨，记得带伞`],
    '雪天': [`雪花飞舞，银装素裹`, `大雪纷飞，适合玩雪`, `雪后初晴，景色很美`],
    '雾天': [`雾气弥漫，能见度低`, `大雾天气，注意安全`, `雾气缭绕，仿佛仙境`],
    '雷雨': [`雷声阵阵，大雨倾盆`, `雷雨交加，不适合外出`, `雷暴天气，注意避雷`]
  };
  
  const tempDescription = temperature > 30 ? '温度较高' : temperature < 0 ? '温度较低' : '温度适宜';
  const weatherDescriptions = descriptions[weatherType] || [`${weatherType}，${tempDescription}`];
  return weatherDescriptions[Math.floor(Math.random() * weatherDescriptions.length)] + `，${tempDescription}`;
}

// 家庭系统数据
const familySystem = {
  families: [
    {
      id: 1,
      name: '张家',
      members: [1], // NPC ID
      relationships: [
        {
          npcId1: 1,
          npcId2: 1,
          relationship: '自己'
        }
      ],
      home: '公寓A-101',
      description: '张三的单身公寓'
    },
    {
      id: 2,
      name: '李家',
      members: [2],
      relationships: [
        {
          npcId1: 2,
          npcId2: 2,
          relationship: '自己'
        }
      ],
      home: '公寓B-202',
      description: '李四的单身公寓'
    }
  ],
  relationshipTypes: ['父母', '子女', '兄弟姐妹', '配偶', '祖父母', '孙子女', '叔伯姑舅', '侄子女', '表兄弟姐妹', '朋友', '同事']
};

// 智能城市交通系统
const trafficSystem = {
  // 道路网络
  roads: [
    {
      id: 1,
      name: '主干道1',
      type: 'highway',
      length: 5000,
      maxSpeed: 60,
      currentSpeed: 45,
      trafficFlow: 75,
      capacity: 100,
      nodes: [1, 2, 3]
    },
    {
      id: 2,
      name: '主干道2',
      type: 'highway',
      length: 4500,
      maxSpeed: 60,
      currentSpeed: 40,
      trafficFlow: 80,
      capacity: 100,
      nodes: [2, 4, 5]
    },
    {
      id: 3,
      name: '次干道1',
      type: 'secondary',
      length: 3000,
      maxSpeed: 40,
      currentSpeed: 35,
      trafficFlow: 60,
      capacity: 80,
      nodes: [1, 6, 4]
    },
    {
      id: 4,
      name: '次干道2',
      type: 'secondary',
      length: 3500,
      maxSpeed: 40,
      currentSpeed: 30,
      trafficFlow: 65,
      capacity: 80,
      nodes: [3, 7, 5]
    },
    {
      id: 5,
      name: '支路1',
      type: 'local',
      length: 2000,
      maxSpeed: 30,
      currentSpeed: 25,
      trafficFlow: 40,
      capacity: 60,
      nodes: [6, 7, 8]
    }
  ],
  
  // 交通节点（路口）
  nodes: [
    {
      id: 1,
      name: '节点1',
      type: 'intersection',
      trafficLights: [
        {
          id: 1,
          direction: 'north',
          status: 'green',
          duration: 60,
          remainingTime: 30
        },
        {
          id: 2,
          direction: 'south',
          status: 'green',
          duration: 60,
          remainingTime: 30
        },
        {
          id: 3,
          direction: 'east',
          status: 'red',
          duration: 60,
          remainingTime: 30
        },
        {
          id: 4,
          direction: 'west',
          status: 'red',
          duration: 60,
          remainingTime: 30
        }
      ],
      congestionLevel: 0.5
    },
    {
      id: 2,
      name: '节点2',
      type: 'intersection',
      trafficLights: [
        {
          id: 5,
          direction: 'north',
          status: 'red',
          duration: 60,
          remainingTime: 20
        },
        {
          id: 6,
          direction: 'south',
          status: 'red',
          duration: 60,
          remainingTime: 20
        },
        {
          id: 7,
          direction: 'east',
          status: 'green',
          duration: 60,
          remainingTime: 40
        },
        {
          id: 8,
          direction: 'west',
          status: 'green',
          duration: 60,
          remainingTime: 40
        }
      ],
      congestionLevel: 0.6
    },
    {
      id: 3,
      name: '节点3',
      type: 'intersection',
      congestionLevel: 0.4
    },
    {
      id: 4,
      name: '节点4',
      type: 'intersection',
      congestionLevel: 0.7
    },
    {
      id: 5,
      name: '节点5',
      type: 'intersection',
      congestionLevel: 0.5
    },
    {
      id: 6,
      name: '节点6',
      type: 'intersection',
      congestionLevel: 0.3
    },
    {
      id: 7,
      name: '节点7',
      type: 'intersection',
      congestionLevel: 0.4
    },
    {
      id: 8,
      name: '节点8',
      type: 'dead_end',
      congestionLevel: 0.2
    }
  ],
  
  // 交通工具
  vehicles: [
    {
      id: 1,
      type: 'car',
      ownerId: 1,
      currentRoadId: 1,
      currentPosition: 1000,
      speed: 40,
      destination: 5,
      route: [1, 2, 4, 5],
      status: 'moving'
    },
    {
      id: 2,
      type: 'car',
      ownerId: 2,
      currentRoadId: 2,
      currentPosition: 1500,
      speed: 35,
      destination: 8,
      route: [2, 4, 6, 7, 8],
      status: 'moving'
    },
    {
      id: 3,
      type: 'bus',
      capacity: 50,
      currentPassengers: 20,
      currentRoadId: 3,
      currentPosition: 500,
      speed: 30,
      route: [1, 6, 4, 2, 3],
      status: 'moving'
    }
  ],
  
  // 交通事件
  events: [
    {
      id: 1,
      type: 'accident',
      location: { roadId: 1, position: 2000 },
      severity: 'minor',
      status: 'active',
      timestamp: new Date().toISOString()
    },
    {
      id: 2,
      type: 'road_work',
      location: { roadId: 4, position: 1000 },
      severity: 'moderate',
      status: 'active',
      timestamp: new Date().toISOString()
    }
  ],
  
  // 交通统计数据
  statistics: {
    averageSpeed: 35,
    congestionIndex: 0.55,
    accidentCount: 1,
    roadWorkCount: 1,
    totalVehicles: 3
  },
  
  // 更新交通状态
  updateTrafficStatus() {
    // 更新道路流量和速度
    this.roads.forEach(road => {
      // 随机波动流量
      road.trafficFlow = Math.max(0, Math.min(100, road.trafficFlow + (Math.random() * 10 - 5)));
      
      // 根据流量计算速度
      if (road.trafficFlow < 30) {
        road.currentSpeed = road.maxSpeed;
      } else if (road.trafficFlow < 60) {
        road.currentSpeed = road.maxSpeed * 0.8;
      } else if (road.trafficFlow < 80) {
        road.currentSpeed = road.maxSpeed * 0.6;
      } else {
        road.currentSpeed = road.maxSpeed * 0.4;
      }
    });
    
    // 更新交通灯状态
    this.nodes.forEach(node => {
      if (node.trafficLights) {
        node.trafficLights.forEach(light => {
          light.remainingTime -= 1;
          if (light.remainingTime <= 0) {
            // 切换交通灯状态
            if (light.status === 'green') {
              light.status = 'yellow';
              light.remainingTime = 5;
            } else if (light.status === 'yellow') {
              light.status = 'red';
              light.remainingTime = light.duration;
            } else if (light.status === 'red') {
              light.status = 'green';
              light.remainingTime = light.duration;
            }
          }
        });
      }
    });
    
    // 更新车辆位置
    this.vehicles.forEach(vehicle => {
      if (vehicle.status === 'moving') {
        const currentRoad = this.roads.find(r => r.id === vehicle.currentRoadId);
        if (currentRoad) {
          // 根据当前道路速度更新位置
          vehicle.speed = currentRoad.currentSpeed;
          vehicle.currentPosition += vehicle.speed / 60; // 转换为每秒移动距离
          
          // 检查是否到达道路尽头
          if (vehicle.currentPosition >= currentRoad.length) {
            // 找到下一条路
            const currentNodeIndex = currentRoad.nodes.indexOf(vehicle.route[vehicle.route.indexOf(currentRoad.nodes[1])]);
            if (currentNodeIndex < vehicle.route.length - 1) {
              const nextNode = vehicle.route[currentNodeIndex + 1];
              const nextRoad = this.roads.find(r => 
                (r.nodes.includes(currentRoad.nodes[currentRoad.nodes.length - 1]) && r.nodes.includes(nextNode))
              );
              if (nextRoad) {
                vehicle.currentRoadId = nextRoad.id;
                vehicle.currentPosition = 0;
              } else {
                vehicle.status = 'stopped';
              }
            } else {
              vehicle.status = 'arrived';
            }
          }
        }
      }
    });
    
    // 更新交通统计数据
    this.statistics.averageSpeed = this.roads.reduce((sum, road) => sum + road.currentSpeed, 0) / this.roads.length;
    this.statistics.congestionIndex = this.roads.reduce((sum, road) => sum + road.trafficFlow / road.capacity, 0) / this.roads.length;
    this.statistics.totalVehicles = this.vehicles.length;
  },
  
  // 计算最优路线
  calculateOptimalRoute(startNodeId, endNodeId) {
    // 简单的最短路径算法（Dijkstra算法简化版）
    const distances = {};
    const previous = {};
    const nodes = [...this.nodes.map(n => n.id)];
    
    // 初始化距离
    nodes.forEach(node => {
      distances[node] = Infinity;
      previous[node] = null;
    });
    distances[startNodeId] = 0;
    
    while (nodes.length > 0) {
      // 找到距离最小的节点
      let currentNode = nodes.reduce((minNode, node) => 
        distances[node] < distances[minNode] ? node : minNode
      );
      
      // 从节点列表中移除
      nodes = nodes.filter(node => node !== currentNode);
      
      // 如果到达终点，结束算法
      if (currentNode === endNodeId) break;
      
      // 找到与当前节点相连的道路
      const connectedRoads = this.roads.filter(road => road.nodes.includes(currentNode));
      
      connectedRoads.forEach(road => {
        // 找到道路上的下一个节点
        const currentIndex = road.nodes.indexOf(currentNode);
        if (currentIndex < road.nodes.length - 1) {
          const nextNode = road.nodes[currentIndex + 1];
          const distance = distances[currentNode] + road.length / 1000; // 转换为公里
          
          // 考虑交通流量对时间的影响
          const congestionFactor = 1 + (road.trafficFlow / road.capacity);
          const adjustedDistance = distance * congestionFactor;
          
          if (adjustedDistance < distances[nextNode]) {
            distances[nextNode] = adjustedDistance;
            previous[nextNode] = currentNode;
          }
        }
      });
    }
    
    // 重建路线
    const route = [];
    let current = endNodeId;
    while (current !== null) {
      route.unshift(current);
      current = previous[current];
    }
    
    return route;
  },
  
  // 预测交通状况
  predictTraffic(roadId, timeInterval) {
    const road = this.roads.find(r => r.id === roadId);
    if (!road) return null;
    
    // 基于历史数据和当前趋势预测
    const baseFlow = road.trafficFlow;
    const trend = Math.random() * 10 - 5; // 随机趋势
    const timeFactor = timeInterval > 12 && timeInterval < 18 ? 1.5 : 1; // 高峰期因素
    
    const predictedFlow = Math.max(0, Math.min(100, baseFlow + trend * timeFactor));
    
    // 计算预测速度
    let predictedSpeed;
    if (predictedFlow < 30) {
      predictedSpeed = road.maxSpeed;
    } else if (predictedFlow < 60) {
      predictedSpeed = road.maxSpeed * 0.8;
    } else if (predictedFlow < 80) {
      predictedSpeed = road.maxSpeed * 0.6;
    } else {
      predictedSpeed = road.maxSpeed * 0.4;
    }
    
    return {
      roadId,
      predictedFlow,
      predictedSpeed,
      timeInterval,
      timestamp: new Date().toISOString()
    };
  }
};

// 家庭系统API

// 获取所有家庭
app.get('/api/families', (req, res) => {
  res.json({ families: familySystem.families });
});

// 获取单个家庭信息
app.get('/api/families/:id', (req, res) => {
  const familyId = parseInt(req.params.id);
  const family = familySystem.families.find(f => f.id === familyId);
  if (family) {
    res.json({ family });
  } else {
    res.status(404).json({ error: 'Family not found' });
  }
});

// 获取NPC的家庭信息
app.get('/api/families/npc/:npcId', (req, res) => {
  const npcId = parseInt(req.params.npcId);
  const family = familySystem.families.find(f => f.members.includes(npcId));
  if (family) {
    res.json({ family });
  } else {
    res.status(404).json({ error: 'Family not found for this NPC' });
  }
});

// 创建新家庭
app.post('/api/families', (req, res) => {
  try {
    const { name, members, home, description } = req.body;
    
    if (!name || !members || !Array.isArray(members) || members.length === 0) {
      return res.status(400).json({ error: 'Family name and members are required' });
    }
    
    // 创建家庭关系
    const relationships = [];
    members.forEach((npcId1, index) => {
      members.forEach((npcId2, jndex) => {
        if (index <= jndex) {
          relationships.push({
            npcId1,
            npcId2,
            relationship: npcId1 === npcId2 ? '自己' : '成员'
          });
        }
      });
    });
    
    const newFamily = {
      id: familySystem.families.length + 1,
      name,
      members,
      relationships,
      home: home || '未知住所',
      description: description || '新家庭'
    };
    
    familySystem.families.push(newFamily);
    res.json({ success: true, family: newFamily });
  } catch (error) {
    console.error('Error creating family:', error);
    res.status(500).json({ error: 'Failed to create family' });
  }
});

// 添加家庭成员
app.post('/api/families/:id/members', (req, res) => {
  try {
    const familyId = parseInt(req.params.id);
    const { npcId, relationshipWith } = req.body;
    
    if (!npcId || !relationshipWith) {
      return res.status(400).json({ error: 'NPC ID and relationship are required' });
    }
    
    const family = familySystem.families.find(f => f.id === familyId);
    if (!family) {
      return res.status(404).json({ error: 'Family not found' });
    }
    
    if (!family.members.includes(npcId)) {
      family.members.push(npcId);
    }
    
    // 添加与其他成员的关系
    family.members.forEach(existingMember => {
      if (existingMember !== npcId) {
        const existingRelationship = family.relationships.find(r => 
          (r.npcId1 === npcId && r.npcId2 === existingMember) || 
          (r.npcId1 === existingMember && r.npcId2 === npcId)
        );
        
        if (!existingRelationship) {
          family.relationships.push({
            npcId1: npcId,
            npcId2: existingMember,
            relationship: existingMember === relationshipWith ? req.body.relationship : '家庭成员'
          });
        }
      }
    });
    
    res.json({ success: true, family });
  } catch (error) {
    console.error('Error adding family member:', error);
    res.status(500).json({ error: 'Failed to add family member' });
  }
});

// 更新家庭关系
app.put('/api/families/:id/relationships', (req, res) => {
  try {
    const familyId = parseInt(req.params.id);
    const { npcId1, npcId2, relationship } = req.body;
    
    if (!npcId1 || !npcId2 || !relationship) {
      return res.status(400).json({ error: 'Both NPC IDs and relationship are required' });
    }
    
    const family = familySystem.families.find(f => f.id === familyId);
    if (!family) {
      return res.status(404).json({ error: 'Family not found' });
    }
    
    const existingRelationship = family.relationships.find(r => 
      (r.npcId1 === npcId1 && r.npcId2 === npcId2) || 
      (r.npcId1 === npcId2 && r.npcId2 === npcId1)
    );
    
    if (existingRelationship) {
      existingRelationship.relationship = relationship;
    } else {
      family.relationships.push({
        npcId1,
        npcId2,
        relationship
      });
    }
    
    res.json({ success: true, family });
  } catch (error) {
    console.error('Error updating family relationship:', error);
    res.status(500).json({ error: 'Failed to update family relationship' });
  }
});

// 获取家庭关系类型
app.get('/api/family/relationship-types', (req, res) => {
  res.json({ relationshipTypes: familySystem.relationshipTypes });
});

// 智能城市交通系统API

// 获取交通系统状态
app.get('/api/traffic/status', async (req, res) => {
  try {
    const cacheKey = 'traffic:status';
    
    // 尝试从缓存获取
    const cachedStatus = await cache.get(cacheKey);
    if (cachedStatus) {
      return res.json(formatResponse({ status: cachedStatus, cached: true }, '交通系统状态获取成功'));
    }
    
    // 缓存未命中，更新交通状态并缓存
    trafficSystem.updateTrafficStatus();
    
    const status = {
      roads: trafficSystem.roads,
      nodes: trafficSystem.nodes,
      vehicles: trafficSystem.vehicles,
      events: trafficSystem.events,
      statistics: trafficSystem.statistics
    };
    
    // 缓存交通状态
    await cache.set(cacheKey, status, 300); // 缓存5分钟
    
    res.json(formatResponse({ status }, '交通系统状态获取成功'));
  } catch (error) {
    logger.error('Error getting traffic status:', { error: error.message });
    res.status(500).json(formatError('获取交通系统状态失败', 'TRAFFIC_STATUS_ERROR'));
  }
});

// 获取道路网络信息
app.get('/api/traffic/roads', async (req, res) => {
  try {
    const cacheKey = 'traffic:roads';
    
    // 尝试从缓存获取
    const cachedRoads = await cache.get(cacheKey);
    if (cachedRoads) {
      return res.json(formatResponse({ roads: cachedRoads, cached: true }, '道路网络信息获取成功'));
    }
    
    // 缓存未命中，返回原始数据并缓存
    const roads = trafficSystem.roads;
    await cache.set(cacheKey, roads, 600); // 缓存10分钟
    
    res.json(formatResponse({ roads }, '道路网络信息获取成功'));
  } catch (error) {
    logger.error('Error getting roads:', { error: error.message });
    res.status(500).json(formatError('获取道路网络信息失败', 'ROADS_ERROR'));
  }
});

// 获取交通节点信息
app.get('/api/traffic/nodes', async (req, res) => {
  try {
    const cacheKey = 'traffic:nodes';
    
    // 尝试从缓存获取
    const cachedNodes = await cache.get(cacheKey);
    if (cachedNodes) {
      return res.json(formatResponse({ nodes: cachedNodes, cached: true }, '交通节点信息获取成功'));
    }
    
    // 缓存未命中，返回原始数据并缓存
    const nodes = trafficSystem.nodes;
    await cache.set(cacheKey, nodes, 600); // 缓存10分钟
    
    res.json(formatResponse({ nodes }, '交通节点信息获取成功'));
  } catch (error) {
    logger.error('Error getting nodes:', { error: error.message });
    res.status(500).json(formatError('获取交通节点信息失败', 'NODES_ERROR'));
  }
});

// 获取交通工具信息
app.get('/api/traffic/vehicles', async (req, res) => {
  try {
    const cacheKey = 'traffic:vehicles';
    
    // 尝试从缓存获取
    const cachedVehicles = await cache.get(cacheKey);
    if (cachedVehicles) {
      return res.json(formatResponse({ vehicles: cachedVehicles, cached: true }, '交通工具信息获取成功'));
    }
    
    // 缓存未命中，返回原始数据并缓存
    const vehicles = trafficSystem.vehicles;
    await cache.set(cacheKey, vehicles, 300); // 缓存5分钟
    
    res.json(formatResponse({ vehicles }, '交通工具信息获取成功'));
  } catch (error) {
    logger.error('Error getting vehicles:', { error: error.message });
    res.status(500).json(formatError('获取交通工具信息失败', 'VEHICLES_ERROR'));
  }
});

// 获取交通事件
app.get('/api/traffic/events', async (req, res) => {
  try {
    const cacheKey = 'traffic:events';
    
    // 尝试从缓存获取
    const cachedEvents = await cache.get(cacheKey);
    if (cachedEvents) {
      return res.json(formatResponse({ events: cachedEvents, cached: true }, '交通事件获取成功'));
    }
    
    // 缓存未命中，返回原始数据并缓存
    const events = trafficSystem.events;
    await cache.set(cacheKey, events, 600); // 缓存10分钟
    
    res.json(formatResponse({ events }, '交通事件获取成功'));
  } catch (error) {
    logger.error('Error getting events:', { error: error.message });
    res.status(500).json(formatError('获取交通事件失败', 'EVENTS_ERROR'));
  }
});

// 计算最优路线
app.post('/api/traffic/route', async (req, res) => {
  try {
    const { startNodeId, endNodeId } = req.body;
    
    if (!startNodeId || !endNodeId) {
      return res.status(400).json(formatError('起始节点和结束节点是必需的', 'NODE_IDS_REQUIRED'));
    }
    
    // 计算最优路线
    const route = trafficSystem.calculateOptimalRoute(startNodeId, endNodeId);
    
    if (route.length === 0 || route[0] !== startNodeId) {
      return res.status(404).json(formatError('无法找到从起始节点到结束节点的路线', 'ROUTE_NOT_FOUND'));
    }
    
    res.json(formatResponse({ route }, '最优路线计算成功'));
  } catch (error) {
    logger.error('Error calculating route:', { error: error.message });
    res.status(500).json(formatError('计算最优路线失败', 'ROUTE_CALCULATION_ERROR'));
  }
});

// 预测交通状况
app.post('/api/traffic/predict', async (req, res) => {
  try {
    const { roadId, timeInterval } = req.body;
    
    if (!roadId || timeInterval === undefined) {
      return res.status(400).json(formatError('道路ID和时间间隔是必需的', 'PREDICTION_PARAMS_REQUIRED'));
    }
    
    // 预测交通状况
    const prediction = trafficSystem.predictTraffic(roadId, timeInterval);
    
    if (!prediction) {
      return res.status(404).json(formatError('无法找到指定的道路', 'ROAD_NOT_FOUND'));
    }
    
    res.json(formatResponse({ prediction }, '交通状况预测成功'));
  } catch (error) {
    logger.error('Error predicting traffic:', { error: error.message });
    res.status(500).json(formatError('预测交通状况失败', 'TRAFFIC_PREDICTION_ERROR'));
  }
});

// 更新交通状态
app.post('/api/traffic/update', async (req, res) => {
  try {
    // 更新交通状态
    trafficSystem.updateTrafficStatus();
    
    // 清除相关缓存
    await cache.del('traffic:status');
    await cache.del('traffic:roads');
    await cache.del('traffic:nodes');
    await cache.del('traffic:vehicles');
    await cache.del('traffic:events');
    
    res.json(formatResponse({ success: true }, '交通状态更新成功'));
  } catch (error) {
    logger.error('Error updating traffic status:', { error: error.message });
    res.status(500).json(formatError('更新交通状态失败', 'TRAFFIC_UPDATE_ERROR'));
  }
});

// 获取交通统计数据
app.get('/api/traffic/statistics', async (req, res) => {
  try {
    const cacheKey = 'traffic:statistics';
    
    // 尝试从缓存获取
    const cachedStatistics = await cache.get(cacheKey);
    if (cachedStatistics) {
      return res.json(formatResponse({ statistics: cachedStatistics, cached: true }, '交通统计数据获取成功'));
    }
    
    // 缓存未命中，返回原始数据并缓存
    const statistics = trafficSystem.statistics;
    await cache.set(cacheKey, statistics, 300); // 缓存5分钟
    
    res.json(formatResponse({ statistics }, '交通统计数据获取成功'));
  } catch (error) {
    logger.error('Error getting statistics:', { error: error.message });
    res.status(500).json(formatError('获取交通统计数据失败', 'STATISTICS_ERROR'));
  }
});

// 智能协作系统数据
const collaborations = [];

// 智能协作系统
const collaborationSystem = {
  // 协作任务列表
  tasks: [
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
  ],
  
  // 协作团队
  teams: [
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
  ],
  
  // 协作历史记录
  collaborationHistory: [
    {
      id: 1,
      teamId: 1,
      taskId: 1,
      action: '创建团队',
      timestamp: new Date(),
      participants: [1, 2, 3]
    },
    {
      id: 2,
      teamId: 2,
      taskId: 2,
      action: '开始任务',
      timestamp: new Date(),
      participants: [4, 5]
    }
  ],
  
  // 创建协作任务
  createTask(taskData) {
    const newTask = {
      id: this.tasks.length + 1,
      ...taskData,
      status: 'pending',
      progress: 0,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.tasks.push(newTask);
    return newTask;
  },
  
  // 创建协作团队
  createTeam(teamData) {
    const newTeam = {
      id: this.teams.length + 1,
      ...teamData,
      tasks: [],
      createdAt: new Date()
    };
    this.teams.push(newTeam);
    return newTeam;
  },
  
  // 分配任务给团队
  assignTask(teamId, taskId) {
    const team = this.teams.find(t => t.id === teamId);
    const task = this.tasks.find(t => t.id === taskId);
    
    if (team && task) {
      if (!team.tasks.includes(taskId)) {
        team.tasks.push(taskId);
      }
      task.status = 'assigned';
      task.updatedAt = new Date();
      
      // 记录协作历史
      this.collaborationHistory.push({
        id: this.collaborationHistory.length + 1,
        teamId,
        taskId,
        action: '分配任务',
        timestamp: new Date(),
        participants: team.members
      });
      
      return true;
    }
    return false;
  },
  
  // 开始任务
  startTask(taskId) {
    const task = this.tasks.find(t => t.id === taskId);
    if (task) {
      task.status = 'in_progress';
      task.updatedAt = new Date();
      return true;
    }
    return false;
  },
  
  // 更新任务进度
  updateTaskProgress(taskId, progress) {
    const task = this.tasks.find(t => t.id === taskId);
    if (task) {
      task.progress = Math.max(0, Math.min(100, progress));
      task.updatedAt = new Date();
      
      if (task.progress >= 100) {
        task.status = 'completed';
      }
      
      return true;
    }
    return false;
  },
  
  // 生成协作策略
  generateCollaborationStrategy(taskId) {
    const task = this.tasks.find(t => t.id === taskId);
    if (!task) return null;
    
    // 基于任务复杂度和所需技能生成策略
    const strategy = {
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
      strategy.phases = [
        { name: '规划设计', duration: task.estimatedTime * 0.3 },
        { name: '资源准备', duration: task.estimatedTime * 0.2 },
        { name: '实施建设', duration: task.estimatedTime * 0.4 },
        { name: '验收调试', duration: task.estimatedTime * 0.1 }
      ];
      strategy.roles = ['设计师', '工程师', '项目经理', '施工人员'];
    } else if (task.title.includes('健康')) {
      strategy.phases = [
        { name: '准备阶段', duration: task.estimatedTime * 0.2 },
        { name: '健康检查', duration: task.estimatedTime * 0.6 },
        { name: '结果分析', duration: task.estimatedTime * 0.2 }
      ];
      strategy.roles = ['医生', '护士', '接待员', '数据分析师'];
    } else {
      strategy.phases = [
        { name: '准备', duration: task.estimatedTime * 0.2 },
        { name: '执行', duration: task.estimatedTime * 0.6 },
        { name: '完成', duration: task.estimatedTime * 0.2 }
      ];
      strategy.roles = ['协调员', '执行人员', '质量控制'];
    }
    
    return strategy;
  },
  
  // 分析团队表现
  analyzeTeamPerformance(teamId) {
    const team = this.teams.find(t => t.id === teamId);
    if (!team) return null;
    
    const completedTasks = this.tasks.filter(t => 
      team.tasks.includes(t.id) && t.status === 'completed'
    );
    
    const inProgressTasks = this.tasks.filter(t => 
      team.tasks.includes(t.id) && t.status === 'in_progress'
    );
    
    const performance = {
      teamId: team.id,
      teamName: team.name,
      memberCount: team.members.length,
      completedTasks: completedTasks.length,
      inProgressTasks: inProgressTasks.length,
      totalTasks: team.tasks.length,
      successRate: team.tasks.length > 0 ? (completedTasks.length / team.tasks.length) * 100 : 0,
      averageCompletionTime: 0,
      strengths: [],
      weaknesses: []
    };
    
    // 计算平均完成时间
    if (completedTasks.length > 0) {
      const totalTime = completedTasks.reduce((sum, task) => {
        const completionTime = (new Date(task.updatedAt) - new Date(task.createdAt)) / (1000 * 60 * 60);
        return sum + completionTime;
      }, 0);
      performance.averageCompletionTime = totalTime / completedTasks.length;
    }
    
    // 分析优势和劣势
    if (performance.successRate >= 80) {
      performance.strengths.push('任务完成率高');
    } else {
      performance.weaknesses.push('任务完成率需要提高');
    }
    
    if (performance.averageCompletionTime > 0 && performance.averageCompletionTime < 24) {
      performance.strengths.push('任务完成速度快');
    } else {
      performance.weaknesses.push('任务完成速度需要提高');
    }
    
    return performance;
  }
};

// 智能医疗系统
const medicalSystem = {
  // 医疗设施
  facilities: [
    {
      id: 1,
      name: '中央医院',
      type: 'hospital',
      level: 'tertiary',
      capacity: 500,
      currentPatients: 350,
      departments: ['内科', '外科', '儿科', '妇产科', '急诊科', '重症监护室'],
      location: { x: 100, y: 100 },
      rating: 4.8,
      services: ['诊断', '治疗', '手术', '住院', '急诊']
    },
    {
      id: 2,
      name: '社区诊所',
      type: 'clinic',
      level: 'primary',
      capacity: 50,
      currentPatients: 30,
      departments: ['全科', '儿科', '妇产科'],
      location: { x: 200, y: 200 },
      rating: 4.5,
      services: ['诊断', '治疗', '疫苗接种', '健康检查']
    },
    {
      id: 3,
      name: '专科诊所',
      type: 'specialized_clinic',
      level: 'secondary',
      capacity: 30,
      currentPatients: 20,
      departments: ['心血管科', '神经内科', '皮肤科'],
      location: { x: 150, y: 150 },
      rating: 4.6,
      services: ['诊断', '治疗', '专科检查']
    }
  ],
  
  // 医疗专业人员
  medicalStaff: [
    {
      id: 1,
      name: '王医生',
      type: 'doctor',
      specialty: '内科',
      experience: 10,
      rating: 4.9,
      hospitalId: 1,
      availability: 'available',
      schedule: [
        { day: 'Monday', start: '09:00', end: '17:00' },
        { day: 'Wednesday', start: '09:00', end: '17:00' },
        { day: 'Friday', start: '09:00', end: '17:00' }
      ]
    },
    {
      id: 2,
      name: '李医生',
      type: 'doctor',
      specialty: '外科',
      experience: 8,
      rating: 4.7,
      hospitalId: 1,
      availability: 'available',
      schedule: [
        { day: 'Tuesday', start: '09:00', end: '17:00' },
        { day: 'Thursday', start: '09:00', end: '17:00' },
        { day: 'Saturday', start: '09:00', end: '12:00' }
      ]
    },
    {
      id: 3,
      name: '张护士',
      type: 'nurse',
      specialty: '全科',
      experience: 5,
      rating: 4.8,
      hospitalId: 2,
      availability: 'available',
      schedule: [
        { day: 'Monday', start: '08:00', end: '16:00' },
        { day: 'Tuesday', start: '08:00', end: '16:00' },
        { day: 'Wednesday', start: '08:00', end: '16:00' }
      ]
    }
  ],
  
  // 药品
  medications: [
    {
      id: 1,
      name: '阿司匹林',
      type: 'painkiller',
      description: '用于缓解疼痛和降低体温',
      dosage: '500mg',
      frequency: '每4-6小时一次',
      sideEffects: ['胃部不适', '出血风险'],
      price: 20,
      stock: 1000
    },
    {
      id: 2,
      name: '布洛芬',
      type: 'painkiller',
      description: '用于缓解疼痛、炎症和降低体温',
      dosage: '400mg',
      frequency: '每6-8小时一次',
      sideEffects: ['胃部不适', '头晕'],
      price: 25,
      stock: 800
    },
    {
      id: 3,
      name: '阿莫西林',
      type: 'antibiotic',
      description: '用于治疗细菌感染',
      dosage: '500mg',
      frequency: '每8小时一次',
      sideEffects: ['过敏反应', '胃部不适'],
      price: 50,
      stock: 600
    },
    {
      id: 4,
      name: '对乙酰氨基酚',
      type: 'painkiller',
      description: '用于缓解疼痛和降低体温',
      dosage: '500mg',
      frequency: '每4-6小时一次',
      sideEffects: ['肝损伤风险'],
      price: 15,
      stock: 1200
    }
  ],
  
  // NPC健康数据
  npcHealthData: [
    {
      npcId: 1,
      healthStatus: 'healthy',
      vitalSigns: {
        heartRate: 75,
        bloodPressure: '120/80',
        temperature: 36.5,
        respiratoryRate: 16,
        bloodOxygen: 98
      },
      medicalHistory: [
        {
          id: 1,
          condition: '感冒',
          date: '2026-01-15',
          treatment: '休息和多喝水',
          status: 'resolved'
        }
      ],
      currentMedications: [],
      allergies: ['青霉素'],
      vaccinations: [
        {
          id: 1,
          name: '流感疫苗',
          date: '2025-12-01',
          validity: '1年'
        }
      ],
      lastCheckup: '2026-01-01',
      healthRisk: 'low'
    },
    {
      npcId: 2,
      healthStatus: 'minor_illness',
      vitalSigns: {
        heartRate: 85,
        bloodPressure: '125/85',
        temperature: 37.2,
        respiratoryRate: 18,
        bloodOxygen: 96
      },
      medicalHistory: [
        {
          id: 1,
          condition: '过敏',
          date: '2026-01-20',
          treatment: '抗组胺药',
          status: 'ongoing'
        }
      ],
      currentMedications: [
        {
          id: 1,
          medicationId: 2,
          startDate: '2026-01-20',
          dosage: '400mg',
          frequency: '每8小时一次',
          duration: '7天'
        }
      ],
      allergies: ['花粉'],
      vaccinations: [
        {
          id: 1,
          name: '流感疫苗',
          date: '2025-12-01',
          validity: '1年'
        }
      ],
      lastCheckup: '2026-01-10',
      healthRisk: 'low'
    },
    {
      npcId: 3,
      healthStatus: 'healthy',
      vitalSigns: {
        heartRate: 70,
        bloodPressure: '115/75',
        temperature: 36.3,
        respiratoryRate: 15,
        bloodOxygen: 99
      },
      medicalHistory: [],
      currentMedications: [],
      allergies: [],
      vaccinations: [
        {
          id: 1,
          name: '流感疫苗',
          date: '2025-12-01',
          validity: '1年'
        }
      ],
      lastCheckup: '2026-01-05',
      healthRisk: 'low'
    }
  ],
  
  // 医疗记录
  medicalRecords: [
    {
      id: 1,
      npcId: 1,
      facilityId: 1,
      doctorId: 1,
      date: '2026-01-15',
      type: 'consultation',
      reason: '感冒症状',
      diagnosis: '普通感冒',
      treatment: '休息和多喝水',
      medications: [],
      notes: '建议多休息，保持充足水分',
      followUp: null
    },
    {
      id: 2,
      npcId: 2,
      facilityId: 2,
      doctorId: 3,
      date: '2026-01-20',
      type: 'consultation',
      reason: '过敏症状',
      diagnosis: '花粉过敏',
      treatment: '抗组胺药',
      medications: [
        {
          medicationId: 2,
          dosage: '400mg',
          frequency: '每8小时一次',
          duration: '7天'
        }
      ],
      notes: '避免接触花粉，保持室内清洁',
      followUp: '2026-01-27'
    }
  ],
  
  // 健康评估和建议
  healthAssessments: [
    {
      id: 1,
      npcId: 1,
      date: '2026-01-01',
      overallHealth: '良好',
      riskFactors: ['久坐不动'],
      recommendations: ['增加体育锻炼', '保持健康饮食'],
      nextCheckup: '2026-07-01'
    },
    {
      id: 2,
      npcId: 2,
      date: '2026-01-10',
      overallHealth: '良好',
      riskFactors: ['花粉过敏'],
      recommendations: ['避免接触过敏原', '随身携带抗过敏药物'],
      nextCheckup: '2026-07-10'
    },
    {
      id: 3,
      npcId: 3,
      date: '2026-01-05',
      overallHealth: '优秀',
      riskFactors: [],
      recommendations: ['保持当前健康习惯'],
      nextCheckup: '2026-07-05'
    }
  ],
  
  // 诊断系统
  diagnose(symptoms, patientId) {
    // 简单的诊断逻辑，实际项目中可以集成AI模型
    const npcHealth = this.npcHealthData.find(data => data.npcId === patientId);
    
    // 基于症状的简单诊断
    const diagnosisMap = {
      '发热': '可能是感染或炎症',
      '咳嗽': '可能是呼吸系统疾病',
      '头痛': '可能是压力或疲劳',
      '腹痛': '可能是消化系统问题',
      '皮疹': '可能是过敏或皮肤感染',
      '关节痛': '可能是炎症或过度使用'
    };
    
    let diagnosis = '需要进一步检查';
    let severity = 'mild';
    let recommendedActions = ['休息', '多喝水'];
    
    if (symptoms.length > 0) {
      const mainSymptom = symptoms[0];
      if (diagnosisMap[mainSymptom]) {
        diagnosis = diagnosisMap[mainSymptom];
      }
      
      // 根据症状数量判断严重程度
      if (symptoms.length >= 3) {
        severity = 'moderate';
        recommendedActions.push('就医检查');
      }
    }
    
    return {
      diagnosis,
      severity,
      recommendedActions,
      timestamp: new Date().toISOString()
    };
  },
  
  // 生成治疗方案
  generateTreatmentPlan(diagnosis, patientId) {
    const npcHealth = this.npcHealthData.find(data => data.npcId === patientId);
    
    // 基于诊断的简单治疗方案
    const treatmentMap = {
      '可能是感染或炎症': {
        medications: [1, 3],
        rest: '2-3天',
        followUp: '如果症状持续超过3天'
      },
      '可能是呼吸系统疾病': {
        medications: [2, 4],
        rest: '3-5天',
        followUp: '如果症状持续超过5天'
      },
      '可能是压力或疲劳': {
        medications: [4],
        rest: '1-2天',
        followUp: '如果症状持续超过1周'
      },
      '可能是消化系统问题': {
        medications: [2],
        rest: '1-2天',
        followUp: '如果症状持续超过2天'
      },
      '可能是过敏或皮肤感染': {
        medications: [2],
        rest: '1-3天',
        followUp: '如果症状持续超过3天'
      },
      '可能是炎症或过度使用': {
        medications: [1, 2],
        rest: '3-5天',
        followUp: '如果症状持续超过1周'
      }
    };
    
    let treatmentPlan = {
      medications: [],
      rest: '根据需要',
      followUp: '如有必要',
      lifestyleChanges: ['保持健康饮食', '充足睡眠']
    };
    
    if (treatmentMap[diagnosis]) {
      treatmentPlan = {
        ...treatmentPlan,
        ...treatmentMap[diagnosis]
      };
    }
    
    return {
      ...treatmentPlan,
      timestamp: new Date().toISOString()
    };
  },
  
  // 生成健康建议
  generateHealthAdvice(patientId) {
    const npcHealth = this.npcHealthData.find(data => data.npcId === patientId);
    const healthAssessment = this.healthAssessments.find(assessment => assessment.npcId === patientId);
    
    if (!npcHealth) {
      return {
        error: '患者健康数据不存在'
      };
    }
    
    let advice = {
      general: ['保持健康饮食', '充足睡眠', '定期锻炼'],
      specific: [],
      preventive: ['定期体检', '接种疫苗']
    };
    
    // 根据健康状态生成具体建议
    if (npcHealth.healthStatus === 'healthy') {
      advice.specific.push('保持当前健康习惯');
    } else if (npcHealth.healthStatus === 'minor_illness') {
      advice.specific.push('按照医嘱服药', '充分休息');
    }
    
    // 根据风险因素生成预防建议
    if (healthAssessment && healthAssessment.riskFactors) {
      healthAssessment.riskFactors.forEach(risk => {
        if (risk === '久坐不动') {
          advice.specific.push('增加体育锻炼', '每小时站起来活动一下');
        } else if (risk === '花粉过敏') {
          advice.specific.push('避免接触过敏原', '使用空气净化器');
        }
      });
    }
    
    return {
      ...advice,
      timestamp: new Date().toISOString()
    };
  },
  
  // 更新NPC健康状态
  updateHealthStatus(npcId, updates) {
    const npcHealthIndex = this.npcHealthData.findIndex(data => data.npcId === npcId);
    
    if (npcHealthIndex === -1) {
      // 创建新的健康记录
      const newHealthData = {
        npcId,
        healthStatus: 'healthy',
        vitalSigns: {
          heartRate: 75,
          bloodPressure: '120/80',
          temperature: 36.5,
          respiratoryRate: 16,
          bloodOxygen: 98
        },
        medicalHistory: [],
        currentMedications: [],
        allergies: [],
        vaccinations: [],
        lastCheckup: new Date().toISOString(),
        healthRisk: 'low'
      };
      
      this.npcHealthData.push(newHealthData);
      return newHealthData;
    } else {
      // 更新现有健康记录
      this.npcHealthData[npcHealthIndex] = {
        ...this.npcHealthData[npcHealthIndex],
        ...updates,
        lastCheckup: new Date().toISOString()
      };
      return this.npcHealthData[npcHealthIndex];
    }
  },
  
  // 添加医疗记录
  addMedicalRecord(record) {
    const newRecord = {
      id: this.medicalRecords.length + 1,
      ...record,
      date: new Date().toISOString()
    };
    
    this.medicalRecords.push(newRecord);
    
    // 更新NPC健康状态
    if (record.npcId) {
      this.updateHealthStatus(record.npcId, {
        healthStatus: record.diagnosis.includes('严重') ? 'serious_illness' : 'minor_illness'
      });
    }
    
    return newRecord;
  }
};

// 跨物种交流系统
const crossSpeciesSystem = {
  // 物种信息
  species: [
    {
      id: 1,
      name: '人类',
      type: 'human',
      language: '人类语言',
      communicationMethods: ['语音', '文字', '肢体语言'],
      intelligenceLevel: 'high',
      habitat: '城市',
      population: 1000,
      description: '具有高度智慧和复杂语言系统的物种'
    },
    {
      id: 2,
      name: '精灵',
      type: 'spirit',
      language: '精灵语',
      communicationMethods: ['心灵感应', '光信号', '自然能量'],
      intelligenceLevel: 'high',
      habitat: '森林',
      population: 200,
      description: '与自然和谐共处的神秘物种，擅长使用自然能量'
    },
    {
      id: 3,
      name: '兽人',
      type: 'beastman',
      language: '兽人语',
      communicationMethods: ['吼叫', '肢体语言', '气味标记'],
      intelligenceLevel: 'medium',
      habitat: '荒野',
      population: 150,
      description: '强壮有力的物种，具有野兽的特征和人类的智慧'
    },
    {
      id: 4,
      name: '龙族',
      type: 'dragon',
      language: '龙语',
      communicationMethods: ['龙吟', '意念传达', '火焰图案'],
      intelligenceLevel: 'very_high',
      habitat: '山脉',
      population: 50,
      description: '古老而强大的物种，拥有悠久的历史和渊博的知识'
    },
    {
      id: 5,
      name: '海族',
      type: 'aquatic',
      language: '海族语',
      communicationMethods: ['声波', '水下文字', '肢体语言'],
      intelligenceLevel: 'high',
      habitat: '海洋',
      population: 300,
      description: '生活在水中的智慧物种，擅长水下活动'
    },
    {
      id: 6,
      name: '矮人',
      type: 'dwarf',
      language: '矮人语',
      communicationMethods: ['语音', '符文', '敲击'],
      intelligenceLevel: 'high',
      habitat: '地下',
      population: 180,
      description: '擅长工艺和采矿的矮小物种，居住在地下城市'
    }
  ],
  
  // 语言系统
  languages: [
    {
      id: 1,
      name: '人类语言',
      speciesId: 1,
      complexity: 'high',
      dialects: ['普通话', '英语', '法语', '西班牙语'],
      writingSystem: '字母文字',
      description: '人类使用的复杂语言系统'
    },
    {
      id: 2,
      name: '精灵语',
      speciesId: 2,
      complexity: 'very_high',
      dialects: ['森林精灵语', '高地精灵语', '水精灵语'],
      writingSystem: '符文',
      description: '精灵使用的优雅语言，与自然能量相关'
    },
    {
      id: 3,
      name: '兽人语',
      speciesId: 3,
      complexity: 'medium',
      dialects: ['山地兽人语', '草原兽人语', '森林兽人语'],
      writingSystem: '象形文字',
      description: '兽人使用的粗犷语言，包含大量吼叫和肢体语言'
    },
    {
      id: 4,
      name: '龙语',
      speciesId: 4,
      complexity: 'extreme',
      dialects: ['火龙语', '水龙语', '土龙语', '风龙语'],
      writingSystem: '龙纹',
      description: '龙族使用的古老语言，包含强大的魔法力量'
    },
    {
      id: 5,
      name: '海族语',
      speciesId: 5,
      complexity: 'high',
      dialects: ['浅海族语', '深海族语', '珊瑚族语'],
      writingSystem: '声波文字',
      description: '海族使用的水下语言，通过声波传播'
    },
    {
      id: 6,
      name: '矮人语',
      speciesId: 6,
      complexity: 'high',
      dialects: ['山地矮人语', '洞穴矮人语', '矿洞矮人语'],
      writingSystem: '符文文字',
      description: '矮人使用的实用语言，包含大量与工艺相关的词汇'
    }
  ],
  
  // 交流记录
  communicationRecords: [
    {
      id: 1,
      senderId: 1,
      receiverId: 2,
      senderSpeciesId: 1,
      receiverSpeciesId: 2,
      message: '你好，精灵朋友！',
      translatedMessage: '光明与你同在，人类朋友',
      medium: '心灵感应',
      timestamp: new Date().toISOString(),
      status: 'completed'
    },
    {
      id: 2,
      senderId: 2,
      receiverId: 1,
      senderSpeciesId: 2,
      receiverSpeciesId: 1,
      message: '森林的祝福与你同在',
      translatedMessage: '森林的祝福与我同在，谢谢你！',
      medium: '光信号',
      timestamp: new Date().toISOString(),
      status: 'completed'
    },
    {
      id: 3,
      senderId: 3,
      receiverId: 1,
      senderSpeciesId: 3,
      receiverSpeciesId: 1,
      message: '吼！强大的人类战士！',
      translatedMessage: '你好，兽人朋友！',
      medium: '肢体语言',
      timestamp: new Date().toISOString(),
      status: 'completed'
    }
  ],
  
  // 翻译词典
  translationDictionary: {
    '人类语言-精灵语': {
      '你好': '光明与你同在',
      '谢谢': '感谢自然的馈赠',
      '再见': '愿风指引你的道路',
      '朋友': '森林的伙伴',
      '敌人': '自然的敌人'
    },
    '精灵语-人类语言': {
      '光明与你同在': '你好',
      '感谢自然的馈赠': '谢谢',
      '愿风指引你的道路': '再见',
      '森林的伙伴': '朋友',
      '自然的敌人': '敌人'
    },
    '人类语言-兽人语': {
      '你好': '吼！',
      '谢谢': ' grunt 感谢',
      '再见': ' roar 下次见',
      '朋友': '部落伙伴',
      '敌人': '部落敌人'
    },
    '兽人语-人类语言': {
      '吼！': '你好',
      ' grunt 感谢': '谢谢',
      ' roar 下次见': '再见',
      '部落伙伴': '朋友',
      '部落敌人': '敌人'
    },
    '人类语言-龙语': {
      '你好': '龙焰祝福',
      '谢谢': '古老的感谢',
      '再见': '愿火焰与你同在',
      '朋友': '值得信任的存在',
      '敌人': '必须消灭的威胁'
    },
    '龙语-人类语言': {
      '龙焰祝福': '你好',
      '古老的感谢': '谢谢',
      '愿火焰与你同在': '再见',
      '值得信任的存在': '朋友',
      '必须消灭的威胁': '敌人'
    }
  },
  
  // 交流媒介
  communicationMedia: [
    {
      id: 1,
      name: '心灵感应',
      type: 'telepathy',
      range: 'medium',
      bandwidth: 'high',
      description: '直接在意识层面进行交流'
    },
    {
      id: 2,
      name: '翻译设备',
      type: 'device',
      range: 'short',
      bandwidth: 'medium',
      description: '使用技术设备进行语言翻译'
    },
    {
      id: 3,
      name: '魔法阵',
      type: 'magic',
      range: 'long',
      bandwidth: 'high',
      description: '使用魔法能量进行跨物种交流'
    },
    {
      id: 4,
      name: '自然能量',
      type: 'natural',
      range: 'medium',
      bandwidth: 'medium',
      description: '通过自然能量传递信息'
    }
  ],
  
  // 翻译系统
  translateMessage(message, sourceLanguage, targetLanguage) {
    const dictionaryKey = `${sourceLanguage}-${targetLanguage}`;
    
    if (this.translationDictionary[dictionaryKey]) {
      // 简单的词对词翻译
      let translatedMessage = message;
      Object.entries(this.translationDictionary[dictionaryKey]).forEach(([key, value]) => {
        translatedMessage = translatedMessage.replace(new RegExp(key, 'g'), value);
      });
      
      // 如果没有完全匹配的翻译，使用AI模拟翻译
      if (translatedMessage === message) {
        translatedMessage = this.simulateAITranslation(message, sourceLanguage, targetLanguage);
      }
      
      return translatedMessage;
    } else {
      // 使用AI模拟翻译
      return this.simulateAITranslation(message, sourceLanguage, targetLanguage);
    }
  },
  
  // 模拟AI翻译
  simulateAITranslation(message, sourceLanguage, targetLanguage) {
    // 简单的模拟翻译，实际项目中可以集成AI模型
    const translations = {
      '人类语言-精灵语': `[精灵语] ${message}`,
      '精灵语-人类语言': `[人类语言] ${message}`,
      '人类语言-兽人语': `[兽人语] ${message}`,
      '兽人语-人类语言': `[人类语言] ${message}`,
      '人类语言-龙语': `[龙语] ${message}`,
      '龙语-人类语言': `[人类语言] ${message}`,
      '人类语言-海族语': `[海族语] ${message}`,
      '海族语-人类语言': `[人类语言] ${message}`,
      '人类语言-矮人语': `[矮人语] ${message}`,
      '矮人语-人类语言': `[人类语言] ${message}`
    };
    
    const key = `${sourceLanguage}-${targetLanguage}`;
    return translations[key] || `[翻译] ${message}`;
  },
  
  // 发送跨物种消息
  sendMessage(senderId, receiverId, senderSpeciesId, receiverSpeciesId, message, medium) {
    // 获取发送者和接收者的语言
    const senderSpecies = this.species.find(s => s.id === senderSpeciesId);
    const receiverSpecies = this.species.find(s => s.id === receiverSpeciesId);
    
    if (!senderSpecies || !receiverSpecies) {
      return { error: '物种不存在' };
    }
    
    // 翻译消息
    const translatedMessage = this.translateMessage(
      message, 
      senderSpecies.language, 
      receiverSpecies.language
    );
    
    // 创建交流记录
    const newRecord = {
      id: this.communicationRecords.length + 1,
      senderId,
      receiverId,
      senderSpeciesId,
      receiverSpeciesId,
      message,
      translatedMessage,
      medium,
      timestamp: new Date().toISOString(),
      status: 'completed'
    };
    
    this.communicationRecords.push(newRecord);
    
    return newRecord;
  },
  
  // 获取物种间的交流历史
  getCommunicationHistory(senderSpeciesId, receiverSpeciesId) {
    return this.communicationRecords.filter(record => 
      (record.senderSpeciesId === senderSpeciesId && record.receiverSpeciesId === receiverSpeciesId) ||
      (record.senderSpeciesId === receiverSpeciesId && record.receiverSpeciesId === senderSpeciesId)
    );
  },
  
  // 学习新语言
  learnLanguage(speciesId, targetLanguageId) {
    const species = this.species.find(s => s.id === speciesId);
    const language = this.languages.find(l => l.id === targetLanguageId);
    
    if (!species || !language) {
      return { error: '物种或语言不存在' };
    }
    
    // 模拟学习过程
    const learningDifficulty = this.calculateLearningDifficulty(species.language, language.name);
    const learningTime = Math.ceil(learningDifficulty * 10); // 小时
    
    return {
      speciesId,
      speciesName: species.name,
      targetLanguage: language.name,
      difficulty: learningDifficulty,
      estimatedLearningTime: `${learningTime}小时`,
      progress: 0,
      status: 'in_progress',
      timestamp: new Date().toISOString()
    };
  },
  
  // 计算语言学习难度
  calculateLearningDifficulty(sourceLanguage, targetLanguage) {
    // 简单的难度计算，实际项目中可以基于语言相似度
    const difficultyMap = {
      '人类语言-精灵语': 8,
      '人类语言-兽人语': 6,
      '人类语言-龙语': 10,
      '人类语言-海族语': 7,
      '人类语言-矮人语': 5,
      '精灵语-人类语言': 7,
      '精灵语-兽人语': 9,
      '精灵语-龙语': 6,
      '精灵语-海族语': 5,
      '精灵语-矮人语': 8,
      '兽人语-人类语言': 7,
      '兽人语-精灵语': 9,
      '兽人语-龙语': 10,
      '兽人语-海族语': 8,
      '兽人语-矮人语': 6,
      '龙语-人类语言': 10,
      '龙语-精灵语': 7,
      '龙语-兽人语': 9,
      '龙语-海族语': 8,
      '龙语-矮人语': 9,
      '海族语-人类语言': 8,
      '海族语-精灵语': 6,
      '海族语-兽人语': 9,
      '海族语-龙语': 8,
      '海族语-矮人语': 7,
      '矮人语-人类语言': 5,
      '矮人语-精灵语': 8,
      '矮人语-兽人语': 7,
      '矮人语-龙语': 9,
      '矮人语-海族语': 8
    };
    
    return difficultyMap[`${sourceLanguage}-${targetLanguage}`] || 7;
  },
  
  // 获取交流建议
  getCommunicationSuggestions(sourceSpeciesId, targetSpeciesId) {
    const sourceSpecies = this.species.find(s => s.id === sourceSpeciesId);
    const targetSpecies = this.species.find(s => s.id === targetSpeciesId);
    
    if (!sourceSpecies || !targetSpecies) {
      return { error: '物种不存在' };
    }
    
    // 基于物种特性生成交流建议
    const suggestions = {
      recommendedMedia: [],
      communicationTips: [],
      culturalNotes: []
    };
    
    // 推荐交流媒介
    if (sourceSpecies.intelligenceLevel === 'high' && targetSpecies.intelligenceLevel === 'high') {
      suggestions.recommendedMedia.push('心灵感应', '魔法阵');
    } else if (sourceSpecies.type === 'spirit' || targetSpecies.type === 'spirit') {
      suggestions.recommendedMedia.push('自然能量', '心灵感应');
    } else {
      suggestions.recommendedMedia.push('翻译设备', '魔法阵');
    }
    
    // 交流技巧
    if (targetSpecies.name === '精灵') {
      suggestions.communicationTips.push('使用温和的语气', '尊重自然', '注意能量波动');
      suggestions.culturalNotes.push('精灵重视自然和谐', '精灵对噪音敏感', '精灵喜欢优雅的表达方式');
    } else if (targetSpecies.name === '兽人') {
      suggestions.communicationTips.push('直截了当', '展示实力', '尊重部落文化');
      suggestions.culturalNotes.push('兽人重视力量和勇气', '兽人有严格的等级制度', '兽人通过肢体语言表达情感');
    } else if (targetSpecies.name === '龙族') {
      suggestions.communicationTips.push('保持敬畏', '展示智慧', '尊重传统');
      suggestions.culturalNotes.push('龙族非常骄傲', '龙族重视知识和历史', '龙族通过龙焰表达情绪');
    } else if (targetSpecies.name === '海族') {
      suggestions.communicationTips.push('使用声波设备', '尊重海洋环境', '注意水下礼仪');
      suggestions.culturalNotes.push('海族重视海洋生态', '海族通过声波交流', '海族有复杂的社会结构');
    } else if (targetSpecies.name === '矮人') {
      suggestions.communicationTips.push('谈论工艺', '展示坚韧', '尊重传统');
      suggestions.culturalNotes.push('矮人重视工艺技能', '矮人喜欢直接的交流方式', '矮人有严格的荣誉准则');
    }
    
    return suggestions;
  }
};

// 智能医疗系统API

// 获取医疗设施信息
app.get('/api/medical/facilities', async (req, res) => {
  try {
    const cacheKey = 'medical:facilities';
    
    // 尝试从缓存获取
    const cachedFacilities = await cache.get(cacheKey);
    if (cachedFacilities) {
      return res.json(formatResponse({ facilities: cachedFacilities, cached: true }, '医疗设施信息获取成功'));
    }
    
    // 缓存未命中，返回原始数据并缓存
    const facilities = medicalSystem.facilities;
    await cache.set(cacheKey, facilities, 600); // 缓存10分钟
    
    res.json(formatResponse({ facilities }, '医疗设施信息获取成功'));
  } catch (error) {
    logger.error('Error getting medical facilities:', { error: error.message });
    res.status(500).json(formatError('获取医疗设施信息失败', 'FACILITIES_ERROR'));
  }
});

// 获取医疗专业人员信息
app.get('/api/medical/staff', async (req, res) => {
  try {
    const cacheKey = 'medical:staff';
    
    // 尝试从缓存获取
    const cachedStaff = await cache.get(cacheKey);
    if (cachedStaff) {
      return res.json(formatResponse({ staff: cachedStaff, cached: true }, '医疗专业人员信息获取成功'));
    }
    
    // 缓存未命中，返回原始数据并缓存
    const staff = medicalSystem.medicalStaff;
    await cache.set(cacheKey, staff, 600); // 缓存10分钟
    
    res.json(formatResponse({ staff }, '医疗专业人员信息获取成功'));
  } catch (error) {
    logger.error('Error getting medical staff:', { error: error.message });
    res.status(500).json(formatError('获取医疗专业人员信息失败', 'STAFF_ERROR'));
  }
});

// 获取药品信息
app.get('/api/medical/medications', async (req, res) => {
  try {
    const cacheKey = 'medical:medications';
    
    // 尝试从缓存获取
    const cachedMedications = await cache.get(cacheKey);
    if (cachedMedications) {
      return res.json(formatResponse({ medications: cachedMedications, cached: true }, '药品信息获取成功'));
    }
    
    // 缓存未命中，返回原始数据并缓存
    const medications = medicalSystem.medications;
    await cache.set(cacheKey, medications, 600); // 缓存10分钟
    
    res.json(formatResponse({ medications }, '药品信息获取成功'));
  } catch (error) {
    logger.error('Error getting medications:', { error: error.message });
    res.status(500).json(formatError('获取药品信息失败', 'MEDICATIONS_ERROR'));
  }
});

// 获取NPC健康数据
app.get('/api/medical/health/:npcId', async (req, res) => {
  try {
    const npcId = parseInt(req.params.npcId);
    const cacheKey = `medical:health:${npcId}`;
    
    // 尝试从缓存获取
    const cachedHealth = await cache.get(cacheKey);
    if (cachedHealth) {
      return res.json(formatResponse({ health: cachedHealth, cached: true }, 'NPC健康数据获取成功'));
    }
    
    // 缓存未命中，返回原始数据并缓存
    const health = medicalSystem.npcHealthData.find(data => data.npcId === npcId);
    
    if (!health) {
      // 创建新的健康记录
      const newHealthData = medicalSystem.updateHealthStatus(npcId, {});
      await cache.set(cacheKey, newHealthData, 300); // 缓存5分钟
      return res.json(formatResponse({ health: newHealthData }, 'NPC健康数据创建成功'));
    }
    
    // 缓存健康数据
    await cache.set(cacheKey, health, 300); // 缓存5分钟
    res.json(formatResponse({ health }, 'NPC健康数据获取成功'));
  } catch (error) {
    logger.error('Error getting NPC health data:', { error: error.message });
    res.status(500).json(formatError('获取NPC健康数据失败', 'HEALTH_DATA_ERROR'));
  }
});

// 获取医疗记录
app.get('/api/medical/records/:npcId', async (req, res) => {
  try {
    const npcId = parseInt(req.params.npcId);
    const cacheKey = `medical:records:${npcId}`;
    
    // 尝试从缓存获取
    const cachedRecords = await cache.get(cacheKey);
    if (cachedRecords) {
      return res.json(formatResponse({ records: cachedRecords, cached: true }, '医疗记录获取成功'));
    }
    
    // 缓存未命中，返回原始数据并缓存
    const records = medicalSystem.medicalRecords.filter(record => record.npcId === npcId);
    await cache.set(cacheKey, records, 300); // 缓存5分钟
    
    res.json(formatResponse({ records }, '医疗记录获取成功'));
  } catch (error) {
    logger.error('Error getting medical records:', { error: error.message });
    res.status(500).json(formatError('获取医疗记录失败', 'RECORDS_ERROR'));
  }
});

// 获取健康评估和建议
app.get('/api/medical/assessment/:npcId', async (req, res) => {
  try {
    const npcId = parseInt(req.params.npcId);
    const cacheKey = `medical:assessment:${npcId}`;
    
    // 尝试从缓存获取
    const cachedAssessment = await cache.get(cacheKey);
    if (cachedAssessment) {
      return res.json(formatResponse({ assessment: cachedAssessment, cached: true }, '健康评估和建议获取成功'));
    }
    
    // 缓存未命中，返回原始数据并缓存
    const assessment = medicalSystem.healthAssessments.find(assessment => assessment.npcId === npcId);
    
    if (!assessment) {
      return res.status(404).json(formatError('健康评估和建议不存在', 'ASSESSMENT_NOT_FOUND'));
    }
    
    // 缓存评估数据
    await cache.set(cacheKey, assessment, 300); // 缓存5分钟
    res.json(formatResponse({ assessment }, '健康评估和建议获取成功'));
  } catch (error) {
    logger.error('Error getting health assessment:', { error: error.message });
    res.status(500).json(formatError('获取健康评估和建议失败', 'ASSESSMENT_ERROR'));
  }
});

// 诊断系统
app.post('/api/medical/diagnose', async (req, res) => {
  try {
    const { symptoms, patientId } = req.body;
    
    if (!symptoms || !Array.isArray(symptoms) || !patientId) {
      return res.status(400).json(formatError('症状和患者ID是必需的', 'DIAGNOSIS_PARAMS_REQUIRED'));
    }
    
    // 诊断
    const diagnosis = medicalSystem.diagnose(symptoms, patientId);
    
    res.json(formatResponse({ diagnosis }, '诊断成功'));
  } catch (error) {
    logger.error('Error in diagnosis:', { error: error.message });
    res.status(500).json(formatError('诊断失败', 'DIAGNOSIS_ERROR'));
  }
});

// 生成治疗方案
app.post('/api/medical/treatment', async (req, res) => {
  try {
    const { diagnosis, patientId } = req.body;
    
    if (!diagnosis || !patientId) {
      return res.status(400).json(formatError('诊断结果和患者ID是必需的', 'TREATMENT_PARAMS_REQUIRED'));
    }
    
    // 生成治疗方案
    const treatmentPlan = medicalSystem.generateTreatmentPlan(diagnosis, patientId);
    
    res.json(formatResponse({ treatmentPlan }, '治疗方案生成成功'));
  } catch (error) {
    logger.error('Error generating treatment plan:', { error: error.message });
    res.status(500).json(formatError('生成治疗方案失败', 'TREATMENT_ERROR'));
  }
});

// 生成健康建议
app.get('/api/medical/advice/:npcId', async (req, res) => {
  try {
    const npcId = parseInt(req.params.npcId);
    const cacheKey = `medical:advice:${npcId}`;
    
    // 尝试从缓存获取
    const cachedAdvice = await cache.get(cacheKey);
    if (cachedAdvice) {
      return res.json(formatResponse({ advice: cachedAdvice, cached: true }, '健康建议获取成功'));
    }
    
    // 缓存未命中，生成新的健康建议并缓存
    const advice = medicalSystem.generateHealthAdvice(npcId);
    
    if (advice.error) {
      return res.status(404).json(formatError(advice.error, 'ADVICE_ERROR'));
    }
    
    // 缓存健康建议
    await cache.set(cacheKey, advice, 300); // 缓存5分钟
    res.json(formatResponse({ advice }, '健康建议生成成功'));
  } catch (error) {
    logger.error('Error generating health advice:', { error: error.message });
    res.status(500).json(formatError('生成健康建议失败', 'ADVICE_ERROR'));
  }
});

// 更新NPC健康状态
app.put('/api/medical/health/:npcId', async (req, res) => {
  try {
    const npcId = parseInt(req.params.npcId);
    const updates = req.body;
    
    // 更新健康状态
    const updatedHealth = medicalSystem.updateHealthStatus(npcId, updates);
    
    // 清除相关缓存
    await cache.del(`medical:health:${npcId}`);
    
    res.json(formatResponse({ health: updatedHealth }, 'NPC健康状态更新成功'));
  } catch (error) {
    logger.error('Error updating NPC health status:', { error: error.message });
    res.status(500).json(formatError('更新NPC健康状态失败', 'HEALTH_UPDATE_ERROR'));
  }
});

// 添加医疗记录
app.post('/api/medical/records', async (req, res) => {
  try {
    const record = req.body;
    
    if (!record.npcId || !record.diagnosis) {
      return res.status(400).json(formatError('NPC ID和诊断结果是必需的', 'RECORD_PARAMS_REQUIRED'));
    }
    
    // 添加医疗记录
    const newRecord = medicalSystem.addMedicalRecord(record);
    
    // 清除相关缓存
    await cache.del(`medical:records:${record.npcId}`);
    await cache.del(`medical:health:${record.npcId}`);
    
    res.json(formatResponse({ record: newRecord }, '医疗记录添加成功'));
  } catch (error) {
    logger.error('Error adding medical record:', { error: error.message });
    res.status(500).json(formatError('添加医疗记录失败', 'RECORD_ADD_ERROR'));
  }
});

// 跨物种交流系统API

// 获取所有物种信息
app.get('/api/cross-species/species', async (req, res) => {
  try {
    const cacheKey = 'crossSpecies:species';
    
    // 尝试从缓存获取
    const cachedSpecies = await cache.get(cacheKey);
    if (cachedSpecies) {
      return res.json(formatResponse({ species: cachedSpecies, cached: true }, '物种列表获取成功'));
    }
    
    // 缓存未命中，返回原始数据并缓存
    const species = crossSpeciesSystem.species;
    await cache.set(cacheKey, species, 7200); // 缓存2小时
    
    res.json(formatResponse({ species }, '物种列表获取成功'));
  } catch (error) {
    logger.error('Error getting species:', { error: error.message });
    res.status(500).json(formatError('获取物种列表失败', 'SPECIES_ERROR'));
  }
});

// 获取单个物种信息
app.get('/api/cross-species/species/:id', async (req, res) => {
  try {
    const speciesId = parseInt(req.params.id);
    const cacheKey = `crossSpecies:species:${speciesId}`;
    
    // 尝试从缓存获取
    const cachedSpecies = await cache.get(cacheKey);
    if (cachedSpecies) {
      return res.json(formatResponse({ species: cachedSpecies, cached: true }, '物种信息获取成功'));
    }
    
    // 缓存未命中，返回原始数据并缓存
    const species = crossSpeciesSystem.species.find(s => s.id === speciesId);
    if (!species) {
      return res.status(404).json(formatError('物种不存在', 'SPECIES_NOT_FOUND'));
    }
    
    // 缓存物种信息
    await cache.set(cacheKey, species, 3600); // 缓存1小时
    res.json(formatResponse({ species }, '物种信息获取成功'));
  } catch (error) {
    logger.error('Error getting species:', { error: error.message });
    res.status(500).json(formatError('获取物种信息失败', 'SPECIES_ERROR'));
  }
});

// 获取所有语言信息
app.get('/api/cross-species/languages', async (req, res) => {
  try {
    const cacheKey = 'crossSpecies:languages';
    
    // 尝试从缓存获取
    const cachedLanguages = await cache.get(cacheKey);
    if (cachedLanguages) {
      return res.json(formatResponse({ languages: cachedLanguages, cached: true }, '语言列表获取成功'));
    }
    
    // 缓存未命中，返回原始数据并缓存
    const languages = crossSpeciesSystem.languages;
    await cache.set(cacheKey, languages, 7200); // 缓存2小时
    
    res.json(formatResponse({ languages }, '语言列表获取成功'));
  } catch (error) {
    logger.error('Error getting languages:', { error: error.message });
    res.status(500).json(formatError('获取语言列表失败', 'LANGUAGES_ERROR'));
  }
});

// 获取单个语言信息
app.get('/api/cross-species/languages/:id', async (req, res) => {
  try {
    const languageId = parseInt(req.params.id);
    const cacheKey = `crossSpecies:language:${languageId}`;
    
    // 尝试从缓存获取
    const cachedLanguage = await cache.get(cacheKey);
    if (cachedLanguage) {
      return res.json(formatResponse({ language: cachedLanguage, cached: true }, '语言信息获取成功'));
    }
    
    // 缓存未命中，返回原始数据并缓存
    const language = crossSpeciesSystem.languages.find(l => l.id === languageId);
    if (!language) {
      return res.status(404).json(formatError('语言不存在', 'LANGUAGE_NOT_FOUND'));
    }
    
    // 缓存语言信息
    await cache.set(cacheKey, language, 3600); // 缓存1小时
    res.json(formatResponse({ language }, '语言信息获取成功'));
  } catch (error) {
    logger.error('Error getting language:', { error: error.message });
    res.status(500).json(formatError('获取语言信息失败', 'LANGUAGE_ERROR'));
  }
});

// 翻译消息
app.post('/api/cross-species/translate', async (req, res) => {
  try {
    const { message, sourceLanguage, targetLanguage } = req.body;
    
    if (!message || !sourceLanguage || !targetLanguage) {
      return res.status(400).json(formatError('消息、源语言和目标语言是必需的', 'TRANSLATION_PARAMS_REQUIRED'));
    }
    
    // 翻译消息
    const translatedMessage = crossSpeciesSystem.translateMessage(
      message, 
      sourceLanguage, 
      targetLanguage
    );
    
    res.json(formatResponse({ 
      originalMessage: message, 
      translatedMessage, 
      sourceLanguage, 
      targetLanguage 
    }, '消息翻译成功'));
  } catch (error) {
    logger.error('Error translating message:', { error: error.message });
    res.status(500).json(formatError('翻译消息失败', 'TRANSLATION_ERROR'));
  }
});

// 发送跨物种消息
app.post('/api/cross-species/message', async (req, res) => {
  try {
    const { senderId, receiverId, senderSpeciesId, receiverSpeciesId, message, medium } = req.body;
    
    if (!senderId || !receiverId || !senderSpeciesId || !receiverSpeciesId || !message) {
      return res.status(400).json(formatError('发送者ID、接收者ID、发送者物种ID、接收者物种ID和消息是必需的', 'MESSAGE_PARAMS_REQUIRED'));
    }
    
    // 发送消息
    const result = crossSpeciesSystem.sendMessage(
      senderId, 
      receiverId, 
      senderSpeciesId, 
      receiverSpeciesId, 
      message, 
      medium || '翻译设备'
    );
    
    if (result.error) {
      return res.status(400).json(formatError(result.error, 'MESSAGE_ERROR'));
    }
    
    res.json(formatResponse({ message: result }, '跨物种消息发送成功'));
  } catch (error) {
    logger.error('Error sending message:', { error: error.message });
    res.status(500).json(formatError('发送跨物种消息失败', 'MESSAGE_ERROR'));
  }
});

// 获取交流历史
app.get('/api/cross-species/communication-history', async (req, res) => {
  try {
    const { senderSpeciesId, receiverSpeciesId } = req.query;
    
    if (!senderSpeciesId || !receiverSpeciesId) {
      return res.status(400).json(formatError('发送者物种ID和接收者物种ID是必需的', 'HISTORY_PARAMS_REQUIRED'));
    }
    
    // 获取交流历史
    const history = crossSpeciesSystem.getCommunicationHistory(
      parseInt(senderSpeciesId), 
      parseInt(receiverSpeciesId)
    );
    
    res.json(formatResponse({ history }, '交流历史获取成功'));
  } catch (error) {
    logger.error('Error getting communication history:', { error: error.message });
    res.status(500).json(formatError('获取交流历史失败', 'HISTORY_ERROR'));
  }
});

// 学习新语言
app.post('/api/cross-species/learn-language', async (req, res) => {
  try {
    const { speciesId, targetLanguageId } = req.body;
    
    if (!speciesId || !targetLanguageId) {
      return res.status(400).json(formatError('物种ID和目标语言ID是必需的', 'LEARNING_PARAMS_REQUIRED'));
    }
    
    // 学习新语言
    const result = crossSpeciesSystem.learnLanguage(
      parseInt(speciesId), 
      parseInt(targetLanguageId)
    );
    
    if (result.error) {
      return res.status(400).json(formatError(result.error, 'LEARNING_ERROR'));
    }
    
    res.json(formatResponse({ learning: result }, '语言学习开始成功'));
  } catch (error) {
    logger.error('Error learning language:', { error: error.message });
    res.status(500).json(formatError('学习语言失败', 'LEARNING_ERROR'));
  }
});

// 获取交流建议
app.get('/api/cross-species/communication-suggestions', async (req, res) => {
  try {
    const { sourceSpeciesId, targetSpeciesId } = req.query;
    
    if (!sourceSpeciesId || !targetSpeciesId) {
      return res.status(400).json(formatError('源物种ID和目标物种ID是必需的', 'SUGGESTION_PARAMS_REQUIRED'));
    }
    
    // 获取交流建议
    const suggestions = crossSpeciesSystem.getCommunicationSuggestions(
      parseInt(sourceSpeciesId), 
      parseInt(targetSpeciesId)
    );
    
    if (suggestions.error) {
      return res.status(400).json(formatError(suggestions.error, 'SUGGESTION_ERROR'));
    }
    
    res.json(formatResponse({ suggestions }, '交流建议获取成功'));
  } catch (error) {
    logger.error('Error getting communication suggestions:', { error: error.message });
    res.status(500).json(formatError('获取交流建议失败', 'SUGGESTION_ERROR'));
  }
});

// 获取交流媒介
// 智能协作系统API端点

// 获取所有协作任务
app.get('/api/collaboration/tasks', async (req, res) => {
  try {
    const cacheKey = 'collaboration:tasks';
    
    // 尝试从缓存获取
    if (redisClient) {
      const cachedTasks = await cache.get(cacheKey);
      if (cachedTasks) {
        return res.json({
          success: true,
          message: '协作任务列表获取成功（缓存）',
          data: { tasks: cachedTasks }
        });
      }
    }
    
    const tasks = collaborationSystem.tasks;
    
    // 缓存结果
    if (redisClient) {
      await cache.set(cacheKey, tasks, 300);
    }
    
    res.json({
      success: true,
      message: '协作任务列表获取成功',
      data: { tasks }
    });
  } catch (error) {
    logger.error('Error getting collaboration tasks:', { error: error.message });
    errorCounter.inc({ error_type: 'api_error', endpoint: '/api/collaboration/tasks' });
    res.status(500).json({
      success: false,
      message: '获取协作任务失败',
      error: error.message
    });
  }
});

// 获取单个协作任务
app.get('/api/collaboration/tasks/:id', async (req, res) => {
  try {
    const taskId = parseInt(req.params.id);
    const cacheKey = `collaboration:task:${taskId}`;
    
    // 尝试从缓存获取
    if (redisClient) {
      const cachedTask = await cache.get(cacheKey);
      if (cachedTask) {
        return res.json({
          success: true,
          message: '协作任务获取成功（缓存）',
          data: { task: cachedTask }
        });
      }
    }
    
    const task = collaborationSystem.tasks.find(t => t.id === taskId);
    if (!task) {
      return res.status(404).json({
        success: false,
        message: '协作任务不存在'
      });
    }
    
    // 缓存结果
    if (redisClient) {
      await cache.set(cacheKey, task, 300);
    }
    
    res.json({
      success: true,
      message: '协作任务获取成功',
      data: { task }
    });
  } catch (error) {
    logger.error('Error getting collaboration task:', { error: error.message });
    errorCounter.inc({ error_type: 'api_error', endpoint: '/api/collaboration/tasks/:id' });
    res.status(500).json({
      success: false,
      message: '获取协作任务失败',
      error: error.message
    });
  }
});

// 创建协作任务
app.post('/api/collaboration/tasks', async (req, res) => {
  try {
    const { title, description, complexity, requiredSkills, estimatedTime } = req.body;
    
    if (!title || !description) {
      return res.status(400).json({
        success: false,
        message: '任务标题和描述为必填项'
      });
    }
    
    const newTask = collaborationSystem.createTask({
      title,
      description,
      complexity: complexity || 'medium',
      requiredSkills: requiredSkills || [],
      estimatedTime: estimatedTime || 24
    });
    
    // 清除缓存
    if (redisClient) {
      await cache.del('collaboration:tasks');
    }
    
    res.json({
      success: true,
      message: '协作任务创建成功',
      data: { task: newTask }
    });
  } catch (error) {
    logger.error('Error creating collaboration task:', { error: error.message });
    errorCounter.inc({ error_type: 'api_error', endpoint: '/api/collaboration/tasks' });
    res.status(500).json({
      success: false,
      message: '创建协作任务失败',
      error: error.message
    });
  }
});

// 获取所有协作团队
app.get('/api/collaboration/teams', async (req, res) => {
  try {
    const cacheKey = 'collaboration:teams';
    
    // 尝试从缓存获取
    if (redisClient) {
      const cachedTeams = await cache.get(cacheKey);
      if (cachedTeams) {
        return res.json({
          success: true,
          message: '协作团队列表获取成功（缓存）',
          data: { teams: cachedTeams }
        });
      }
    }
    
    const teams = collaborationSystem.teams;
    
    // 缓存结果
    if (redisClient) {
      await cache.set(cacheKey, teams, 300);
    }
    
    res.json({
      success: true,
      message: '协作团队列表获取成功',
      data: { teams }
    });
  } catch (error) {
    logger.error('Error getting collaboration teams:', { error: error.message });
    errorCounter.inc({ error_type: 'api_error', endpoint: '/api/collaboration/teams' });
    res.status(500).json({
      success: false,
      message: '获取协作团队失败',
      error: error.message
    });
  }
});

// 创建协作团队
app.post('/api/collaboration/teams', async (req, res) => {
  try {
    const { name, members, leader } = req.body;
    
    if (!name || !members || !Array.isArray(members) || members.length === 0) {
      return res.status(400).json({
        success: false,
        message: '团队名称和成员列表为必填项'
      });
    }
    
    const newTeam = collaborationSystem.createTeam({
      name,
      members,
      leader: leader || members[0]
    });
    
    // 清除缓存
    if (redisClient) {
      await cache.del('collaboration:teams');
    }
    
    res.json({
      success: true,
      message: '协作团队创建成功',
      data: { team: newTeam }
    });
  } catch (error) {
    logger.error('Error creating collaboration team:', { error: error.message });
    errorCounter.inc({ error_type: 'api_error', endpoint: '/api/collaboration/teams' });
    res.status(500).json({
      success: false,
      message: '创建协作团队失败',
      error: error.message
    });
  }
});

// 分配任务给团队
app.post('/api/collaboration/assign-task', async (req, res) => {
  try {
    const { teamId, taskId } = req.body;
    
    if (!teamId || !taskId) {
      return res.status(400).json({
        success: false,
        message: '团队ID和任务ID为必填项'
      });
    }
    
    const success = collaborationSystem.assignTask(teamId, taskId);
    if (!success) {
      return res.status(404).json({
        success: false,
        message: '团队或任务不存在'
      });
    }
    
    // 清除缓存
    if (redisClient) {
      await cache.del('collaboration:tasks');
      await cache.del('collaboration:teams');
    }
    
    res.json({
      success: true,
      message: '任务分配成功'
    });
  } catch (error) {
    logger.error('Error assigning task:', { error: error.message });
    errorCounter.inc({ error_type: 'api_error', endpoint: '/api/collaboration/assign-task' });
    res.status(500).json({
      success: false,
      message: '分配任务失败',
      error: error.message
    });
  }
});

// 更新任务进度
app.put('/api/collaboration/tasks/:id/progress', async (req, res) => {
  try {
    const taskId = parseInt(req.params.id);
    const { progress } = req.body;
    
    if (progress === undefined || progress === null) {
      return res.status(400).json({
        success: false,
        message: '进度值为必填项'
      });
    }
    
    const success = collaborationSystem.updateTaskProgress(taskId, progress);
    if (!success) {
      return res.status(404).json({
        success: false,
        message: '任务不存在'
      });
    }
    
    // 清除缓存
    if (redisClient) {
      await cache.del('collaboration:tasks');
      await cache.del(`collaboration:task:${taskId}`);
    }
    
    res.json({
      success: true,
      message: '任务进度更新成功'
    });
  } catch (error) {
    logger.error('Error updating task progress:', { error: error.message });
    errorCounter.inc({ error_type: 'api_error', endpoint: '/api/collaboration/tasks/:id/progress' });
    res.status(500).json({
      success: false,
      message: '更新任务进度失败',
      error: error.message
    });
  }
});

// 生成协作策略
app.get('/api/collaboration/strategy/:taskId', async (req, res) => {
  try {
    const taskId = parseInt(req.params.taskId);
    const cacheKey = `collaboration:strategy:${taskId}`;
    
    // 尝试从缓存获取
    if (redisClient) {
      const cachedStrategy = await cache.get(cacheKey);
      if (cachedStrategy) {
        return res.json({
          success: true,
          message: '协作策略生成成功（缓存）',
          data: { strategy: cachedStrategy }
        });
      }
    }
    
    const strategy = collaborationSystem.generateCollaborationStrategy(taskId);
    if (!strategy) {
      return res.status(404).json({
        success: false,
        message: '任务不存在'
      });
    }
    
    // 缓存结果
    if (redisClient) {
      await cache.set(cacheKey, strategy, 300);
    }
    
    res.json({
      success: true,
      message: '协作策略生成成功',
      data: { strategy }
    });
  } catch (error) {
    logger.error('Error generating collaboration strategy:', { error: error.message });
    errorCounter.inc({ error_type: 'api_error', endpoint: '/api/collaboration/strategy/:taskId' });
    res.status(500).json({
      success: false,
      message: '生成协作策略失败',
      error: error.message
    });
  }
});

// 分析团队表现
app.get('/api/collaboration/performance/:teamId', async (req, res) => {
  try {
    const teamId = parseInt(req.params.teamId);
    const cacheKey = `collaboration:performance:${teamId}`;
    
    // 尝试从缓存获取
    if (redisClient) {
      const cachedPerformance = await cache.get(cacheKey);
      if (cachedPerformance) {
        return res.json({
          success: true,
          message: '团队表现分析成功（缓存）',
          data: { performance: cachedPerformance }
        });
      }
    }
    
    const performance = collaborationSystem.analyzeTeamPerformance(teamId);
    if (!performance) {
      return res.status(404).json({
        success: false,
        message: '团队不存在'
      });
    }
    
    // 缓存结果
    if (redisClient) {
      await cache.set(cacheKey, performance, 300);
    }
    
    res.json({
      success: true,
      message: '团队表现分析成功',
      data: { performance }
    });
  } catch (error) {
    logger.error('Error analyzing team performance:', { error: error.message });
    errorCounter.inc({ error_type: 'api_error', endpoint: '/api/collaboration/performance/:teamId' });
    res.status(500).json({
      success: false,
      message: '分析团队表现失败',
      error: error.message
    });
  }
});

// 获取协作历史
app.get('/api/collaboration/history', async (req, res) => {
  try {
    const cacheKey = 'collaboration:history';
    
    // 尝试从缓存获取
    if (redisClient) {
      const cachedHistory = await cache.get(cacheKey);
      if (cachedHistory) {
        return res.json({
          success: true,
          message: '协作历史获取成功（缓存）',
          data: { history: cachedHistory }
        });
      }
    }
    
    const history = collaborationSystem.collaborationHistory;
    
    // 缓存结果
    if (redisClient) {
      await cache.set(cacheKey, history, 300);
    }
    
    res.json({
      success: true,
      message: '协作历史获取成功',
      data: { history }
    });
  } catch (error) {
    logger.error('Error getting collaboration history:', { error: error.message });
    errorCounter.inc({ error_type: 'api_error', endpoint: '/api/collaboration/history' });
    res.status(500).json({
      success: false,
      message: '获取协作历史失败',
      error: error.message
    });
  }
});

app.get('/api/cross-species/communication-media', async (req, res) => {
  try {
    const cacheKey = 'crossSpecies:media';
    
    // 尝试从缓存获取
    const cachedMedia = await cache.get(cacheKey);
    if (cachedMedia) {
      return res.json(formatResponse({ media: cachedMedia, cached: true }, '交流媒介获取成功'));
    }
    
    // 缓存未命中，返回原始数据并缓存
    const media = crossSpeciesSystem.communicationMedia;
    await cache.set(cacheKey, media, 7200); // 缓存2小时
    
    res.json(formatResponse({ media }, '交流媒介获取成功'));
  } catch (error) {
    logger.error('Error getting communication media:', { error: error.message });
    res.status(500).json(formatError('获取交流媒介失败', 'MEDIA_ERROR'));
  }
});

// 智能协作系统API

// 获取协作列表
app.get('/api/collaborations', (req, res) => {
  res.json(formatResponse({ collaborations }, '协作列表获取成功'));
});

// 创建新的协作
app.post('/api/collaborations', (req, res) => {
  try {
    const { title, description, participants, goal, deadline } = req.body;
    
    if (!title || !description || !participants || !Array.isArray(participants) || participants.length < 2 || !goal || !deadline) {
      return res.status(400).json(formatError('缺少必要参数', 'MISSING_PARAMETERS', 400));
    }
    
    // 验证参与者是否存在
    for (const participantId of participants) {
      if (!npcs.find(npc => npc.id === participantId)) {
        return res.status(404).json(formatError(`NPC ${participantId} 不存在`, 'NPC_NOT_FOUND', 404));
      }
    }
    
    // 创建新的协作
    const newCollaboration = {
      id: collaborations.length + 1,
      title,
      description,
      participants,
      goal,
      deadline,
      status: 'pending', // pending, in_progress, completed
      progress: 0,
      tasks: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    collaborations.push(newCollaboration);
    
    res.json(formatResponse({ collaboration: newCollaboration }, '协作创建成功'));
  } catch (error) {
    console.error('Error creating collaboration:', error);
    res.status(500).json(formatError('创建协作失败', 'INTERNAL_ERROR', 500));
  }
});

// 获取单个协作详情
app.get('/api/collaborations/:id', (req, res) => {
  try {
    const collaborationId = parseInt(req.params.id);
    const collaboration = collaborations.find(c => c.id === collaborationId);
    
    if (!collaboration) {
      return res.status(404).json(formatError('协作不存在', 'COLLABORATION_NOT_FOUND', 404));
    }
    
    res.json(formatResponse({ collaboration }, '协作详情获取成功'));
  } catch (error) {
    console.error('Error getting collaboration:', error);
    res.status(500).json(formatError('获取协作详情失败', 'INTERNAL_ERROR', 500));
  }
});

// 更新协作状态
app.put('/api/collaborations/:id/status', (req, res) => {
  try {
    const collaborationId = parseInt(req.params.id);
    const { status } = req.body;
    
    if (!status || !['pending', 'in_progress', 'completed'].includes(status)) {
      return res.status(400).json(formatError('无效的状态', 'INVALID_STATUS', 400));
    }
    
    const collaboration = collaborations.find(c => c.id === collaborationId);
    
    if (!collaboration) {
      return res.status(404).json(formatError('协作不存在', 'COLLABORATION_NOT_FOUND', 404));
    }
    
    collaboration.status = status;
    collaboration.updatedAt = new Date().toISOString();
    
    // 如果协作完成，更新进度为100%
    if (status === 'completed') {
      collaboration.progress = 100;
    }
    
    res.json(formatResponse({ collaboration }, '协作状态更新成功'));
  } catch (error) {
    console.error('Error updating collaboration status:', error);
    res.status(500).json(formatError('更新协作状态失败', 'INTERNAL_ERROR', 500));
  }
});

// 更新协作进度
app.put('/api/collaborations/:id/progress', (req, res) => {
  try {
    const collaborationId = parseInt(req.params.id);
    const { progress } = req.body;
    
    if (progress === undefined || progress < 0 || progress > 100) {
      return res.status(400).json(formatError('无效的进度值', 'INVALID_PROGRESS', 400));
    }
    
    const collaboration = collaborations.find(c => c.id === collaborationId);
    
    if (!collaboration) {
      return res.status(404).json(formatError('协作不存在', 'COLLABORATION_NOT_FOUND', 404));
    }
    
    collaboration.progress = progress;
    collaboration.updatedAt = new Date().toISOString();
    
    // 如果进度达到100%，自动更新状态为完成
    if (progress === 100) {
      collaboration.status = 'completed';
    }
    
    res.json(formatResponse({ collaboration }, '协作进度更新成功'));
  } catch (error) {
    console.error('Error updating collaboration progress:', error);
    res.status(500).json(formatError('更新协作进度失败', 'INTERNAL_ERROR', 500));
  }
});

// 为协作添加任务
app.post('/api/collaborations/:id/tasks', (req, res) => {
  try {
    const collaborationId = parseInt(req.params.id);
    const { title, description, assignee, dueDate, priority } = req.body;
    
    if (!title || !description || !assignee || !dueDate || !priority) {
      return res.status(400).json(formatError('缺少必要参数', 'MISSING_PARAMETERS', 400));
    }
    
    const collaboration = collaborations.find(c => c.id === collaborationId);
    
    if (!collaboration) {
      return res.status(404).json(formatError('协作不存在', 'COLLABORATION_NOT_FOUND', 404));
    }
    
    // 验证assignee是否是协作参与者
    if (!collaboration.participants.includes(assignee)) {
      return res.status(400).json(formatError('任务负责人必须是协作参与者', 'INVALID_ASSIGNEE', 400));
    }
    
    // 创建新任务
    const newTask = {
      id: collaboration.tasks.length + 1,
      title,
      description,
      assignee,
      dueDate,
      priority,
      status: 'pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    collaboration.tasks.push(newTask);
    collaboration.updatedAt = new Date().toISOString();
    
    res.json(formatResponse({ task: newTask }, '任务添加成功'));
  } catch (error) {
    console.error('Error adding task to collaboration:', error);
    res.status(500).json(formatError('添加任务失败', 'INTERNAL_ERROR', 500));
  }
});

// 更新协作任务状态
app.put('/api/collaborations/:id/tasks/:taskId/status', (req, res) => {
  try {
    const collaborationId = parseInt(req.params.id);
    const taskId = parseInt(req.params.taskId);
    const { status } = req.body;
    
    if (!status || !['pending', 'in_progress', 'completed'].includes(status)) {
      return res.status(400).json(formatError('无效的状态', 'INVALID_STATUS', 400));
    }
    
    const collaboration = collaborations.find(c => c.id === collaborationId);
    
    if (!collaboration) {
      return res.status(404).json(formatError('协作不存在', 'COLLABORATION_NOT_FOUND', 404));
    }
    
    const task = collaboration.tasks.find(t => t.id === taskId);
    
    if (!task) {
      return res.status(404).json(formatError('任务不存在', 'TASK_NOT_FOUND', 404));
    }
    
    task.status = status;
    task.updatedAt = new Date().toISOString();
    collaboration.updatedAt = new Date().toISOString();
    
    // 更新协作进度
    const completedTasks = collaboration.tasks.filter(t => t.status === 'completed').length;
    const totalTasks = collaboration.tasks.length;
    collaboration.progress = Math.round((completedTasks / totalTasks) * 100);
    
    // 如果所有任务都完成，自动更新协作状态为完成
    if (completedTasks === totalTasks) {
      collaboration.status = 'completed';
    }
    
    res.json(formatResponse({ task, collaboration }, '任务状态更新成功'));
  } catch (error) {
    console.error('Error updating task status:', error);
    res.status(500).json(formatError('更新任务状态失败', 'INTERNAL_ERROR', 500));
  }
});

// AI生成协作策略
app.post('/api/ai/generate-collaboration-strategy', async (req, res) => {
  try {
    const { collaborationId } = req.body;
    
    if (!collaborationId) {
      return res.status(400).json(formatError('缺少协作ID', 'MISSING_COLLABORATION_ID', 400));
    }
    
    const collaboration = collaborations.find(c => c.id === collaborationId);
    
    if (!collaboration) {
      return res.status(404).json(formatError('协作不存在', 'COLLABORATION_NOT_FOUND', 404));
    }
    
    // 获取参与者信息
    const participants = collaboration.participants.map(id => npcs.find(npc => npc.id === id)).filter(Boolean);
    
    // 基于参与者的技能和性格生成协作策略
    const skills = participants.flatMap(p => p.skills || []);
    const personalities = participants.map(p => p.personality || '').join(', ');
    
    // 生成协作策略
    const strategy = {
      id: Date.now(),
      collaborationId,
      title: `${collaboration.title} 协作策略`,
      description: `基于参与者的技能和性格，为 ${collaboration.title} 制定的协作策略`,
      skills: [...new Set(skills)],
      participants: participants.map(p => p.name),
      recommendations: [
        '根据技能特长分配任务',
        '定期召开协作会议',
        '建立有效的沟通机制',
        '设置明确的目标和里程碑',
        '鼓励团队成员之间的知识共享'
      ],
      timeline: '项目全程',
      createdAt: new Date().toISOString()
    };
    
    // 为协作添加策略
    if (!collaboration.strategy) {
      collaboration.strategy = strategy;
    } else {
      collaboration.strategy = strategy;
    }
    
    res.json(formatResponse({ strategy }, '协作策略生成成功'));
  } catch (error) {
    console.error('Error generating collaboration strategy:', error);
    res.status(500).json(formatError('生成协作策略失败', 'INTERNAL_ERROR', 500));
  }
});

// 虚拟经济系统数据
const economicSystem = {
  npcs: {
    1: {
      balance: 10000,
      income: 8000,
      expenses: 3000,
      assets: [
        {
          id: 1,
          type: '银行存款',
          value: 5000,
          description: '活期存款'
        }
      ],
      liabilities: [],
      investments: [],
      job: {
        title: '程序员',
        salary: 8000,
        company: '科技公司',
        position: '中级程序员'
      },
      transactionHistory: []
    },
    2: {
      balance: 8000,
      income: 6000,
      expenses: 2500,
      assets: [
        {
          id: 2,
          type: '银行存款',
          value: 3000,
          description: '活期存款'
        }
      ],
      liabilities: [],
      investments: [],
      job: {
        title: '设计师',
        salary: 6000,
        company: '设计公司',
        position: '初级设计师'
      },
      transactionHistory: []
    },
    3: {
      balance: 12000,
      income: 10000,
      expenses: 4000,
      assets: [
        {
          id: 3,
          type: '银行存款',
          value: 6000,
          description: '活期存款'
        }
      ],
      liabilities: [],
      investments: [],
      job: {
        title: '产品经理',
        salary: 10000,
        company: '互联网公司',
        position: '高级产品经理'
      },
      transactionHistory: []
    },
    4: {
      balance: 9000,
      income: 7000,
      expenses: 2800,
      assets: [
        {
          id: 4,
          type: '银行存款',
          value: 4000,
          description: '活期存款'
        }
      ],
      liabilities: [],
      investments: [],
      job: {
        title: '信息交换员',
        salary: 7000,
        company: '信息中心',
        position: '高级信息专员'
      },
      transactionHistory: []
    },
    5: {
      balance: 15000,
      income: 12000,
      expenses: 5000,
      assets: [
        {
          id: 5,
          type: '银行存款',
          value: 8000,
          description: '活期存款'
        }
      ],
      liabilities: [],
      investments: [],
      job: {
        title: '商场经理',
        salary: 12000,
        company: '购物中心',
        position: '高级经理'
      },
      transactionHistory: []
    }
  },
  companies: [
    {
      id: 1,
      name: '科技公司',
      industry: '科技',
      value: 1000000,
      employees: [1],
      revenue: 500000,
      expenses: 300000,
      profit: 200000
    },
    {
      id: 2,
      name: '设计公司',
      industry: '创意',
      value: 500000,
      employees: [2],
      revenue: 250000,
      expenses: 150000,
      profit: 100000
    },
    {
      id: 3,
      name: '互联网公司',
      industry: '科技',
      value: 1500000,
      employees: [3],
      revenue: 750000,
      expenses: 450000,
      profit: 300000
    },
    {
      id: 4,
      name: '信息中心',
      industry: '服务',
      value: 800000,
      employees: [4],
      revenue: 400000,
      expenses: 250000,
      profit: 150000
    },
    {
      id: 5,
      name: '购物中心',
      industry: '零售',
      value: 2000000,
      employees: [5],
      revenue: 1000000,
      expenses: 600000,
      profit: 400000
    }
  ],
  investmentOptions: [
    {
      id: 1,
      name: '科技股票',
      type: '股票',
      risk: '高',
      expectedReturn: 15,
      currentPrice: 100,
      description: '科技行业龙头股票'
    },
    {
      id: 2,
      name: '稳健债券',
      type: '债券',
      risk: '低',
      expectedReturn: 5,
      currentPrice: 1000,
      description: '政府债券，风险较低'
    },
    {
      id: 3,
      name: '房地产基金',
      type: '基金',
      risk: '中',
      expectedReturn: 8,
      currentPrice: 500,
      description: '投资房地产市场的基金'
    },
    {
      id: 4,
      name: '科技ETF',
      type: '基金',
      risk: '中',
      expectedReturn: 10,
      currentPrice: 300,
      description: '投资科技行业的ETF基金'
    },
    {
      id: 5,
      name: '高收益债券',
      type: '债券',
      risk: '高',
      expectedReturn: 8,
      currentPrice: 900,
      description: '高收益企业债券'
    }
  ],
  economicEvents: [
    {
      id: 1,
      type: '经济增长',
      description: '科技行业迎来快速增长',
      impact: 'positive',
      timestamp: new Date().toISOString()
    },
    {
      id: 2,
      type: '通货膨胀',
      description: '物价轻微上涨',
      impact: 'negative',
      timestamp: new Date().toISOString()
    },
    {
      id: 3,
      type: '利率下调',
      description: '央行下调基准利率',
      impact: 'positive',
      timestamp: new Date().toISOString()
    }
  ]
};

// NPC能力测试和评价系统API

// 获取NPC能力数据
app.get('/api/abilities/npc/:npcId', async (req, res) => {
  try {
    const npcId = parseInt(req.params.npcId);
    
    // 数据验证
    if (isNaN(npcId) || npcId <= 0) {
      return res.status(400).json({ 
        error: 'Valid NPC ID is required', 
        code: 'INVALID_NPC_ID' 
      });
    }
    
    // 尝试从缓存获取
    const cacheKey = `ability:${npcId}`;
    const cachedData = await cache.get(cacheKey);
    if (cachedData) {
      return res.json({ 
        success: true,
        code: 'CACHED_DATA',
        data: { abilityData: cachedData },
        cached: true 
      });
    }
    
    // 查找NPC能力数据
    let abilityData = npcAbilities.find(a => a.npcId === npcId);
    
    if (!abilityData) {
      // 为新NPC创建默认能力数据
      const defaultData = {
        npcId,
        abilities: {
          social: 50,
          technical: 50,
          creativity: 50,
          problemSolving: 50,
          leadership: 50
        },
        testResults: [],
        abilityLevel: '初级'
      };
      npcAbilities.push(defaultData);
      abilityData = defaultData;
      
      console.log(`Created new ability data for NPC ${npcId}`);
    }
    
    // 缓存数据
    await cache.set(cacheKey, abilityData, 3600); // 缓存1小时
    
    // 成功响应
    res.json({ 
      success: true,
      code: 'ABILITY_DATA_FOUND',
      data: { abilityData }
    });
    
    console.log(`Retrieved ability data for NPC ${npcId}`);
  } catch (error) {
    console.error('Error getting NPC ability data:', error);
    res.status(500).json({ 
      error: 'Failed to get NPC ability data', 
      code: 'INTERNAL_ERROR',
      details: error.message
    });
  }
});

// 运行能力测试
app.post('/api/abilities/npc/:npcId/test', async (req, res) => {
  try {
    const npcId = parseInt(req.params.npcId);
    const { testType } = req.body;
    
    // 数据验证
    if (isNaN(npcId) || npcId <= 0) {
      return res.status(400).json({ 
        error: 'Valid NPC ID is required', 
        code: 'INVALID_NPC_ID' 
      });
    }
    
    if (!testType || typeof testType !== 'string') {
      return res.status(400).json({ 
        error: 'Test type is required', 
        code: 'INVALID_TEST_TYPE' 
      });
    }
    
    // 查找NPC能力数据
    let abilityData = npcAbilities.find(a => a.npcId === npcId);
    if (!abilityData) {
      // 为新NPC创建默认能力数据
      const defaultData = {
        npcId,
        abilities: {
          social: 50,
          technical: 50,
          creativity: 50,
          problemSolving: 50,
          leadership: 50
        },
        testResults: [],
        abilityLevel: '初级'
      };
      npcAbilities.push(defaultData);
      abilityData = defaultData;
      console.log(`Created new ability data for NPC ${npcId}`);
    }
    
    // 生成测试结果
    const testResult = {
      id: abilityData.testResults.length + 1,
      testType,
      scores: {
        social: Math.min(100, Math.floor(Math.random() * 30) + abilityData.abilities.social),
        technical: Math.min(100, Math.floor(Math.random() * 30) + abilityData.abilities.technical),
        creativity: Math.min(100, Math.floor(Math.random() * 30) + abilityData.abilities.creativity),
        problemSolving: Math.min(100, Math.floor(Math.random() * 30) + abilityData.abilities.problemSolving),
        leadership: Math.min(100, Math.floor(Math.random() * 30) + abilityData.abilities.leadership)
      },
      timestamp: new Date().toISOString(),
      feedback: generateTestFeedback(testType)
    };
    
    // 添加到测试结果历史
    abilityData.testResults.unshift(testResult);
    
    // 限制测试结果历史数量
    if (abilityData.testResults.length > 20) {
      abilityData.testResults = abilityData.testResults.slice(0, 20);
    }
    
    // 更新能力值（取测试结果的一部分）
    for (const [key, value] of Object.entries(testResult.scores)) {
      abilityData.abilities[key] = Math.min(100, Math.max(0, Math.floor((abilityData.abilities[key] * 0.8) + (value * 0.2))));
    }
    
    // 更新能力等级
    const averageScore = Object.values(abilityData.abilities).reduce((sum, score) => sum + score, 0) / 5;
    if (averageScore >= 90) {
      abilityData.abilityLevel = '专家';
    } else if (averageScore >= 80) {
      abilityData.abilityLevel = '高级';
    } else if (averageScore >= 60) {
      abilityData.abilityLevel = '中级';
    } else {
      abilityData.abilityLevel = '初级';
    }
    
    // 清除缓存
    const cacheKey = `ability:${npcId}`;
    await cache.del(cacheKey);
    await cache.del(`npc:${npcId}`);
    
    // 成功响应
    res.json({ 
      success: true,
      code: 'TEST_SUCCESS',
      data: {
        testResult,
        abilityData
      }
    });
    
    console.log(`Ability test completed for NPC ${npcId}: ${testType} with average score ${averageScore.toFixed(2)}`);
  } catch (error) {
    console.error('Error running ability test:', error);
    res.status(500).json({ 
      error: 'Failed to run ability test', 
      code: 'INTERNAL_ERROR',
      details: error.message
    });
  }
});

// 获取测试结果历史
app.get('/api/abilities/npc/:npcId/test-results', (req, res) => {
  const npcId = parseInt(req.params.npcId);
  const abilityData = npcAbilities.find(a => a.npcId === npcId);
  if (abilityData) {
    res.json({ testResults: abilityData.testResults });
  } else {
    res.status(404).json({ error: 'NPC ability data not found' });
  }
});

// NPC证书系统API

// 获取NPC证书列表
app.get('/api/certificates/npc/:npcId', (req, res) => {
  const npcId = parseInt(req.params.npcId);
  const certificateData = npcCertificates.find(c => c.npcId === npcId);
  if (certificateData) {
    res.json({ certificates: certificateData.certificates });
  } else {
    // 为新NPC创建默认证书数据
    const defaultData = {
      npcId,
      certificates: []
    };
    npcCertificates.push(defaultData);
    res.json({ certificates: [] });
  }
});

// 颁发新证书
app.post('/api/certificates/npc/:npcId/issue', (req, res) => {
  try {
    const npcId = parseInt(req.params.npcId);
    const { name, description } = req.body;
    
    if (!name || !description) {
      return res.status(400).json({ error: 'Certificate name and description are required' });
    }
    
    let certificateData = npcCertificates.find(c => c.npcId === npcId);
    if (!certificateData) {
      certificateData = {
        npcId,
        certificates: []
      };
      npcCertificates.push(certificateData);
    }
    
    // 创建新证书
    const newCertificate = {
      id: certificateData.certificates.length + 1,
      name,
      description,
      issuedDate: new Date().toISOString(),
      expiresDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()
    };
    
    certificateData.certificates.push(newCertificate);
    
    res.json({ success: true, certificate: newCertificate });
  } catch (error) {
    console.error('Error issuing certificate:', error);
    res.status(500).json({ error: 'Failed to issue certificate' });
  }
});

// 验证证书有效性
app.get('/api/certificates/verify/:certificateId', (req, res) => {
  const certificateId = parseInt(req.params.certificateId);
  
  // 查找证书
  let foundCertificate = null;
  let npcId = null;
  
  for (const certData of npcCertificates) {
    const cert = certData.certificates.find(c => c.id === certificateId);
    if (cert) {
      foundCertificate = cert;
      npcId = certData.npcId;
      break;
    }
  }
  
  if (!foundCertificate) {
    return res.status(404).json({ error: 'Certificate not found' });
  }
  
  // 检查是否过期
  const isExpired = new Date(foundCertificate.expiresDate) < new Date();
  
  res.json({ 
    certificate: foundCertificate, 
    npcId, 
    isValid: !isExpired,
    isExpired 
  });
});

// 获取所有NPC的能力数据
app.get('/api/abilities', (req, res) => {
  res.json({ abilities: npcAbilities });
});

// 获取所有NPC的证书数据
app.get('/api/certificates', (req, res) => {
  res.json({ certificates: npcCertificates });
});

// 获取所有NPC的信用数据
app.get('/api/credit', (req, res) => {
  res.json({ credit: npcCredit });
});

// NPC信用系统API

// 获取NPC信用信息
app.get('/api/credit/npc/:npcId', (req, res) => {
  const npcId = parseInt(req.params.npcId);
  const creditData = npcCredit.find(c => c.npcId === npcId);
  if (creditData) {
    res.json({ creditData });
  } else {
    // 为新NPC创建默认信用数据
    const defaultData = {
      npcId,
      creditScore: 700,
      creditLevel: '良好',
      creditHistory: []
    };
    npcCredit.push(defaultData);
    res.json({ creditData: defaultData });
  }
});

// 更新信用评分
app.post('/api/credit/npc/:npcId/update', (req, res) => {
  try {
    const npcId = parseInt(req.params.npcId);
    const { changeAmount, reason } = req.body;
    
    if (changeAmount === undefined || !reason) {
      return res.status(400).json({ error: 'Change amount and reason are required' });
    }
    
    let creditData = npcCredit.find(c => c.npcId === npcId);
    if (!creditData) {
      creditData = {
        npcId,
        creditScore: 700,
        creditLevel: '良好',
        creditHistory: []
      };
      npcCredit.push(creditData);
    }
    
    // 更新信用评分
    creditData.creditScore = Math.min(900, Math.max(300, creditData.creditScore + changeAmount));
    
    // 更新信用等级
    if (creditData.creditScore >= 800) {
      creditData.creditLevel = '优秀';
    } else if (creditData.creditScore >= 700) {
      creditData.creditLevel = '良好';
    } else if (creditData.creditScore >= 600) {
      creditData.creditLevel = '一般';
    } else {
      creditData.creditLevel = '较差';
    }
    
    // 记录信用历史
    const historyEntry = {
      id: creditData.creditHistory.length + 1,
      changeAmount,
      reason,
      timestamp: new Date().toISOString(),
      newScore: creditData.creditScore
    };
    creditData.creditHistory.push(historyEntry);
    
    res.json({ success: true, creditData, historyEntry });
  } catch (error) {
    console.error('Error updating credit score:', error);
    res.status(500).json({ error: 'Failed to update credit score' });
  }
});

// 获取信用历史
app.get('/api/credit/npc/:npcId/history', (req, res) => {
  const npcId = parseInt(req.params.npcId);
  const creditData = npcCredit.find(c => c.npcId === npcId);
  if (creditData) {
    res.json({ creditHistory: creditData.creditHistory });
  } else {
    res.status(404).json({ error: 'NPC credit data not found' });
  }
});

// 生成测试反馈
function generateTestFeedback(testType) {
  const feedbacks = {
    '综合测试': ['表现良好，继续努力', '有很大的提升空间', '测试结果优秀'],
    '社交能力': ['社交能力突出', '善于与人沟通', '需要加强社交技巧'],
    '技术能力': ['技术水平扎实', '专业知识丰富', '技术能力有待提高'],
    '创造力': ['创意十足', '思维灵活', '创造力需要培养'],
    '问题解决': ['解决问题能力强', '逻辑思维清晰', '需要提高问题解决能力'],
    '领导力': ['领导能力出色', '善于团队协作', '领导力需要锻炼']
  };
  
  const testFeedbacks = feedbacks[testType] || feedbacks['综合测试'];
  return testFeedbacks[Math.floor(Math.random() * testFeedbacks.length)];
}

// 虚拟经济系统API

// 获取NPC的经济状况
app.get('/api/economy/npc/:npcId', (req, res) => {
  const npcId = parseInt(req.params.npcId);
  const economicData = economicSystem.npcs[npcId];
  if (economicData) {
    res.json({ economicData });
  } else {
    // 为新NPC创建默认经济数据
    const defaultData = {
      balance: 5000,
      income: 4000,
      expenses: 2000,
      assets: [
        {
          id: Date.now(),
          type: '银行存款',
          value: 3000,
          description: '活期存款'
        }
      ],
      liabilities: [],
      investments: [],
      job: {
        title: '普通员工',
        salary: 4000,
        company: '普通公司',
        position: '初级员工'
      }
    };
    economicSystem.npcs[npcId] = defaultData;
    res.json({ economicData: defaultData });
  }
});

// 更新NPC余额
app.post('/api/economy/npc/:npcId/balance', (req, res) => {
  try {
    const npcId = parseInt(req.params.npcId);
    const { amount, type } = req.body; // type: 'deposit' or 'withdraw'
    
    if (!amount || amount <= 0) {
      return res.status(400).json({ error: 'Valid amount is required' });
    }
    
    if (!economicSystem.npcs[npcId]) {
      economicSystem.npcs[npcId] = {
        balance: 5000,
        income: 4000,
        expenses: 2000,
        assets: [
          {
            id: Date.now(),
            type: '银行存款',
            value: 3000,
            description: '活期存款'
          }
        ],
        liabilities: [],
        investments: [],
        job: {
          title: '普通员工',
          salary: 4000,
          company: '普通公司',
          position: '初级员工'
        }
      };
    }
    
    if (type === 'deposit') {
      economicSystem.npcs[npcId].balance += amount;
    } else if (type === 'withdraw') {
      if (economicSystem.npcs[npcId].balance < amount) {
        return res.status(400).json({ error: 'Insufficient balance' });
      }
      economicSystem.npcs[npcId].balance -= amount;
    } else {
      return res.status(400).json({ error: 'Invalid transaction type' });
    }
    
    res.json({ success: true, balance: economicSystem.npcs[npcId].balance });
  } catch (error) {
    console.error('Error updating balance:', error);
    res.status(500).json({ error: 'Failed to update balance' });
  }
});

// 获取公司列表
app.get('/api/economy/companies', (req, res) => {
  res.json({ companies: economicSystem.companies });
});

// 获取投资选项
app.get('/api/economy/investments', (req, res) => {
  res.json({ investments: economicSystem.investmentOptions });
});

// NPC投资
app.post('/api/economy/npc/:npcId/invest', (req, res) => {
  try {
    const npcId = parseInt(req.params.npcId);
    const { investmentId, amount } = req.body;
    
    if (!investmentId || !amount || amount <= 0) {
      return res.status(400).json({ error: 'Investment ID and amount are required' });
    }
    
    if (!economicSystem.npcs[npcId]) {
      return res.status(404).json({ error: 'NPC not found' });
    }
    
    if (economicSystem.npcs[npcId].balance < amount) {
      return res.status(400).json({ error: 'Insufficient balance' });
    }
    
    const investment = economicSystem.investmentOptions.find(i => i.id === investmentId);
    if (!investment) {
      return res.status(404).json({ error: 'Investment not found' });
    }
    
    // 计算购买份额
    const shares = amount / investment.currentPrice;
    
    // 扣减余额
    economicSystem.npcs[npcId].balance -= amount;
    
    // 添加投资
    const newInvestment = {
      id: Date.now(),
      investmentId: investment.id,
      name: investment.name,
      type: investment.type,
      shares: shares,
      purchasePrice: investment.currentPrice,
      totalValue: amount,
      timestamp: new Date().toISOString()
    };
    
    if (!economicSystem.npcs[npcId].investments) {
      economicSystem.npcs[npcId].investments = [];
    }
    economicSystem.npcs[npcId].investments.push(newInvestment);
    
    res.json({ success: true, investment: newInvestment, balance: economicSystem.npcs[npcId].balance });
  } catch (error) {
    console.error('Error investing:', error);
    res.status(500).json({ error: 'Failed to invest' });
  }
});

// 获取经济事件
app.get('/api/economy/events', (req, res) => {
  res.json({ events: economicSystem.economicEvents });
});

// 更新NPC工作信息
app.put('/api/economy/npc/:npcId/job', (req, res) => {
  try {
    const npcId = parseInt(req.params.npcId);
    const { title, salary, company, position } = req.body;
    
    if (!title || !salary || !company || !position) {
      return res.status(400).json({ error: 'All job fields are required' });
    }
    
    if (!economicSystem.npcs[npcId]) {
      economicSystem.npcs[npcId] = {
        balance: 5000,
        income: salary,
        expenses: 2000,
        assets: [
          {
            id: Date.now(),
            type: '银行存款',
            value: 3000,
            description: '活期存款'
          }
        ],
        liabilities: [],
        investments: [],
        job: {
          title, salary, company, position
        }
      };
    } else {
      economicSystem.npcs[npcId].job = {
        title, salary, company, position
      };
      economicSystem.npcs[npcId].income = salary;
    }
    
    res.json({ success: true, job: economicSystem.npcs[npcId].job });
  } catch (error) {
    console.error('Error updating job:', error);
    res.status(500).json({ error: 'Failed to update job' });
  }
});

// 获取经济系统概览
app.get('/api/economy/overview', (req, res) => {
  const totalWealth = Object.values(economicSystem.npcs).reduce((sum, npc) => {
    return sum + (npc.balance || 0) + (npc.assets || []).reduce((assetSum, asset) => assetSum + asset.value, 0);
  }, 0);
  
  const totalCompanies = economicSystem.companies.length;
  const totalInvestments = economicSystem.investmentOptions.length;
  
  res.json({
    totalWealth,
    totalCompanies,
    totalInvestments,
    recentEvents: economicSystem.economicEvents.slice(-3)
  });
});

// 智能城市规划系统数据
const cityPlanningSystem = {
  city: {
    id: 1,
    name: '迷你城市',
    area: 100,
    population: 10000,
    gdp: 500,
    districts: [
      {
        id: 1,
        name: '居住区',
        type: 'residential',
        area: 40,
        description: '城市的主要居住区域，有多个公寓和住宅区'
      },
      {
        id: 2,
        name: '商业区',
        type: 'commercial',
        area: 20,
        description: '城市的商业中心，有商场、餐厅和娱乐设施'
      },
      {
        id: 3,
        name: '工业区',
        type: 'industrial',
        area: 30,
        description: '城市的工业区域，有工厂和仓库'
      },
      {
        id: 4,
        name: '休闲区',
        type: 'recreational',
        area: 10,
        description: '城市的休闲区域，有公园和运动设施'
      }
    ],
    developmentPlans: [
      {
        id: 1,
        name: '城市扩建计划',
        description: '扩展城市边界，增加新的居住区和商业区',
        priority: 'high',
        estimatedCost: 100000000,
        timestamp: new Date().toISOString()
      },
      {
        id: 2,
        name: '交通改善计划',
        description: '改善城市交通系统，增加公交线路和道路建设',
        priority: 'medium',
        estimatedCost: 50000000,
        timestamp: new Date().toISOString()
      }
    ],
    // 智能生态城市相关属性
    ecological指标: {
      airQuality: 85, // 空气质量指数 0-100
      waterQuality: 90, // 水质指数 0-100
      greenCoverage: 35, // 绿化覆盖率 0-100
      renewableEnergy: 25, // 可再生能源使用率 0-100
      wasteRecycling: 40, // 垃圾回收率 0-100
      carbonEmission: 60, // 碳排放水平 0-100（越低越好）
      biodiversity: 70, // 生物多样性指数 0-100
      ecologicalFootprint: 55 // 生态足迹 0-100（越低越好）
    },
    sustainableProjects: [
      {
        id: 1,
        name: '太阳能发电站',
        description: '建设太阳能发电站，减少化石燃料使用',
        progress: 75, // 完成进度 0-100
        impact: 'positive', // positive, negative, neutral
        estimatedCompletion: '2026-06-30'
      },
      {
        id: 2,
        name: '城市绿化工程',
        description: '增加城市绿化面积，改善空气质量',
        progress: 45,
        impact: 'positive',
        estimatedCompletion: '2026-09-30'
      },
      {
        id: 3,
        name: '水资源保护计划',
        description: '实施水资源保护措施，提高用水效率',
        progress: 60,
        impact: 'positive',
        estimatedCompletion: '2026-08-15'
      }
    ]
  },
  
  // 智能生态城市相关方法
  
  // 获取生态指标
  getEcological指标: function() {
    return this.city.ecological指标;
  },
  
  // 更新生态指标
  updateEcological指标: function(指标, value) {
    if (this.city.ecological指标.hasOwnProperty(指标)) {
      this.city.ecological指标[指标] = value;
      return true;
    }
    return false;
  },
  
  // 获取可持续发展项目
  getSustainableProjects: function() {
    return this.city.sustainableProjects;
  },
  
  // 添加可持续发展项目
  addSustainableProject: function(project) {
    const newProject = {
      id: this.city.sustainableProjects.length + 1,
      name: project.name,
      description: project.description,
      progress: 0,
      impact: project.impact || 'positive',
      estimatedCompletion: project.estimatedCompletion
    };
    this.city.sustainableProjects.push(newProject);
    return newProject;
  },
  
  // 更新可持续发展项目进度
  updateProjectProgress: function(projectId, progress) {
    const project = this.city.sustainableProjects.find(p => p.id === projectId);
    if (project) {
      project.progress = Math.min(100, Math.max(0, progress));
      return true;
    }
    return false;
  },
  
  // 生成生态城市优化方案
  generateEcoCityOptimization: function() {
    // 基于当前生态指标生成优化方案
    const 指标 = this.city.ecological指标;
    const optimizationAreas = [];
    
    if (指标.airQuality < 70) {
      optimizationAreas.push('改善空气质量，减少工业排放');
    }
    
    if (指标.waterQuality < 80) {
      optimizationAreas.push('加强水资源保护，减少水污染');
    }
    
    if (指标.greenCoverage < 40) {
      optimizationAreas.push('增加绿化面积，提高城市绿化率');
    }
    
    if (指标.renewableEnergy < 30) {
      optimizationAreas.push('扩大可再生能源使用，减少化石燃料依赖');
    }
    
    if (指标.wasteRecycling < 50) {
      optimizationAreas.push('提高垃圾回收率，加强垃圾分类');
    }
    
    if (指标.carbonEmission > 50) {
      optimizationAreas.push('减少碳排放，推广低碳生活方式');
    }
    
    if (指标.biodiversity < 60) {
      optimizationAreas.push('保护生物多样性，创建生态栖息地');
    }
    
    if (指标.ecologicalFootprint > 50) {
      optimizationAreas.push('减少生态足迹，提高资源利用效率');
    }
    
    return {
      id: Date.now(),
      name: '生态城市优化方案',
      description: '基于当前生态指标分析的城市优化建议',
      optimizationAreas: optimizationAreas.length > 0 ? optimizationAreas : ['当前生态指标良好，继续保持'],
      estimatedCost: Math.floor(Math.random() * 50000000) + 10000000,
      priority: 'high',
      timestamp: new Date().toISOString()
    };
  }
};

// 智能城市规划系统API

// 获取城市规划信息
app.get('/api/city-planning', async (req, res) => {
  try {
    // 尝试从缓存获取
    const cachedCity = await cache.get('city-planning');
    if (cachedCity) {
      return res.json({ city: cachedCity, cached: true });
    }
    
    // 缓存未命中，返回原始数据并缓存
    await cache.set('city-planning', cityPlanningSystem.city, 7200); // 缓存2小时
    res.json({ city: cityPlanningSystem.city });
  } catch (error) {
    console.error('Error in get city planning:', error);
    res.json({ city: cityPlanningSystem.city });
  }
});

// 创建城市区域
app.post('/api/city-planning/districts', async (req, res) => {
  try {
    const { name, type, area, description } = req.body;
    
    if (!name || !type || !area) {
      return res.status(400).json({ error: 'Name, type, and area are required' });
    }
    
    const newDistrict = {
      id: cityPlanningSystem.city.districts.length + 1,
      name,
      type,
      area,
      description: description || ''
    };
    
    cityPlanningSystem.city.districts.push(newDistrict);
    
    // 更新城市总面积
    cityPlanningSystem.city.area += area;
    
    // 清除城市规划缓存
    await cache.del('city-planning');
    
    res.json({ success: true, district: newDistrict });
  } catch (error) {
    console.error('Error creating district:', error);
    res.status(500).json({ error: 'Failed to create district' });
  }
});

// 更新发展规划
app.post('/api/city-planning/development', async (req, res) => {
  try {
    const { name, description, priority, estimatedCost } = req.body;
    
    if (!name || !description) {
      return res.status(400).json({ error: 'Name and description are required' });
    }
    
    const newPlan = {
      id: cityPlanningSystem.city.developmentPlans.length + 1,
      name,
      description,
      priority: priority || 'medium',
      estimatedCost: estimatedCost || 0,
      timestamp: new Date().toISOString()
    };
    
    cityPlanningSystem.city.developmentPlans.push(newPlan);
    
    // 清除城市规划缓存
    await cache.del('city-planning');
    
    res.json({ success: true, plan: newPlan });
  } catch (error) {
    console.error('Error updating development plan:', error);
    res.status(500).json({ error: 'Failed to update development plan' });
  }
});

// 智能生态城市系统API

// 获取生态指标
app.get('/api/eco-city/indicators', async (req, res) => {
  try {
    const indicators = cityPlanningSystem.getEcological指标();
    res.json({ success: true, indicators });
  } catch (error) {
    console.error('Error getting ecological indicators:', error);
    res.status(500).json({ error: 'Failed to get ecological indicators' });
  }
});

// 更新生态指标
app.post('/api/eco-city/indicators/:indicator', async (req, res) => {
  try {
    const { indicator } = req.params;
    const { value } = req.body;
    
    if (value === undefined) {
      return res.status(400).json({ error: 'Value is required' });
    }
    
    const success = cityPlanningSystem.updateEcological指标(indicator, value);
    if (success) {
      // 清除城市规划缓存
      await cache.del('city-planning');
      res.json({ success: true, message: 'Indicator updated successfully' });
    } else {
      res.status(400).json({ error: 'Invalid indicator' });
    }
  } catch (error) {
    console.error('Error updating ecological indicator:', error);
    res.status(500).json({ error: 'Failed to update ecological indicator' });
  }
});

// 获取可持续发展项目
app.get('/api/eco-city/projects', async (req, res) => {
  try {
    const projects = cityPlanningSystem.getSustainableProjects();
    res.json({ success: true, projects });
  } catch (error) {
    console.error('Error getting sustainable projects:', error);
    res.status(500).json({ error: 'Failed to get sustainable projects' });
  }
});

// 添加可持续发展项目
app.post('/api/eco-city/projects', async (req, res) => {
  try {
    const { name, description, impact, estimatedCompletion } = req.body;
    
    if (!name || !description) {
      return res.status(400).json({ error: 'Name and description are required' });
    }
    
    const newProject = cityPlanningSystem.addSustainableProject({ name, description, impact, estimatedCompletion });
    
    // 清除城市规划缓存
    await cache.del('city-planning');
    
    res.json({ success: true, project: newProject });
  } catch (error) {
    console.error('Error adding sustainable project:', error);
    res.status(500).json({ error: 'Failed to add sustainable project' });
  }
});

// 更新可持续发展项目进度
app.put('/api/eco-city/projects/:id/progress', async (req, res) => {
  try {
    const { id } = req.params;
    const { progress } = req.body;
    
    if (progress === undefined) {
      return res.status(400).json({ error: 'Progress is required' });
    }
    
    const success = cityPlanningSystem.updateProjectProgress(parseInt(id), progress);
    if (success) {
      // 清除城市规划缓存
      await cache.del('city-planning');
      res.json({ success: true, message: 'Project progress updated successfully' });
    } else {
      res.status(404).json({ error: 'Project not found' });
    }
  } catch (error) {
    console.error('Error updating project progress:', error);
    res.status(500).json({ error: 'Failed to update project progress' });
  }
});

// 生成生态城市优化方案
app.get('/api/eco-city/optimization', async (req, res) => {
  try {
    const optimization = cityPlanningSystem.generateEcoCityOptimization();
    res.json({ success: true, optimization });
  } catch (error) {
    console.error('Error generating eco-city optimization:', error);
    res.status(500).json({ error: 'Failed to generate eco-city optimization' });
  }
});

// 脑机接口技术系统
const brainComputerInterfaceSystem = {
  // 脑机接口设备数据
  devices: [
    {
      id: 1,
      name: 'NeuralLink Basic',
      type: 'basic',
      capabilities: ['basicControl', 'thoughtReading'],
      status: 'available'
    },
    {
      id: 2,
      name: 'NeuralLink Pro',
      type: 'advanced',
      capabilities: ['advancedControl', 'fullThoughtReading', 'emotionDetection'],
      status: 'available'
    },
    {
      id: 3,
      name: 'Quantum Neuro Interface',
      type: 'quantum',
      capabilities: ['quantumControl', 'consciousnessTransfer', 'hiveMind'],
      status: 'available'
    }
  ],
  
  // NPC脑机接口连接数据
  connections: [],
  
  // 思维控制命令历史
  commandHistory: [],
  
  // 连接脑机接口设备
  connectDevice(npcId, deviceId) {
    const device = this.devices.find(d => d.id === deviceId);
    if (!device || device.status !== 'available') {
      throw new Error('Device not available');
    }
    
    const existingConnection = this.connections.find(c => c.npcId === npcId);
    if (existingConnection) {
      throw new Error('NPC already connected to a device');
    }
    
    const connection = {
      id: Date.now(),
      npcId,
      deviceId,
      deviceName: device.name,
      connectedAt: new Date().toISOString(),
      status: 'connected'
    };
    
    this.connections.push(connection);
    device.status = 'in_use';
    
    return connection;
  },
  
  // 断开脑机接口设备
  disconnectDevice(npcId) {
    const connectionIndex = this.connections.findIndex(c => c.npcId === npcId);
    if (connectionIndex === -1) {
      throw new Error('No active connection found');
    }
    
    const connection = this.connections[connectionIndex];
    const device = this.devices.find(d => d.id === connection.deviceId);
    if (device) {
      device.status = 'available';
    }
    
    this.connections.splice(connectionIndex, 1);
    return { success: true };
  },
  
  // 生成思维控制命令
  generateThoughtCommand(npcId, commandType, target) {
    const connection = this.connections.find(c => c.npcId === npcId);
    if (!connection) {
      throw new Error('NPC not connected to a device');
    }
    
    const device = this.devices.find(d => d.id === connection.deviceId);
    if (!device) {
      throw new Error('Device not found');
    }
    
    // 基于设备类型和能力生成不同复杂度的命令
    const commandComplexity = device.type === 'basic' ? 'basic' : device.type === 'advanced' ? 'advanced' : 'quantum';
    
    const command = {
      id: Date.now(),
      npcId,
      deviceId: device.id,
      deviceName: device.name,
      commandType,
      target,
      complexity: commandComplexity,
      timestamp: new Date().toISOString(),
      status: 'executed'
    };
    
    this.commandHistory.push(command);
    return command;
  },
  
  // 获取脑机接口连接状态
  getConnectionStatus(npcId) {
    return this.connections.find(c => c.npcId === npcId) || null;
  },
  
  // 获取设备列表
  getDevices() {
    return this.devices;
  },
  
  // 获取命令历史
  getCommandHistory(npcId) {
    return this.commandHistory.filter(c => c.npcId === npcId).slice(-10);
  }
};

// 脑机接口API端点

// 获取脑机接口设备列表
app.get('/api/bci/devices', (req, res) => {
  try {
    const devices = brainComputerInterfaceSystem.getDevices();
    res.json({ success: true, devices });
  } catch (error) {
    console.error('Error getting BCI devices:', error);
    res.status(500).json({ error: 'Failed to get BCI devices' });
  }
});

// 连接脑机接口设备
app.post('/api/bci/connect', (req, res) => {
  try {
    const { npcId, deviceId } = req.body;
    if (!npcId || !deviceId) {
      return res.status(400).json({ error: 'NPC ID and device ID are required' });
    }
    
    const connection = brainComputerInterfaceSystem.connectDevice(npcId, deviceId);
    res.json({ success: true, connection });
  } catch (error) {
    console.error('Error connecting BCI device:', error);
    res.status(500).json({ error: error.message });
  }
});

// 断开脑机接口设备
app.post('/api/bci/disconnect', (req, res) => {
  try {
    const { npcId } = req.body;
    if (!npcId) {
      return res.status(400).json({ error: 'NPC ID is required' });
    }
    
    const result = brainComputerInterfaceSystem.disconnectDevice(npcId);
    res.json(result);
  } catch (error) {
    console.error('Error disconnecting BCI device:', error);
    res.status(500).json({ error: error.message });
  }
});

// 生成思维控制命令
app.post('/api/bci/command', (req, res) => {
  try {
    const { npcId, commandType, target } = req.body;
    if (!npcId || !commandType || !target) {
      return res.status(400).json({ error: 'NPC ID, command type, and target are required' });
    }
    
    const command = brainComputerInterfaceSystem.generateThoughtCommand(npcId, commandType, target);
    res.json({ success: true, command });
  } catch (error) {
    console.error('Error generating BCI command:', error);
    res.status(500).json({ error: error.message });
  }
});

// 获取脑机接口连接状态
app.get('/api/bci/connection/:npcId', (req, res) => {
  try {
    const { npcId } = req.params;
    const status = brainComputerInterfaceSystem.getConnectionStatus(npcId);
    res.json({ success: true, status });
  } catch (error) {
    console.error('Error getting BCI connection status:', error);
    res.status(500).json({ error: 'Failed to get connection status' });
  }
});

// 获取命令历史
app.get('/api/bci/history/:npcId', (req, res) => {
  try {
    const { npcId } = req.params;
    const history = brainComputerInterfaceSystem.getCommandHistory(npcId);
    res.json({ success: true, history });
  } catch (error) {
    console.error('Error getting BCI command history:', error);
    res.status(500).json({ error: 'Failed to get command history' });
  }
});

// 数字身份系统
const digitalIdentitySystem = {
  // NPC数字身份数据
  identities: [],
  
  // 信誉记录
  reputationRecords: [],
  
  // 社会地位记录
  socialStatusRecords: [],
  
  // 为NPC创建数字身份
  createIdentity(npcId) {
    const existingIdentity = this.identities.find(id => id.npcId === npcId);
    if (existingIdentity) {
      return existingIdentity;
    }
    
    const identity = {
      id: Date.now(),
      npcId,
      digitalId: `DID-${npcId}-${Math.floor(Math.random() * 10000)}`,
      createdAt: new Date().toISOString(),
      reputation: 50, // 初始信誉值 0-100
      socialStatus: '普通公民', // 初始社会地位
      badges: [], // 成就徽章
      certificates: [], // 证书
      transactionHistory: [] // 交易历史
    };
    
    this.identities.push(identity);
    return identity;
  },
  
  // 获取NPC的数字身份
  getIdentity(npcId) {
    const identity = this.identities.find(id => id.npcId === npcId);
    if (!identity) {
      return this.createIdentity(npcId);
    }
    return identity;
  },
  
  // 更新NPC的信誉值
  updateReputation(npcId, change, reason) {
    const identity = this.getIdentity(npcId);
    identity.reputation = Math.max(0, Math.min(100, identity.reputation + change));
    
    // 记录信誉变化
    const reputationRecord = {
      id: Date.now(),
      npcId,
      change,
      reason,
      timestamp: new Date().toISOString(),
      newReputation: identity.reputation
    };
    
    this.reputationRecords.push(reputationRecord);
    
    // 更新社会地位
    this.updateSocialStatus(npcId);
    
    return { identity, reputationRecord };
  },
  
  // 更新NPC的社会地位
  updateSocialStatus(npcId) {
    const identity = this.getIdentity(npcId);
    
    // 根据信誉值更新社会地位
    if (identity.reputation >= 90) {
      identity.socialStatus = '社会精英';
    } else if (identity.reputation >= 75) {
      identity.socialStatus = '知名人士';
    } else if (identity.reputation >= 60) {
      identity.socialStatus = '受尊敬的公民';
    } else if (identity.reputation >= 40) {
      identity.socialStatus = '普通公民';
    } else if (identity.reputation >= 20) {
      identity.socialStatus = '边缘人士';
    } else {
      identity.socialStatus = '不受欢迎的人';
    }
    
    // 记录社会地位变化
    const socialStatusRecord = {
      id: Date.now(),
      npcId,
      oldStatus: identity.socialStatus,
      newStatus: identity.socialStatus,
      timestamp: new Date().toISOString(),
      reputation: identity.reputation
    };
    
    this.socialStatusRecords.push(socialStatusRecord);
    return socialStatusRecord;
  },
  
  // 添加成就徽章
  addBadge(npcId, badgeName, description) {
    const identity = this.getIdentity(npcId);
    
    const badge = {
      id: Date.now(),
      name: badgeName,
      description,
      awardedAt: new Date().toISOString()
    };
    
    identity.badges.push(badge);
    return badge;
  },
  
  // 添加证书
  addCertificate(npcId, certificateName, issuer, issueDate) {
    const identity = this.getIdentity(npcId);
    
    const certificate = {
      id: Date.now(),
      name: certificateName,
      issuer,
      issueDate: issueDate || new Date().toISOString(),
      validUntil: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString() // 默认为1年有效期
    };
    
    identity.certificates.push(certificate);
    return certificate;
  },
  
  // 添加交易记录
  addTransaction(npcId, type, amount, recipient = null) {
    const identity = this.getIdentity(npcId);
    
    const transaction = {
      id: Date.now(),
      type,
      amount,
      recipient,
      timestamp: new Date().toISOString()
    };
    
    identity.transactionHistory.push(transaction);
    return transaction;
  },
  
  // 获取信誉记录
  getReputationRecords(npcId) {
    return this.reputationRecords.filter(record => record.npcId === npcId).slice(-10);
  },
  
  // 获取社会地位记录
  getSocialStatusRecords(npcId) {
    return this.socialStatusRecords.filter(record => record.npcId === npcId).slice(-5);
  },
  
  // 获取所有数字身份
  getAllIdentities() {
    return this.identities;
  }
};

// 数字身份系统API端点

// 获取NPC的数字身份
app.get('/api/identity/:npcId', (req, res) => {
  try {
    const { npcId } = req.params;
    const identity = digitalIdentitySystem.getIdentity(npcId);
    res.json({ success: true, identity });
  } catch (error) {
    console.error('Error getting identity:', error);
    res.status(500).json({ error: 'Failed to get identity' });
  }
});

// 更新NPC的信誉值
app.post('/api/identity/:npcId/reputation', (req, res) => {
  try {
    const { npcId } = req.params;
    const { change, reason } = req.body;
    
    if (change === undefined || !reason) {
      return res.status(400).json({ error: 'Change and reason are required' });
    }
    
    const result = digitalIdentitySystem.updateReputation(npcId, change, reason);
    res.json({ success: true, ...result });
  } catch (error) {
    console.error('Error updating reputation:', error);
    res.status(500).json({ error: 'Failed to update reputation' });
  }
});

// 添加成就徽章
app.post('/api/identity/:npcId/badges', (req, res) => {
  try {
    const { npcId } = req.params;
    const { name, description } = req.body;
    
    if (!name || !description) {
      return res.status(400).json({ error: 'Name and description are required' });
    }
    
    const badge = digitalIdentitySystem.addBadge(npcId, name, description);
    res.json({ success: true, badge });
  } catch (error) {
    console.error('Error adding badge:', error);
    res.status(500).json({ error: 'Failed to add badge' });
  }
});

// 添加证书
app.post('/api/identity/:npcId/certificates', (req, res) => {
  try {
    const { npcId } = req.params;
    const { name, issuer, issueDate } = req.body;
    
    if (!name || !issuer) {
      return res.status(400).json({ error: 'Name and issuer are required' });
    }
    
    const certificate = digitalIdentitySystem.addCertificate(npcId, name, issuer, issueDate);
    res.json({ success: true, certificate });
  } catch (error) {
    console.error('Error adding certificate:', error);
    res.status(500).json({ error: 'Failed to add certificate' });
  }
});

// 添加交易记录
app.post('/api/identity/:npcId/transactions', (req, res) => {
  try {
    const { npcId } = req.params;
    const { type, amount, recipient } = req.body;
    
    if (!type || amount === undefined) {
      return res.status(400).json({ error: 'Type and amount are required' });
    }
    
    const transaction = digitalIdentitySystem.addTransaction(npcId, type, amount, recipient);
    res.json({ success: true, transaction });
  } catch (error) {
    console.error('Error adding transaction:', error);
    res.status(500).json({ error: 'Failed to add transaction' });
  }
});

// 获取信誉记录
app.get('/api/identity/:npcId/reputation/history', (req, res) => {
  try {
    const { npcId } = req.params;
    const records = digitalIdentitySystem.getReputationRecords(npcId);
    res.json({ success: true, records });
  } catch (error) {
    console.error('Error getting reputation records:', error);
    res.status(500).json({ error: 'Failed to get reputation records' });
  }
});

// 获取社会地位记录
app.get('/api/identity/:npcId/status/history', (req, res) => {
  try {
    const { npcId } = req.params;
    const records = digitalIdentitySystem.getSocialStatusRecords(npcId);
    res.json({ success: true, records });
  } catch (error) {
    console.error('Error getting social status records:', error);
    res.status(500).json({ error: 'Failed to get social status records' });
  }
});

// 获取所有数字身份
app.get('/api/identities', (req, res) => {
  try {
    const identities = digitalIdentitySystem.getAllIdentities();
    res.json({ success: true, identities });
  } catch (error) {
    console.error('Error getting all identities:', error);
    res.status(500).json({ error: 'Failed to get all identities' });
  }
});

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// WebSocket事件处理
io.on('connection', (socket) => {
  logger.info('WebSocket client connected', {
    socketId: socket.id,
    timestamp: new Date().toISOString()
  });
  
  // 发送初始NPC数据
  socket.emit('npcs', npcs);
  
  // 发送初始任务数据
  socket.emit('tasks', tasks);
  
  // 发送初始社交关系数据
  socket.emit('socialRelations', socialRelations);
  
  socket.on('disconnect', () => {
    logger.info('WebSocket client disconnected', {
      socketId: socket.id,
      timestamp: new Date().toISOString()
    });
  });
});

// 定期更新NPC状态
setInterval(() => {
  npcs.forEach(npc => {
    // 随机更新NPC状态
    if (Math.random() > 0.7) {
      const statuses = ['正在工作', '正在休息', '正在聊天', '正在思考', '正在开会'];
      npc.status = statuses[Math.floor(Math.random() * statuses.length)];
    }
    
    // 随机更新NPC活动
    if (Math.random() > 0.7) {
      const activities = ['正在休息', '正在做饭', '正在看电视', '正在阅读', '正在锻炼'];
      npc.activity = activities[Math.floor(Math.random() * activities.length)];
    }
    
    // 随机更新NPC属性
    if (Math.random() > 0.5) {
      npc.energy = Math.max(0, Math.min(100, npc.energy + (Math.random() * 10 - 5)));
      npc.happiness = Math.max(0, Math.min(100, npc.happiness + (Math.random() * 10 - 5)));
      npc.hunger = Math.max(0, Math.min(100, npc.hunger + (Math.random() * 10 - 3)));
      npc.social = Math.max(0, Math.min(100, npc.social + (Math.random() * 10 - 5)));
    }
  });
  
  // 广播NPC状态更新
  io.emit('npcsUpdated', npcs);
}, 5000);

// 启动服务器
async function startServer() {
  try {
    logger.info('Starting server...', {
      port,
      environment: process.env.NODE_ENV || 'development',
      timestamp: new Date().toISOString()
    });
    
    // 初始化Redis连接
    logger.info('Initializing Redis connection...');
    await initRedis();
    
    // 缓存预热
    logger.info('Warming up cache...');
    await cache.prewarm();
    
    // 启动HTTP服务器
    server.listen(port, () => {
      logger.info(`Server running at http://localhost:${port}`, {
        endpoints: {
          api: `http://localhost:${port}/api`,
          metrics: `http://localhost:${port}/metrics`,
          health: `http://localhost:${port}/health`
        },
        systemInfo: {
          npcs: npcs.length,
          scenes: Object.keys(scenes).length,
          products: products.length,
          tasks: tasks.length
        }
      });
    });
    
    // 服务器错误处理
    server.on('error', (error) => {
      logger.error('Server error:', {
        error: error.message,
        stack: error.stack
      });
    });
    
  } catch (error) {
    logger.error('Failed to start server:', {
      error: error.message,
      stack: error.stack
    });
  }
}

// 启动服务器
startServer();