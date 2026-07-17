FROM node:22-alpine AS node
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM composer:2 AS composer
WORKDIR /app
COPY composer.json composer.lock ./
RUN composer install --no-dev --optimize-autoloader --no-interaction

FROM php:8.2-fpm

RUN apt-get update && apt-get install -y \
        unixodbc unixodbc-dev \
        libpng-dev libjpeg-dev libfreetype6-dev \
        libzip-dev libonig-dev libxml2-dev \
    && docker-php-ext-install pdo_sqlite mbstring xml gd zip bcmath intl opcache \
    && curl -s https://packages.microsoft.com/keys/microsoft.asc | tee /etc/apt/trusted.gpg.d/microsoft.asc \
    && curl -s https://packages.microsoft.com/config/debian/12/prod.list > /etc/apt/sources.list.d/mssql-release.list \
    && apt-get update \
    && ACCEPT_EULA=Y apt-get install -y msodbcsql18 \
    && pecl install pdo_sqlsrv \
    && docker-php-ext-enable pdo_sqlsrv

COPY --from=node /app/public/build /app/public/build
COPY --from=composer /app/vendor /app/vendor
COPY . /app

WORKDIR /app

RUN chown -R www-data:www-data storage bootstrap/cache

EXPOSE 9000

CMD ["php-fpm"]
