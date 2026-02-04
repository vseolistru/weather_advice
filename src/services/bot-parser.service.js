export class BotParserService {
  /**
   * Нормализует "сырой" объект от бота в структуру для сохранения
   */
  normalizeBotForecast(rawData) {
    try {
      const dayKeys = ['first_date', 'second_date', 'third_date', 'fourth_date', 'fifth_date'];
      const days = [];
      
      for (const key of dayKeys) {
        try {
          if (rawData[key] && Array.isArray(rawData[key]) && rawData[key].length > 0) {
            const periods = rawData[key]
              .map(period => {
                try {
                  return this._normalizePeriod(period);
                } catch (err) {
                  console.warn(`⚠ Пропущен период: ${err.message}`);
                  return null;
                }
              })
              .filter(p => p !== null)
              .filter(p => this._isValidPeriod(p)); // ← ФИЛЬТРАЦИЯ НЕВАЛИДНЫХ
            
            if (periods.length > 0 && periods[0].dateLabel) {
              const parsedDate = this._parseDate(periods[0].dateLabel);
              days.push({
                date: parsedDate,
                dateLabel: periods[0].dateLabel,
                periods
              });
            }
          }
        } catch (err) {
          console.error(`Ошибка при обработке ключа ${key}:`, err);
        }
      }
      
      days.sort((a, b) => a.date - b.date);
      
      const suggestionData = rawData.suggest || rawData.sudgest || null;
      const suggestion = suggestionData 
        ? this._normalizeSuggestion(suggestionData) 
        : null;
      
      return {
        days,
        suggestion,
        district: this._extractDistrict(days),
        validFrom: days.length > 0 ? days[0].date : null,
        validTo: days.length > 0 ? days[days.length - 1].date : null
      };
    } catch (error) {
      console.error('Критическая ошибка:', error);
      throw new Error(`Ошибка обработки: ${error.message}`);
    }
  }
  
  _normalizePeriod(period) {
    if (!period) {
      throw new Error('Period is null');
    }
    
    // Парсим температуру
    let tempMin = null;
    let tempMax = null;
    
    // ← КЛЮЧЕВОЕ ИСПРАВЛЕНИЕ: Проверяем, что температура не пустая строка
    const tempStr = period.temperature?.trim() || '';
    if (tempStr) {
      try {
        const tempMatch = tempStr.match(/(-?\d+)\.\.(-?\d+)/);
        if (tempMatch) {
          const val1 = parseInt(tempMatch[1]);
          const val2 = parseInt(tempMatch[2]);
          tempMin = Math.min(val1, val2);
          tempMax = Math.max(val1, val2);
        } else {
          // Одиночное значение
          const singleTemp = parseInt(tempStr);
          if (!isNaN(singleTemp)) {
            tempMin = singleTemp;
            tempMax = singleTemp;
          }
        }
      } catch (err) {
        console.warn(`Ошибка парсинга температуры "${tempStr}":`, err);
      }
    }
    
    // Парсим влажность
    let humidityValue = null;
    const humidityStr = period.humidity?.trim() || '';
    if (humidityStr) {
      try {
        const humidityMatch = humidityStr.match(/(\d+)/);
        if (humidityMatch) {
          humidityValue = parseInt(humidityMatch[1]);
        }
      } catch (err) {
        console.warn(`Ошибка парсинга влажности "${humidityStr}":`, err);
      }
    }
    
    // Парсим давление
    let pressureValue = null;
    if (period.pressure) {
      pressureValue = parseInt(period.pressure);
      if (isNaN(pressureValue)) pressureValue = null;
    }
    
    // Определяем период суток
    const periodMap = {
      'ночь': 'night',
      'утро': 'morning',
      'день': 'day',
      'вечер': 'evening'
    };
    
    const periodType = periodMap[period.daily_routine] || period.daily_routine || 'unknown';
    
    return {
      period: periodType,
      weatherCharacteristics: period.weather_characteristics?.trim() || 'неизвестно',
      temperature: tempStr, // ← ПУСТАЯ СТРОКА РАЗРЕШЕНА
      temperatureMin: tempMin,
      temperatureMax: tempMax,
      pressure: pressureValue,
      wind: period.wind?.trim() || 'неизвестно',
      humidity: humidityStr,
      humidityValue,
      district: period.district?.trim() || 'неизвестно',
      dateLabel: period.date?.trim() || ''
    };
  }
  
  // ← УЛУЧШЕННАЯ ФУНКЦИЯ ВАЛИДАЦИИ
  _isValidPeriod(period) {
    // Период с пустой температурой допустим, если есть другие данные
    if (!period) return false;
    
    // Проверяем критически важные поля
    const hasPeriodType = period.period && period.period !== 'unknown';
    const hasWeather = period.weatherCharacteristics && period.weatherCharacteristics !== 'неизвестно';
    const hasWind = period.wind && period.wind !== 'неизвестно';
    const hasDistrict = period.district && period.district !== 'неизвестно';
    
    // Если все критичные поля отсутствуют - пропускаем
    const isValid = hasPeriodType && hasWeather && hasWind && hasDistrict;
    
    if (!isValid) {
      console.warn(`⚠ Пропущен период: недостаточно данных`);
      console.warn(`  period: ${period.period}`);
      console.warn(`  weather: ${period.weatherCharacteristics}`);
      console.warn(`  wind: ${period.wind}`);
      console.warn(`  district: ${period.district}`);
    }
    
    return isValid;
  }
  
  _normalizeSuggestion(suggest) {
    if (!suggest) return null;
    
    return {
      tempMin: suggest.temp_min ?? null,
      tempMax: suggest.temp_max ?? null,
      humidityMin: suggest.humidity_min ?? null,
      humidityMax: suggest.humidity_max ?? null,
      freshSnow: suggest.fresh_snow ?? null,
      baseWax: suggest.base_wax || '',
      finishWax: suggest.finish_wax || '',
      thermalUnderwear: suggest.thermal_underwear ?? 0,
      coldOuterLayer: suggest.cold_outer_layer ?? 0,
      warmOuterLayer: suggest.warm_outer_layer ?? 0,
      summerLightClothing: suggest.summer_light_clothing ?? 0,
      hydrationMlPerHour: suggest.hydration_ml_per_hour ?? null,
      details: suggest.details || '',
      description: suggest.description || '',
      energy: suggest.energy || '',
      hrmBitrate: suggest.hrm_bitrate || '',
      suggestedDate: suggest.date || ''
    };
  }
  
  _parseDate(dateLabel) {
    try {
      if (!dateLabel || typeof dateLabel !== 'string') {
        console.warn(`Невалидный dateLabel: ${dateLabel}`);
        return new Date();
      }
      
      const today = new Date();
      const year = today.getFullYear();
      
      const monthMap = {
        'янв': 0, 'фев': 1, 'мар': 2, 'апр': 3, 'май': 4, 'июн': 5,
        'июл': 6, 'авг': 7, 'сен': 8, 'окт': 9, 'ноя': 10, 'дек': 11
      };
      
      const match = dateLabel.match(/(\d+)\s+(\w{3})/);
      if (match) {
        const day = parseInt(match[1]);
        const monthAbbr = match[2].toLowerCase();
        const month = monthMap[monthAbbr] ?? 0;
        return new Date(year, month, day);
      }
      
      console.warn(`Не удалось распарсить дату: "${dateLabel}"`);
      return today;
    } catch (error) {
      console.error(`Ошибка парсинга даты "${dateLabel}":`, error);
      return new Date();
    }
  }
  
  _extractDistrict(days) {
    if (!days || !Array.isArray(days) || days.length === 0) {
      return 'Неизвестный район';
    }
    
    if (days[0].periods && days[0].periods[0] && days[0].periods[0].district) {
      return days[0].periods[0].district;
    }
    
    return 'Неизвестный район';
  }
}

export default new BotParserService();