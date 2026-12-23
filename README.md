# tabrik404

Charos uchun 24-dekabrga tayyorlangan do‘stona tabrik. Tortdagi shamlarni bosib o‘chirish, 3D gullarni aylantirish, 24 ta tilakdan birini rasmga saqlash va maktubni ochish mumkin.

Sahifa dastlab o‘zbekcha ochiladi. Yuqoridagi `EN` yoki `UZ` tugmasi tilni almashtiradi. Brauzer tanlovni eslab qoladi. Tabriknoma ham tanlangan tilda saqlanadi.

Telefonda sahifani yuqoriga yoki pastga suring. Gulni aylantirish uchun gul ustida, tilakni almashtirish uchun esa matn ustida barmog‘ingizni yon tomonga suring.

## Vercel

Vercel’da `zhamlconsepts/tabrik404` repozitoriyasining `main` tarmog‘ini import qiling. Root Directory qiymatini loyiha ildizida (`./`) qoldiring. `vercel.json` faylida Framework Preset uchun `Other`, Output Directory uchun `dist` belgilangan. Tayyor statik fayllar repozitoriyada. Qo‘shimcha build buyrug‘i yoki muhit o‘zgaruvchilari kerak emas.

## Mahalliy ko‘rish

Loyiha ildizida `python -m http.server 4193 --bind 127.0.0.1 --directory dist` buyrug‘ini ishga tushiring. Brauzerda [saytni oching](http://127.0.0.1:4193/). Tabriknomani saqlash uchun sahifani HTTP yoki HTTPS orqali ochish kerak.

## Fayllar

- `dist/index.html` ichida tabrik va birinchi tilak joylashgan.
- `dist/surprise.js` til tanlovi, ikki tildagi tilaklar, shamlar, musiqa va animatsiyalarni boshqaradi.
- `dist/postcard.js` tanlangan tilakni brauzerda 1080 × 1600 PNG shaklida tayyorlaydi.
- `flowers.src.js` 3D sahna manba kodi. Sayt uning Three.js bilan yig‘ilgan `dist/three/garden.js` nusxasidan foydalanadi.
- `dist/media` ichida tasvirlar va navbat bilan takrorlanadigan uchta kuy bor. Musiqa tugmasini yoki tabrikning o‘zini bosganda musiqa boshlanadi.
