# Kalkulator CBM & Simulasi Muat Kontainer

Aplikasi web (React + Tailwind CSS + React Three Fiber) untuk menghitung kubikasi dan menyimulasikan
pemuatan kontainer 20 ft, 40 ft, dan 40 ft HC berisi box dan pipa, mode pallet maupun curah.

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

- Pallet pipa selalu membujur; pallet box boleh diputar 90° jika orientasi normal tidak muat.
- Diisi dari dinding depan ke pintu, maksimal 2 tingkat pallet. Pallet pipa tidak ditaruh di atas pallet box.
- Pallet box dengan lapisan teratas tidak penuh tidak ditumpuki.
- Muatan curah mengisi ruang tersisa dengan alas rata, termasuk di atas pallet yang stackable.
- Dua urutan (pipa dulu / box dulu) dicoba, yang memuat paling banyak dipakai.

## Batasan

Algoritmanya heuristik, jadi belum tentu susunan paling optimal. Berat muatan (payload) dan titik berat
tidak dihitung. Tinggi bukaan pintu aktual umumnya lebih rendah dari tinggi dalam (±228 cm pada kontainer
standar); isi "Batas tinggi muat" sesuai kontainer yang dipakai.

## Lebar kontainer

Lebar diset 240 cm sesuai kebutuhan lapangan, sehingga pipa Ø 16 cm muat 15 batang per tingkat tanpa sisa.
Lebar dalam kontainer standar umumnya sekitar 235 cm: ukur kontainer dan diameter pipa aktual sebelum stuffing.
Ubah nilai `width` di `src/lib/constants.js` bila perlu.
