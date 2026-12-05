# Cloudflare Workers → Telegram

GitHub Pages публикует main и develop. Обе страницы используют один рабочий API `wedding-rsvp-dev` и одну существующую Telegram-группу. Имя Worker сохранено для совместимости; создавать второй Worker, бота или чат не нужно.

## Действующая конфигурация
- Worker: wedding-rsvp-dev; production branch в Cloudflare: develop.
- Root directory: backend/dev; build command пустой; deploy command: npx wrangler@4 deploy.
- Runtime secrets: TELEGRAM_BOT_TOKEN и TELEGRAM_CHAT_ID существующей группы. Не менять их при обычной публикации; не хранить в GitHub или build variables.
- URL: https://wedding-rsvp-dev.vitvitskaya0901.workers.dev/rsvp, параметр rsvpEndpoint в peony-config.js.
- Конфигурация backend/dev/wrangler.jsonc сохраняет существующее имя, rate limit и переменную RSVP_STAGE для совместимости. Метка ТЕСТ больше не добавляется.
- Все ответы с обеих страниц поступают в один рабочий чат. Не отправляйте пробные анкеты без договорённости.
- Папка backend/prod больше не используется и не должна развёртываться.

Binding RSVP_LIMITER обязателен. Rate limit 8 запросов/60 секунд по IP в каждой локации Cloudflare, CORS и honeypot уменьшают риск спама, но не гарантируют его отсутствие. При необходимости добавьте Turnstile. Обе страницы имеют один origin и общий endpoint; изоляции тестовых и рабочих ответов больше нет. Публичный endpoint не требует авторизации гостя. Не логируйте содержимое анкет. Возможны дубликаты при повторе после таймаута; хранение и идемпотентность не реализованы.

Официальные инструкции:
- https://developers.cloudflare.com/workers/ci-cd/builds/
- https://developers.cloudflare.com/workers/configuration/secrets/
- https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/
- https://core.telegram.org/bots/api
