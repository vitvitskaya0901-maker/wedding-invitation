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

## Диагностика v2.3.13

- Форма передаёт случайный технический rid в query string (не персональные данные); старый Worker игнорирует параметр. OPTIONS и POST можно сопоставить по URL/rid; новые структурированные события содержат requestId. Код на экране и отчёт можно скопировать. Отчёт не включает ответы, IP, токены или URL с данными пользователя. Запрос проверки GET /rsvp?probe=1&rid=... не отправляет анкету, не проверяет Telegram и не расходует лимит POST. Старый Worker может ответить 405 — это подтверждает доступность HTTP.
- В Observability найдите ID из отчёта, раскройте RSVP_RECEIVED, RSVP_VALIDATED, RSVP_TELEGRAM_START, RSVP_TELEGRAM_RESULT, RSVP_RESPONSE. В старом Worker ищите rid в invocation URL. Сопоставьте UTC, статус и telegramMessageId при успешной доставке. Если нет OPTIONS/POST, проверьте фильтры, выборку, сеть, DNS, браузер и доступность workers.dev. Отсутствие лога не доказывает конкретную сетевую причину.
- NET_NO_RESPONSE не различает DNS, CORS, блокировку и разрыв связи; CLIENT_TIMEOUT означает превышение клиентского ожидания; RESPONSE_INVALID — непонятный ответ. HTTP_502 может означать неопределённую доставку. Повторять автоматически нельзя. Проверка соединения не доказывает, что POST или Telegram работают.
- Observability включён в backend/dev/wrangler.jsonc (100% sampling, invocation logs и persistence). Автоматические invocation logs Cloudflare могут содержать IP/headers; ограничьте доступ, сроки хранения и скрывайте их перед передачей. Не включайте запись тел запросов, токенов или ответов гостей.
- Worker общий для DEV и PROD и может автоматически обновиться при push develop; код совместим со старой формой и сохраняет действующие секреты, CORS, лимит и формат Telegram-сообщений. Проверьте Cloudflare Deployments отдельно от GitHub Pages. Не отправляйте реальные пробные анкеты без согласования. Долговременное хранение анкет/идемпотентность и резервный API не реализованы.

## Клиентские события v2.3.14

- POST /diagnostics принимает не более шести технических событий (до 4096 байт), text/plain для простой CORS-передачи. Origin строго ограничен; отдельный ключ diag:IP в существующем rate-limit binding не расходует лимит отправки анкет. Схема проверяется и логируются только разрешённые поля, а не произвольное тело запроса. События клиента не являются доказательством доставки и помечены browser_unverified.
- START и FINISH передаются автоматически, связь по requestId. Сбои отмечены console.error. Очередь sessionStorage: до 12 событий, 30 минут, до 3 попыток, ограниченный повтор при доступной сети. Никаких ответов анкет в очереди; повторяется только диагностика, никогда не сама анкета. При закрытии вкладки или длительной недоступности Cloudflare доставка диагностики не гарантируется. Отчёт и кнопка копирования сохранены как резерв.
- Подробное объяснение причины и исходные технические поля доступны гостю; NET_NO_RESPONSE не различает DNS, CORS и блокировку. Не отправляйте токены и персональные данные в логи. Worker общий; проверьте отдельный деплой Cloudflare.

## Единое представление логов v2.3.15

- Все собственные события RSVP содержат `message` (название, код, HTTP и длительность при наличии), `level`, `component` (CLIENT / WORKER / TELEGRAM), `operation` (SUBMIT / PROBE / OTHER), `requestId`, `httpStatus` и `durationMs`. Для OPTIONS operation=SUBMIT. Старые поля `http`, `status`, `telegramStatus`, `clientElapsedMs`, `elapsedMs`, `reportedWorker` сохранены. HTTP относится к указанному компоненту; длительность WORKER/TELEGRAM — накопленное время от входа в Worker, CLIENT — ожидание браузера. Null означает, что измерение или статус отсутствуют. Исторические записи не меняются.
- INFO: обычные события, успешные операции и штатный GET /favicon.ico с 404; WARN: отклонённые запросы 4xx, валидация, rate limit, неизвестный путь; ERROR: 5xx, ошибки Telegram, тайм-ауты и ошибки браузера без подтверждения. Код PATH_NOT_FOUND и HTTP 404 сохраняются. Уровень определяется через console.info / console.warn / console.error. Клиентские события по-прежнему browser_unverified.
- Для сохранённого запроса Observability отфильтруйте service=wedding-rsvp-dev и наличие собственного поля event, добавьте message, level, component, operation, requestId, httpStatus, durationMs, code и clientVersion/workerVersion. Старые события могут не иметь новых полей. Invocation logs продолжают собираться отдельно.
- Изменён формат журналов, а не контракт /rsvp или /diagnostics, лимиты, тайм-ауты, схема анкеты или интеграция Telegram. Предыдущие версии клиента совместимы. Cloudflare автоматически развёртывает общий Worker из develop при настроенной интеграции; подтверждение активной версии производится отдельно.

## Сквозной идентификатор в таблице v2.3.16

- Все собственные события получают отдельное поле `rsvpId`, равное полному существующему `requestId`. Системное `$metadata.requestId` остаётся отдельным идентификатором HTTP-вызова. В начале `message` отображаются первые 8 символов сквозного ID: `[0d86f656] CLIENT_SUBMIT_FINISHED | DELIVERED | HTTP 200 | 662 ms` (пример). Для точного сопоставления используйте полный rsvpId, поскольку короткие префиксы могут совпасть.
- В Observability выберите Fields → rsvpId, если требуется отдельный столбец. Если интерфейс не предлагает поле, ID всё равно виден в Message; полный ID доступен в JSON события. Сохранённые запросы по requestId продолжают работать, исторические события не переписываются.
- ID относится к отдельной попытке или проверке, не к личности и не к устройству. Сайт v2.3.13–2.3.15 уже передаёт этот ID; обновлённый общий Worker формирует новые поля и для старых клиентов, которые передают rid. У клиентов без rid автоматически созданные серверные ID относятся к отдельному вызову.
- Формат логов изменён без изменений HTTP-контракта (кроме номера версии), логики отправки, CORS, лимитов, тайм-аутов и интеграции Telegram. Session ID / Visitor ID не добавлены.
