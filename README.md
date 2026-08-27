# Smart Call System v2

Chaqiruv tugmalarini vazifaga aylantiradigan tizimning ikkinchi versiyasi — soddaroq va yengilroq.

Birinchi versiya MQTT broker bilan ishlar edi va 40 mingdan ortiq qator koddan iborat edi. Bu versiyada ortiqchasi olib tashlangan: aloqa Socket.io orqali, kod 1600 qatorga tushgan, chaqiruvlar tarixi alohida jadvalga chiqarilgan.

**Sahifa:** [abduazizbobomalikovnode.github.io/system-smart-call-v2/](https://abduazizbobomalikovnode.github.io/system-smart-call-v2/)

> Birinchi versiya: [smart-call-servise](https://github.com/AbduazizBobomalikovNode/smart-call-servise)

---

## Nega ikkinchi versiya

Birinchi versiyada har bir qurilma MQTT topic'iga biriktirilardi va shu sababli ishga tushirish uchun alohida broker kerak edi. Amalda esa ko'p holatda qurilma to'g'ridan-to'g'ri serverga ulansa yetarli — broker qatlami ortiqcha murakkablik keltirardi.

Ikkinchi versiya shundan kelib chiqadi:

| | v1 | v2 |
|---|---|---|
| Aloqa | MQTT broker orqali | Socket.io, to'g'ridan-to'g'ri |
| Kod hajmi | ~40 000 qator | ~1 600 qator |
| Chaqiruvlar tarixi | `ring` jadvali | alohida `history` moduli |
| Sozlama | kodda | `config` paketi orqali |

## Nima qiladi

- **Chaqiruvni qabul qiladi** va vazifa ochadi
- **Rolga qarab taqsimlaydi** — kim javob berishi rollar orqali aniqlanadi
- **Tarixni yuritadi** — har chaqiruv va uning holati yozib boriladi
- **Real vaqtda ko'rsatadi** — Socket.io orqali panelga darhol uzatiladi

## Qanday ishlaydi

```
Qurilma ──Socket.io──►  Server (Express)
                             │
                             ├─► vazifa ochiladi     (task)
                             ├─► xodim topiladi      (role)
                             └─► tarixga yoziladi    (history)
```

## O'rnatish

```bash
git clone https://github.com/AbduazizBobomalikovNode/system-smart-call-v2.git
cd system-smart-call-v2
npm install

cp .env.example .env
npm start
```

Kerak bo'ladi: Node.js 16+ va MongoDB.

## Environment

Sozlamalar `config` paketi orqali o'qiladi. Qiymatlar `.env` dan keladi — `config/custom-environment-variables.json` ularni bog'lab turadi.

| O'zgaruvchi | Nima uchun |
|---|---|
| `URL_MONGO` | MongoDB ulanish satri |
| `JWT_MY_KEY` | Token imzolash kaliti. Yangi qiymat: `openssl rand -base64 32` |
| `PORT` | Server porti (standart 4000) |
| `TZ` | Vaqt mintaqasi, masalan `Asia/Tashkent` |

## Tuzilma

```
index.js         server, Socket.io
config/          sozlamalar (default, production, env bog'lanishi)
routers/         auth, device, history, role, task, user
db/              MongoDB ulanishi va jadval funksiyalari
middlewire/      JWT tekshiruvi
resurs/          yordamchi funksiyalar va validatsiya
```

## Texnologiyalar

Node.js · Express · Socket.io · MongoDB · JWT · Joi · config
