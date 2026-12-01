# HSK mainnet deploy — checklist (Rowan Trade)

Semua angka di bawah diukur langsung 2026-11-26 dari RPC resmi HSK Chain
(`https://mainnet.hsk.xyz`) dan receipt deploy testnet. Bukan perkiraan.

## 1. Biaya gas — angka pasti

| Item | Nilai | Sumber |
|---|---|---|
| Chain mainnet | 177 (`eth_chainId` → `0xb1`) | RPC `mainnet.hsk.xyz`, 26 Nov |
| Gas price mainnet saat cek | **500,001 gwei** (`0x746a61ca40`) | `eth_gasPrice`, 26 Nov |
| Gas terpakai deploy testnet | **932,995 gas** (receipt, status sukses, blok 36.110.991) | `eth_getTransactionReceipt` testnet, tx `0xd952ac…` |
| Biaya deploy @ gas price saat cek | **0,4665 HSK** | 932.995 × 500,001 gwei |
| Biaya deploy @ gas 2x (1.000 gwei) | **0,9330 HSK** | margin |
| Biaya deploy @ gas 3x (1.500 gwei) | **1,3995 HSK** | margin |
| Harga HSK saat cek | **$0,07718** | CoinGecko (`hashkey-ecopoints`), 26 Nov |
| Biaya deploy dalam USD | **~$0,036** @ harga saat cek | 0,4665 × $0,07718 |
| Buffer tes interaksi (200k gas @ 500 gwei) | **0,10 HSK** | buffer, bukan hasil ukur |

**Dana yang harus dikirim: 1,5 HSK** ke deployer
`0x2c4739cf4EFad9f356f85426eEDE0Ae1170996FF`.
Mencakup deploy bahkan saat gas naik 3x (1,40 HSK) + 0,10 HSK sisa untuk
tes interaksi. Dalam USD ≈ $0,12 pada harga saat cek.

**Status dana 26 Nov: 0 HSK.** Saldo deployer di mainnet dicek via
`eth_getBalance` → `0x0`. Dana belum ada — Haqi harus beli/kirim HSK dulu.
Beli HSK di exchange yang mendukung penarikan ke HSK Chain mainnet, kirim
1,5 HSK ke alamat deployer di atas. Jangan kirim dari jaringan lain
(Ethereum/BSC) — harus HSK Chain mainnet (chain 177).

**Status dana 1 Des 2026 ~22:40 WIB: 13,67 HSK masuk.** Haqi beli HSK di
MEXC (total Rp70.000 via TokoCrypto → USDT BEP20 → MEXC, beli 13,87 HSK @
~$0,08) lalu withdraw 13,87 HSK via network HASHKEY (fee 0,2 HSK) ke
deployer. Deploy memakai 0,4671 HSK; sisa ~13,2 HSK di deployer.

Catatan: gas price 500 gwei terlihat besar, tapi itu normal di HSK Chain
(Blockscout mencatat rata-rata fee 0,007 HSK/tx dalam 24 jam terakhir).
Jangan bandingkan dengan gwei Ethereum.

## 2. Checklist deploy

- [x] **Dana:** deployer mainnet memegang ≥ 1,5 HSK (cek ulang
      `eth_getBalance` sebelum jalan — skrip juga menolak kalau kurang).
      **SELESAI 1 Des ~22:40 WIB: 13,67 HSK.**
- [x] **Skrip:** `scripts/deploy-mainnet.js` — menolak chainId ≠ 177 dan
      saldo < 1,5 HSK. Perintah: `npm run deploy:mainnet`. (Perbaikan 1 Des:
      `getGasPrice()` tidak ada di ethers v6 → diganti `getFeeData()`.)
- [x] **Jalankan deploy** (hanya setelah go-ahead Haqi + dana masuk).
      **SELESAI 1 Des ~22:41 WIB.**
- [x] **Catat hasil:** alamat kontrak mainnet + tx hash + gas terpakai ke
      `deployments/hskMainnet.json` (skrip menulis otomatis). **SELESAI.**
- [x] **Cek di explorer:** https://hsk.blockscout.com/address/<alamat>
      (explorer resmi mainnet per docs.hskchain.net; `explorer.hskchain.net`
      mati saat dicek 26 Nov — jangan pakai itu). **SELESAI — status ok,
      blok 30896284, is_contract true.**
- [x] **Verifikasi source** di Blockscout:
      `POST https://hsk.blockscout.com/api?module=contract&action=verify`
      dengan source flattened (`npx hardhat flatten`), contractName
      `RowanTrade`, compiler `v0.8.24+commit.e11b9ed9`, optimizationUsed `1`,
      runs `200`, evmVersion `cancun`, licenseType `3` (MIT). Tanpa
      constructor args. Fallback: form verify di web explorer.
      (Pola yang sama dengan verifikasi testnet — lihat DEPLOY_NOTES.md §5.)
      **SELESAI 1 Des 22:46 WIB via form web explorer: "Contract source code
      verified (partial match)" — normal untuk flattened source. API v1
      jawab "Something went wrong", API v2 diblokir Cloudflare (403/1010).**
- [x] **Tes interaksi dasar di mainnet** (dari wallet deployer, gas kecil):
  1. `checkIn()` — 1x, cek event `CheckedIn` + streak terbaca.
  2. `openPosition("NVDA", entryPrice, 1000, 2000, 5000)` — 1 posisi
     paper-trade, cek `getPosition()` terbaca.
  3. `closePosition(id, exitPrice, 0)` — tutup manual, cek status.
  Catat tx hash tiap langkah di bawah.
  **SELESAI 1 Des ~22:43 WIB — ketiganya status 1 (lihat §3).**
- [ ] **Update SUBMIT_PACKAGE.md** dengan alamat + link explorer mainnet.

## 3. Hasil deploy (isi setelah jalan)

- Alamat kontrak mainnet: `0x6BC2B406d61CAcE26826c9E4C8F3cd7024Dda358` (sama
  dengan alamat testnet — deployer + nonce sama di kedua chain)
- Tx deploy: `0x7f4dc48b0b2f869d22b3ec05e1d1645b18a61d77083d5f305e8c8ab2706c07b1`
  (blok 30896284, status ok, 1 Des 2026 ~22:41 WIB)
- Gas terpakai mainnet: 932.995 (biaya 0,4671 HSK @ 500,001 gwei — sesuai
  hitungan 26 Nov: 0,4665 HSK)
- Link explorer: https://hsk.blockscout.com/address/0x6BC2B406d61CAcE26826c9E4C8F3cd7024Dda358
- Status verifikasi source: **TERVERIFIKASI 1 Des 22:46 WIB via form web
  explorer — "Contract source code verified (partial match)" (normal untuk
  flattened source): RowanTrade, v0.8.24+commit.e11b9ed9, cancun, MIT,
  optimization on, 200 runs.**
- Tx checkIn: `0x409c6fcfa99eb05d77c27fd11229a74c391b5f7955af4f2a42e1dd677182927d`
  (status 1, streak 1, totalCheckIns 1)
- Tx openPosition: `0xb6f44be626363cdf69dcc89627831f1eee6ba1c25aba9fa811ace9b26eba1132`
  (status 1, id 0, NVDA @ $157,50, size 1000 bps, SL 2000 / TP 5000)
- Tx closePosition: `0xb6fd84c149ad9bfddebeead7f04d4e1b5fefc0eb42783c2824b4d033559ee7cc`
  (status 1, Manual, exit $160,00, pnl +158 bps)
