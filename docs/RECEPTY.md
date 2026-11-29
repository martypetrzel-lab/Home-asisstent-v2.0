# Recepty a přístup bez hesla

Na webu otevřete **Recepty** nebo `/recepty`. Zvolte **Snídaně, Svačina, Oběd, Večeře nebo Pečení**, klikněte na **Nový recept**, doplňte název, suroviny a postup a stiskněte **Uložit recept**. Pečení je samostatná kategorie pro sladké i slané recepty z trouby. Recept lze upravit, přesunout do jiné kategorie nebo odebrat ze seznamu. Vyhledávání filtruje názvy ve zvolené kategorii.

Stejnou adresu otevřete na počítači i tabletu. Server ukládá recepty do `recipes.sqlite` ve složce `CLOUD_DATA_DIR` (na Railway `/data`, při místním vývoji `.data`). Používá stávající připojený disk; není potřeba další služba ani změna ESP32. Recepty jsou oddělené od telemetrie v `home.sqlite`. Zálohování disku musí zahrnout oba soubory včetně jejich SQLite WAL dat.

Seznam a otevřený recept se na aktivních zařízeních obnovují každých 10 sekund a při návratu do okna. Rozepsaný formulář se vzdálenou aktualizací nepřepíše. Pokud jiný klient uloží změnu dřív, server vrátí konflikt a text zůstane ve formuláři k překopírování. Po zrušení úprav načtěte aktuální recept. Ukládání vyžaduje internet; recepty se neukládají do offline fronty ani do úložiště prohlížeče. Odebrání je archivace v databázi, nikoliv fyzické smazání řádku.

Na výslovné přání majitele je výchozí přístup k webu **bez hesla**, včetně úprav receptů a ovládání relé. Každý, kdo otevře veřejnou adresu, může tyto funkce používat. Pro opětovné vyžadování původního hesla nastavte na Railway `DASHBOARD_ACCESS=private`; pro bezheslový režim `public` nebo proměnnou vynechte. Původní `DASHBOARD_PASSWORD` a `SESSION_SECRET` zůstávají pro možnost návratu a stávající kontrolu konfigurace.

`DEVICE_TOKEN`, ověřování HTTPS ESP32 a kontrola potvrzení příkazů relé zůstávají zachované. Zápisy z prohlížeče kontrolují `Origin` proti `DASHBOARD_ORIGIN`; API receptů ani živých hodnot se nekešuje.

API: `GET /api/recipes` vrací seznam, `GET /api/recipes?id=…` detail. `POST` vytváří recept z polí `category`, `title`, `ingredients`, `steps`; `PATCH` navíc potřebuje `id` a `version`; `DELETE` archivuje pomocí `id` a `version`. Zastaralá verze vrátí 409. Kategorie jsou `breakfast`, `snack`, `lunch`, `dinner`, `baking`.

