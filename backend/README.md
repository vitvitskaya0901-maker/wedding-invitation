# Cloudflare Workers → Telegram

Сайт продолжает размещаться на GitHub Pages. Cloudflare нужен только для HTTPS API анкеты.

## Настройка
1. Создайте бота через @BotFather. Создайте закрытый тестовый чат и отдельный рабочий чат, добавьте бота и отправьте команду с упоминанием бота.
2. Получите ID чатов через официальный Bot API getUpdates (при активном webhook метод недоступен). Можно использовать PowerShell с локальным вводом секрета:
   ```powershell
   $secret = Read-Host 'Bot token' -AsSecureString
   $token = [System.Net.NetworkCredential]::new('', $secret).Password
   (Invoke-RestMethod -Uri "https://api.telegram.org/bot$token/getUpdates").result | ConvertTo-Json -Depth 10
   Remove-Variable token,secret
   ```
   Найдите message.chat.id нужного чата. Не пересылайте токен или необработанные результаты.
3. В Cloudflare Workers & Pages создайте Worker с импортом GitHub-репозитория. Для тестовой среды: имя wedding-rsvp-dev, production branch develop (это ветка рабочего проекта Cloudflare, не основного сайта), root directory backend/dev, build command пустой, deploy command npx wrangler@4 deploy. Выключите сборки других веток. Конфигурация уже содержит rate limit binding и метку DEV.
4. В Settings → Variables and Secrets добавьте runtime secrets TELEGRAM_BOT_TOKEN и TELEGRAM_CHAT_ID тестового чата. Не добавляйте их в build variables и репозиторий. Активируйте новую версию, если потребуется. 
5. Скопируйте реальный URL workers.dev и добавьте /rsvp в peony-config.js, rsvpEndpoints.dev. Отправьте вымышленную анкету с DEV, убедитесь в доставке сообщения с меткой ТЕСТ.
6. После согласования и слияния v2.1 в main создайте отдельный Worker wedding-rsvp-prod: branch main, root backend/prod, тот же deploy command, отдельный рабочий chat ID. Добавьте URL /rsvp в rsvpEndpoints.prod и перенесите настройку в main только после согласования. Не используйте production chat для тестирования.

Если GitHub импорт не подходит, конфиги можно развернуть Wrangler из соответствующих каталогов. Название Worker в Cloudflare должно совпадать с name конфигурации. Binding RSVP_LIMITER обязателен: без него отправка отключена. Namespace ID должен быть уникальным в аккаунте для каждого независимого лимита; при конфликте измените его. Rate limit 8 запросов/60 секунд по IP в каждой локации Cloudflare, CORS и honeypot уменьшают риск спама, но не гарантируют его отсутствие. При необходимости добавьте Turnstile. DEV и PROD имеют один origin GitHub Pages, поэтому CORS не изолирует их как зоны доверия; разделение обеспечивается отдельными URL, настройками Worker и чатами. Публичный endpoint не требует авторизации гостя. Не логируйте содержимое анкет. Возможны дубликаты при повторе после таймаута; хранение и идемпотентность не реализованы.

Официальные инструкции:
- https://developers.cloudflare.com/workers/ci-cd/builds/
- https://developers.cloudflare.com/workers/configuration/secrets/
- https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/
- https://core.telegram.org/bots/api
