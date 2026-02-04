# Dockerfile
FROM node:18-alpine

# Установка MongoDB
RUN apk add --no-cache mongodb mongodb-tools && \
    mkdir -p /data/db && \
    chown -R nobody:nobody /data/db

WORKDIR /app

# Установка зависимостей приложения
COPY package*.json ./
RUN npm ci --only=production

# Копирование кода
COPY src ./src

# Создание скрипта запуска
COPY start.sh /start.sh
RUN chmod +x /start.sh

# Пользователь без прав root для безопасности
USER nobody

EXPOSE 3000

CMD ["/start.sh"]