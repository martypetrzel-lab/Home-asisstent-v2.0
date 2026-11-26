# Animované počasí

Na hlavním přehledu běží volitelná dekorativní vrstva. V Nastavení → Vzhled a displej → Počasí, které ožívá lze efekty vypnout a vyzkoušet čtyři 20sekundové ukázky. Volba se ukládá na konkrétním zařízení. Ukázka nemění počasí ani měření a běží pouze v Nastavení.

- Sněžení: 32 vloček a panáček s lopatou.
- Déšť a mrholení: 34 kapek a panáček s deštníkem. Bouřka používá déšť bez záblesků.
- Září až listopad bez srážek: 14 listů a foukač listí.
- Prosinec až únor bez srážek: občasný průchod panáčka s lopatou, bez padajících vloček. Jde o sezónní dekoraci, nikoliv o měření sněhové pokrývky.
- Jaro/léto bez srážek: bez efektu. Déšť i sníh mají přednost před ročním obdobím.

Scéna vychází z původního WMO `weather_code` Open-Meteo, nikoliv ze zjednodušené ikony počasí. Sníh: 71, 73, 75, 77, 85, 86. Déšť: 51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99. Kódy 56/57/66/67 znamenají mrznoucí srážky a nezapínají sníh. [Dokumentace Open-Meteo](https://open-meteo.com/en/docs).

Přednost má současný kód. Pokud právě nejsou srážky, lze použít nejbližší budoucí hodinový záznam do 60 minut s pravděpodobností srážek alespoň 60 %. Zítřejší či celodenní maximum animaci nezapne. Sezóna odpovídá měsíci v Europe/Prague. Při chybě či zastarání počasí, načtení starším než 30 minut nebo pozorování starším než 90 minut automatické efekty neběží. Předpověď je modelová, ne záruka skutečných srážek u domu.

Vrstva je `aria-hidden`, nemá dotykové cíle, nezasahuje do dat ani relé a spodní navigace zůstává volná. Používá lokální SVG a CSS animace, bez dalších knihoven a požadavků na cizí servery. Při skrytí karty, zobrazení hodin či alarmu a při omezení pohybu v aplikaci nebo systému se odpojí. Ostatní stránky zůstávají bez animací. Výkon na konkrétním tabletu je potřeba vyzkoušet; lze je jedním přepínačem vypnout.
