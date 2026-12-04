# Dopis Ježíškovi 🎄

Webová aplikace pro zapisování vánočních přání Ježíškovi – v duchu klasických českých Vánoc.
Funguje v prohlížeči, dá se nainstalovat do telefonu jako aplikace (PWA) a funguje i bez internetu.

**Adresa:** <https://kozakpetr1.github.io/vanoce/>

## Co aplikace umí

- zapsat přání – pro koho, co, poznámku a jak moc si ho dotyčný přeje (1–3 hvězdičky),
- přání upravit nebo smazat, filtrovat podle osoby,
- odpočet do Štědrého dne,
- přání se ukládají jen v zařízení (localStorage) – nikam se neodesílají,
- po instalaci se spouští jako samostatná aplikace a funguje i offline.

---

## Instalace na Android

Aplikace se instaluje přímo z prohlížeče, nepotřebujete Google Play.
Názvy položek v menu se mohou podle verze prohlížeče mírně lišit.

### Google Chrome (doporučeno)

1. Otevřete v Chrome adresu **<https://kozakpetr1.github.io/vanoce/>**.
2. Počkejte, až se stránka úplně načte (pár sekund – na pozadí se ukládá pro offline použití).
3. Nainstalujte aplikaci jedním ze dvou způsobů:
   - dole se objeví lišta **„Instalovat aplikaci“** / **„Přidat aplikaci Ježíšek na plochu“** → klepněte na ni, **nebo**
   - klepněte na menu **⋮** (vpravo nahoře) → **„Instalovat aplikaci“** (ve starších verzích **„Přidat na plochu“** → **„Instalovat“**).
4. Potvrďte tlačítkem **Instalovat**.
5. Ikona se zlatou hvězdou a názvem **Ježíšek** se objeví na ploše a v seznamu aplikací.

### Samsung Internet

1. Otevřete adresu aplikace.
2. Klepněte na ikonu **instalace** v adresním řádku, nebo na menu **≡** → **„Přidat stránku do“** → **„Domovská obrazovka“**.
3. Potvrďte **Přidat**.

### Firefox

1. Otevřete adresu aplikace.
2. Klepněte na menu **⋮** → **„Instalovat“** (případně **„Přidat na plochu“**).
3. Potvrďte přidání na plochu.

### Ověření, že vše funguje

1. Spusťte aplikaci z ikony na ploše – otevře se bez adresního řádku, jako běžná aplikace.
2. Zapněte režim letadlo a aplikaci zavřete a znovu otevřete – musí se načíst a jít používat.

### Aktualizace

Aplikace se aktualizuje sama. Při spuštění s připojením k internetu si vždy stáhne nejnovější verzi;
bez připojení použije naposledy uloženou. Pokud novinku nevidíte, aplikaci úplně zavřete
(i ze seznamu spuštěných aplikací) a otevřete znovu.

### Odinstalace

Podržte prst na ikoně **Ježíšek** → **Odinstalovat** (nebo **Informace o aplikaci** → **Odinstalovat**).

> ⚠️ **Pozor na data:** přání jsou uložena v prohlížeči, ze kterého jste aplikaci nainstalovali.
> Smazáním dat webu (nebo dat celého prohlížeče) se přání nenávratně smažou.
> Odinstalace aplikace Chrome data obvykle ponechá, ale nespoléhejte na to.

### Řešení potíží

| Problém | Řešení |
|---|---|
| Nenabízí se „Instalovat aplikaci“ | Stránku jednou obnovte a počkejte pár sekund. Ověřte, že je otevřená přes **https://** a ne v anonymním okně. Pokud je aplikace už nainstalovaná, Chrome instalaci znovu nenabídne. |
| Ikona se objevila jen jako záložka (s malým logem prohlížeče) | Prohlížeč použil „zástupce“ místo instalace. Zástupce smažte a v Chrome použijte **„Instalovat aplikaci“**. |
| Offline se nenačte | Aplikaci aspoň jednou otevřete s internetem a nechte ji úplně načíst. |
| Zobrazuje se stará verze | Zavřete aplikaci úplně a otevřete znovu s internetem. Případně Chrome → **Nastavení → Nastavení webu → Všechny weby → kozakpetr1.github.io → Vymazat** (smaže i uložená přání!). |

---

## Pro vývojáře

### Struktura

| Soubor | Účel |
|---|---|
| `index.html` | stránka, CSP hlavička, odkazy na ikony a manifest |
| `style.css` | vzhled (mobile first), lokální písma |
| `script.js` | správa přání v localStorage, sníh na canvasu, registrace service workeru |
| `sw.js` | service worker – offline režim (síť napřed, při výpadku uložená kopie) |
| `site.webmanifest` | manifest PWA (název, barvy, ikony) |
| `favicon.svg`, `favicon.ico`, `apple-touch-icon.png`, `icon-*.png` | ikony |
| `fonts/` | písma Lora a Great Vibes (licence SIL OFL 1.1) |

### Lokální spuštění

Service worker vyžaduje HTTPS nebo `localhost`, stránku proto neotvírejte jako soubor, ale přes server:

```powershell
python -m http.server 5500 --bind 127.0.0.1
```

a otevřete <http://localhost:5500>.

### Nasazení

Web se publikuje přes **GitHub Pages** z větve `main` – stačí změny commitnout a pushnout,
během pár minut jsou na <https://kozakpetr1.github.io/vanoce/>.

Při **přidání, přejmenování nebo odebrání souboru** upravte seznam `PRECACHE` v `sw.js`
a zvyšte `VERSION` (např. `v1` → `v2`), aby si nainstalované aplikace stáhly nový seznam souborů.
Pouhé úpravy obsahu existujících souborů zvýšení verze nevyžadují.

### Kontrola PWA

V desktopovém Chrome otevřete web, **F12 → Application**:
- **Manifest** – nesmí hlásit chyby, ikony se zobrazí,
- **Service workers** – stav *activated and is running*, zaškrtnutím **Offline** otestujete offline režim.
