📖 **Batafsil maqola (o'zbekcha):** [Smart Call: jadvalni brauzerda yozasiz, qo‘ng‘iroqni ESP32 chaladi](https://blog.abdusoft.uz/smart-call-iot-qongiroq-tizimi)

<div align="center">

<img src="docs/media/hero.svg" alt="Smart Call System v2: maktab qo'ng'irog'i uchun yengil server, ESP8266 va Socket.io" width="900">

**Maktab qo'ng'irog'i uchun yengil server. ESP8266 qurilmalar jadvalni HTTP orqali oladi, panel esa Socket.io orqali qo'ng'iroqni shu zahoti chaldiradi.**

![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-0f1b2d)
![Socket.io](https://img.shields.io/badge/Socket.io-4-010101?logo=socketdotio&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-driver%206-47A248?logo=mongodb&logoColor=white)
![Tests](https://img.shields.io/badge/npm%20test-6%2F6-14b8a6)

[Qanday ishlaydi](#qanday-ishlaydi) · [Qurilma protokoli](#qurilma-protokoli) · [O'rnatish](#ornatish) · [Simulyator](#qurilma-simulyatori) · [API](#rest-api)

</div>

---

## Qanday ishlaydi

<img src="docs/media/flow.svg" alt="Arxitektura: panel Socket.io orqali serverga rington yuboradi, ESP8266 har necha soniyada POST / bilan so'raydi va true javobini olsa qo'ng'iroq chaladi; jadval MongoDB dan /update orqali keladi" width="900">

1. Jadval MongoDB'da saqlanadi. Har bir yozuv bitta qurilmaga bog'langan: hafta kuni va vaqt (`1:08:30` — dushanba, 08:30).
2. Server jadvalni har 5 soniyada xotiraga yuklaydi. Bu ikkita so'rov bilan bajariladi: biri qurilmalar, biri jadval uchun.
3. ESP8266 har necha soniyada `POST /` ga o'z tokenini yuboradi. Server javobi qurilmaga nima qilishni aytadi: qo'ng'iroq chalish, jadvalni yangilash, Wi-Fi sozlamasini qayta olish yoki hech narsa qilmaslik.
4. Panel Socket.io orqali `rington` hodisasini yuboradi. Server o'sha tokenni bir soniyaga "chalinsin" deb belgilaydi, va qurilma navbatdagi so'rovida `"true"` javobini oladi.

### Ishlayotganini ko'ring

<img src="docs/media/demo.gif" alt="Terminal: ikkita qurilma simulyatori serverdan jadval oladi, panel A-sinf qurilmasiga rington yuboradi, A-sinf RING! chiqaradi, B-sinf esa bo'sh qoladi" width="800">

> [!NOTE]
> Bu yozuv qo'lda yasalgan emas. Bu haqiqiy server, bir martalik MongoDB konteyneri va `scripts/simulate-device.js` ning vaqt tamg'alari bilan olingan chiqishi. Tokenlar va sinf nomlari demo uchun o'ylab topilgan.

## Qurilma protokoli

Qurilmaga qaraydigan endpointlar autentifikatsiyasiz ishlaydi va qurilma faqat o'z tokenini yuboradi. Javoblar oddiy matn bo'lib, ESP8266 da oson tahlil qilinadi.

| So'rov | Tana | Javob |
|---|---|---|
| `POST /` | `{"token": "…"}` | `"true"` — hozir chal · `"update"` — jadvalni qayta ol · `"new_password"` — Wi-Fi sozlamasini qayta ol · `"sever ishlamoqada"` — hech narsa yo'q |
| `POST /update` | `{"token": "…"}` | JSON massiv: `["1:08:30","1:09:15","2:08:30"]` (`kun:soat:daqiqa`). Noma'lum tokenga `[]` |
| `POST /update/password` | `{"token": "…"}` | `wifi_login;wifi_password` |
| `GET /time` | — | `{"time": <epoch ms>}`, qurilma soatini moslash uchun |

Socket.io (panel tomoni): `rington` hodisasi, `{ "deviceToken": "…", "text": "c" }`.

### Optimizatsiyada nima o'zgardi

Protokol bayt darajasida o'zgarmadi: bir xil holatlarda yo'llar, javob matnlari va JSON shakli oldingidek. Bu eski va yangi server javoblarini bir xil ma'lumotda solishtirib tekshirildi (19 qadam, hammasi bir xil). Shuning uchun proshivkani yangilash shart emas.

| | Oldin | Hozir |
|---|---|---|
| Har 5 soniyadagi DB so'rovlari | 1 + qurilmalar soni (53 qurilmada 54 ta) | doim 2 ta |
| `"update"` / `"new_password"` buyrug'i | Bitta global bayroq: buyruqni birinchi so'ragan qurilma olardi, keragi esa olmasdi | Har bir qurilma uchun alohida; buyruqni aynan kerakli qurilma bir marta oladi |
| Yangilash kutilayotganda noma'lum token | Server yiqilardi (`TypeError`) | Bo'sh javob, server ishlashda davom etadi |
| Jadval yangilanayotganda | `/update` bir lahzaga `[]` qaytarishi mumkin edi | Jadval bir martada almashtiriladi |
| Baza ulanishi | `setTimeout(…, 100)` bilan "kutish" | Ulanish va birinchi yuklash `listen` dan oldin tugaydi |
| `routers/auth.js` | Har 100 ms da yangi taymer qo'shilib borardi | Olib tashlandi |
| Login | So'rov tanasini va foydalanuvchi parolini logga yozardi; obyekt ko'rinishidagi qiymatni qabul qilardi | Log yo'q, faqat matn qabul qilinadi |
| Async xatolar | Ushlanmagan rad etish jarayonni to'xtatishi mumkin edi | Barcha routerlar `middlewire/async.js` orqali, 500 bilan javob beradi |
| Vaqt mintaqasi | Server ishga tushgandan keyin o'rnatilardi | Eng boshida, config'dan |

> [!IMPORTANT]
> Ataylab qilingan o'zgarish: `/update` ga `"reflash"` yoki `"new_password"` yuborilsa, oldin faqat birinchi so'ragan qurilma buyruqni olardi. Endi barcha ma'lum qurilmalar uni bir martadan oladi.

## O'rnatish

Kerak: **Node.js 18+** va **MongoDB**.

```bash
git clone https://github.com/AbduazizBobomalikovNode/System-smart-call-v2.git
cd System-smart-call-v2
npm ci

cp .env.example .env     # qiymatlarni to'ldiring
npm start                # http://localhost:4000
```

Sozlamalar `config` paketi orqali o'qiladi: `.env` dagi qiymatlar `config/custom-environment-variables.json` orqali bog'lanadi.

| O'zgaruvchi | Nima uchun |
|---|---|
| `URL_MONGO` | MongoDB ulanish satri |
| `JWT_MY_KEY` | API tokenlarini imzolash kaliti. Yangi qiymat: `openssl rand -base64 32` |
| `PORT` | Server porti (standart `4000`) |
| `TZ` | Vaqt mintaqasi (standart `Asia/Tashkent`). Jadval shu vaqt bo'yicha ishlaydi |

Server ishga tushganda kerakli indekslarni o'zi yaratadi (`device.token`, `task.iddevice/day/time` va boshqalar).

### Testlar

```bash
npm test
```

`node:test` bilan 6 ta integratsion test. Ular haqiqiy HTTP server va Socket.io klientiga qarshi, lekin soxta (xotiradagi) baza bilan ishlaydi, shuning uchun MongoDB kerak emas. Tekshiriladi: jadval formati, rington faqat kerakli qurilmaga borishi, qurilmaga xos `update`, noma'lum token, `new_password` oqimi va `/update/password`.

## Qurilma simulyatori

Haqiqiy plata bo'lmasa ham protokolni sinash mumkin:

```bash
# qurilma: har soniyada so'raydi, jadval va buyruqlarni chiqaradi
node scripts/simulate-device.js --url http://localhost:4000 --token <qurilma-tokeni> --name A-sinf --interval 1000

# panel: shu qurilmani hozir chaldirish (Socket.io)
node scripts/simulate-device.js --url http://localhost:4000 --ring <qurilma-tokeni>
```

`--duration <soniya>` berilsa simulyator shuncha vaqtdan keyin to'xtaydi. Yuqoridagi GIF aynan shu buyruqlar bilan yozilgan.

## REST API

Barcha `/api/*` yo'llari (login'dan tashqari) `x-web-token` sarlavhasida JWT talab qiladi. Token `POST /api/auth/login` (`{login, password}`) javobining shu sarlavhasida qaytadi.

| Prefiks | Yo'llar |
|---|---|
| `/api/device` | `get/all`, `get/device/:id`, `add`, `update/:id`, `delete/:id` |
| `/api/task` | `get/all`, `get/task/:id`, `get/user/:id`, `get/device/:id`, `get/device/token/:token`, `add`, `update/:id`, `delete/:id` |
| `/api/user` | `get/all`, `get/user/:id`, `get/role/:id`, `get/device/:id`, `add`, `update/:id`, `delete/:id` |
| `/api/role` | `get/all`, `get/role/:id`, `add`, `update/:id`, `delete/:id` |
| `/api/history` | `get/all`, `get/history/:id`, `get/device/:id`, `add`, `update/:id`, `delete/:id` |

## Ma'lumot modeli

| Kolleksiya | Maydonlar |
|---|---|
| `device` | `name`, `token`, `update`, `wifi_update`, `wifi_login`, `wifi_password` |
| `task` | Jadval yozuvi: `name`, `day` (hafta kuni), `time`, `iddevice`, `is_disabled` |
| `user` | `login`, `password`, `phone`, `iddevice`, `idrole` |
| `role` | `name`, `licence` |
| `history` | `date`, `type`, `iddevice` |

## Loyiha tuzilishi

```
index.js                    qurilma protokoli, Socket.io, jadval keshi (createServer)
db/mongodb.js               getDb(): bitta ulanish, indekslar
db/tables/                  kolleksiya funksiyalari
routers/                    /api/* CRUD va login
middlewire/auth.js          JWT tekshiruvi (x-web-token)
middlewire/async.js         async xatolarni Express'ga uzatish
resurs/validate/            Joi sxemalari
config/                     config paketi sozlamalari
scripts/simulate-device.js  qurilma va panel simulyatori
test/protocol.test.js       protokol testlari
docs/media/                 README animatsiyalari
```

## Xavfsizlik eslatmalari

Quyidagilar protokolni yoki proshivkani o'zgartirishni talab qiladi, shuning uchun hozircha **o'zgartirilmagan**. Serverni internetga ochishdan oldin hal qilish kerak:

- Qurilma endpointlarida autentifikatsiya yo'q: tokenni bilgan har kim jadvalni va Wi-Fi sozlamasini o'qiy oladi. Qurilmaga xos maxfiy kalit yoki HMAC kerak.
- `/update` ga `"reflash"` yoki `"new_password"` yuborib, istalgan kishi barcha qurilmalarga buyruq bera oladi.
- `/update/password` noma'lum tokenga standart Wi-Fi login va parolini qaytaradi.
- Socket.io CORS `*`, `rington` hodisasi esa autentifikatsiyasiz.
- Parollar ochiq matnda saqlanadi va JWT ichiga tushadi. `GET /api/user/get/all` ularni qaytaradi.

## Cheklovlar

- Qurilmaga `"update"` bayrog'ini faqat yangi jadval yozuvi (`task/add`) qo'yadi. Yozuv o'zgartirilsa yoki o'chirilsa, qurilma buni keyingi `"reflash"` gacha bilmaydi.
- `routers/device.js` dagi `update/:id` takrorlanish tekshiruvi qurilmaning o'z nomi va tokenini ham "band" deb hisoblaydi.
- `*/get/all` yo'llarida sahifalash yo'q.
- `device.wifi_update` maydoni kodda o'qilmaydi.
- Proshivka bu repoda yo'q. Protokol server kodi va simulyator orqali hujjatlashtirilgan.

## Bog'liq loyihalar

- [smart-call-servise](https://github.com/AbduazizBobomalikovNode/smart-call-servise) — birinchi versiya: Pug veb-panel, jadval qurilmaga MQTT broker orqali yuboriladi.
- [broker](https://github.com/AbduazizBobomalikovNode/broker) — v1 ishlatadigan MQTT broker.

## Muallif

**Bobomalikov Abduaziz** — [@AbduazizBobomalikovNode](https://github.com/AbduazizBobomalikovNode)

Texnologiyalar: Node.js · Express · Socket.io · MongoDB · JWT · Joi · config
