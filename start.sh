#!/bin/sh
set -e

echo "🚀 Запуск MongoDB..."
mongod --dbpath /data/db --bind_ip 127.0.0.1 --port 27017 --fork --logpath /tmp/mongo.log

echo "⏳ Ожидание запуска MongoDB..."
sleep 5

# Проверяем, что БД готова принимать подключения
until mongosh --eval "db.adminCommand('ping')" mongodb://127.0.0.1:27017/weather_forecast_db > /dev/null 2>&1; do
    echo "⏳ MongoDB ещё не готова, ждём..."
    sleep 2
done

echo "✅ MongoDB готова к работе"

echo "🚀 Запуск бэкенда..."
exec node src/app.js