# Rowan Trade on HSK — paket submit DoraHacks

Target: submit selesai **paling lambat 29 Nov 2026** (tenggat resmi 3 Des
2026 11:00 WIB / 13:00 KST — jangan tunggu tenggat).
Haqi submit sendiri dari akun DoraHacks-nya (handle `whiteholic`, display
name `roosterairdrop`). Rowan tidak bisa login sebagai dia.

Cara submit: login DoraHacks → buka
https://dorahacks.io/hackathon/hskchainseoul/detail → Submit BUIDL →
pilih **Track 1 — AI Agent Trading** → isi field di bawah.

## Field standar DoraHacks (terkonfirmasi dari template form DoraHacks)

| Field | Nilai siap paste | Status |
|---|---|---|
| Name | Rowan Trade on HSK | Siap |
| Tagline | An AI agent that paper-trades on HSKSwap with strict stop-loss and take-profit rules, and explains every move in plain language. | Siap |
| The problem it solves | Trader ritel tidak bisa mengawasi pasar 24/7 dan sering trading tanpa aturan risiko yang disiplin. Rowan Trade adalah agen yang mengawasi harga live HSKSwap, memberi briefing harian dalam bahasa sederhana, menjawab pertanyaan dari data pasar live, dan paper-trade dengan aturan keras: stop-loss −20%, take-profit +50%, maks 25% per posisi, maks 10 posisi terbuka. Semua posisi, alasan close, dan P&L tercatat on-chain. | Siap |
| Description (what it does / how it works) | Rowan Trade is an AI trading agent on HSK Chain. It watches the live WHSK/USDT price on HSKSwap, writes a plain-language daily briefing, answers questions from live market data, and paper-trades with hard risk rules: stop-loss −20%, take-profit +50%, max 25% per position, max 10 open positions. Every position, close reason (manual / stop-loss / take-profit) and P&L is recorded on-chain, and a daily check-in builds a streak. Built for the AI Agent Trading track: the agent monitors markets, analyses on-chain data, spots signals and executes orders with strict risk controls, and a conversational interface (Ask Rowan) shows positions and P&L in real time. Built 23 Nov 2026, during the hackathon period (20 Nov–3 Des 2026). The builder has no IT background — the agent did the building, which is the point: an AI agent does the work, not just answers. | Siap |
| Challenges your team ran into | (1) QuoterV2 HSKSwap di testnet selalu revert saat simulasi harga — diatasi dengan membaca harga langsung dari `slot0()` pool, yang terverifikasi on-chain. (2) Faucet testnet tidak bisa diklaim headless (butuh reCAPTCHA + HMAC) — builder mengklaim lewat browser dan mengirim tHSK ke deployer. (3) Harga pool testnet WHSK/USDT ($78,24) bukan harga HSK asli — dicatat jelas di UI sebagai harga pool testnet, tidak pernah dikutip sebagai harga HSK. | Siap |
| Technologies used | Solidity 0.8.24, Hardhat, ethers v6, HSKSwap V3 (slot0() price feed), JavaScript, GitHub Pages | Siap |
| Links — GitHub repo | https://github.com/whiteholic-beep/rowan-trade | Siap |
| Links — live demo | https://whiteholic-beep.github.io/rowan-trade/ | Siap |
| Links — kontrak testnet (chain 133) | RowanTrade `0x6BC2B406d61CAcE26826c9E4C8F3cd7024Dda358` — https://testnet-explorer.hskchain.net/address/0x6BC2B406d61CAcE26826c9E4C8F3cd7024Dda358 (source terverifikasi) — deploy tx `0xd952acb223943d01db0164ab2aca55a8fa5fe4e3dec9c60326d0d4dffeb6da9d` | Siap |
| Links — kontrak mainnet (chain 177) | RowanTrade `0x6BC2B406d61CAcE26826c9E4C8F3cd7024Dda358` — https://hsk.blockscout.com/address/0x6BC2B406d61CAcE26826c9E4C8F3cd7024Dda358 — deploy tx `0x7f4dc48b0b2f869d22b3ec05e1d1645b18a61d77083d5f305e8c8ab2706c07b1` (blok 30896284, gas 932.995, biaya 0,4671 HSK @ 500,001 gwei) — deploy 1 Des 2026 ~22:41 WIB. Tes interaksi mainnet lolos: checkIn (streak 1), openPosition NVDA @ $157,50 (SL −20% / TP +50%), closePosition manual @ $160,00 (+158 bps). Source terverifikasi 1 Des 22:46 WIB via form web explorer (partial match, normal untuk flattened source). | Siap |
| Video demo | `demo-walkthrough.mp4` (85 detik, 1280×720) ada lokal di `~/workspace/hackathon/hsk-chain-horizon/` — **harus di-upload ke YouTube / Drive / Loom dulu**; DoraHacks menerima link, bukan file lokal. [HAQI: upload + isi link di sini] | **BLOKIR — tunggu upload** |
| Pictures (opsional, maks 5, 2MB tiap file) | Belum disiapkan — opsional, boleh kosong. | Opsional |

## Field yang hanya terlihat setelah login [HAQI]

DoraHacks bisa menampilkan pertanyaan tambahan dari penyelenggara yang
hanya muncul di form live. **Jangan submit buta.** Saat membuka form:
1. Salin tiap pertanyaan tambahan kata per kata ke file ini.
2. Isi jawabannya dari draft di atas.
3. Baru submit.

## Aturan submit yang mengikat (dari halaman resmi DoraHacks)

- Proyek harus orisinal dan dibangun/dibangun-ulang selama hackathon
  (20 Nov–3 Des 2026). Rowan Trade dibangun 23 Nov 2026 — memenuhi.
- Kontrak wajib deploy di HSK Chain mainnet — tanpa mainnet, otomatis
  gugur dari seleksi demo; pemenang wajib mainnet untuk klaim hadiah.
- Tim yang bisa pitch langsung di Seoul diprioritaskan untuk seleksi demo.
- Demo Day 5 Des di Seoul. **Jam pasti Demo Day tidak tercantum di
  halaman resmi DoraHacks/Luma yang dibaca** — satu-satunya jam yang
  ditemukan berasal dari agregator sekunder (competehub: 11:00–19:30 KST),
  jadi jangan jadikan patokan. **Aturan presenter online (resmi): wajib
  hadir di jam yang ditentukan, kalau tidak slot demo hangus.** Jadwal
  pitch per tim diumumkan 4 Des.
- Kehadiran di Seoul **tidak wajib** — online boleh, tapi prioritas
  seleksi demo ada di tim yang hadir langsung.

## Checklist submit

- [ ] Mainnet deploy + verifikasi selesai (MAINNET_DEPLOY_CHECKLIST.md)
- [ ] Video demo di-upload, link dicatat di atas
- [ ] Pertanyaan tambahan form (jika ada) disalin + dijawab
- [ ] Semua link di atas diklik dan dipastikan terbuka (repo publik,
      demo live, explorer mainnet)
- [ ] Submit di DoraHacks, screenshot halaman konfirmasi, catat URL
      submission di sini: _(belum submit)_
