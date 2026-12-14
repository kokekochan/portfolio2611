import { config } from '../../assets/js/config.js';
import { esc, icon, longBrand } from '../components/common.mjs';
import { two } from '../../assets/js/shared.js';

export function demo(c) {
  return `<!doctype html>
<html lang="de" class="demo" data-assets="../assets/">
<head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex,nofollow,noarchive"><meta name="referrer" content="no-referrer">
  <meta name="description" content="Die drei interaktiven Entwürfe der Wärmepumpenstudie von Juno Henseler.">
  <meta name="copyright" content="© 2026 Juno Henseler. Alle Rechte vorbehalten.">
  <title>${esc(c.client.name)} · Drei Entwürfe von Juno Henseler</title>
  <link rel="icon" href="../assets/brand/${c.client.mark}" type="image/svg+xml">
  <link rel="stylesheet" href="../assets/css/base.css">
  <link rel="stylesheet" href="../assets/css/demo.css">
  <script type="module" src="../assets/js/demo.js"></script>
</head>
<body>
  <header class="wrap${longBrand(c)}"><div class="brand">${c.mark}<span><b>${esc(c.client.name)}</b><small>${esc(c.client.trade)}</small></span></div>
    <div class="byline">Juno Henseler <span>Konzept &amp; Art Direction</span></div>
  </header>
  <main class="wrap" id="inhalt">
    <div class="desk">
      <div><p class="issue">Wärmepumpen &nbsp; / &nbsp; Studie 2026</p>
        <h1>Drei Wege <i>zur Wärme.</i></h1></div>
      <label class="launch">Einstieg wählen
        <select id="entry">
          <option value="start">Startseite</option>
          <option value="technik">Zerlegung</option>
          <option value="explosion">Explosionsansicht</option>
          <option value="drawing">Maßzeichnung</option>
          <option value="funktion">Kältekreis</option>
          <option value="compressor">Kompressor im Schnitt</option>
          <option value="haus">Schall am Fenster</option>
          <option value="heizkosten">Heizkosten</option>
          <option value="making-of">Making-of</option>
        </select>
      </label>
    </div>
    <div class="editions">
    ${c.client.editions.map((key,i)=>{
      const edition=config.editions[key],name=key.toLowerCase();
      return `<a href="../${edition.path}index.html?demo=P01" class="option variant-${name}" data-path="../${edition.path}">
        <div class="frame"><img src="../assets/images/demo-${name}.webp" width="960" height="540" alt=""></div>
        <div class="option-name"><span>${two(i+1)}</span><h2>${edition.name}</h2>${icon('ne')}</div>
        <p>${edition.description}</p>
        </a>`;
    }).join('')}
    </div>
    <div class="review-tools"><div>
      <label for="code">Prüfkennung</label>
      <input id="code" maxlength="10" autocomplete="off" value="P01" pattern="(?:[A-Za-z0-9]|-){1,10}">
      <p>Nur ein Kürzel, keine Namen. Die Kennung steht im Sichtvermerk und in der Adresse.</p>
    </div>
    <p>Während der Präsentation wechseln Sie über den Sichtvermerk zwischen den Entwürfen. Mit <kbd>Alt</kbd> + <kbd>Umschalt</kbd> + <kbd>D</kbd> kehren Sie hierher zurück.</p>
    </div>
  </main>
  <footer class="wrap"><span>© 2026 Juno Henseler · Nur zur Ansicht</span><a href="../hinweis.html#rechte">Nutzungsrechte ${icon('ne')}</a></footer>
</body></html>`;
}
