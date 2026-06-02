# LabScience Frontend

React-интерфейс для веб-приложения LabScience.

## Стек

- React.
- TypeScript.
- Vite.
- Ant Design.
- Apache ECharts.

## Локальный запуск

```bash
npm install
npm run dev
```

Frontend dev-server и backend API настраиваются через `.env.local`.

## Env

Локальный файл окружения: `.env.local`.

Production-настройки: `.env.prod` или переменные окружения сборки.

Реальные env-файлы не должны попадать в git.

Локальные параметры:

```text
VITE_DEV_HOST=localhost
VITE_DEV_PORT=5173
VITE_API_BASE_URL=http://localhost:8000/api
```

## Проверки

```bash
npm run build
npm run lint
```
