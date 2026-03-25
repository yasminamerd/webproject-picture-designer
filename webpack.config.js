// webpack.config.js
const path = require('path');
const HtmlWebpackPlugin = require('html-webpack-plugin');

module.exports = {
  // 1. Режим работы: 'development' для разработки, 'production' для финальной сборки
  mode: 'development',

  // 2. Точка входа: главный файл вашего приложения
  entry: './src/app/index.tsx',

  // 3. Выход: куда Webpack будет складывать готовый код
  output: {
    path: path.resolve(__dirname, 'dist'), // Папка для сборки
    filename: 'bundle.js', // Имя итогового файла
    clean: true, // Очищать папку 'dist' перед каждой новой сборкой
  },

  // 4. Загрузчики (Loaders): как обрабатывать разные типы файлов
  module: {
    rules: [
      // Правило для JavaScript и JSX файлов
      {
        test: /\.(js|jsx|ts|tsx)$/,
        exclude: /node_modules/, // Не обрабатывать файлы из node_modules
        use: {
          loader: 'babel-loader', // Использовать Babel
        },
      },
      // Правило для CSS файлов
      {
        test: /\.css$/,
        use: [
          'style-loader', // 3. Внедряет стили в DOM
          'css-loader', // 2. Позволяет импортировать CSS
        ],
      },
      // Правило для изображений
      {
        test: /\.(png|svg|jpg|jpeg|gif)$/i,
        type: 'asset/resource', // Встроенный в Webpack 5 способ работы с файлами
      },
    ],
  },

  // 5. Плагины: расширяют возможности Webpack
  plugins: [
    new HtmlWebpackPlugin({
      // Берем наш HTML-шаблон и на его основе создаем итоговый HTML
      template: './public/index.html',
    }),
  ],

  // 6. Настройки сервера для разработки
  devServer: {
    port: 3000, // Порт, на котором запустится сайт
    open: true, // Автоматически открывать браузер
    hot: true, // "Горячая" перезагрузка модулей без обновления страницы
    // Эта опция важна! Она говорит серверу отдавать статические файлы (картинки) из папки 'public'
    static: {
      directory: path.join(__dirname, 'public'),
    },
    historyApiFallback: true,
    proxy: [
      {
        // Прокси нужен, чтобы фронт мог делать fetch('/api/...') без CORS и без хардкода localhost:8080.
        context: ['/api', '/uploads'],
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
    ],
  },

  // Позволяет не писать расширения .js и .jsx при импортах
  resolve: {
    extensions: ['.js', '.jsx', '.ts', '.tsx'],
  },
};
