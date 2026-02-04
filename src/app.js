import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import cors from 'cors';

import connectDatabase from './config/database.js';
import logger from './utils/logger.js';
import forecastRoutes from './routes/forecast.routes.js';

// Загружаем переменные окружения
dotenv.config();

const app = express();

// ============================================
// Middleware
// ============================================

// Безопасность заголовков
app.use(helmet());

// CORS - разрешаем запросы с фронтенда
const corsOptions = {
  origin: process.env.CORS_ORIGIN || 'http://localhost:3001',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-bot-token'],
};

app.use(cors(corsOptions));

// Ограничение запросов (защита от спама)
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 минут
  max: 100, // максимум 100 запросов с одного IP
  message: 'Слишком много запросов, попробуйте позже'
});

app.use('/api/', limiter);

// Парсеры тела запроса
app.use(express.json({ limit: '10mb' })); // увеличенный лимит для данных от бота
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Логирование всех запросов (для разработки)
if (process.env.NODE_ENV !== 'production') {
  app.use((req, res, next) => {
    logger.info(`${req.method} ${req.path}`);
    next();
  });
}

// ============================================
// Подключение к базе данных
// ============================================

connectDatabase();

// ============================================
// Роуты
// ============================================

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    uptime: process.uptime()
  });
});

// API роуты
app.use('/api/forecasts', forecastRoutes);

// ============================================
// Обработчики ошибок
// ============================================

// 404 - маршрут не найден
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Маршрут не найден',
    path: req.path
  });
});

// Глобальный обработчик ошибок
app.use((err, req, res, next) => {
  logger.error('Необработанная ошибка:', {
    message: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method
  });

  // Отправляем разные ответы в зависимости от окружения
  const errorResponse = {
    success: false,
    error: process.env.NODE_ENV === 'production' 
      ? 'Внутренняя ошибка сервера' 
      : err.message
  };

  // Добавляем стек ошибки только в разработке
  if (process.env.NODE_ENV !== 'production' && err.stack) {
    errorResponse.stack = err.stack;
  }

  res.status(err.status || 500).json(errorResponse);
});

// ============================================
// Запуск сервера
// ============================================

const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, () => {
  const env = process.env.NODE_ENV || 'development';
  logger.info(`🚀 Сервер запущен на порту ${PORT}`);
  logger.info(`🌍 Окружение: ${env}`);
  logger.info(`📡 API доступно по: http://localhost:${PORT}/api/forecasts`);
  logger.info(`✅ Health check: http://localhost:${PORT}/health`);
  
  console.log('\n╔════════════════════════════════════════════════════════════╗');
  console.log(`║  🚀 Сервер запущен на порту ${PORT}                          ║`);
  console.log(`║  🌍 Окружение: ${env.padEnd(40)}║`);
  console.log(`║  📡 API: http://localhost:${PORT}/api/forecasts              ║`);
  console.log('╚════════════════════════════════════════════════════════════╝\n');
});

// Обработка сигналов завершения
process.on('SIGTERM', () => {
  logger.info('Получен сигнал SIGTERM, завершаем работу...');
  server.close(() => {
    logger.info('Сервер остановлен');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  logger.info('Получен сигнал SIGINT, завершаем работу...');
  server.close(() => {
    logger.info('Сервер остановлен');
    process.exit(0);
  });
});

export default app;