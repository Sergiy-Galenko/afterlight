# Дані

У Phase 1 відсутні БД і міграції. Вкладка зберігає World у пам’яті. У localStorage залишаються лише lang (uk/en), sound (0–1), fx (on/off).

## Проєкт моделі PostgreSQL для Phase 3

| Сутність | Ключі та зв’язки |
|---|---|
| Account | UUID, унікальний ідентифікатор провайдера, роль |
| Realm | UUID, seed, версія симуляції |
| Character | UUID, accountId, realmId, позиція, характеристики, revision |
| InventorySlot | characterId + slot, itemId, кількість > 0, міцність |
| Structure | UUID, realmId, ownerId, координати, стан |
| LedgerEntry | UUID, унікальний ключ операції, characterId, валюта, зміна |
| QuestProgress | characterId + questId, етап і стан нагороди |

Зміни інвентарю та журналу обміну мають відбуватися в одній транзакції з контролем версії. Redis запланований для тимчасових сесій та лімітів.
