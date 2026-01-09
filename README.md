# Rehber Uygulaması

Windows için Electron tabanlı modern bir rehber (contacts) uygulaması.

## Özellikler

- 📥 **Çoklu Format Desteği**: CSV, VCF (vCard), JSON formatlarında dosya içe aktarma
- ✅ **Toplu Seçim ve Silme**: Kişileri seçip toplu olarak silme
- 📋 Detaylı ve güzel arayüz ile kişi listeleme
- 🔍 İsim, telefon, e-posta ile arama
- 💾 Veriler otomatik olarak kaydedilir
- 🎨 Modern ve responsive tasarım
- 📁 Veri dosyası konumunu görüntüleme

## Kurulum

1. Bağımlılıkları yükleyin:
```bash
npm install
```

2. Uygulamayı çalıştırın:
```bash
npm start
```

## EXE Oluşturma

Windows için EXE dosyası oluşturmak için:

```bash
npm run build-win
```

Oluşturulan EXE dosyası `dist` klasöründe bulunacaktır.

## Desteklenen Dosya Formatları

### CSV Formatı

CSV dosyanız şu sütunları içerebilir (Türkçe veya İngilizce):

- `name` / `isim` / `Name` / `İsim` / `Ad Soyad` - Kişi adı
- `phone` / `telefon` / `Phone` / `Telefon` - Telefon numarası
- `email` / `ePosta` / `Email` / `E-posta` - E-posta adresi
- `company` / `sirket` / `Company` / `Şirket` - Şirket adı
- `title` / `unvan` / `Title` / `Unvan` - Ünvan
- `address` / `adres` / `Address` / `Adres` - Adres
- `notes` / `notlar` / `Notes` / `Notlar` - Notlar

**Örnek CSV:**
```csv
name,phone,email,company,title
Ahmet Yılmaz,0532 123 45 67,ahmet@example.com,ABC Şirketi,Müdür
Ayşe Demir,0533 234 56 78,ayse@example.com,XYZ Ltd.,Yazılım Geliştirici
```

### VCF (vCard) Formatı

Standart vCard formatını destekler. Telefon, e-posta, adres, şirket, ünvan ve notlar otomatik olarak parse edilir.

**Örnek VCF:**
```
BEGIN:VCARD
VERSION:3.0
FN:Ahmet Yılmaz
TEL;TYPE=CELL:05321234567
EMAIL:ahmet@example.com
ORG:ABC Şirketi
TITLE:Müdür
END:VCARD
```

### JSON Formatı

JSON formatında kişi listesi veya tek bir kişi objesi desteklenir.

**Örnek JSON:**
```json
[
  {
    "name": "Ahmet Yılmaz",
    "phone": "0532 123 45 67",
    "email": "ahmet@example.com",
    "company": "ABC Şirketi",
    "title": "Müdür"
  }
]
```

## Kullanım

### Toplu Silme

1. Kişi kartlarının sağ üst köşesindeki checkbox'ları kullanarak kişileri seçin
2. "Tümünü Seç" butonu ile tüm görünen kişileri seçebilirsiniz
3. "Seçilenleri Sil" butonuna tıklayarak seçili kişileri toplu olarak silebilirsiniz

## Veri Saklama

Kişi verileri otomatik olarak kullanıcı veri klasöründe `contacts.json` dosyasına kaydedilir.

## Teknolojiler

- Electron
- Node.js
- PapaParse (CSV parsing)
- VCF/vCard parser (manuel implementasyon)
- Vanilla JavaScript
- Modern CSS

## Örnek Dosyalar

Projede örnek dosyalar bulunmaktadır:
- `example-contacts.csv` - CSV format örneği
- `example-contacts.vcf` - VCF format örneği
