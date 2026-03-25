Краткий чеклист

```powershell
cd "C:\Users\merde\Documents\lessons\4 курс\webPara\picture-designer-webpack"

docker compose up --build -d
```

Смотреть логи API:

```powershell
cd "C:\Users\merde\Documents\lessons\4 курс\webPara\picture-designer-webpack"
docker compose logs -f backend
```

Изображения композиций и модулей пишутся в каталог `**uploads**` в корне репозитория на хосте (bind mount `./uploads` → `/data/uploads` в контейнере, переменная `UPLOADS_DIR`).

Вход в приложение

1. Убедиться, что Keycloak поднят: **[http://localhost:8081](http://localhost:8081)** открывается в браузере.
2. На **[http://localhost:3000](http://localhost:3000)** нажать **«Войти»** - откроется страница Keycloak.
3. В realm `picture-designer` включена регистрация: можно **зарегистрироваться** или создать пользователя в админке Keycloak.
4. После входа можно сохранять композицию - запросы уходят на `POST /api/compositions` с заголовком `Authorization: Bearer ...`.
