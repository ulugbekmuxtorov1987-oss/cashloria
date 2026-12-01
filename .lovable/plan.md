# Tools sahifasining mobil versiyasi

Maqsad: telefonda (≈360px) Tools sahifasi kompyuter versiyasining kichraytirilgani kabi emas, balki qulay mobil ko‘rinishda ishlashi. Hisob-kitoblar, matnlar va funksiyalar o‘zgarmaydi.

## Nima qilinadi
1. **Sahifa sarlavhasi va kalkulyator kartalari** — mobilda kichikroq ichki bo‘shliqlar, kattaroq yozuvlar, kartalar bitta ustunda.
2. **Tez o‘tish menyusi** — sahifa tepasida gorizontal suriladigan "chip"lar (Byudjet, Jamg‘arma, Kredit, Qarz, Cash-flow, Zaxira fond) — kerakli kalkulyatorga darhol o‘tish.
3. **Kredit taqqoslash jadvali** — mobilda jadval o‘rniga A va B variantlar uchun ikkita karta (Oylik / Jami to‘lov / Jami xarajat).
4. **Qarz to‘lash jadvali** (hozir min-width 30rem, yon tomonga suriladi) — mobilda har bir qarz alohida karta ko‘rinishida.
5. **50/30/20 byudjet kategoriyalari** — 4 ustunli qator mobilda 2 qatorga bo‘linadi (nom tepada, summa va guruh pastda), o‘chirish tugmasi katta.
6. **Cash-flow qatorlari** — maydonlar mobilda to‘liq kenglikda, 2 qatorli joylashuv.
7. **Barcha maydon va tugmalar** — kamida 44px balandlik, raqamli klaviatura (inputMode="decimal"), iOS kattalashtirmasligi uchun 16px shrift.
8. **Tekshiruv** — 360px, 390px va desktopda skrinshotlar, gorizontal skroll yo‘qligi, qiymat o‘zgarganda natija qayta hisoblanishi; mavjud testlar ishga tushiriladi.

## Texnik tafsilotlar
- Faqat `src/routes/tools.tsx` (va kerak bo‘lsa simulators sahifasidagi shu kabi jadvallar emas — tegilmaydi).
- Tailwind breakpointlar: mobil `block sm:hidden` kartalar + `hidden sm:table` jadval; `grid-cols-[minmax(0,1fr)_auto]`, `min-w-0`.
- Formulalar (`money-tools.ts`) o‘zgarmaydi.
