import Forecast from '../models/Forecast.js';
import botParserService from '../services/bot-parser.service.js';
import logger from '../utils/logger.js';

class ForecastController {
  /**
   * Эндпоинт для приёма данных от бота (защищён токеном)
   */
  async receiveFromBot(req, res) {
    try {
      const { rawData } = req.body;
      if (!rawData) {
        return res.status(400).json({
          success: false,
          error: 'Отсутствуют данные прогноза'
        });
      }
      
      // Нормализуем данные от бота 
      const normalized = botParserService.normalizeBotForecast(rawData);
      // Сохраняем прогноз
      const forecast = new Forecast({
        ...normalized,
        source: 'telegram_bot',
        activityType: 'skiing', // Пока только лыжи
      });
      
      await forecast.save();
      
      logger.info(`Прогноз сохранён: ${forecast._id}, район: ${forecast.district}`);
      
      res.status(201).json({
        success: true,
        data: {
          id: forecast._id,
          district: forecast.district,
          daysCount: forecast.days.length
        },
        message: 'Прогноз успешно сохранён'
      });
    } catch (error) {
      logger.error('Ошибка при сохранении прогноза от бота:', error);
      res.status(500).json({
        success: false,
        error: 'Не удалось сохранить прогноз'
      });
    }
  }
  
  /**
   * Эндпоинт для фронтенда — получение актуального прогноза
   */
  async getCurrentForecast(req, res) {
    try {
      const { district = 'Московская', activityType = 'skiing' } = req.query;
      
      // Находим самый свежий прогноз для района и типа активности
      const forecast = await Forecast.findOne({
        district,
        activityType
      })
        .sort({ forecastDate: -1 }) // самый новый
        .lean(); // для производительности
      
      if (!forecast) {
        return res.status(404).json({
          success: false,
          error: `Прогноз для района "${district}" не найден`
        });
      }
      
      // Форматируем для фронтенда (убираем служебные поля)
      const { _id, __v, createdAt, updatedAt, ...forecastData } = forecast;
      
      res.json({
        success: true,
        data: {
          ...forecastData,
          id: _id.toString()
        }
      });
    } catch (error) {
      logger.error('Ошибка при получении прогноза:', error);
      res.status(500).json({
        success: false,
        error: 'Не удалось получить прогноз'
      });
    }
  }
  
  /**
   * Получение истории прогнозов (для анализа изменений)
   */
  async getForecastHistory(req, res) {
    try {
      const { district = 'Московская', days = 7 } = req.query;
      
      const history = await Forecast.find({
        district,
        forecastDate: { 
          $gte: new Date(Date.now() - days * 24 * 60 * 60 * 1000) 
        }
      })
        .sort({ forecastDate: -1 })
        .limit(50)
        .select('-days') // не возвращаем детали дней для истории
        .lean();
      
      res.json({
        success: true,
        data: history.map(f => {
          const { _id, forecastDate, validFrom, validTo, suggestion, version } = f;
          return { id: _id.toString(), forecastDate, validFrom, validTo, suggestion, version };
        })
      });
    } catch (error) {
      logger.error('Ошибка при получении истории прогнозов:', error);
      res.status(500).json({
        success: false,
        error: 'Не удалось получить историю прогнозов'
      });
    }
  }
}

export default new ForecastController();