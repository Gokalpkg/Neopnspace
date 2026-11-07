# NEON SPACE: GALAXY SURVIVOR (v1.8.5 - versionCode: 63)
# GOOGLE PLAY CONSOLE YUKLEME VE YAYINLAMA REHBERI

Bu klasor, oyununuzun en guncel dijital imzali AAB paketini, yuksek cozunurluklu pazarlama gorsellerini, A/B testi ikonlarini ve 10 dilde hazir magaza metinlerini eksiksiz icerir.

---

## 1. YAYINLANACAK DOSYALAR VE YUKLEME ADRESLERI

| Dosya | Boyut / Cozunurluk | Nereye Yuklenecek? (Google Play Console) |
|---|---|---|
| `app-release.aab` | 20.3 MB (Dijital Imzali) | **Surumler (Production) -> Yeni Surum Olustur** |
| `01_app_icon_512x512.png` | 512 x 512 px PNG | **Ana Magaza Girisi -> Uygulama Simgesi (Varyant A)** |
| `icon_ab_test_variant_b_512.png` | 512 x 512 px PNG | **Magaza Girisi Denemeleri (A/B Testi Varyant B)** |
| `02_feature_graphic_1024x500.png` | 1024 x 500 px PNG | **Ana Magaza Girisi -> One Cikan Gorsel** |
| `03_screenshot_1_hangar.png` | 1080 x 1920 px PNG | **Ana Magaza Girisi -> Telefon Ekran Goruntuleri (1)** |
| `04_screenshot_2_boss_combat.png` | 1080 x 1920 px PNG | **Ana Magaza Girisi -> Telefon Ekran Goruntuleri (2)** |
| `05_screenshot_3_lucky_chest.png` | 1080 x 1920 px PNG | **Ana Magaza Girisi -> Telefon Ekran Goruntuleri (3)** |
| `06_screenshot_4_weapon_evolution.png` | 1080 x 1920 px PNG | **Ana Magaza Girisi -> Telefon Ekran Goruntuleri (4)** |
| `privacy-policy.html` | Canli Gizlilik Politikasi | **Uygulama Icerigi -> Gizlilik Politikasi URL** |

---

## 2. ADIM ADIM PLAY STORE'A SURUM YUKLEME

### Adim 1: Yeni Surum Olusturma
1. [Google Play Console](https://play.google.com/console) panelinize giris yapin.
2. Sol menuden **Surumler (Production)** veya **Uretim** sekmesine tiklayin.
3. Sag ustteki **"Yeni surum olustur"** (Create new release) butonuna basin.

### Adim 2: AAB Paketini Yukleme
1. Bilgisayarinizdan su dosyayi surukleyip birakin:
   `C:\Users\USER\Desktop\YEPISYENI\play_store_assets\app-release.aab`
   *(Veya `android\app\build\outputs\bundle\release\app-release.aab`)*
2. Dosyanin basariyla yuklendigini ve surumun **1.8.5 (63)** olarak dogrulandigini gorun.

### Adim 3: Surum Notlarini Yapistirma (Release Notes)

#### Turkce (tr-TR):
```text
- Pacing ve Savas Dengesi: Ilk seviyelerdeki sik duraklamalar giderildi; savas akisi kesintisiz ve akici hale getirildi.
- Hizli Sinerji Secimi: Seviye atlama ekranina tek tikla en iyi silah kombinasyonunu alan "Hizli Sec" butonu eklendi.
- 4 Kademeli Kozmik Sandik: Siradan kargodan Efsanevi Buyuk Ikramiyeye kadar yukselen sok dalgalari, isik sutunlari ve devasa oduller!
- Kuantum Madenci Dron & Cevrimdisi Kazanc: Siz yokken dronlariniz kristal biriktirir.
- 10 Efsanevi Silah Evrimi ve performans iyilestirmeleri.
```

#### Ingilizce (en-US):
```text
- Combat Pacing Overhaul: Smooth, continuous early combat flow without jarring interruptions.
- Quick Synergy Pick: Instantly draft optimal evolution components with a single tap.
- 4-Tier Quantum Chests: Escalating pixel shockwaves, light pillars, and mythic jackpot bounties!
- Quantum Drone Miner & Offline Bounties: Idle crystals collected while away.
- 10 Mythic Weapon Evolutions & performance optimizations.
```

### Adim 4: Incelemeye Gonderme
1. Sag alttaki **"Kaydet"** (Save) butonuna basin.
2. **"Surumu incele"** (Review release) butonuna tiklayin.
3. Herhangi bir engelleyici hata (0 Error) olmadigini gorup **"Uretim kanalina cikisi baslat"** butonuna basarak Google onayina gonderin.

---

## 3. GLOBAL MAGAZA METINLERI (%95 TR TUZAGINI KIRMA)

10 farkli dilde hazirlanan tum baslik, kisa aciklama ve detayli ASO metinleri tek bir dosyada toplanmistir:
- Dosya: `play_store_assets/KOPYALA_YAPISTIR_METINLER.txt`
- Ayrintili Rehber: `play_store_assets/GLOBAL_STORE_LISTINGS.md`

Google Play Console -> **Ana Magaza Girisi** -> **Cevirileri Yonet** sekmesinden:
1. **Ingilizce (en-US / en-GB)** (ABD / Ingiltere pazari)
2. **Portekizce (pt-BR)** (Brezilya arcade pazari)
3. **Ispanyolca (es-419 / es-ES)** (Latin Amerika / Ispanya)
4. **Almanca (de-DE)** (Almanya / Avusturya)
5. **Japonca (ja-JP)** (Danmaku / Shmup anavatani)
6. **Korece (ko-KR)** (Guney Kore mobil aksiyon pazari)
7. **Fransizca (fr-FR)**
8. **Cince (zh-TW & zh-CN)**
metinlerini ilgili dillere yapistirarak global organik aramalarda aninda indekslenmeyi saglayin.

---

## 4. IKON A/B TESTI ILE DONUSUMU %25'E CIKARMA

1. Google Play Console -> **Buyume (Store presence)** -> **Magaza girisi denemeleri (Store listing experiments)** menusune gidin.
2. **"Yeni deneme olustur"** butonuna tiklayin:
   - **Deneme Adi:** `Icon CTR Optimization - Supernova Apex`
   - **Hedef Kitle:** Global (Tum Ulkeler)
   - **Hedef Metrik:** Yukleme Orani (Install Rate)
   - **Bolunme:** %50 / %50
   - **Orijinal (Varyant A):** `01_app_icon_512x512.png` (Mevcut ahtapot savasi)
   - **Test Edilecek (Varyant B):** `icon_ab_test_variant_b_512.png` (Yuksek kontrastli altin/cyan Chrono Apex)
3. Denemeyi baslatin. 14 gun boyunca Google en yuksek indirmeyi getiren ikonu otomatik olarak sececektir.

---

## 5. POLITIKA VE GUVENLIK BILGILERI

- **Paket Kimligi:** `com.kaunos.neonspace`
- **Uygulama ID:** `4975743417199686988`
- **Icerik Derecelendirmesi:** PEGI 3+ / Everyone (E)
- **Emoji Durumu:** Tum metinlerde kesinlikle 0 Unicode Emoji (Politika guvenli).
- **Canli Gizlilik Politikasi:** `https://gokalpkg.github.io/Neopnspace/privacy-policy.html`
- **Imza Sertifikasi:** SHA-256 parmak izi `neon-release-key.jks` ile Google Play App Signing uyumludur.
