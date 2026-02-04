import mongoose from 'mongoose';

const periodSchema = new mongoose.Schema({
  period: {
    type: String,
    enum: ['night', 'morning', 'day', 'evening', 'unknown'],
    required: true
  },
  weatherCharacteristics: { type: String, required: true, default: 'неизвестно' },
  temperature: { type: String, required: false, default: '' }, // ← СДЕЛАТЬ НЕОБЯЗАТЕЛЬНЫМ
  
  temperatureMin: { type: Number, required: false, default: null },
  temperatureMax: { type: Number, required: false, default: null },
  
  pressure: { type: Number, required: false, default: null },
  wind: { type: String, required: true, default: 'неизвестно' },
  
  humidity: { type: String, required: false, default: '' },
  humidityValue: { type: Number, required: false, default: null },
  
  district: { type: String, required: true, default: 'неизвестно' },
  dateLabel: { type: String, required: false }
});

const daySchema = new mongoose.Schema({
  date: { 
    type: Date, 
    required: true,
    index: true 
  },
  dateLabel: { type: String, required: true },
  periods: [periodSchema]
});

const suggestionSchema = new mongoose.Schema({
  tempMin: Number,
  tempMax: Number,
  humidityMin: Number,
  humidityMax: Number,
  freshSnow: Number,
  
  baseWax: String,
  finishWax: String,
  thermalUnderwear: Number,
  coldOuterLayer: Number,
  warmOuterLayer: Number,
  summerLightClothing: Number,
  hydrationMlPerHour: Number,
  
  details: String,
  description: String,
  energy: String,
  hrmBitrate: String,
  suggestedDate: String
});

const forecastSchema = new mongoose.Schema({
  source: { 
    type: String, 
    enum: ['telegram_bot', 'api', 'manual'],
    default: 'telegram_bot'
  },
  activityType: { 
    type: String,
    enum: ['skiing', 'cycling', 'running', 'other'],
    default: 'skiing',
    index: true
  },
  
  district: { 
    type: String, 
    required: true,
    index: true 
  },
  
  forecastDate: { 
    type: Date, 
    default: Date.now,
    index: true 
  },
  validFrom: { type: Date, required: true },
  validTo: { type: Date, required: true },
  
  days: [daySchema],
  
  suggestion: suggestionSchema,
  
  botMessageId: String,
  version: { type: Number, default: 1 }
}, {
  timestamps: true
});

forecastSchema.index({ district: 1, activityType: 1, forecastDate: -1 });

const Forecast = mongoose.model('Forecast', forecastSchema);
export default Forecast;