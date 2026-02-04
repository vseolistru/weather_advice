import logger from '../utils/logger.js';

/**
 * Простая аутентификация бота через секретный токен в заголовке
 * В продакшене заменить на JWT или более надёжный механизм
 */
const botAuthMiddleware = (req, res, next) => {
  const token = req.headers['x-bot-token'];
  if (!token || token !== process.env.BOT_SECRET_TOKEN) {
    logger.warn(`Неавторизованный доступ к эндпоинту бота: ${req.ip}`);
    return res.status(401).json({
      success: false,
      error: 'Unauthorized'
    });
  }
  
  next();
};

export default botAuthMiddleware;