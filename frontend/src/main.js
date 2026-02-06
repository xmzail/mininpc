import { createApp } from 'vue'
import App from './App.vue'

const app = createApp(App)

// 添加全局错误处理
app.config.errorHandler = function(err, vm, info) {
  console.error('Vue global error caught:', err);
  console.error('Component:', vm);
  console.error('Info:', info);
  console.error('Stack trace:', err.stack);
}

app.mount('#app')