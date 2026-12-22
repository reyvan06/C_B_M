# Kalkulator CBM & Simulasi Muat Kontainer

Aplikasi web (React + Tailwind CSS + React Three Fiber) untuk menghitung kubikasi dan menyimulasikan
pemuatan kontainer 20GP, 20HC, 40GP, dan 40HC berisi box dan pipa, mode pallet maupun curah.

## Menjalankan

- StackBlitz: buka https://stackblitz.com/github/reyvan06/C_B_M
- Lokal: `npm install` lalu `npm run dev`
- Tes: `npm test` · Build: `npm run build`

## Struktur

```
src/
  lib/constants.js      ukuran kontainer, konstanta kayu pallet, input awal
  lib/packing.js        rumus pallet dan algoritma penempatan (tanpa React)
  lib/instructions.js   teks instruksi operator
  lib/scene.js          hasil packing -> primitif 3D per langkah muat
  components/           InputPanel, Dashboard, Scene3D, Instructions
tests/packing.test.js   tes rumus, contoh kasus, dan tabrakan antar muatan
```

## Aturan packing

- Batas tinggi muat = tinggi pintu (GP 228 cm, HC 258 cm), bisa diubah.
- Lebar diset 240 cm sesuai kebutuhan lapangan; lebar dalam kontainer standar umumnya sekitar 235 cm.
- Pipa curah disusun sarang lebah, satu deret sepanjang pipa (20 ft: 1 deret, 40 ft: 3 deret).
- Bundle pipa selalu membujur; pallet box boleh diputar 90°. Maksimal 2 tingkat.
- "Box di atas pipa": alas sekat di atas tiap deret, box curah di atasnya, sisanya di ruang belakang sesuai mode box.

## Batasan

Algoritmanya heuristik. Kapasitas sarang lebah adalah maksimum teoretis (perlu ganjal samping). Berat muatan,
titik berat, dan kekuatan pipa bawah menahan box tidak dihitung.
