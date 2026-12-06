import type { Copy } from './types'

export const pl: Copy = {
  lang: 'pl',
  brand: { name: 'E-Transfer', tagline: 'Wymiana danych medycznych' },
  nav: {
    how: 'Jak to działa',
    why: 'Dlaczego teraz',
    who: 'Kto co widzi',
    standards: 'Standardy i prawo',
    roadmap: 'Harmonogram',
  },
  langSwitch: { label: 'EN', href: '/en/', title: 'English version' },
  hero: {
    title: 'Badanie obrazowe, które podąża za pacjentem.',
    lede:
      'E-Transfer to projektowana warstwa wymiany danych medycznych między placówkami. Badanie jest szyfrowane u źródła, dzielone na fragmenty i rozpraszane w sieci węzłów, a prywatny rejestr potwierdza jego integralność i każdą zgodę na dostęp. Żaden węzeł nie przechowuje całego badania. Żaden pośrednik nie widzi obrazu.',
    primary: 'Zobacz, jak to działa',
    secondary: 'Kto co widzi',
    note:
      'Ten przebieg dzieje się w Twojej przeglądarce: prawdziwe szyfrowanie AES-256-GCM, skróty SHA-256 i kapsuła RSA-OAEP (WebCrypto) na wygenerowanym badaniu testowym. Rejestr jest symulowany jako łańcuch skrótów.',
  },
  figure: {
    hospitalA: 'Szpital A',
    hospitalB: 'Szpital B',
    sourceSub: 'PACS · brama E-Transfer',
    recipientSub: 'odbiorca · brama E-Transfer',
    nodes: 'Węzły przechowywania',
    nodesShort: 'Węzły',
    off: 'wył.',
    copies: (live, total) => `${live}/${total} kopii`,
    ledger: 'Rejestr',
    ledgerSub: 'łańcuch wpisów',
    entry: {
      register: 'rejestracja badania',
      grant: 'zgoda dla Szpitala B · 24 h',
      revoke: 'odwołanie zgody',
      regrant: 'ponowna zgoda dla Szpitala B',
      repair: 'naprawa replik',
    },
    key: 'Klucz badania',
    digests: 'Skróty fragmentów',
    root: 'Korzeń badania',
    manifest: 'Manifest',
    capsule: 'Kapsuła',
    capsuleFor: 'klucz badania zamknięty dla Szpitala B · 24 h',
    capsuleRevoked: 'zgoda odwołana',
    statusA: {
      source: '12 obrazów · DICOM',
      key: 'klucz badania wygenerowany',
      encrypt: '12 fragmentów zaszyfrowanych',
      digest: 'skróty i korzeń policzone',
      place: 'fragmenty na węzłach · 2 kopie',
      register: 'badanie zarejestrowane',
      offline: 'niedostępny',
    },
    statusB: {
      idle: 'brak dostępu',
      granted: 'zgoda otrzymana · kapsuła',
      retrieving: 'pobieranie i weryfikacja',
      open: '12 obrazów · zweryfikowane',
      openFromNodes: '12 obrazów · zweryfikowane · bez udziału Szpitala A',
      rejectedCopy: (blob, node) => `kopia fragmentu ${blob + 1} z węzła ${node + 1} odrzucona · skrót niezgodny`,
      deniedRevoked: 'odmowa · zgoda odwołana',
      deniedMissing: (count) => `brak poprawnej kopii ${count === 1 ? '1 fragmentu' : `${count} fragmentów`} · badanie nieodczytane`,
    },
    repairBlocked: 'naprawa wstrzymana · jeden węzeł musiałby przechowywać całe badanie',
    nothingToRepair: 'wszystkie fragmenty mają dwie kopie',
  },
  journey: {
    title: 'Droga jednego badania',
    steps: [
      {
        title: 'Szyfrowanie u źródła',
        body:
          'Brama E-Transfer działa wewnątrz szpitala i pobiera badanie z systemu PACS. Każdy obraz jest szyfrowany osobno kluczem wygenerowanym tylko dla tego badania, zanim cokolwiek opuści placówkę. Postać jawna istnieje wyłącznie tutaj.',
      },
      {
        title: 'Skróty i korzeń',
        body:
          'Dla każdego zaszyfrowanego fragmentu liczony jest skrót SHA-256, odcisk palca danych. Skróty składają się w drzewo Merkle, którego zwieńczeniem jest jedna wartość: kryptograficzny korzeń badania. Zmiana choćby jednego bajtu zmienia korzeń.',
      },
      {
        title: 'Rozproszenie',
        body:
          'Fragmenty trafiają na węzły przechowywania w dwóch kopiach, każda na innym węźle. Żaden węzeł nie przechowuje pełnej kopii badania, a nawet komplet fragmentów bez klucza pozostaje szumem.',
      },
      {
        title: 'Wpis do rejestru',
        body:
          'Do prywatnego rejestru trafiają wyłącznie korzeń badania, skrót manifestu i podpis szpitala źródłowego. Rejestr nie zawiera obrazów, danych pacjenta ani kluczy. Jest notariuszem, nie archiwum.',
      },
      {
        title: 'Zgoda i kapsuła',
        body:
          'Szpital źródłowy wydaje zgodę dla wskazanej placówki na określony czas. Klucz badania zamyka w kapsule, którą otworzy wyłącznie klucz prywatny odbiorcy. Zgoda jest podpisana i odnotowana w rejestrze.',
      },
      {
        title: 'Pobranie i weryfikacja',
        body:
          'Szpital odbiorca pobiera fragmenty równolegle z węzłów, sprawdza każdy skrót z manifestem i odszyfrowuje badanie u siebie. Kopia, której skrót nie zgadza się z zapisem, jest odrzucana przed odszyfrowaniem. Odebrane badanie trafia do systemu PACS odbiorcy.',
      },
    ],
  },
  proofs: {
    title: 'Co można sprawdzić',
    intro:
      'Cztery sytuacje, które system ma przetrwać. Każdą można wywołać tutaj, na działającym przebiegu, i obserwować skutek po prawej stronie.',
    items: [
      {
        key: 'node',
        title: 'Awaria węzła',
        body:
          'Każdy fragment ma dwie kopie na różnych węzłach. Po awarii jednego węzła badanie nadal składa się w całość, a zadanie naprawcze odtwarza brakujące kopie na pozostałych węzłach. Naprawa ma jednak granicę: nigdy nie złoży całego badania na jednym węźle.',
        actions: { kill: 'Wyłącz węzeł', repair: 'Uruchom naprawę', restore: 'Przywróć węzły' },
      },
      {
        key: 'byte',
        title: 'Zmiana jednego bajtu',
        body:
          'Zmieniony bajt w dowolnej kopii fragmentu oznacza inny skrót. Odbiorca porównuje skrót każdej pobranej kopii z manifestem przed odszyfrowaniem: uszkodzona kopia jest odrzucana i oznaczana do naprawy, a badanie składa się z kopii poprawnej. Bez poprawnej kopii odbiorca nie zobaczy ani jednego obrazu.',
        actions: { flip: 'Zmień jeden bajt', restore: 'Przywróć fragment' },
      },
      {
        key: 'offline',
        title: 'Szpital źródłowy niedostępny',
        body:
          'Fragmenty leżą na węzłach, a kapsuła jest u odbiorcy. Gdy szpital, który wykonał badanie, jest niedostępny – awaria, noc, prace w serwerowni – badanie nadal daje się pobrać i zweryfikować.',
        actions: { off: 'Wyłącz Szpital A', on: 'Włącz Szpital A' },
      },
      {
        key: 'revoke',
        title: 'Odwołanie zgody',
        body:
          'Odwołanie zgody jest wpisem w rejestrze. Od tej chwili węzły nie wydadzą fragmentów temu odbiorcy, a historia zgody i jej odwołania pozostaje widoczna na zawsze.',
        actions: { revoke: 'Odwołaj zgodę', regrant: 'Wydaj zgodę ponownie' },
      },
    ],
  },
  why: {
    title: 'Dlaczego teraz',
    paragraphs: [
      'Badanie obrazowe wykonane w jednym szpitalu rzadko dociera do następnego w postaci, w jakiej powstało. Jedzie z pacjentem na płycie, bywa streszczone w opisie albo jest wykonywane ponownie. Platforma P1 wymienia elektroniczną dokumentację medyczną; same obrazy pozostają w archiwach PACS poszczególnych placówek.',
      'Europejska Przestrzeń Danych dotyczących Zdrowia (EHDS) obejmie badania obrazowe od 2031 roku. Placówki będą potrzebowały sposobu, by przekazywać badania między sobą i udostępniać je pacjentowi bez budowania jednej centralnej kopii wszystkich obrazów w kraju.',
      'E-Transfer nie zastępuje P1, archiwów szpitalnych ani centralnych repozytoriów. Jest warstwą przekazywania. Badanie zostaje tam, gdzie powstało, a to, co podróżuje, jest zaszyfrowane, opatrzone skrótem i odnotowane w rejestrze.',
    ],
  },
  who: {
    title: 'Kto co widzi',
    lede:
      'Zasada jest prosta: obraz w postaci jawnej istnieje tylko w szpitalu, który go wykonał, i w szpitalu, który otrzymał zgodę. Wszyscy pozostali widzą szum, skróty albo nic.',
    columns: ['Obraz', 'Zaszyfrowane fragmenty', 'Klucz badania', 'Skróty i zgody'],
    columnsShort: ['Obraz', 'Fragmenty', 'Klucz', 'Skróty, zgody'],
    rows: [
      { actor: 'Szpital źródłowy', marks: ['yes', 'yes', 'yes', 'yes'], note: 'wykonuje badanie, szyfruje, wydaje zgody' },
      { actor: 'Węzły przechowywania', marks: ['no', 'partial', 'no', 'no'], note: 'część fragmentów, nigdy całe badanie' },
      { actor: 'Walidatorzy rejestru', marks: ['no', 'no', 'no', 'yes'], note: 'tylko skróty, podpisy i zdarzenia' },
      { actor: 'Szpital odbiorca', marks: ['partial', 'yes', 'partial', 'yes'], note: 'po zgodzie, na czas jej ważności' },
      { actor: 'Operator platformy', marks: ['no', 'no', 'no', 'yes'], note: 'metadane i zgody, bez obrazu i bez klucza' },
      { actor: 'Pacjent', marks: ['no', 'no', 'no', 'yes'], note: 'historia zgód i dostępów do własnych badań' },
    ],
    legend: { yes: 'ma dostęp', partial: 'częściowo lub czasowo', no: 'nigdy' },
  },
  standards: {
    title: 'Standardy i prawo',
    lede:
      'System jest projektowany pod poniższe wymagania. Zgodność potwierdzi dopiero ocena skutków dla ochrony danych i pilotaż z udziałem szpitali.',
    groups: [
      {
        heading: 'Wymiana i obraz',
        items: [
          { term: 'DICOM, DICOMweb', text: 'badanie pobierane z PACS źródła (WADO-RS) i dostarczane do PACS odbiorcy (STOW-RS)' },
          { term: 'HL7 FHIR', text: 'opisy badań i dokumenty tekstowe w kolejnych etapach' },
          { term: 'OpenID Connect', text: 'logowanie personelu przez systemy tożsamości placówek' },
        ],
      },
      {
        heading: 'Kryptografia',
        items: [
          { term: 'AES-256-GCM', text: 'osobny klucz dla każdego badania, osobny nonce dla każdego fragmentu' },
          { term: 'SHA-256, drzewo Merkle', text: 'skrót każdego fragmentu, jeden korzeń dla badania' },
          { term: 'Kapsuły kluczy', text: 'klucz badania zamknięty dla konkretnego odbiorcy, z terminem ważności' },
          { term: 'Hyperledger Besu, QBFT', text: 'prywatny rejestr prowadzony przez niezależnych walidatorów' },
        ],
      },
      {
        heading: 'Prawo',
        items: [
          { term: 'RODO, art. 9 i 35', text: 'dane o zdrowiu jako kategoria szczególna; ocena skutków przed pilotażem' },
          { term: 'Ustawa o prawach pacjenta, art. 29', text: 'dokumentacja przechowywana 20 lat; archiwum szpitala pozostaje dokumentacją źródłową' },
          { term: 'EHDS, rozporządzenie (UE) 2025/327', text: 'badania obrazowe w wymianie europejskiej od 2031 roku' },
          { term: 'MDR, MDCG 2019-11', text: 'przeglądarka diagnostyczna jest wyrobem medycznym; E-Transfer dostarcza badanie do systemu PACS, nie zastępuje przeglądarki' },
        ],
      },
    ],
  },
  roadmap: {
    title: 'Harmonogram',
    lede: 'Od rozpoznania do kontrolowanego pilotażu: około 6–10 miesięcy, w czterech etapach.',
    phases: [
      { name: 'Rozpoznanie', duration: '3–4 tygodnie', text: 'Wymagania szpitali, architektura, ocena skutków dla ochrony danych, wybór placówek pilotażowych.' },
      { name: 'Weryfikacja koncepcji', duration: '4–6 tygodni', text: 'Dwa szpitale testowe, dane syntetyczne, cztery węzły, czterech walidatorów, pełny przebieg od wgrania do weryfikacji.' },
      { name: 'Produkt minimalny', duration: '12–18 tygodni', text: 'Portale szpitala i lekarza, pulpit administratora, integracja z PACS przez DICOMweb, eksport dziennika audytu.' },
      { name: 'Pilotaż kontrolowany', duration: '8–12 tygodni', text: 'Rzeczywiste placówki, rzeczywiste badania za zgodą, nadzór, pomiar czasu i kosztu przekazania.' },
    ],
    outcome:
      'Pierwszy sprawdzalny rezultat: badanie przechodzi między dwoma szpitalami testowymi, przetrzymuje awarię węzła, a jego integralność i historia dostępu dają się zweryfikować.',
  },
  footer: {
    status: 'Projekt w przygotowaniu',
    note:
      'Ta strona opisuje planowany system, nie usługę dostępną dziś. Wszystkie dane w przebiegu są wygenerowane; żadne dane pacjentów nie są przetwarzane.',
    made: 'E-Transfer · 2026',
  },
}
