# Home Assistant 3.0

[Ranní hlasové hlášení](docs/RANNI_HLASENI.md): každý den v 5:30 čas, dnešní svátek a počasí; zapnutí se zkušebním přehráním na konkrétním tabletu.

[Animované počasí](docs/ANIMOVANE_POCASI.md): sníh s lopatou, déšť s deštníkem, podzimní listí s foukačem a sezónní zimní panáček. Nastavení obsahuje vypínač i krátké ukázky.

Nově: [sdílený receptář](docs/RECEPTY.md) pro počítač i tablet (Snídaně, Svačina, Oběd, Večeře, Pečení). Na přání majitele je přístup včetně úprav a relé bez hesla. `DASHBOARD_ACCESS=private` znovu zapne původní přihlášení.

Český ovládací panel: ESP32 → ověřené HTTPS → Railway → tablet nebo telefon. Nový vzhled navržený modelem Astra, sdílené vzkazy, úkoly a nákupy, kuchyňský časovač, české svátky, Open-Meteo, energie, historie a noční spořič 22–5.

Původní plný lokální panel 2.2.3 zůstává ve firmwaru jako nouzový přístup. GPIO26/33 ACTIVE LOW, obě relé při startu vypnutá. Žádná garáž ani další domácí server.

- [Audit reference a architektura](docs/V3_AUDIT_A_ARCHITEKTURA.md)
- [Railway, Arduino a tablet — návod](docs/V3_NASAZENI.md)
- [Kompletní standalone Arduino sketch](firmware/arduino/HomeAssistant_ESP32_v3_0_0/HomeAssistant_ESP32_v3_0_0.ino)
- [Přesné výsledky ověření](docs/V3_OVERENI.md)

Kontroly: `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:firmware`, `npm run build`. Produkce: `npm run start:railway`, Node 24 a připojený volume `/data`. Proměnné viz `.env.example`. Cloudový web je výchozí bez hesla; starší pokyny k přihlášení platí pro režim `DASHBOARD_ACCESS=private`.

Firmware vzniká reprodukovatelně: `py -3 scripts/build-firmware-v3.py`. Soukromá kopie s konfigurací je pouze v ignorovaném `exports/`. Soubory 2.2.3 a starší modulární v2 slouží jako reference, nová verze je v3.

Fyzické nahrání ESP32 není součástí automatické přípravy. Softwarové testy a GPIO ACK nenahrazují ověření kontaktů relé a čidel na konkrétní desce. Výsledky rozlišují simulaci, kompilaci, Railway a hardware.

