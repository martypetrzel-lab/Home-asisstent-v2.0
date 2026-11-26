# Ranní hlasové hlášení v 5:30

Na tabletu otevřete **Nastavení → Hodiny a noční klid → Ranní hlášení v 5:30** a stiskněte **Zapnout a vyzkoušet hlášení**. Po spuštění českého hlasu se funkce zapne a uloží na tomto konkrétním zařízení. Zkontrolujte skutečný zvuk a hlasitost. Zapnutí na počítači nezapne hlas v tabletu. Přímo zde lze hlas zastavit nebo celé ranní hlášení vypnout.

Každé ráno mezi 05:30:00 a 05:30:59 Europe/Prague (včetně změn letního času) se při první kontrole přehraje: „Dobré ráno. Je pět hodin a třicet minut. Dnes má svátek … Venku je podle Open-Meteo …“. Kontrola běží každých pět sekund. Text používá svátek aktuálního dne a čerstvá modelová venkovní data z Open-Meteo. Při nedostupném nebo zastaralém počasí výslovně řekne, že počasí není dostupné. Nemění žádné relé ani firmware.

Tablet musí být vzhůru, s otevřeným webem v popředí, dostupným českým hlasem a nenulovou hlasitostí. Web neprobudí uspaný ani vypnutý Android a není systémovým budíkem. Ručně zobrazené hodiny webu přehrání nebrání; dokončený kuchyňský alarm má přednost. Po restartu či novém načtení prohlížeče může být potřeba ruční zkušební přehrání kvůli pravidlům automatického zvuku. Počítač doma nemusí běžet.

Používá se Web Speech API a český hlas dostupný v zařízení, přednostně místní hlas. Pokud český hlas není dostupný, aplikace zobrazí pokyn k instalaci češtiny v nastavení převodu textu na řeč. Některé hlasy operačního systému mohou potřebovat internet. Aplikace se nepřipojuje k další placené hlasové službě.

Ukázka začíná slovem „Ukázka“ a může se přehrát kdykoliv. Pravidelné ranní hlášení se při neúspěchu automaticky neopakuje a nedohání se po 05:30. Denní pokus se ukládá v úložišti prohlížeče a karty se koordinují přes Web Locks (starší prohlížeče přes vlastnictví záznamu), aby obnovení stránky či více karet nezpůsobilo opakovaný hlas. Vymazání webového úložiště smaže tuto ochranu i nastavení. Různá zařízení jsou nezávislá.

Ověřeno softwarově: zimní i letní čas, přechodové dny, hranice 05:30, svátky, neplatné/zastaralé počasí a opakované denní pokusy. V prohlížeči ověřeno spuštění českého hlasu i zastavení. Skutečný ranní provoz a reproduktor tabletu musí ověřit majitel na zařízení.

Zdroje: [Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesis), [pravidla automatického zvuku Chrome](https://developer.chrome.com/blog/autoplay/).
