# Custom Features & Modifications - GenflowAi

Dokumentasi fitur custom, perbaikan (fixes), dan penyesuaian (adjustments) yang ditambahkan pada project ini (di luar upstream 9Router original).

---

## 🚀 Custom Features

### 1. Allowed Model per API Key

**Status:** 🗑️ Removed (v0.5.99 migration) — digantikan oleh **upstream Per-Key Access Control**

Fitur ini sudah dihapus penuh dari codebase custom dan digantikan sistem resmi upstream yang setara (`d8c585fb`, ada sejak upstream v0.5.99): kolom `accessRestricted`/`accessAllow` di tabel `apiKeys`, UI **KeyAccessControls** di halaman Endpoint, dan gate `enforceKeyAccess` di seluruh handler `/v1/*` (chat, embeddings, STT, TTS, image, search, video, systemone).

#### Perbedaan Perilaku yang Perlu Diketahui

| Aspek | Custom lama (dihapus) | Upstream (aktif) |
|-------|----------------------|------------------|
| Pattern | Wildcard `*`, `provider/*`, `__none__` | Exact list combo/model saja |
| Key unrestricted | `allowedModels: []` | `restricted: false` |
| Response ditolak | 404 "Model not found" | 403 "not allowed to use model" |
| Model baru dari provider | Otomatis tercakup oleh `provider/*` | Harus ditambahkan manual ke allow list |

#### Migrasi Data Key `Fandy`

Pattern lama `["ag/*","kr/*","inf/*"]` dikonversi menjadi exact allow list di `access.allow` (restricted = true). Isi konkritnya diambil dari `/v1/models` pada saat migrasi. Key lain yang `allowedModels`-nya kosong tidak perlu tindakan apa pun — keduanya unrestricted secara default.

Kolom `allowedModels` tetap ada di database (tidak dihapus) sebagai arsip historis dan tidak lagi dibaca oleh kode.

#### File yang Dikembalikan ke Upstream

- `src/sse/handlers/chat.js`, `src/sse/services/model.js`
- `src/app/api/v1/models/route.js`, `src/app/api/v1/models/[...model]/route.js`, `src/app/api/v1beta/models/route.js`
- `src/app/api/keys/route.js`, `src/app/api/keys/[id]/route.js`
- `src/lib/db/repos/apiKeysRepo.js`, `src/lib/db/schema.js`
- `src/shared/components/ModelSelectModal.js`, `src/shared/components/index.js`

#### File yang Dihapus

- `src/lib/modelMatcher.js`, `src/shared/components/DualColumnModelPicker.js`, `src/shared/components/ApiKeyModelAccessModal.js`
- `src/shared/hooks/useModelGrouping.js`, `src/lib/db/migrations/002-add-allowed-models.js`
- `src/app/api/models/available/route.js`
- `tests/unit/allowed-models-backend.test.js`, `tests/unit/chat-allowed-models-capacity.test.js`

Catatan: filter `allowedModelsFilter` di seluruh ToolCard dashboard (Claude, Codex, Hermes, Cowork, dll.) juga dihapus — seleksi model di dashboard kini sepenuhnya mengikuti perilaku upstream.
### 2. Test All Models (Sequential Provider Model Testing)

**Status:** ✅ Implemented

Tombol "Test All" pada halaman Provider Detail untuk mengetes semua model secara otomatis dan bergantian.

| Fitur | Deskripsi |
|-------|-----------|
| **Sequential Testing** | Model dites satu per satu secara berurutan |
| **2-Second Delay** | Jeda 2 detik setelah setiap test selesai |
| **Visual Progress** | Icon spin, queue border, dan counter model |
| **Abort Button** | Tombol berubah menjadi "Stop" saat testing |
| **Result Indicators** | ✅ OK, ❌ Error, ⏳ Queue |

#### File yang Dimodifikasi

`src/app/(dashboard)/dashboard/providers/[id]/CompatibleModelsSection.js`

---

### 3. Quota Auto-Ping untuk Antigravity

**Status:** ✅ Implemented

Auto-ping Antigravity menggunakan alternating model Gemini dan Claude, sliding-window detection, scheduler state tracking, payload minimal, serta kontrol dashboard.

#### File yang Dimodifikasi

- `src/shared/constants/config.js`
- `src/shared/services/quotaAutoPing.js`
- `src/shared/services/initializeApp.js`
- `src/app/api/settings/route.js`
- `src/app/(dashboard)/dashboard/providers/[id]/page.js`
- `src/app/(dashboard)/dashboard/usage/components/ProviderLimits/index.js`
- `tests/unit/quota-auto-ping.test.js`

---

## 🛠️ Custom Fixes & Adjustments

### 1. Toggle Disable/Enable untuk noAuth Providers

**Status:** ✅ Implemented

Provider noAuth seperti Mimo Code Free dan OpenCode Free dapat di-enable/disable, disimpan menggunakan dummy connection, difilter di UI/model picker/API, serta diblokir di runtime. Semua pengecekan SQLite `0` dan `false` ditangani sebagai nonaktif.

#### File yang Dimodifikasi

Implementasi tersebar pada provider page, provider API, `/v1/models`, auth service, model picker, dashboard tools, Basic Chat, MITM, media providers, Usage, translator, dan initialization service.

---

### 2. cURL Test Section di Endpoint Page

**Status:** ✅ Implemented

Endpoint page menyediakan generator dan runner cURL untuk `/v1/models` serta `/v1/chat/completions`, API key selector, model picker, copy command, dan response preview.

#### File yang Dimodifikasi

`src/app/(dashboard)/dashboard/endpoint/EndpointPageClient.js`

---

### 3. Dynamic Model Fetch Suppression untuk Compatible Providers

**Status:** ✅ Implemented

Jika compatible provider sudah mempunyai `customModels` di 9Router, endpoint `/v1/models` tidak lagi melakukan auto-fetch ke upstream `/models` yang dapat mengembalikan model provider yang tidak dipilih user.

#### File yang Dimodifikasi

`src/app/api/v1/models/route.js`

---

### 4. Disabled Model Filtering dengan Provider ID Fallback (Kiro)

**Status:** ✅ Implemented

Filter disabled model memeriksa `outputAlias`, `staticAlias`, dan `providerId`, sehingga perbedaan alias Kiro (`kr`) dan ID provider (`kiro`) tidak lagi menyebabkan model disabled bocor ke `/v1/models`.

#### File yang Dimodifikasi

`src/app/api/v1/models/route.js`

---

## ⚠️ Known Upstream Interactions

### 1. `CopilotToolCard.js` — Dormant sejak upstream v0.5.69

**Status:** 🟡 Preserved but not rendered

Pada upstream v0.5.69 (commit `b84681d5`, _"feat(cli-tools): replace copilot mitm with vscode extension setup guide"_), `copilot` dipindahkan dari `MITM_TOOLS` ke `CLI_TOOLS` dengan `configType: "guide"` (memakai VS Code extension, bukan lagi MITM). Upstream juga menghapus branch `case "copilot"` dari `ToolDetailClient.js`.

Akibatnya:

| Aspek | Kondisi |
|-------|---------|
| **File** | `src/app/(dashboard)/dashboard/cli-tools/components/CopilotToolCard.js` tetap ada di disk |
| **Export** | Masih diekspor dari `components/index.js` (valid, tidak melanggar lint) |
| **Render** | ❌ Tidak dirender lagi — `copilot` sekarang jatuh ke `DefaultToolCard` (guide steps) |
| **Custom code** | Filter `allowedModels` (`isModelAllowed`) di dalamnya jadi dorman |
| **Dampak fungsional** | Tidak ada — halaman guide tidak punya model picker, jadi tidak ada yang perlu difilter |

**Keputusan:** File sengaja **tidak dihapus** agar customization mudah dipulihkan jika suatu saat flow MITM Copilot dikembalikan. Jangan anggap ini dead code yang perlu dibersihkan.

---

### 2. Antigravity quota grouping (upstream v0.5.69)

Upstream menggabungkan quota `gemini-*` dan `claude-*` menjadi 2 baris (`modelKey: "gemini"` / `"claude"`) di `ProviderLimits/utils.js`.

Fitur **Quota Auto-Ping** tidak terpengaruh: auto-ping membaca `getAntigravityUsage()` secara langsung di server dengan `quotaKey: "gemini-3-flash-agent"` (jalur data terpisah dari `parseQuotaData` milik UI), dan toggle-nya per-connection, bukan per-baris quota.

---

### 3. Pattern `allowedModels` yang menjadi stale

Upstream v0.5.69 menghapus beberapa model ID: `glm-5.0-turbo`, `minimax-m2.7`, `kimi-k2.5`, `hy3-preview`, `hy3-x`, `hy4-preview-x`, `deepseek-v3-2-volc` (codebuddy-cn), serta `qmodel_preview`, `gm51model` (qoder). Pada upstream v0.5.75, `deepseek-v4-flash` juga digantikan oleh `deepseek-v4.1-flash` (codebuddy-cn & opencode-go).

API Key yang menyimpan pattern ke model-model tersebut akan menampilkan label **"Model unavailable"** — ini perilaku by-design dari _Unavailable Pattern Marker_, bukan regresi. Pattern lama tetap tersimpan agar tidak ada data hilang.

---

### 4. Antigravity weekly quota tracking (upstream v0.5.75)

Upstream v0.5.75 menambahkan pelacakan kuota mingguan Antigravity (`gemini_weekly`, `claude_gpt_weekly`) di dashboard usage melalui `open-sse/services/usage/antigravity-weekly.js` dan `ProviderLimits/utils.js`.

Fitur **Quota Auto-Ping** tetap berjalan normal tanpa konflik: auto-ping beroperasi langsung pada query status sesi server menggunakan target key `gemini-3-flash-agent` (reset rolling 24 jam / sesi sliding), independen dari perhitungan ringkasan mingguan UI.

---

### 5. Live Catalog Cline & ClinePass di `ModelSelectModal.js` (upstream v0.5.75)

Upstream v0.5.75 menambahkan live model fetcher untuk provider `cline` dan `clinepass` via `useLiveProviderModels`.

Integrasi custom pada `src/shared/components/ModelSelectModal.js` diselaraskan agar hook `useLiveProviderModels` menerima argumen `shouldFetchModalData` (bukan hanya `isOpen`), sehingga sinkronisasi dan badge counter `All N Models` di visual model picker tetap menghitung model live Cline/ClinePass secara akurat.

---

### 6. Dynamic CLI Tools Config via `GenericCliToolCard.js` (upstream v0.5.85 - v0.5.91)

Upstream menambahkan `GenericCliToolCard.js` untuk konfigurasi dinamis CLI tools baru (Pi, OMP, Crush, ForgeCode, Smelt, CodeWhale).

Fitur **Allowed Model per API Key** diselaraskan ke dalam `GenericCliToolCard.js` dengan menyuntikkan `isModelAllowed`, reactive `useEffect` model filtering (Option A - Strict reset), serta passing prop `allowedModelsFilter` ke `ModelSelectModal`, sehingga model yang dipilih pada CLI tools baru otomatis dibatasi oleh API Key yang aktif.

---

### 7. Multi-Profile Codex CLI & Multi-Role Hermes Config (upstream v0.5.91)

Upstream v0.5.91 menambahkan dukungan multiple model profiles pada Codex CLI (`CodexToolCard.js`) serta slot multi-role pada Hermes Agent (`HermesToolCard.js`).

Custom model restriction (`allowedModelsFilter`) telah diselaraskan ke modal pemilihan profil Codex (`profileModalOpen`) dan modal role Hermes agar pemilihan model tetap terkontrol dan konsisten.

---

### 8. Dukungan Provider Baru (upstream v0.5.79 - v0.5.91)

Upstream v0.5.79 hingga v0.5.91 menambahkan beberapa provider baru: `qoder-cn` (Qoder CN), `tokenharbor` (Token Harbor), `opencode-zen` (OpenCode Zen PAYG), `xiaomi-mimo` (server-assisted desktop login), agregator OpenAI-compatible (`dahl`, `atria`, `agnes`, `bai`), dan lane `System One`.

Semua provider ini langsung terintegrasi secara mulus ke visual model picker `DualColumnModelPicker.js` dan query backend tanpa merusak aturan disabled/allowed models. Pengecekan active connection SQLite (`isActive !== false && isActive !== 0`) juga diperluas ke `qoder-cn`.

---

### 9. `requestedModel` di `handleSingleModelChat` (upstream v0.5.95)

Upstream v0.5.95 menambahkan parameter `requestedModel` (posisi ke-6) pada `handleSingleModelChat` di `src/sse/handlers/chat.js` untuk meneruskan context marker `[1m]` milik Claude Code ke `getProviderCredentials`.

Parameter custom `keyRecord` (Allowed Model per API Key) digeser ke posisi ke-7, dan seluruh 5 call site internal disesuaikan (`apiKey, null, keyRecord` untuk jalur combo/adapter/fusion). Kedua mekanisme berjalan berdampingan tanpa konflik.

---

### 10. Live Catalog Zed di `ModelSelectModal.js` (upstream v0.5.95)

Upstream v0.5.95 menambahkan live model fetcher untuk provider `zed` via `useLiveProviderModels`.

Sama seperti integrasi Cline/ClinePass (lihat poin 5), hook `zedModels` diselaraskan agar menerima argumen `shouldFetchModalData`, sehingga badge counter `All N Models` di visual model picker tetap menghitung model live Zed secara akurat.

---

### 11. Filter `hidden` Provider di Usage Stats (upstream v0.5.95)

Upstream v0.5.95 menambahkan filter `!p.hidden` pada daftar noAuth provider di `UsageStats.js` (exclude hidden providers dari usage stats).

Digabungkan dengan filter custom `!disabledNoAuth.has(p.id)` (fitur Toggle Disable/Enable noAuth) — kedua kondisi kini aktif bersamaan.

---

### 12. Fix Codex refresh-token reuse pada auto-ping (upstream v0.5.95)

Upstream v0.5.95 memperbaiki bug refresh-token reuse Codex (`0bc7f86e`) yang dapat mengeluarkan akun saat auto-ping.

Fitur **Quota Auto-Ping** diuntungkan oleh fix ini: ping Codex (`gpt-5.5` tiny request) kini tidak lagi berisiko meng-invalidate sesi akun. Tidak ada perubahan kode custom yang diperlukan.

---

### 13. Upstream Per-Key Access Control menggantikan Allowed Models custom (upstream v0.5.99)

Upstream v0.5.99 (`d8c585fb`) menambahkan **per-API-key access control** via kolom `accessRestricted`/`accessAllow` (schema v2): key restricted hanya boleh memanggil combo/model yang terdaftar (exact match, resolved identity, deny-by-default).

Awalnya Kiti jalankan paralel (intersection, request harus lolos kedua gate). Sejak migrasi v0.5.99, **sistem custom dihapus penuh** dan upstream access control menjadi satu-satunya mekanisme per-key restriction (lihat poin 1):

| Titik gate | Implementasi upstream |
|-------|-------------|
| chat & semua handler `/v1/*` | `enforceKeyAccess` / `enforceKeyAccessResolved` / `enforceKeyAccessProvider` |
| Combo + adapter models | `filterAdapterModels` |
| `GET /v1/models`, `/v1/models/{kind}` | `filterModelsListForKey` |

`apiKeysRepo.js` menyimpan kedua kolom sekaligus (`allowedModels` tetap, plus `accessRestricted`/`accessAllow`); lazy migration `ALTER TABLE` dipertahankan. UI Endpoint page kini menampilkan `KeyAccessControls` upstream **dan** badge `All N Models` custom berdampingan. `POST/PUT /api/keys` menerima `allowedModels` maupun `access`.

Key unrestricted di kedua sistem berperilaku sama seperti sebelumnya (backward compatible penuh).

---

### 14. Interaksi lainnya (upstream v0.5.99)

* **Hermes per-profile config** (`a9c9f683`): tombol "Apply to All Profiles" upstream digabung dengan guard custom `hermesStatus.installed` dan reset `allowedModelsFilter` tetap aktif pada modal multi-role.
* **AWS Bedrock** (`a9d0ad26`): validasi API key provider kini menerima `apiKeyOptionalWith` (substitusi `profile`); digabung dengan pengecualian custom noAuth (`!isFreeProvider && !hasApiKeySubstitute`).
* **Ping internal model test** (`d8c585fb`): upstream memilih key unrestricted lebih dulu; kriteria custom "SQLite `0` = inactive" dipertahankan dalam filter yang sama.
* **UI mobile layout** (`eea08215`): layout tombol `flex flex-wrap` upstream dipadukan dengan warna kuning "not installed" dan guard `installed` milik card Claude/Hermes.

---

### 15. Auto-Ping Anchored Schedule + Antigravity (upstream v0.5.104)

Upstream v0.5.104 menambahkan **anchored auto-ping schedule** (`be51142b`, `28d40159`): ping di jam tetap per hari berbasis timezone lokal, dengan modul baru `quotaPingSchedule.js` (`getDuePingSlot`, `normalizePingSchedule`), state `schedules` per-connection di settings, dan modal UI `AutoPingScheduleModal`.

Integrasi dengan fitur **Quota Auto-Ping Antigravity** custom:
- `quotaAutoPing.js` menggabungkan slot scheduling upstream dengan handler `antigravity` custom (alternating Gemini/Claude); log ping kini format `slot <key>, model <model>`.
- `initializeApp.js`: opt-in check sekarang mencakup `schedules.enabled` (upstream) DAN `antigravityAutoPing` (custom).
- `ProviderLimits/index.js`: struktur state baru `autoPingConfigs` (connections + schedules) diperluas dengan provider `antigravity`.
- Suite test upstream (anchored schedule) berjalan berdampingan dengan test Antigravity custom.

### 16. Eksposur noAuth providers di `/v1/models` (upstream v0.5.104)

Upstream menambahkan blok yang otomatis memasukkan semua provider noAuth free ke `activeConnectionByProvider` **tanpa pengecekan disabled** (`a8f63f4d`). Ini akan membocorkan provider noAuth yang dinonaktifkan lewat fitur custom **Toggle Disable/Enable noAuth**.

Rekonsiliasi: jalur utama (`dbAvailable`) tetap memakai cek `disabledNoAuthProviders` custom; blok upstream dipindah ke cabang `else` (fallback saat DB tidak tersedia).

### 17. Interaksi lainnya (upstream v0.5.104)

* **ModelSelectModal live-fetch** (upstream): koneksi di-fetch live saat modal dibuka (`fetchedConnections` → `effectiveConnections`); filter custom "SQLite `0` = inactive" diterapkan pada `effectiveConnections`.
* **Hermes audio transcription / STT** (`d6431f8b`): fitur baru upstream (audioEnabled + sttModel); tombol Apply/Reset dibungkus guard custom `hermesStatus.installed` agar Manual Config tetap tersedia saat CLI tidak terinstall.
* **Model picker regex/batch search** (`da1756a8`): fitur upstream murni, tidak bersinggungan dengan custom.

---

### 18. Merge bersih (upstream v0.5.109)

Merge v0.5.104 → v0.5.109 berjalan **tanpa konflik sama sekali**. Seluruh fitur custom (Test All, Auto-Ping Antigravity, noAuth toggle, Kiro fallback, dynamic fetch suppression, cURL section, guard `installed` pada ToolCards) tetap utuh — verifikasi 13/13 keep-checks lolos, 15 file JSX tervalidasi via esbuild.

Fitur upstream baru yang tidak bersinggungan dengan custom: Smart Router (System One) dengan adaptive session stickiness, web-cookie providers (browser pool + login capture), SenseNova, Codex OAuth STT, RTK custom system prompt.

---

### 19. Merge bersih (upstream v0.5.112)

Merge v0.5.109 → v0.5.112 kembali berjalan **tanpa konflik**. Seluruh fitur custom tetap utuh — verifikasi 17/17 keep-checks lolos, 86 file JS tervalidasi esbuild (JSX-aware).

Fitur upstream baru: MiniMax Code Desktop Lease (named-pipe broker), provider Nace Drex & Runcrate, Ollama Local TTS (Phonon) + embeddings adapter, GPT-6.1 Terra, Kimi K3.1 Pro.

---

### 20. Merge bersih (upstream v0.5.116)

Merge v0.5.112 → v0.5.116 berjalan **tanpa konflik**. Seluruh fitur custom tetap utuh — verifikasi 16/16 keep-checks lolos, 91 file JS tervalidasi (esbuild untuk JSX, `node --check` untuk sisanya).

Fitur upstream baru: Gemini 4 Argon quota terpisah di dashboard, GPT Image 2.6, SenseNova 6.8-flash & glm-5.3, CommandCode CLI v1.88.5 auto-import, perbaikan keep-alive socket & DPI network transport.

---

### 21. Auto-Ping catching-up + Antigravity (upstream v0.5.119)

Upstream menambahkan `catchingUpReset` di `quotaAutoPing.js` (`ce1e0c3c`): deadline yang terlewat antar-tick disimpan ulang ke `resetCache` agar cooldown kegagalan tidak membuang siklus ping.

Konflik dengan handler **Antigravity custom** diselesaikan dengan menggabungkan keduanya: blok alternating model (`pingModels`) tetap dijalankan, `catchingUpReset` upstream diterapkan sebelum `sendPing`, dan `selectedPingModel` tetap diteruskan ke `sendAntigravityPing`.

Catatan: rilis upstream diberi tag **v0.5.119**, tetapi `package.json` upstream masih `0.5.116` (upstream lupa bump). Versi custom mengikuti `package.json` upstream apa adanya.

---

### 22. Merge bersih (upstream v0.5.123)

Merge v0.5.119 → v0.5.123 berjalan **tanpa konflik**. Seluruh fitur custom tetap utuh — verifikasi 18/18 keep-checks lolos, 142 file JS tervalidasi (esbuild untuk JSX, `node --check` untuk sisanya).

Fitur upstream baru: Gemini 4 Hydrogen + identitas Kiro IDE 1.4.154, GPT 6.2 Sol & Astra (Codex), provider OpenDesign Go & DeepRelay, ElevenLabs TTS live model list, NVIDIA embedding live models, REA allow prompt toggle, bump toolchain Next + node-forge + vitest.

Catatan tag: upstream me-*force-move* tag `v0.5.119` ke commit "Bump version" (`d1970ac9`). Tag lokal di fork menunjuk commit lama (`1855aa44`), sehingga `git fetch --tags` memunculkan peringatan `would clobber existing tag`. Merge tetap memakai `upstream/master`, jadi tidak berdampak pada kode.

---

### 23. Video input end-to-end (custom, belum ada di upstream v0.5.123)

Upstream hanya mendeteksi video tanpa pernah meneruskannya: satu-satunya referensi `video_url`/`input_video` di seluruh tree adalah pendeteksi kapabilitas di `open-sse/services/combo.js:145`. Akibatnya semua jalur video gagal diam-diam — `video_url` dibuang `filterToOpenAIFormat`, `input_file` (Files API `file_id`) di-strip sebagai `pdf`, dan blok video jatuh ke fallback "serialize as text" yang bikin model ngarang (terbukti live: GLM-5.3 dan Meta menjawab deskripsi video yang salah dari prompt 24 MB). Issue upstream #3962 mengonfirmasi pola yang sama di provider lain ("9router silently drops the video_url part").

Patch ini (5 file, tanpa perubahan API publik):

1. `open-sse/translator/schema/blocks.js` — tambah `OPENAI_BLOCK.VIDEO_URL`, `RESPONSES_ITEM.INPUT_FILE` + `INPUT_VIDEO` (sebelumnya tidak dideklarasikan); masukkan `video_url` ke `VALID_OPENAI_CONTENT_TYPES`/`VALID_OPENAI_MESSAGE_TYPES` agar tidak dibuang.
2. `open-sse/translator/concerns/modality.js` — `capForOpenAIBlock` mengenali `video_url`/`video`/`input_video` → `videoInput`, dan `file`/`input_file` bermime `video/*` → `videoInput` (bukan `pdf`); `stripResponses` mempertahankan `input_video`, dan `input_file` dianggap video-eligible bila model punya `videoInput` (file_id Files API tidak membawa mime); tambah placeholder `[video omitted: ...]`; fast-exit mencakup `videoInput`.
3. `open-sse/translator/request/openai-responses.js` — dua arah: Responses→Chat memetakan `input_video` → `video_url` dan `input_file` → blok `file`; Chat→Responses memetakan `video_url` → `input_video` dan `file` → `input_file`. Cara pakai yang terbukti live: `/v1/responses` + `input_video` base64 + `"store": false` (Meta menolak body ~30 MB bila `store=true`), atau `input_file` + `file_id` (upload Files API `purpose=user_data`).
4. `open-sse/providers/capabilities.js:725` — pola `*muse*spark*` menjadi `vision:true, pdf:true, videoInput:true` supaya blok video/file lolos strip dan capacity adapter tidak me-reroute ke `ag/`/`oc/`.
5. Batasan yang disengaja: `cmc/` (CommandCode `/alpha/generate`) tetap tanpa video — protokolnya hanya mengenal part `text | image | tool-call | tool-result`, dan CommandCode kini menolak pemanggilan non-CLI ("Proxy use detected... will result in account ban"). Translator `openai-to-commandcode.js` tidak diubah.

Verifikasi lokal: `node --check` lolos untuk keempat file JS; uji logika `stripResponses`/`stripOpenAI`/mapping dua arah memastikan blok video bertahan untuk model ber-`videoInput:true` dan tetap di-strip (dengan placeholder) untuk model teks.

**Lanjutan 23b — jalur Claude/Antigravity (provider `ag/`).** Jalur `openai→antigravity` memakai envelope Claude (`openai-to-claude.js` → `wrapInCloudCodeEnvelopeForClaude` di `openai-to-gemini.js`), dan `getContentBlocksFromMessage()` hanya mengenal `text`/`image`/`file(PDF)` — blok `video_url` gugur diam-diam sebelum sampai ke `contents`, sehingga model menjawab "no video attached" (terbukti live di `ag/gemini-4-hydrogen`, padahal `prompt_tok` 2355 menunjukkan base64 terkirim). Tambahan patch:

6. `open-sse/translator/schema/blocks.js` — tambah `CLAUDE_BLOCK.VIDEO = "video"` (ekstensi Meta untuk Messages API; publik Anthropic belum punya blok video).
7. `open-sse/translator/request/openai-to-claude.js` — `getContentBlocksFromMessage()`: `video_url` (data-URI → base64 source, URL publik → url source, `file_id` → marker) dan `file` bermime `video/*` kini dipetakan ke blok Claude `{type:"video"}`; PDF tetap ke `document`.
8. `open-sse/translator/request/openai-to-gemini.js` — `wrapInCloudCodeEnvelopeForClaude()`: blok Claude `video`/`image` dikonversi ke `inlineData`/`fileData` Gemini (sebelumnya hanya `text`/`functionCall`/`functionResponse` yang diteruskan; image pun ikut diperbaiki di sini).
9. `open-sse/translator/formats/gemini.js` — `convertOpenAIContentToParts()`: cabang `video_url` → `inlineData` (data-URI) / `fileData` (URL publik) dengan helper `remoteVideoMimeType()`; jalur Gemini langsung (`ag/gemini-*` non-Claude) ikut tertutup.

Catatan: klaim `videoInput:true` untuk varian `inf/*` tidak akurat — InferHub menolak eksplisit 400 *"model does not accept video input"* untuk `inf/gemini-4-hydrogen`. Itu masalah data katalog, bukan translator, dan tidak diubah di sini.

---

### 24. UX restrict access per key (custom, menimpa komponen upstream)

`KeyAccessControls.js` (upstream) dirombak tanpa mengubah API/engine:

- Panel per key dengan badge status selalu terlihat: *All models allowed* / *Restricted · N allowed* / *Restricted · nothing allowed*.
- Menyalakan "Restrict access" langsung membuka picker (tanpa dialog konfirmasi); key baru disimpan sebagai restricted setelah entri pertama dipilih, jadi tidak pernah terkunci total tanpa sengaja.
- Konfirmasi dipindah ke arah sebaliknya: melepas batasan saat daftar berisi entri (daftar akan dikosongkan).
- Simpan optimistic dan berurutan, dengan spinner, pesan error inline, dan rollback saat gagal (`handleUpdateKeyAccess` kini mengembalikan pesan error, bukan hanya `console.log`).
- Bug fix: "select all/deselect all" di picker kini memakai `onSelectBatch`/`onDeselectBatch` (sebelumnya hanya satu entri yang tersimpan karena state basi + PUT berulang).
- Chip dilipat setelah 8 entri (`+N more`); batas 200 entri dicek di klien.

#### File yang Dimodifikasi

`src/app/(dashboard)/dashboard/endpoint/components/KeyAccessControls.js`, `src/app/(dashboard)/dashboard/endpoint/EndpointPageClient.js`

---

### 25. Flag `REQUEST_DETAILS_REDACT` untuk panel Request Details (custom)

Upstream (`8a527fec`) mengganti `request`/`providerRequest`/`providerResponse`/`response` di `/api/usage/request-details` dengan `{ redacted: true }` tanpa opsi untuk mematikannya. Patch ini menambah env flag:

- `REQUEST_DETAILS_REDACT=false` mengembalikan payload apa adanya. **Fail-closed**: hanya literal `false` (tanpa peduli huruf besar/kecil) yang mematikan redact; kosong, `0`, `no`, typo, atau tidak diset tetap redact.
- Logika dipindah ke `src/lib/requestDetailsRedaction.js` (route hanya memanggilnya) agar diff terhadap upstream kecil dan bisa dites langsung; `tests/unit/request-details-redaction.test.js` kini mengimpor helper asli, bukan salinan.
- Payload tetap dipotong saat disimpan (`OBSERVABILITY_MAX_JSON_SIZE`, KB, default 5): field lebih besar jadi `_truncated` + pratinjau 200 karakter, jadi naikkan nilainya untuk request panjang.
- Keamanan: dengan flag ini mati, siapa pun yang bisa membuka dashboard dapat membaca semua prompt dan respons. Jangan dipakai bila dashboard terbuka lewat tunnel/Tailscale tanpa login.

#### File yang Dimodifikasi

`src/app/api/usage/request-details/route.js`, `src/lib/requestDetailsRedaction.js` (baru), `tests/unit/request-details-redaction.test.js`, `.env.example`

---

### 26. Merge bersih (upstream v0.5.128)

Merge v0.5.123 → v0.5.128 berjalan **tanpa konflik**. Seluruh fitur custom tetap utuh — verifikasi 21/21 keep-checks lolos (18 fitur noAuth/TestAll/AutoPing/keyAccess + 3 patch custom: redaction flag, redaction helper, passthrough live catalog), 125 file JS tervalidasi (esbuild untuk JSX, `node --check` untuk sisanya).

Fitur upstream baru: Reconnect untuk refresh koneksi OAuth in-place, filter pytest & go test RTK, Jev System One (opencode-go), GLM-5.4 (1M konteks, thinking tidak bisa dimatikan), seed zai-org/GLM-5.4 untuk Combo selector, Kiro `/v1/responses` fallback, Claude billing sesuai harga publik (models.dev), fix Ollama NDJSON streaming, Firecrawl scrape v2, bump Next 16.1.1 → 16.4.6.

---

### 27. Flag vision/video/file untuk GLM-5.4 (custom, diajukan ke upstream #5995)

Pola `*glm-5.4*` upstream (commit `25ec5b68`) hanya mendeklarasikan reasoning/thinking — tanpa `vision`/`videoInput`/`pdf`. Akibatnya `stripUnsupportedModalities` membuang `image_url`/`video_url` sebelum request diteruskan ke InferHub, dan request multimodal gagal diam-diam.

Terbukti live (2026-12-06): `zai/glm-5.4` langsung ke InferHub menjawab image (kotak kuning "HELLO VISION 123" + lingkaran hijau) dan video (color-bar test pattern + timecode) dengan benar, sedangkan via `inf/glm-5.4` / `inf/zai/glm-5.4` prompt menyusut ke ~40/32 token dan model menjawab "I have no vision/video support". Repro lokal terhadap `modality.js` repo ini mengonfirmasi strip-nya (`[image/video omitted: model has no ... support]`).

Patch (commit `73ddadfa`, deploy blue-green 2026-12-06): pattern `*glm-5.4*` menjadi `vision:true, videoInput:true, pdf:true` (cermin entry `glm-5.3-flash` yang sudah proven). Terverifikasi publik: `/v1/models` kini `vision/videoInput/pdf: true` untuk kedua id, probe image 1069 token dan video 253 token lolos dengan jawaban benar.

Upstream PR: [decolua/9router#5995](https://github.com/decolua/9router/pull/5995) — flag yang sama + test `tests/unit/glm54-capabilities.test.js` (assert multimodal, 9/9 lolos). Dibuka dari fork resmi `DeffaldoFarel/9router` (branch `upstream-pr/glm54-vision`) karena repo `-custom` tercatat standalone di GitHub, bukan fork, sehingga PR cross-repo langsung ditolak 422.

#### File yang Dimodifikasi

`open-sse/providers/capabilities.js`

---

### 28. Manual Config tanpa CLI terinstall (guard `installed` dilonggarkan)

ToolCard upstream hanya membuka panel konfigurasi bila `status?.installed` — di server/VPS (mis. `tencentvps1`) yang CLI-nya tidak terinstall lokal, panel Manual Config ikut terkunci padahal user justru butuh generate file settings untuk endpoint remote.

Patch custom: syarat render panel dilonggarkan dari `status?.installed` menjadi `status` (status object tetap ada meski `installed:false`), sedangkan aksi tulis-ke-disk (`Apply`, `Reset`, `clearActiveModel`, tampilan "Current configured") tetap diguard `status.installed`. Hasilnya: endpoint selector + model picker + Manual Config modal selalu bisa dibuka; tombol yang menulis file lokal hanya aktif bila CLI benar-benar terinstall.

**Status: dipensiunkan di merge v0.6.1 (lihat poin 32)** — upstream kini mengirim pola yang sama (banner "not detected" + tombol Manual Config), jadi guard longgar milik fork tidak dirawat lagi. Catatan di bawah adalah riwayat implementasi.

Berlaku konsisten di ±10 card: `ClaudeToolCard`, `CodexToolCard`, `OpenCodeToolCard` (+ rapihan wording + hapus install guide inline yang duplikat modal), `HermesToolCard` (Apply/Reset dibungkus `hermesStatus.installed`), `ClineToolCard`, `CoworkToolCard`, `KiloToolCard`, `DroidToolCard`, `JcodeToolCard`, `OpenClawToolCard`, `DeepSeekTuiToolCard`, `CopilotToolCard`.

#### File yang Dimodifikasi

`src/app/(dashboard)/dashboard/cli-tools/components/{Claude,Codex,OpenCode,Hermes,Cline,Cowork,Kilo,Droid,Jcode,OpenClaw,DeepSeekTui,Copilot}ToolCard.js`

---

### 29. Peningkatan kecil UX dashboard (custom)

- **`ApiKeySelect.js`** — label opsi key menjadi `name (key)` bila key punya nama, sehingga key mudah dibedakan tanpa menghafal prefix. **Dipensiunkan v0.6.1**: upstream menulis ulang komponen ini menjadi modal picker yang sudah menampilkan `nama · key tersamarkan`.
- **`BaseUrlSelect.js`** — opsi `current` (origin window aktif, label "Current Network") agar dashboard yang dibuka via LAN/tunnel/Tailscale langsung menunjuk endpoint yang benar; fallback `currentUrl || value` saat normalisasi. **Dipertahankan v0.6.1** meski upstream menulis ulang komponen jadi modal picker: opsi `current` di-inject ulang di dalam `buildOptions()`.
- **`OpenCodeToolCard.js`** — wording panel "CLI not detected" diperjelas (arahkan ke Manual Config) + install guide inline yang duplikat modal dihapus.
- **Filter `isActive !== 0`** — konvensi "SQLite `0` = inactive" dari fitur noAuth toggle (poin 1) diterapkan konsisten di semua filter koneksi/key: `BasicChatPageClient`, `MitmPageClient`, `translator send/translate routes`, `api/providers` (noAuth tidak wajib key), `auth.js` (provider yang di-disable eksplisit me-return null), `ConnectionRow`/`ConnectionsCard`, media example cards, `models/test/ping`.

#### File yang Dimodifikasi

`src/app/(dashboard)/dashboard/cli-tools/components/ApiKeySelect.js`, `src/app/(dashboard)/dashboard/cli-tools/components/BaseUrlSelect.js`, `src/app/(dashboard)/dashboard/basic-chat/BasicChatPageClient.js`, `src/app/(dashboard)/dashboard/mitm/MitmPageClient.js`, `src/app/api/translator/send/route.js`, `src/app/api/translator/translate/route.js`, `src/app/api/providers/route.js`, `src/sse/services/auth.js`, `src/app/(dashboard)/dashboard/providers/[id]/ConnectionRow.js`, `src/app/(dashboard)/dashboard/providers/components/ConnectionsCard.js`, media example cards (Embedding/Generic/Stt/Tts), `src/app/api/models/test/ping.js`

---

### 30. Tooling & infra pendukung (sekali-pakai / test)

- **`scripts/migrate-allowed-models-to-access.mjs`** — migrasi data satu-kali (v0.5.99): konversi pola wildcard `allowedModels` custom menjadi upstream `accessRestricted`/`accessAllow` (exact list dari `/v1/models` live). Idempotent, jalan di VPS dengan plain node. Dipakai saat migrasi key `Fandy` (lihat poin 1).
- **`add_prop.py`** — injeksi massal `allowedModelsFilter={allowedModelsFilter}` ke semua `ModelSelectModal` di ToolCard (dipakai saat fitur Allowed Model per API Key masih custom, sebelum dihapus di v0.5.99).
- **`fix_cards.py`** — injeksi massal pola Option A (strict reset + `isModelAllowed`) ke 11 ToolCard (era yang sama dengan `add_prop.py`; keduanya arsip historis, fitur terkait sudah diganti upstream access control).
- **`src/lib/db/driver.js` + `src/lib/localDb.js`** — export `closeAdapter()` agar test (`model-routing.test.js`) bisa menutup koneksi SQLite antar-case tanpa handle bocor.
- **`src/shared/components/FontsLoadedEffect.js`** (baru) — tambah class `fonts-loaded` setelah `document.fonts.ready` agar tidak ada flash font saat dashboard dimuat.
- **`tests/__baseline__/`** — `current.json` + `verify-no-regression.mjs` diperbarui mengikuti perubahan di atas.
- **`README.md` / `.env.example` / `start.sh` / `cli/cli.js` / `scripts/translate-readme.js`** — badge/link fork di README, dokumentasi env untuk flag redaction (lihat poin 25), selebihnya mode-only/no-op.

---

### 31. Merge (upstream v0.5.131) — patch GLM-5.4 resmi masuk upstream

Merge v0.5.128 → v0.5.131. **Satu konflik**, di `open-sse/providers/capabilities.js`: patch custom `73ddadfa` (poin 27) dan commit upstream `1c6051a9` menambahkan baris `*glm-5.4*` yang **identik** (`vision:true, videoInput:true, pdf:true`), hanya komentar yang berbeda. Diselesaikan dengan mengambil komentar versi upstream (kanonik) + catatan bahwa patch ini berasal dari fork. Fitur tidak berubah sedikit pun.

Artinya **PR #5995 sudah di-merge upstream** — poin 27 kini sepenuhnya milik upstream dan tidak perlu dirawat lagi di fork.

Fitur upstream baru: Grok speech synthesis & file transcription (xAI), provider web search **Desearch**, GLM-5.4 image/video/document resmi, custom model menampilkan caps yang dideklarasikan user di picker bertipe, fallback back-off untuk wording quota baru, cap keep-alive + replay socket basi di proxy dispatcher, fix STT Gemini Live wire protocol, fix Tailscale `pgrep` self-match.

Verifikasi: 22/22 keep-checks lolos (termasuk GLM-5.4 multimodal), 69 file JS valid.

---

### 32. Merge (upstream v0.6.1) — upstream menyerap fitur Manual Config, KeyAccessControls tetap milik fork

Merge v0.5.131 → v0.6.1 (30 commit upstream). **16 file konflik**, hampir semuanya berasal dari restyle "liquid glass" upstream di dashboard CLI-tools + endpoint.

**Diserap upstream (fitur fork dipensiunkan):**
- **Poin 28 (Manual Config tanpa CLI terinstall)** — upstream v0.6.1 mengirim pola setara di semua ToolCard: blok `{!checking && status && !status.installed && (...)}` berisi banner "… not detected locally" + tombol **Manual Config** bergaya kuning, lalu panel konfigurasi penuh digerbangi `status?.installed`. Keputusan: **seluruh 12 ToolCard dikembalikan byte-identik ke upstream** (`Claude`, `Codex`, `Kilo`, `GenericCli`, `Cline`, `Cowork`, `DeepSeekTui`, `Droid`, `Hermes`, `Jcode`, `OpenClaw`, `OpenCode`, `Copilot`) — guard longgar fork dibuang karena fiturnya sudah tersedia lewat banner. Ini juga memperbaiki bug kecil: gate `status.installed` versi fork di `CopilotToolCard` **selalu false** (status Copilot tak punya field `installed`), sehingga Apply/Reset tak pernah muncul; di `ClaudeToolCard` variabel `showInstallGuide` jadi tak terpakai setelah blok install guide dihapus.
- **`ApiKeySelect.js`** — upstream menulis ulang jadi modal picker (`nama · key tersamarkan`), menggantikan `<select>` lama; patch label fork tidak relevan lagi.
- **`providers/page.js`** — toggle enable/disable provider kini overlay absolut di sisi kanan card (`absolute right-3 top-1/2`), menggantikan toggle inline fork di dalam card.
- **`EndpointPageClient.js`** — `KeyAccessControls` dipindah upstream ke baris footer key dengan prop `inline`; blok lama di kolom nama dihapus (resolusi konflik: buang blok fork, ambil markup tombol delete baru upstream).

**Tetap milik fork (re-apply ke struktur baru upstream):**
- **`KeyAccessControls.js`** — versi fork dipertahankan utuh (badge status `All models / Restricted · N allowed`, optimistic save + spinner, `pendingRestrict` agar key tak terkunci sebelum ada entri, chip collapse `+N more`, `KEY_ACCESS_MAX_ENTRIES`, pesan error). Ditambah dari upstream: prop `inline` (class `mt-2` hanya saat tidak inline) dan rename kelas `primary/*` → `brand-500/*`. Kontrak prop tetap `onRequestUnrestrict` (konfirmasi saat melepas restriksi); upstream `onRequestRestrict` tidak dipakai karena jalur "nyalakan toggle" fork sudah membuka picker dan baru menyimpan `restricted:true` setelah entri pertama dipilih — proteksi yang sama, tanpa dialog.
- **`BaseUrlSelect.js`** — opsi `current` (origin window aktif, "Current Network") di-inject di `buildOptions()` pada versi modal picker upstream.
- **`ModelSelectModal.js`** — konflik import berulang dari kelas v0.5.131: upstream menambah `translate` dari `@/i18n/runtime`, fork butuh `liveModelCaps`. Digabung keduanya (commit fix `3dfcf360` tidak boleh hilang).

**Verifikasi:** 27 keep-check lolos (2 needle di tabel skill perlu dikoreksi: `CompatibleModelsSection` ada di `[id]/` bukan `[id]/components/`, dan `modality.js` memakai literal `"input_video"` bukan konstanta `INPUT_VIDEO`), gate import-resolution bersih (0 temuan nyata; 18 hit awal semuanya dynamic import / arrow lokal / `useState`), 131 file JSX lolos esbuild dan 66 file JS lolos `node --check`. Delta yang masih tersisa di area CLI-tools setelah merge: hanya `BaseUrlSelect.js` (opsi `current`) dan `ToolDetailClient.js` (konvensi `isActive !== 0`).

**Fitur upstream baru:** per-key usage limit & expiry (`KeyLimitFields`/`KeyLimitStatus`, `/api/keys/[id]` PUT selektif per-field sehingga `access` aman), edit nama/note key, recovery lock 429 Claude & Codex dari usage endpoint, provider **Google AI Ultra plan** (`open-sse/executors/google-ai-plan.js`), MiniMax M4 + live model discovery, OpenCode Console sign-in, i18n combos/token-saver, dan perbaikan SSE buffering JSON.

---

### 33. Merge (upstream v0.6.2) — merge bersih, tidak ada fitur fork yang tersentuh

Merge v0.6.1 → v0.6.2 (17 commit upstream, 82 file, +3772/−220, 16 file baru). **Nol konflik.** Hanya 2 file yang tersentuh kedua sisi (`providers/[id]/page.js`, `ProviderLimits/index.js`) dan keduanya auto-merge bersih dengan delta fork utuh: konvensi `conn.isActive !== false && conn.isActive !== 0` pada tombol Import Qoder, dan entri `antigravity: "antigravityAutoPing"` di `AUTO_PING_SETTINGS_KEYS` + `AUTO_PING_TOOLTIPS` + state `autoPingConfigs`.

**Verifikasi:** 25 keep-check lolos (semua needle tabel skill, termasuk `CLAUDE_BLOCK.VIDEO` yang memang berupa definisi di `schema/blocks.js`, bukan pemakaian), 55/55 file deviasi fork masih berbeda dari upstream (tidak ada fitur yang hilang diam-diam), gate import-resolution bersih (0 temuan nyata; hit `get`/`find`/`error`/`warn` semuanya method call atau dynamic import), 50 file JS lolos `node --check` dan 27 file JSX lolos esbuild.

**Test:** 32 file / 87 test gagal di baseline (pre-merge) → 32 file / **55** test gagal setelah merge, dengan **daftar file gagal identik** — jadi tidak ada regresi baru, malah 32 test membaik. Penyebabnya: mock `open-sse/providers/shared.js` di `tests/unit/quota-auto-ping.test.js` diubah menjadi partial mock (`importOriginal`) plus override, karena upstream menambah export baru (`CLAUDE_CODE_ENTRYPOINT`, `OPENCODE_CONSOLE_OAUTH`, `CLAUDE_CLI_VERSION` naik ke 2.1.337) yang tidak ada di mock lama sehingga seluruh 33 test di file itu gagal saat import. Sisa 1 test yang masih gagal (`alternates models when resetAt slides`) **sudah gagal sama persis sebelum merge**: assertion mengharapkan model `""`, sedangkan `sendAntigravityPing` memakai `selectedModel || providerConfig.pingModel` sehingga entri kosong jatuh ke `gemini-3-flash`. Perilaku kode sengaja dipertahankan; assertion belum diubah. Kegagalan lain yang tersisa bersifat environment/upstream: snapshot `golden-url-header` masih menuliskan `9Router/0.5.104` (upstream juga gagal di HEAD-nya sendiri), plus test live/OAuth yang butuh jaringan.

**Fitur upstream baru:** provider **ChatGPT plan** (`cgt`, sign-in browser + retry `invalid_grant`), **OpenDesign Go** device sign-in + Control Key/Workspace ID di kartu kuota, Google AI Plan menampilkan allowance bulanan, Codex GPT 6.3 Astra (+varian 1m, identitas client 0.177.1) dan failover antrean 4 menit, Cursor AgentService lewat proxy + import/refresh sesi IDE + model Grok 4.7–3/Composer 2.5, Kimi memisahkan key Moonshot Platform, Kiro menerjemahkan reasoning effort [OI] jadi thinking budget, Ollama menjaga UTF-8 multi-byte lintas chunk, MiniMax (China) `MiniMax-M3.1-Flash`, fix onboarding project Antigravity. Catatan: upstream **menghapus provider WorkBuddy** (`d762f71a`) — fork tidak punya referensi WorkBuddy sama sekali, jadi tidak ada yang perlu dirapikan.

---

### 34. Merge (upstream v0.6.3) — editor key jadi draft-state upstream, satu guard fork tersisa di switch scope

Merge v0.6.2 → v0.6.3 (11 commit upstream, 67 file, +2198/−1064). **5 file konflik.** Commit terbesarnya `44296e78 feat(endpoint): simplify API key editor and model access controls` menulis ulang editor API key di sekitar **draft state**: file baru `keyAccessDraft.js` (`updateSelection`, `keyEditPatch`), `KeyAccessControls.js` diganti segmented control All/Selected + satu tombol Save, ditambah `KeyAccessSummary` (label ringkas di baris key) dan `KeyEditor.module.css`, dan `EndpointPageClient.js` menyimpan nama/note/limits/access dalam **satu PUT** (`handleSaveKeyEdit` + `keyEditPatch`) — tidak ada lagi PATCH per-perubahan.

**Diserap/dipensiunkan dari fork (item 32-legacy):** seluruh lapisan optimistic-save fork di `KeyAccessControls` (`handleUpdateKeyAccess`, `pendingRestrict`, badge status, chip collapse `+N more`, prop `inline`, kontrak `onRequestUnrestrict`) **dibuang** — arsitektur draft upstream menggantikannya secara struktural (satu PUT per save, jadi bahaya kehilangan konfirmasi per-perubahan dan drift optimistic tidak lagi ada). Di `EndpointPageClient.js` blok kolom-nama lama dihapus, diganti label `Model scope:` + `KeyAccessSummary` di footer row; section cURL Test (`generatedCurl`/`cleanGeneratedCurl`) beserta modal `Select Model for cURL Test` **tetap utuh**.

**Tetap milik fork:** satu safeguard di segmented switch `KeyAccessControls.js` — `onChange={(scope) => onChange({ ...access, restricted: scope === "selected", allow: access.allow })}` dibuat eksplisit plus komentar blok kontraknya, sehingga beralih kembali ke "All models" tidak pernah menghancurkan allow-list di draft dan tidak ada jalur yang bisa meninggalkan key `restricted` tapi kosong (PATCH server tetap menulis objek access yang kanonik).

**Konflik lain yang diselesaikan dengan menggabungkan kedua sisi:**
- `CompatibleModelsSection.js` — upstream mengganti prop `testStatus` menjadi `testResult {ok}`; body lama masih mengonsumsi `testStatus` (5 pemakaian) dan call site masih melewatkan `isQueue={testQueue.includes(id) && testingModelId !== id}`. Resolusi: signature menerima `testResult` **dan** `isQueue`, baris pemetaan `const testStatus = testResult ? (testResult.ok ? "ok" : "error") : null` dipertahankan. Menghapus baris itu akan menghilangkan ikon hourglass antrean secara diam-diam.
- `src/app/api/providers/route.js` — upstream memindahkan `APIKEY_PROVIDERS` ke `providers.js` dan menghapusnya dari `config.js`, tetapi `config.js` hasil merge (yang dipertahankan fork dan masih dipakai tree lain) tetap mengekspornya. Import fork dari `@/shared/constants/config` dipertahankan; memakai baris import upstream verbatim akan membuat `APIKEY_PROVIDERS[provider]` undefined. Aturan: pasangan import harus cocok dengan file yang **mendefinisikan** simbol di tree hasil merge, bukan di tree upstream saja.
- `src/app/api/models/test/ping.js` — guard fork `isActive !== 0` digabung sebagai konjungsi ketiga dengan guard upstream (`k.isActive !== false && k.isActive !== 0 && k.key`), plus fallback loop `isRestrictedKeyModelAllowed` upstream dipertahankan. Guard-guard itu saling menegaskan, tidak saling menggantikan.

**Verifikasi:** 35/35 keep-check lolos (termasuk needle arsitektur baru `KeyAccessSummary`, `keyEditPatch`, `allow: access.allow`), gate syntax esbuild JSX lolos untuk 54 file berubah, dan tidak ada marker konflik tersisa. Tiga snapshot translator (`golden-url-header`, `golden-verbose` ×2) tercatat `M` di working tree dengan diff **line-ending saja** (CRLF↔LF, konten identik terhadap HEAD) — file hasil generate, dibersihkan dengan `git checkout -- tests/translator/__snapshots__/` sebelum merge agar merge dimulai dari keadaan bersih; v0.6.3 datang dengan churn CRLF murni pada ketiganya. Deploy di VPS v0.6.3 (`10cc26f0`): green terverifikasi versi 0.6.3, gate key `Fandy` allowed 200 / denied 403 di green, publik, dan blue hasil promosi; push ke `origin/main` (`e52bc76d..10cc26f0`) lolos **tanpa** GH013 — blokir push protection bersifat per-commit, dan commit v0.6.3 tidak membawa secret baru, jadi bundle deploy tidak diperlukan kali ini.

**Fitur upstream baru:** editor API key draft-state (di atas), header CommandCode dari `OPENCODE_CONSOLE_OAUTH`, font ikon material-symbols lokal (`src/app/fonts/material-symbols-outlined.woff2` + `scripts/build-icon-font.mjs`) menggantikan CDN, `DeferredGoogleAnalytics`, settings route baru (`/api/settings` +39 baris), dan perbaikan grouping/sorting usage.

---

## Planned Features

_Belum ada fitur lain yang direncanakan._
