# Ігровий протокол

Socket.IO використовує шлях /socket.io на тому ж хості. Клієнт підключається через WebSocket. Після розриву треба повторно увійти.

| Подія | Напрямок | Зміст |
|---|---|---|
| rooms | сервер → клієнт | Публічні кімнати при підключенні. Код, кількість гравців, PvP, ліміт |
| join | клієнт → сервер | name, password або token, register, code, key, create, pvp, capacity |
| joined / reject | сервер → клієнт | Вхід до кімнати або код помилки |
| keys | клієнт → сервер | dx, dy, aim у радіанах, run, attack, guard. Введення протерміновується через 300 мс |
| action | клієнт → сервер | Space, KeyE, KeyF, KeyH, KeyR, KeyB або spawn |
| social | клієнт → сервер | mode, to та залежно від типу text, price чи signal |
| chat / voice | сервер → клієнт | Повідомлення або передача сигналізації WebRTC |
| frame | сервер → клієнт | Гравці, видимі вороги, здобич, стан маяка, особистий рюкзак, монети, вогнища, рейтинг, пропозиції та аукціони |

Режими повідомлень — room, near (до 250 одиниць), global, private, group. Команди friend, clan, revive, list, cancel, buy, auction, bid і voice використовують подію social. На час продажу сервер вилучає аптечку з рюкзака. Аукціон триває 30 секунд. Коли інший гравець перебиває ставку, попереднику повертаються монети.

## Налаштування Google
Передайте публічний VITE_GOOGLE_CLIENT_ID через середовище під час збірки й запуску сервера. Адреса гри має відповідати вебклієнту Google. Браузер отримує ID token через Google Identity Services. Сервер викликає verifyIdToken і зв'язує sub з іменем. Приватний ключ у frontend не потрібний. Див. [інструкцію Google щодо серверної перевірки](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token).

## Локальний контракт
Campaign.tick(input) оновлює світ, interact() виконує контекстну дію. craft(index) резервує матеріали. place() перевіряє клітинку. travel(zone, chunk) перемикає область. save() і Campaign.load(raw) працюють з JSON версії 2.
