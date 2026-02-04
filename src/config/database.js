// src/config/database.js
import mongoose from 'mongoose';

const connectDatabase = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });
    
    console.log('✓ MongoDB подключена успешно');
    
    // Слушатели событий
    mongoose.connection.on('error', (error) => {
      console.error('✗ Ошибка подключения к MongoDB:', error);
    });
    
    mongoose.connection.on('disconnected', () => {
      console.warn('⚠ MongoDB отключена');
    });
    
  } catch (error) {
    console.error('✗ Не удалось подключиться к MongoDB:', error.message);
    // Не завершаем процесс — дадим время на повторное подключение
    setTimeout(connectDatabase, 5000);
  }
};

export default connectDatabase;