import { IonContent, IonPage } from '@ionic/react'

import { isNativeApp } from '../lib/platform'
import { COFFEE_URL, INSTAGRAM_HANDLE, INSTAGRAM_URL } from '../lib/social'
import { savedTheme } from './landingI18n'
import './LandingPage.css'
import './LegalPage.css'

const CONTACT = 'team@littlefootnotes.app'
const STAND = '31. Dezember 2026'
const home = import.meta.env.BASE_URL

const Impressum = () => (
  <>
    <h1>Impressum</h1>
    <h2>Verantwortlich</h2>
    <p>
      Sandro
      <br />
      Neuseeland
      <br />
      E-Mail: <a href={`mailto:${CONTACT}`}>{CONTACT}</a>
      <br />
      Instagram: <a href={INSTAGRAM_URL}>@{INSTAGRAM_HANDLE}</a>
    </p>
    <p>Little Footnotes ist ein privates Projekt und wird nicht von einem Unternehmen betrieben.</p>

    <h2>Haftung für Inhalte</h2>
    <p>
      Die Inhalte der Reisetagebücher stammen von den jeweiligen Reisenden und ihren Followern. Für diese Inhalte
      sind die Personen verantwortlich, die sie veröffentlichen. Hinweise auf rechtswidrige Inhalte nehmen wir unter
      der oben genannten Adresse entgegen und entfernen solche Inhalte nach Prüfung.
    </p>

    <h2>Haftung für Links</h2>
    <p>
      Beiträge können Links zu externen Websites enthalten. Auf deren Inhalte haben wir keinen Einfluss; dafür ist
      der jeweilige Anbieter verantwortlich.
    </p>

    <h2>Karten</h2>
    <p>
      Kartendaten © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap-Mitwirkende</a> (ODbL),
      Kartenkacheln von <a href="https://openfreemap.org">OpenFreeMap</a>, Darstellung mit MapLibre.
    </p>

    <h2>Urheberrecht</h2>
    <p>
      © {new Date().getFullYear()} Sandro Scalco. Der Quellcode von Little Footnotes ist Open Source unter der{' '}
      <a href="https://github.com/sansan88/wayfolio/blob/main/LICENSE">BSD-3-Clause-Lizenz</a>. Fotos und Texte in
      den Reisetagebüchern gehören den jeweiligen Reisenden und dürfen nicht ohne deren Zustimmung weiterverwendet
      werden.
    </p>
    <p className="legal-love">
      Made with <span aria-label="Liebe">❤️</span> and some <span aria-label="Kaffee">☕️</span>
    </p>
  </>
)

const Datenschutz = () => (
  <>
    <h1>Datenschutzerklärung</h1>
    <p className="legal-stand">Stand: {STAND}</p>
    <p>
      Diese Erklärung beschreibt, welche Personendaten Little Footnotes bearbeitet, wozu und wo sie gespeichert werden. Sie
      richtet sich nach dem neuseeländischen Privacy Act 2020 und berücksichtigt das Schweizer Datenschutzgesetz
      (DSG) sowie die Datenschutz-Grundverordnung der EU (DSGVO), soweit sie auf Nutzende in der Schweiz und der EU
      anwendbar sind.
    </p>

    <h2>1. Verantwortlicher</h2>
    <p>
      Sandro, Neuseeland – <a href={`mailto:${CONTACT}`}>{CONTACT}</a>
    </p>

    <h2>2. Welche Daten wir bearbeiten</h2>
    <h3>Reisende mit Konto</h3>
    <ul>
      <li>E-Mail-Adresse und Anzeigename (für Anmeldung per E-Mail-Link und zur Kennzeichnung von Beiträgen)</li>
      <li>Passwort, falls ihr eines festlegt – gespeichert nur als Prüfwert (Hash), nie im Klartext</li>
      <li>
        Profilfoto, falls ihr eines hochladet: auf 256 × 256 Pixel verkleinert, privat gespeichert und neben eurem Namen
        an euren Beiträgen gezeigt – für Mitreisende und für alle mit eurem Reise- oder Beitrags-Link. Ihr könnt es
        jederzeit unter «Reisen › Dein Profil» ändern oder entfernen; beim Entfernen wird die Datei gelöscht.
      </li>
      <li>Reisen und Beiträge: Texte, Fotos, Sprachnachrichten, Links</li>
      <li>Standorte (Koordinaten, Ortsname, Zeitpunkt), die ihr bei einem Update bewusst erfasst</li>
      <li>Antworten auf Beiträge eurer Follower</li>
    </ul>
    <h3>Follower ohne Konto</h3>
    <ul>
      <li>Selbst gewählter Anzeigename</li>
      <li>
        Ein zufälliges Geräte-Kennzeichen, das im Browser gespeichert wird; auf dem Server liegt davon nur ein
        nicht umkehrbarer Hashwert
      </li>
      <li>Reaktionen und Antworten</li>
    </ul>
    <h3>Diagnose auf dem Gerät</h3>
    <p>
      Damit wir Abstürze finden können, merkt sich die App nur auf eurem Gerät (im Speicher des Browsers), wenn die
      Seite unerwartet neu gestartet wurde: Zeitpunkt, welcher Dialog offen war, die Zahl der aufgebauten Karten und
      Bilder und die App-Version – keine Inhalte. Die Liste verlässt das Gerät nicht, ausser ihr kopiert sie unter
      «Reisen» selbst und schickt sie uns; dort lässt sie sich auch löschen.
    </p>
    <h3>Erinnerungen an die Reisenden</h3>
    <p>
      Kommt bei einer laufenden Reise einige Tage (Standard: 3) kein neuer Beitrag, schicken wir den Besitzer:innen der
      Reise eine E-Mail-Erinnerung an die Adresse ihres Kontos – höchstens eine pro Pause. Dafür werten wir nur aus, wann
      der letzte Beitrag erfasst wurde. Die Erinnerung lässt sich pro Reise unter «Reise bearbeiten» ändern oder
      ausschalten.
    </p>

    <h3>Entwürfe</h3>
    <p>
      Beitragsentwürfe (Text, Fotos, Ort, Zeit, Links) speichert die App nur lokal im Browser des Geräts (IndexedDB).
      Sie werden nicht an uns übertragen, bis ihr den Beitrag postet, und lassen sich in der Entwurfsliste jederzeit
      löschen.
    </p>
    <p>
      Gepostete Beiträge und neue oder geänderte Reisen liegen bis zum Hochladen ebenfalls auf dem Gerät – im Browser
      (IndexedDB) oder im Ordner der iOS-App. Ohne Netz warten sie dort, danach wird die Kopie gelöscht. Die iOS-App
      behält zudem angezeigte Fotos als Kopie auf dem Gerät, damit sie auch offline zu sehen sind.
    </p>

    <h3>Tipps «In der Nähe»</h3>
    <p>
      Links, die Reisende in ihre Beiträge setzen (z. B. Google Maps, Websites von Cafés, Museen oder Unterkünften),
      zeigen wir angemeldeten Reisenden anderer Reisen als Tipps in der Nähe. Weitergegeben werden nur die Link-Adresse
      ohne Teilen- und Tracking-Parameter, der Titel der verlinkten Seite und der Ort des Beitrags, auf etwa 1 km
      gerundet – nie Namen, Reisetitel, Texte oder Fotos. Ein Link erscheint frühestens 24 Stunden nach dem Beitrag
      (bzw. nach der eingestellten Standort-Verzögerung) und nur aus Beiträgen, die für Follower sichtbar sind. Unter
      «Reise bearbeiten» lässt sich das pro Reise ausschalten («Links als Tipps teilen»).
    </p>

    <h3>Newsletter-Abos (Community-Konto)</h3>
    <ul>
      <li>
        E-Mail-Adresse, freiwillig ein Name, abonnierte Reisen, gewünschte Häufigkeit (täglich oder
        wöchentlich), Pausen und Versandzeitpunkte. Die Adresse wird per Link bestätigt (Double-Opt-in); erst danach
        verschicken wir Mails. Den Abo-Wunsch (E-Mail-Adresse, Reise, Häufigkeit) merken wir uns bis zur Bestätigung,
        höchstens 14 Tage.
      </li>
      <li>
        Die Reisenden einer Reise sehen Name, E-Mail-Adresse, Häufigkeit und Status ihrer Abonnent:innen und können
        einzelne Abos entfernen.
      </li>
      <li>
        Abmelden geht jederzeit über den Link in jeder Mail oder unter «Meine Abos». Fotos in den Mails sind über
        zeitlich begrenzte Links (30 Tage) eingebunden.
      </li>
    </ul>
    <h3>Warteliste für öffentliche Reisen</h3>
    <ul>
      <li>
        Freiwillig: E-Mail-Adresse, um euch einmalig zu informieren, sobald öffentliche Reisen verfügbar sind. Ein
        Mail an {CONTACT} genügt, und wir löschen den Eintrag.
      </li>
    </ul>
    <h3>Technische Daten</h3>
    <p>
      Beim Aufruf der Seiten verarbeiten die unten genannten Dienstleister technisch notwendige Daten wie IP-Adresse,
      Zeitpunkt und Browsertyp, um die Seiten auszuliefern und Missbrauch abzuwehren.
    </p>

    <h2>3. Zweck und Rechtsgrundlage</h2>
    <p>
      Wir bearbeiten die Daten, um das Reisetagebuch bereitzustellen: Inhalte speichern, sie über den geheimen Link
      mit Familie und Freunden teilen, Reaktionen ermöglichen und – falls gewünscht – Updates per
      E-Mail versenden. Soweit die DSGVO gilt, stützen wir uns auf die Bereitstellung des gewünschten Dienstes (Art. 6
      Abs. 1 lit. b), für den Newsletter auf eure Einwilligung (lit. a) und für die technische Sicherheit auf unser
      berechtigtes Interesse (lit. f).
    </p>
    <p>
      Wir verwenden eure Daten zu keinem anderen Zweck: Wir verkaufen sie nicht, geben sie nicht für Werbung weiter und
      nutzen sie nicht zum Training von KI-Modellen. Daten verlassen den beschriebenen Rahmen nur, wenn ihr es selbst
      auslöst – mit der Schreibhilfe (siehe Anthropic unten) oder wenn ihr Inhalte, etwa ein Bild für Instagram, selbst
      auf anderen Plattformen teilt; dort gelten deren Bedingungen.
    </p>

    <h2>4. Sichtbarkeit</h2>
    <p>
      Reisen sind nicht öffentlich auffindbar. Inhalte sieht nur, wer den geheimen Reise-Link hat – ein Link für
      Tagebuch, Karte und Fotos, zum Ansehen ohne Download-Knopf. Die Reisenden können den Link jederzeit sperren und
      ersetzen und Standorte für Follower zeitverzögert anzeigen lassen. Fotos werden vor dem Hochladen verkleinert;
      dabei werden die eingebetteten Metadaten aus der Datei entfernt. Aufnahmezeit und Aufnahmeort werden vorher
      gelesen und nur zur Einordnung in Galerie und Karte gespeichert.
    </p>

    <h2>5. Dienstleister und Speicherort</h2>
    <ul>
      <li>
        <strong>Supabase</strong> (Supabase Inc., USA): Datenbank, Anmeldung, Dateispeicher und Server-Funktionen.
        Die Daten liegen im Rechenzentrum in Zürich (AWS-Region eu-central-2).
      </li>
      <li>
        <strong>GitHub Pages</strong> (GitHub Inc., USA): Auslieferung der Web-App. Dabei werden technische
        Zugriffsdaten verarbeitet; Inhalte eurer Reisen werden dort nicht gespeichert.
      </li>
      <li>
        <strong>Anthropic</strong> (Anthropic PBC, USA): Nur wenn Reisende «Mit Claude schreiben» antippen, gehen
        ihre Stichworte, Ort, Datum, bis zu vier verkleinerte Fotos, Ausschnitte früherer Beiträge und – falls im
        Profil hinterlegt – die eigenen Vorgaben zum Schreibstil an das
        Sprachmodell Claude, um einen Textentwurf zu erstellen. Anthropic verwendet diese Daten gemäss seinen
        kommerziellen Bedingungen nicht zum Training. Der Entwurf wird erst gespeichert, wenn die Reisenden ihn posten. Die Funktion ist erst nach ausdrücklicher Zustimmung aktiv (Zeitpunkt wird im Profil gespeichert) und lässt sich in den Einstellungen jederzeit ausschalten.
      </li>
      <li>
        <strong>OpenStreetMap Nominatim</strong> (OpenStreetMap Foundation, Vereinigtes Königreich): Beim Erfassen
        eines Standorts sendet der Browser der Reisenden die Koordinaten, um den Ortsnamen zu ermitteln.
      </li>
      <li>
        <strong>Wikipedia</strong> (Wikimedia Foundation, USA): Nur wenn Reisende «In der Nähe» öffnen, fragt unser
        Server dort mit dem auf etwa 1 km gerundeten Standort und dem Umkreis nach Artikeln in der Nähe. Die IP-Adresse der
        Reisenden wird nicht weitergegeben.
      </li>
      <li>
        <strong>Overpass-API</strong> (OpenStreetMap-Daten, overpass-api.de, Deutschland): Wählen Reisende unter «In der
        Nähe» die Orte aus OpenStreetMap, fragt ihr Browser die Overpass-API direkt mit dem auf etwa 1 km gerundeten
        Standort ab; dabei wird die IP-Adresse übermittelt.
      </li>
      <li>
        <strong>OpenFreeMap</strong>: Auslieferung der Kartenkacheln; dabei wird die IP-Adresse übermittelt.
      </li>
      <li>
        <strong>Infomaniak</strong> (Infomaniak Network SA, Schweiz): Domain littlefootnotes.app, E-Mail-Postfach und
        Versand der Anmelde-E-Mails, des Newsletters und der Erinnerungen.
      </li>
    </ul>
    <p>
      Der Betreiber lebt in Neuseeland und greift für Betrieb und Support von dort auf die Daten zu. Neuseeland ist
      von der Schweiz und der EU als Land mit angemessenem Datenschutz anerkannt. Einige Dienstleister haben ihren
      Sitz in den USA oder im Vereinigten Königreich. Eine Bekanntgabe dorthin erfolgt nur, soweit sie für den
      Betrieb nötig ist, gestützt auf Angemessenheitsbeschlüsse bzw. die Standardvertragsklauseln der Dienstleister.
    </p>

    <h2>6. Cookies und lokale Speicherung</h2>
    <p>
      Little Footnotes verwendet keine Tracking- oder Werbe-Cookies und keine Analysedienste. Im Browser gespeichert werden
      nur die Anmeldesitzung, das Geräte-Kennzeichen für Follower, die zuletzt gewählte Reise sowie Entwürfe, wartende
      Beiträge und Kopien zuletzt geladener Inhalte für die Nutzung ohne Netz.
    </p>

    <h2>7. Aufbewahrung und Löschung</h2>
    <p>
      Inhalte bleiben gespeichert, bis die Reisenden sie oder die ganze Reise löschen. Newsletter-Anmeldungen enden mit
      der Abmeldung. Konten bleiben bestehen, bis ihr sie löscht.
    </p>
    <h3>Konto in der App löschen</h3>
    <p>
      Ihr könnt euer Konto jederzeit selbst löschen, in der iOS-App und im Browser: ganz unten im Tab «Reisen» unter
      «Konto löschen». Wer noch keine Reise hat, findet den Knopf auf der Willkommensseite oder unter «Meine Abos». Eine
      Anfrage an uns ist nicht nötig. Vor dem Löschen zeigt die App, was mit jeder Reise passiert; nach der Bestätigung
      wird das Konto sofort und endgültig gelöscht.
    </p>
    <ul>
      <li>
        Gelöscht werden: E-Mail-Adresse, Passwort, Name, Profilfoto, Einstellungen, eure Antworten, Einladungen und
        Newsletter-Abos sowie ein Eintrag in der Warteliste mit derselben Adresse.
      </li>
      <li>
        Reisen ohne Mitreisende werden ganz gelöscht: Beiträge, Fotos, Orte, Links, Follower-Daten und Abos anderer auf
        diese Reise.
      </li>
      <li>
        Eine Reise mit Mitreisenden bleibt für diese bestehen und geht an die Person über, die am längsten dabei ist. Ihr
        wählt, ob eure Beiträge darin mit allen Fotos gelöscht werden oder ohne euren Namen stehen bleiben.
      </li>
      <li>
        Auf dem Gerät, auf dem ihr löscht, entfernt die App auch Entwürfe, wartende Beiträge und gespeicherte Kopien.
      </li>
    </ul>
    <p>
      Fotodateien werden gleich mitgelöscht; gelingt das bei einzelnen nicht sofort, holt es ein täglicher Lauf nach.
      Bereits verschickte E-Mails und Inhalte, die andere selbst gespeichert haben, können wir nicht zurückholen. Kommt
      ihr nicht mehr in euer Konto, schreibt an <a href={`mailto:${CONTACT}`}>{CONTACT}</a>, und wir löschen es für euch.
    </p>

    <h2>8. Eure Rechte</h2>
    <p>
      Ihr könnt Auskunft über eure Daten verlangen, sie berichtigen oder löschen lassen (das Konto auch selbst, siehe Ziffer 7), eine Einwilligung widerrufen
      und – soweit anwendbar – die Herausgabe eurer Daten verlangen. Schreibt dazu an{' '}
      <a href={`mailto:${CONTACT}`}>{CONTACT}</a>. Ihr habt zudem das Recht, euch beim neuseeländischen Office of the
      Privacy Commissioner, beim Eidgenössischen Datenschutz- und Öffentlichkeitsbeauftragten (EDÖB) oder bei einer
      zuständigen Aufsichtsbehörde in der EU zu beschweren.
    </p>

    <h2>9. Änderungen</h2>
    <p>
      Wir passen diese Erklärung an, wenn sich Funktionen oder Dienstleister ändern, etwa beim Start von E-Mail-Versand
      oder Bezahl-Abos. Es gilt die jeweils hier veröffentlichte Fassung.
    </p>
  </>
)

/** Support-Seite, auch als Support-URL im App Store hinterlegt */
const Hilfe = () => (
  <>
    <h1>Hilfe und Kontakt</h1>
    <p>
      Fragen, Fehler oder Ideen? Schreibt an <a href={`mailto:${CONTACT}`}>{CONTACT}</a>. Hilfreich sind euer Gerät, die
      App-Version (weiter unten im Tab «Reisen») und was ihr zuletzt gemacht habt. Bitte schickt keine Passwörter und keine
      Anmeldecodes mit.
    </p>

    <h2>Anmelden</h2>
    <p>
      Gebt eure E-Mail-Adresse ein. Ihr bekommt eine E-Mail mit einem Link und einem Code, beide gelten eine Stunde. In der
      iOS-App gebt ihr den Code ein. Kommt nichts an, schaut im Spam-Ordner nach. Unter «Reisen › Dein Profil» könnt ihr
      zusätzlich ein Passwort festlegen.
    </p>

    <h2>Familie und Freunde einladen</h2>
    <p>
      Tippt oben rechts im Feed auf das Teilen-Symbol und verschickt den Reise-Link. Wer ihn hat, liest im Browser mit, ohne
      App und ohne Konto. Wer mitschreiben soll, braucht eine Einladung: «Reisen», eure Reise bearbeiten, «Mitreisende».
    </p>

    <h2>Schreiben ohne Netz</h2>
    <p>
      Neue Beiträge und Reisen könnt ihr auch ohne Netz erfassen. Sie warten auf eurem Gerät und werden hochgeladen, sobald
      ihr wieder online seid und die App offen ist. Einen Beitrag, der schon veröffentlicht ist, könnt ihr nur mit Netz
      ändern.
    </p>

    <h2>Ort stimmt nicht oder fehlt</h2>
    <p>
      Tippt im Beitrag auf «Ort» und sucht ihn oder setzt den Pin. Damit die App den Ort selbst findet, erlaubt ihr den
      Standort in den iPhone-Einstellungen unter «Little Footnotes».
    </p>

    <h2>Unpassende Inhalte melden</h2>
    <p>
      Seht ihr unter «In der Nähe» oder in einem geteilten Tagebuch etwas Unpassendes, schickt uns den Link oder ein
      Bildschirmfoto an <a href={`mailto:${CONTACT}`}>{CONTACT}</a>. Wir prüfen es und entfernen unzulässige Inhalte.
    </p>

    <h2>Konto löschen</h2>
    <p>
      Ganz unten im Tab «Reisen» unter «Konto löschen». Was dabei genau gelöscht wird, steht in der{' '}
      <a href={`${home}datenschutz`}>Datenschutzerklärung</a> unter Ziffer 7.
    </p>
  </>
)

/** Gleiches Design wie auf der Startseite: gespeicherte Wahl, sonst Systemeinstellung. */
const pageTheme = () =>
  savedTheme() ?? (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')

const PAGES = { impressum: Impressum, datenschutz: Datenschutz, hilfe: Hilfe }

/** Impressum, Datenschutzerklärung und Hilfe – ohne Anmeldung erreichbar. */
const LegalPage = ({ page }: { page: keyof typeof PAGES }) => {
  const Page = PAGES[page]
  return (
  <IonPage>
    <IonContent>
      <div className="lp" data-theme={pageTheme()}>
        <header className="lp-nav">
          <div className="lp-nav__inner">
            <a className="lp-logo legal-home" href={home}>
              Little Footnotes
            </a>
          </div>
        </header>
        <article className="legal"><Page /></article>
        <LegalFooter />
      </div>
    </IonContent>
  </IonPage>
  )
}

export const LegalFooter = () => (
  <footer className="lp-footer">
    <span className="lp-footer__made">
      <span>© {new Date().getFullYear()} Little Footnotes · Sandro Scalco</span>
      <span>
        Made with <span aria-label="Liebe">❤️</span> and some <span aria-label="Kaffee">☕️</span>
      </span>
    </span>
    <span className="legal-links">
      <a href="https://github.com/sansan88/wayfolio" target="_blank" rel="noreferrer">
        Quellcode
      </a>
      <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer">
        Instagram
      </a>
      {/* nicht in der iOS-App: Apple verlangt für Beiträge an die Entwicklung den In-App-Kauf */}
      {!isNativeApp() && (
        <a href={COFFEE_URL} target="_blank" rel="noreferrer">
          ☕ Buy me a coffee
        </a>
      )}
      <a href={`${home}hilfe`}>Hilfe</a>
      <a href={`${home}impressum`}>Impressum</a>
      <a href={`${home}datenschutz`}>Datenschutz</a>
    </span>
  </footer>
)

export default LegalPage
