import express from 'express';
import forecastController from '../controllers/forecast.controller.js';
import botAuthMiddleware from '../middleware/bot-auth.middleware.js';

const router = express.Router();

// Защищённый эндпоинт для бота
router.post('/bot', botAuthMiddleware, forecastController.receiveFromBot);

// Публичные эндпоинты для фронтенда
router.get('/current', forecastController.getCurrentForecast);
router.get('/history', forecastController.getForecastHistory);

export default router;