# DGS Calisma Takip

DGS (Dikey Gecis Sinavi) hazirlik sureci icin gelistirilmis, tarayici tabanli calisma takip uygulamasi. Kurulum gerektirmez, internet baglantisi olmadan calisir, tum veriler yerel olarak saklanir.

## Ozellikler

### Dashboard
- Sinava kalan gun geri sayimi ve tarih ayarlama
- Hedef net belirleme ve son deneme ile karsilastirma
- Calisma serisi takibi (kac gun ust uste calisildi)
- Kronometre ve geri sayim zamanlayicisi
- Bugünün programi (plan + gorevler) — toggle ile tamamlama
- Konu ilerleme ozeti, son deneme ve son notlar

### Konular
- Konu ekleme: video listesi, sadece sayi veya alt konular modunda
- Her konuya renk atama
- Video bazli ilerleme takibi
- Otomatik calisma plani olusturma
  - Konu basina gunluk video hedefi
  - Plan baslangic tarihi secimi
  - Yeniden olusturmada mevcut tamamlanma verisi uyarisi
- Plan ozeti: bugunun programi toggle ile tamamlanabilir

### Takvim
- Aylik takvim gorunumu
- Her gunde o gune ait plan ogeleri ve gorevler
- Gecmis gunler gorsellestirmesi: tamamlanan (cizili + tik), tamamlanmayan (kirmizi + carpis)
- Gun detay paneli: plan ogesi ve gorev toggle
- Tekrarli gorevler `createdAt` tarihinden sinav tarihine kadar kendi gunlerinde gosterilir

### Notlar
- Baslik + icerik + kategori
- Kategori yonetimi (ozel kategoriler tanimlanabilir)
- Baslik ve icerik uzerinde canli arama

### Denemeler
- Matematik ve Turkce bolumu icin dogru/yanlis girisi (maks 40 soru/bolum)
- Net otomatik hesaplama (net = dogru - yanlis/4)
- Gelisim grafigi: toplam, Matematik ve Turkce netleri
- Grafige hedef net cizgisi

### Gorevler
- Tek seferlik gorev (son tarih ile) veya tekrarli gorev (hafta gunu secimi)
- Oncelik: yuksek / orta / dusuk
- Kategori ve not alani
- Tekrarli gorevlerde gunluk tamamlanma gecmisi (`doneDates[]`)
- Basliga gore canli arama
- Filtre: Bekleyenler / Tamamlananlar / Tumu

## Kullanim

### 1. Ilk acilista
Uygulama acildiginda veri dosyasi secenegi cikiyor:
- **Yeni Basla** — ilk kez kullaniyorsan, yeni bir JSON dosyasi olustur
- **Mevcut Dosyayi Ac** — daha once kaydedilen dosyan varsa yukle
- **Simdilik atla** — sadece tarayici belleginde sakla (sekme kapaninca kalici, ancak tarayici temizlenirse silinir)

### 2. Sinav tarihini ayarla
Dashboard'da geri sayim kutusundaki tarih alanina sinav tarihini gir, **Kaydet**'e bas. Hedef net varsa yanindaki alana yaz.

### 3. Konu ekle
**Konular** sayfasina gec, **Konu Ekle**'ye tikla:
- *Video Listesi* — her satira bir video/konu adi yaz (plan otomatik video isimlerini kullanir)
- *Sadece Sayi* — toplam video sayisini gir
- *Alt Konular* — konuyu alt basliklara bol, her birine video sayisi ata

### 4. Calisma plani olustur
Konular sayfasinda **Plan Olustur**'a tikla:
- Her konu icin gunluk video hedefini ayarla
- Planin baslayacagi tarihi sec
- **Kaydet**'e bas — takvim otomatik dolar

### 5. Gunluk kullanim
- **Dashboard** acildiginda bugünün programi gorünür; plan ogelerine tiklayarak tamamlandi isaretle
- **Takvim**'de bir gune tiklayinca detay paneli acilir; plan ogeleri ve görevler ayri ayri tik/carpis ile isaretlenebilir
- **Konular** sayfasindaki "Bugunun Programi" bolumunden de ayni sekilde tamamlanma toggllanabilir
- **+1 Video Tamamla** butonu konunun genel tamamlanan video sayisini arttirir

### 6. Gorev ekle
**Gorevler** sayfasinda **Gorev Ekle**'ye tikla:
- Tekrar gunu secersen (Pzt, Sal...) gorev tekrarli olur ve takvimde her secilen gunde gosterilir
- Tekrarli gorevler `createdAt` tarihinden once ve sinav tarihinden sonra takvimde gosterilmez
- Her gunun tamamlanmasi ayri kayit tutulur (gecmis gunler etkilenmez)

### 7. Deneme ekle
**Denemeler** sayfasinda **Deneme Ekle**'ye tikla:
- Matematik ve Turkce icin dogru/yanlis sayisi gir (maks 40 soru her bolum)
- Net otomatik hesaplanir
- **Grafik** sekmesinde gelisim egrisi ve hedef net cizgisi gorünür

### 8. Not al
**Notlar** sayfasinda kategori ile not olusturulabilir. Arama kutusuna yazinca baslik ve icerik icerisinde canli filtreleme yapilir.

---

## Kurulum

Kurulum gerekmez. Node.js, paket yoneticisi, build adimlari veya sunucu yoktur.

Projeyi indir, `index.html` dosyasini dogrudan tarayicida ac. Uygulama hazir.

```
# Ornek: klasoru indirip ac
open dgs/index.html
```

Tek gereksinim modern bir tarayici (Chrome, Edge, Firefox, Safari). Dosyaya baglama ozelligi icin File System API destegi gereklidir (Chrome / Edge onerilir).

> File System API destekleyen tarayicilarda (Chrome, Edge) veriyi disarida bir JSON dosyasina baglamak mumkundur.

## Veri Yonetimi

Veriler varsayilan olarak tarayicinin `localStorage` alaninda saklanir. Sayfayi kapatip actiktan sonra veriler korunur.

### Dosyaya baglama (onerilen)
Navbar'daki baglanti butonuna tikla:
- **Yeni Basla** — yeni bir `dgs-data.json` dosyasi olusturur ve tum degisiklikleri otomatik yazar
- **Mevcut Dosyayi Ac** — daha once kaydedilen dosyayi yukler ve senkronize eder

Dosya baglantisi IndexedDB'de saklanir; tarayiciyi kapatip acarken tekrar izin istenir.

### Disari / Iceri Aktar
File System API desteklemeyen tarayicilarda (Firefox vb.) JSON dosyasi indirme/yukleme ile yedekleme yapilabilir.

### Veri Formati

```json
{
  "version": 1,
  "savedAt": "2026-05-20T10:00:00.000Z",
  "notes": [...],
  "tasks": [...],
  "subjects": [...],
  "exams": [...],
  "studyPlan": { "2026-05-20": [...] },
  "settings": {
    "examDate": "2026-09-14",
    "targetNet": 65,
    "dailyVideoGoal": 3,
    "subjectGoals": {},
    "noteCategories": [...]
  }
}
```

## Proje Yapisi

```
dgs/
├── index.html
└── assets/
    ├── css/
    │   └── style.css
    └── js/
        ├── storage.js    — localStorage, File System API, veri metodlari
        ├── app.js        — navigasyon, modal, toast koordinatoru
        ├── dashboard.js  — ana ekran, zamanlayici, istatistikler
        ├── subjects.js   — konu yonetimi, plan olusturma
        ├── calendar.js   — aylik takvim, gun detayi, tamamlanma takibi
        ├── notes.js      — not yonetimi, kategori, arama
        ├── exams.js      — deneme kaydi, net hesaplama, SVG grafik
        └── tasks.js      — gorev yonetimi, tekrar, arama
```

## Teknik Notlar

- **Cerceve yok.** Saf HTML + CSS + JS. Dis bagimlilik yalnizca Inter fontu (Google Fonts).
- **Tek sayfa.** `App.navigateTo()` ile sayfalar arasi gecis; her modul kendi `render()` ve `bindEvents()` metoduna sahip.
- **Veri katmani izole.** Tum okuma/yazma islemi `Storage` nesnesi uzerinden gider; diger moduller dogrudan `localStorage`'a dokunmaz.
- **Tekrarli gorev tamamlanmasi** `doneDates: string[]` dizisinde saklanir; her gun icin ayri kayit tutulur.
- **Calisma plani tamamlanmasi** plan ogesi basina `done: boolean` alani ile takip edilir; `Storage.togglePlanItemDone()` ile guncellenir.
