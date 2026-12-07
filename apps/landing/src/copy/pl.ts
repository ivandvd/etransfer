import type { Copy, FigureCopy, ProofCopy, StandardsList, WhoTable } from './types'

const figure: FigureCopy = {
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
  proofLabel: 'Dowód',
  steps: {
    source: { title: 'Badanie powstaje w szpitalu', text: 'Dwanaście obrazów trafia do bramy E-Transfer prosto z PACS. W tej postaci nie opuszczą szpitala.' },
    key: { title: 'Brama generuje klucz badania', text: 'Jeden klucz AES-256-GCM na jedno badanie. Nigdy nie wychodzi poza szpital w postaci jawnej.' },
    encrypt: { title: 'Każdy obraz zostaje zaszyfrowany', text: 'Z dwunastu obrazów powstaje dwanaście zaszyfrowanych fragmentów.' },
    digest: { title: 'Każdy fragment dostaje skrót', text: 'Skróty składają się w korzeń badania: jedną wartość, która potwierdzi, że nic się nie zmieniło.' },
    place: { title: 'Fragmenty rozchodzą się po węzłach', text: 'Dwie kopie każdego fragmentu, zawsze na różnych węzłach. Żaden węzeł nie ma całego badania.' },
    register: { title: 'Rejestr zapisuje korzeń badania', text: 'Wpis w prywatnym łańcuchu. Od tej chwili każda zmiana w badaniu byłaby widoczna.' },
    grant: { title: 'Szpital A wydaje zgodę', text: 'Klucz badania zostaje zamknięty w kapsule dla Szpitala B na 24 godziny. Zgoda też trafia do rejestru.' },
    retrieve: { title: 'Szpital B pobiera fragmenty', text: 'Z węzłów, nie ze Szpitala A. Każdą kopię porównuje ze skrótem, zanim ją przyjmie.' },
    open: { title: 'Badanie otwiera się u odbiorcy', text: 'Klucz z kapsuły odszyfrowuje fragmenty. Dwanaście obrazów, zweryfikowanych.' },
  },
  repairBlocked: 'naprawa wstrzymana · jeden węzeł musiałby przechowywać całe badanie',
  nothingToRepair: 'wszystkie fragmenty mają dwie kopie',
}

const proofItems: ProofCopy[] = [
  {
    key: 'node',
    title: 'Awaria węzła',
    body: 'Każdy fragment ma dwie kopie na różnych węzłach. Po awarii jednego węzła badanie nadal składa się w całość, a naprawa odtwarza brakujące kopie. Naprawa nigdy nie złoży całego badania na jednym węźle.',
    actions: { kill: 'Wyłącz węzeł', repair: 'Uruchom naprawę', restore: 'Przywróć węzły' },
  },
  {
    key: 'byte',
    title: 'Zmiana jednego bajtu',
    body: 'Zmieniony bajt oznacza inny skrót. Odbiorca porównuje skrót każdej pobranej kopii z manifestem przed odszyfrowaniem: uszkodzona kopia jest odrzucana, a badanie składa się z kopii poprawnej.',
    actions: { flip: 'Zmień jeden bajt', restore: 'Przywróć fragment' },
  },
  {
    key: 'offline',
    title: 'Szpital źródłowy niedostępny',
    body: 'Fragmenty leżą na węzłach, a kapsuła jest u odbiorcy. Gdy szpital, który wykonał badanie, jest niedostępny, badanie nadal daje się pobrać i zweryfikować.',
    actions: { off: 'Wyłącz Szpital A', on: 'Włącz Szpital A' },
  },
  {
    key: 'revoke',
    title: 'Odwołanie zgody',
    body: 'Odwołanie zgody jest wpisem w rejestrze. Od tej chwili węzły nie wydadzą fragmentów temu odbiorcy, a historia zgody i jej odwołania pozostaje widoczna.',
    actions: { revoke: 'Odwołaj zgodę', regrant: 'Wydaj zgodę ponownie' },
  },
]

const liveNote =
  'Schemat działa naprawdę: AES-256-GCM, SHA-256 i kapsuła RSA-OAEP w Twojej przeglądarce, na wygenerowanym badaniu testowym. Rejestr jest symulowany jako łańcuch skrótów.'

const whoTable: WhoTable = {
  title: 'Kto co widzi.',
  lede: 'Obraz w postaci jawnej istnieje tylko w szpitalu, który go wykonał, i w szpitalu, który otrzymał zgodę. Wszyscy pozostali widzą szum, skróty albo nic.',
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
}

const standards: StandardsList = {
  title: 'Standardy i prawo.',
  lede: 'System jest projektowany pod poniższe wymagania. Zgodność potwierdzi dopiero ocena skutków dla ochrony danych i pilotaż z udziałem szpitali.',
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
}

export const pl: Copy = {
  lang: 'pl',
  brand: { name: 'E-Transfer', wordmark: 'e-transfer' },
  utility: {
    discover: { label: 'Poznaj E-Transfer', page: 'platform' },
    help: { label: 'Jak dołączyć do pilotażu?', page: 'contact' },
    langLabel: 'EN',
    langTitle: 'English version',
  },
  nav: {
    items: [
      { label: 'Platforma', page: 'platform' },
      { label: 'Szpitale', page: 'hospitals' },
      { label: 'Lekarze', page: 'doctors' },
      { label: 'Pacjenci', page: 'patients' },
      { label: 'Instytucje', page: 'institutions' },
      { label: 'Harmonogram', page: 'roadmap' },
    ],
    cta: { label: 'Kontakt', page: 'contact' },
    menu: 'Menu',
    close: 'Zamknij',
  },
  home: {
    title: 'E-Transfer – bezpieczna wymiana danych medycznych w Polsce',
    description:
      'Projektowana warstwa wymiany danych medycznych między placówkami w Polsce: badanie szyfrowane u źródła, dzielone na fragmenty i rozproszone w sieci węzłów, a prywatny rejestr potwierdza jego integralność i każdą zgodę na dostęp.',
    hero: {
      title: 'Bezpieczna wymiana danych medycznych w Polsce.',
      lede:
        'E-Transfer to projektowana warstwa wymiany między placówkami: badanie jest szyfrowane u źródła, dzielone na fragmenty i rozpraszane w sieci węzłów, a prywatny rejestr potwierdza jego integralność i każdą zgodę na dostęp.',
      cta: { label: 'Dowiedz się więcej', page: 'platform' },
    },
    intro: {
      title: 'Jedna warstwa wymiany dla szpitali, lekarzy, pacjentów i instytucji nadzorujących system.',
      stats: [
        { value: '2', label: 'kopie każdego fragmentu, zawsze na różnych węzłach' },
        { value: '4', label: 'niezależnych walidatorów rejestru w pilotażu' },
        { value: '10 s', label: 'czas bloku: zgoda widoczna w rejestrze niemal natychmiast' },
        { value: '0 zł', label: 'opłat transakcyjnych w fazie startowej' },
      ],
      note: 'Założenia projektowe z opisu produktu i planu wdrożenia, nie wyniki działającego systemu.',
    },
    platform: {
      title: 'Sieć E-Transfer: brama w każdym szpitalu, węzły przechowywania i prywatny rejestr.',
      lede:
        'Obraz w postaci jawnej istnieje tylko w szpitalu. To, co podróżuje, jest zaszyfrowane, opatrzone skrótem i odnotowane w rejestrze. Żaden węzeł nie przechowuje całego badania.',
      layers: [
        { key: 'l1', title: 'Placówki i użytkownicy', text: 'Szpitale przez HIS i PACS, lekarze w portalu, pacjenci przez IKP, instytucje nadzorujące: każdy wchodzi przez bramę swojej placówki.' },
        { key: 'l2', title: 'Kapsuły i zgody', text: 'Manifest fragmentów i klucz badania zamknięty dla wskazanego odbiorcy na określony czas, ze zgodą podpisaną przez szpital źródłowy.' },
        { key: 'l3', title: 'Szyny danych', text: 'Zaszyfrowane fragmenty wędrują między placówkami po DICOMweb; obraz w postaci jawnej istnieje tylko w szpitalu.' },
        { key: 'l4', title: 'Szyfrowanie i rejestr', text: 'Każdy obraz szyfrowany u źródła i opatrzony skrótem; prywatny łańcuch z niezależnymi walidatorami notuje korzenie badań, zgody i odwołania.' },
        { key: 'base', title: 'Sieć węzłów', text: 'Fragmenty w dwóch kopiach, zawsze na różnych maszynach, z okresowymi dowodami posiadania. Żaden węzeł nie ma całego badania.' },
      ],
      callouts: {
        users: 'Lekarze',
        patients: 'Pacjenci · IKP',
        his: 'HIS · PACS',
        institutions: 'Instytucje · NFZ, MZ',
        portal: 'Portal lekarza',
        hashes: 'Skróty i korzenie badań',
        validators: 'Walidatorzy QBFT',
        pseudonym: 'Pseudonimizacja',
        rails: 'DICOMweb · HL7 FHIR',
      },
      cta: { label: 'Zobacz platformę', page: 'platform' },
    },
    audiences: {
      label: 'Dla kogo',
      title: 'Jedna sieć dla każdego uczestnika systemu ochrony zdrowia.',
      lede: 'Szpitale publiczne i prywatne, lekarze, pacjenci oraz instytucje nadzorujące, na równych zasadach.',
      body:
        'E-Transfer ma działać jako warstwa integracyjna nad istniejącymi systemami HIS i PACS oraz obok platformy P1, Internetowego Konta Pacjenta i aplikacji mObywatel. Placówka dołącza bez wymiany dotychczasowego oprogramowania.',
      tabs: [
        {
          name: 'Szpitale',
          title: 'Szpitale i pracownie',
          text: 'Przekazanie badania do innej placówki bez płyty i kuriera. Brama działa obok PACS, a odebrane badanie trafia do systemu odbiorcy przez DICOMweb.',
          cta: { label: 'Dla szpitali', page: 'hospitals' },
        },
        {
          name: 'Lekarze',
          title: 'Lekarze',
          text: 'Dostęp do badań pacjenta z innych placówek na podstawie zgody, z historią każdego dostępu. Konsultacja zdalna otrzymuje klucz zamknięty tylko dla niej.',
          cta: { label: 'Dla lekarzy', page: 'doctors' },
        },
        {
          name: 'Pacjenci',
          title: 'Pacjenci',
          text: 'Wgląd w to, kto, kiedy i w jakim zakresie oglądał badania, oraz udostępnianie ich wybranej placówce; docelowo przez IKP i mObywatel.',
          cta: { label: 'Dla pacjentów', page: 'patients' },
        },
        {
          name: 'Płatnik i nadzór',
          title: 'Płatnik i nadzór',
          text: 'NFZ, Ministerstwo Zdrowia i organy nadzoru: dowody integralności i dostępu bez wglądu w obrazy; zanonimizowane statystyki w kolejnych etapach.',
          cta: { label: 'Dla instytucji', page: 'institutions' },
        },
        {
          name: 'Programy opieki',
          title: 'Programy koordynowanej opieki',
          text: 'Krajowa Sieć Onkologiczna i podobne programy: ciągłość informacji między kolejnymi poziomami referencyjnymi opieki.',
          cta: { label: 'Dla programów opieki', page: 'institutions', hash: '#features' },
        },
      ],
    },
    standards: {
      label: 'Projektowane pod standardy i prawo',
      items: ['DICOM', 'DICOMweb', 'HL7 FHIR', 'OpenID Connect', 'AES-256-GCM', 'SHA-256', 'Hyperledger Besu', 'QBFT', 'RODO', 'EHDS', 'Platforma P1', 'IKP', 'mObywatel', 'MDR'],
    },
    features: {
      title: 'Od zaszyfrowanego badania do decyzji lekarza.',
      lede: 'Cztery mechanizmy, które razem sprawiają, że badanie dociera tam, gdzie leczy się pacjenta, i nigdzie indziej.',
      items: [
        { icon: 'lock', title: 'Szyfrowanie u źródła', text: 'Osobny klucz dla każdego badania, osobny nonce dla każdego fragmentu. Postać jawna nigdy nie opuszcza szpitala.' },
        { icon: 'nodes', title: 'Rozproszenie i naprawa', text: 'Dwie kopie na różnych węzłach, dowody przechowywania i zadanie naprawcze, które nigdy nie złoży całego badania na jednym węźle.' },
        { icon: 'key', title: 'Zgody i kapsuły', text: 'Klucz badania zamknięty dla wskazanego odbiorcy, z terminem ważności. Odwołanie zgody jest wpisem w rejestrze.' },
        { icon: 'ledger', title: 'Rejestr i audyt', text: 'Korzeń badania, skrót manifestu i podpisy w prywatnym rejestrze; szczegółowy dziennik podpisany i kotwiczony w łańcuchu.' },
      ],
    },
    products: {
      label: 'Produkty i rozwiązania',
      title: 'Rozwiązania zbudowane na jednej warstwie wymiany danych medycznych.',
      paragraphs: [
        'Produkty E-Transfer mają wspierać placówki w przekazywaniu badań, udostępnianiu ich pacjentom i rozliczaniu dostępu, bez budowania centralnej kopii wszystkich obrazów w kraju.',
        'Kolejne moduły, takie jak Karta Zdrowia Psychicznego czy zanonimizowana analityka dla płatnika, są planowane po pilotażu.',
      ],
      cta: 'Czytaj więcej',
      cards: [
        { title: 'Przekazanie badania', text: 'Badanie obrazowe przechodzi między szpitalami w postaci zaszyfrowanych fragmentów i trafia do PACS odbiorcy.', link: { label: 'Czytaj więcej', page: 'hospitals' } },
        { title: 'Udostępnienie pacjentowi', text: 'Pacjent udostępnia badanie wybranej placówce lub lekarzowi i widzi historię dostępów.', link: { label: 'Czytaj więcej', page: 'patients' } },
        { title: 'Konsultacja zdalna', text: 'Kapsuła klucza dla konkretnego lekarza, na czas konsultacji, z odwołaniem jednym wpisem w rejestrze.', link: { label: 'Czytaj więcej', page: 'doctors' } },
        { title: 'Integracja z PACS i HIS', text: 'DICOMweb do pobierania i dostarczania badań, HL7 FHIR dla opisów i dokumentów w kolejnych etapach.', link: { label: 'Czytaj więcej', page: 'platform', hash: '#standards' } },
        { title: 'Dziennik audytu', text: 'Kto, kiedy i w jakim zakresie uzyskał dostęp: eksport dla kontroli wewnętrznych i postępowań wyjaśniających.', link: { label: 'Czytaj więcej', page: 'institutions' } },
        { title: 'Moduły planowane', text: 'Karta Zdrowia Psychicznego, anonimowe wskaźniki dla NFZ i Ministerstwa Zdrowia, wymiana w ramach EHDS.', link: { label: 'Czytaj więcej', page: 'roadmap' } },
      ],
    },
    proofs: {
      title: 'Dowody, które można sprawdzić na żywo.',
      tabs: [
        { label: 'Dowody', page: 'home', hash: '#proofs' },
        { label: 'Standardy', page: 'platform', hash: '#standards' },
        { label: 'Harmonogram', page: 'roadmap' },
      ],
      more: { label: 'Zobacz platformę', page: 'platform' },
      cards: [
        { key: 'node', title: 'Awaria węzła', text: 'Badanie nadal składa się w całość, a naprawa odtwarza brakujące kopie.' },
        { key: 'byte', title: 'Zmiana jednego bajtu', text: 'Uszkodzona kopia jest odrzucana przed odszyfrowaniem; badanie składa się z kopii poprawnej.' },
        { key: 'offline', title: 'Szpital źródłowy niedostępny', text: 'Fragmenty leżą na węzłach, a kapsuła u odbiorcy: badanie nadal daje się pobrać.' },
      ],
      live: { title: 'Sprawdź na żywo', note: liveNote },
    },
    roadmap: {
      label: 'Harmonogram',
      title: 'Od rozpoznania do kontrolowanego pilotażu w około 6–10 miesięcy.',
      phases: [
        { name: 'Rozpoznanie', duration: '3–4 tygodnie', text: 'Wymagania szpitali, architektura, ocena skutków dla ochrony danych, wybór placówek pilotażowych.' },
        { name: 'Weryfikacja koncepcji', duration: '4–6 tygodni', text: 'Dwa szpitale testowe, dane syntetyczne, cztery węzły, czterech walidatorów, pełny przebieg od wgrania do weryfikacji.' },
        { name: 'Produkt minimalny', duration: '12–18 tygodni', text: 'Portale szpitala i lekarza, pulpit administratora, integracja z PACS przez DICOMweb, eksport dziennika audytu.' },
        { name: 'Pilotaż kontrolowany', duration: '8–12 tygodni', text: 'Rzeczywiste placówki, rzeczywiste badania za zgodą, nadzór, pomiar czasu i kosztu przekazania.' },
      ],
      outcome:
        'Pierwszy sprawdzalny rezultat: badanie przechodzi między dwoma szpitalami testowymi, przetrzymuje awarię węzła, a jego integralność i historia dostępu dają się zweryfikować.',
      cta: { label: 'Cały harmonogram', page: 'roadmap' },
    },
    cta: {
      title: 'Przekażmy badania tam, gdzie leczy się pacjenta.',
      lede: 'Zobacz, jak E-Transfer ma działać w szpitalu, u lekarza i u pacjenta, i jak wygląda droga do pilotażu.',
      button: { label: 'Zobacz, jak to działa', page: 'platform' },
    },
  },
  pages: {
    platform: {
      title: 'Platforma E-Transfer – jak działa wymiana danych medycznych',
      description:
        'Cztery warstwy platformy: brama szpitalna, węzły przechowywania, warstwa sterowania i prywatny rejestr. Co podróżuje, kto co widzi, pod jakie standardy i przepisy jest projektowana.',
      hero: {
        eyebrow: 'Platforma',
        title: 'Cztery warstwy, jedna zasada: obraz zostaje w szpitalu.',
        lede:
          'E-Transfer ma składać się z bramy w każdej placówce, sieci węzłów przechowywania, warstwy sterowania, która koordynuje zgody i manifesty, oraz prywatnego rejestru, który potwierdza integralność i dostęp jak notariusz.',
        cta: { label: 'Zobacz dowody na żywo', page: 'platform', hash: '#live' },
        art: 'bloom',
      },
      statement: {
        title: 'Warstwa integracyjna nad systemami, które szpitale już mają.',
        text: 'Brama łączy się z PACS przez DICOMweb i z systemem tożsamości placówki przez OpenID Connect. Nic nie zastępuje archiwum szpitala: pozostaje ono dokumentacją źródłową, a E-Transfer przekazuje zaszyfrowane kopie.',
        stats: [
          { value: '1', label: 'klucz na badanie, nigdy zapisany w postaci jawnej' },
          { value: '2', label: 'kopie każdego fragmentu na różnych węzłach' },
          { value: '4', label: 'walidatorów rejestru w pilotażu' },
          { value: '24 h', label: 'domyślny czas ważności zgody' },
        ],
      },
      features: {
        title: 'Cztery warstwy.',
        lede: 'Każda warstwa widzi tylko to, co jest jej potrzebne do pracy.',
        items: [
          { icon: 'lock', title: 'Brama szpitalna', text: 'Jedyne miejsce, w którym badanie istnieje w postaci jawnej. Pobiera je z PACS, szyfruje każdy obraz osobno i liczy skróty.' },
          { icon: 'nodes', title: 'Węzły przechowywania', text: 'Przechowują zaszyfrowane fragmenty w dwóch kopiach, odpowiadają na wyzwania dowodu posiadania i uczestniczą w naprawie.' },
          { icon: 'key', title: 'Warstwa sterowania', text: 'Katalog, odwołania do pacjenta, polityki, zgody, kapsuły, manifesty i zadania. Koordynuje, ale nie jest autorytetem: zgody podpisuje szpital.' },
          { icon: 'ledger', title: 'Rejestr', text: 'Prywatny łańcuch z niezależnymi walidatorami. Przyjmuje tylko zobowiązania i podpisy: korzenie badań, skróty manifestów, zgody, odwołania, kotwice dziennika.' },
        ],
      },
      dark: {
        label: 'Bezpieczeństwo',
        title: 'Co podróżuje, a co nigdy nie opuszcza placówki.',
        text: 'Projekt przyjmuje zasadę privacy by design: minimalizację danych w każdej warstwie i brak pojedynczego punktu zaufania.',
        cards: [
          { title: 'Szyfrowanie u źródła', text: 'AES-256-GCM, osobny klucz dla badania, osobny nonce dla fragmentu; klucz nigdy nie jest zapisywany w postaci jawnej.' },
          { title: 'Kapsuły kluczy', text: 'Klucz badania zamknięty kluczem publicznym odbiorcy, związany z identyfikatorem zgody i terminem jej ważności.' },
          { title: 'Pseudonimizacja', text: 'Odwołanie do pacjenta to jednokierunkowy skrót z kluczem zaufanego źródła; imię, nazwisko i PESEL nie trafiają do systemu w postaci jawnej.' },
          { title: 'Dowody posiadania', text: 'Węzły odpowiadają na wyzwania: skrót fragmentu z losową wartością. Brak odpowiedzi uruchamia naprawę.' },
          { title: 'Dziennik audytu', text: 'Każde zdarzenie dostępu zapisane i podpisane poza łańcuchem; jego korzeń okresowo kotwiczony w rejestrze.' },
          { title: 'Odwołanie i usunięcie', text: 'Odwołanie zgody to wpis w rejestrze; usunięcie badania to zniszczenie klucza i znacznik w rejestrze, przy zachowaniu archiwum szpitala.' },
        ],
      },
      table: whoTable,
      standards,
      live: { title: 'Dowody na żywo.', note: liveNote },
      faq: {
        title: 'Pytania o platformę.',
        items: [
          { q: 'Czy E-Transfer zastępuje PACS albo platformę P1?', a: 'Nie. Archiwum szpitala pozostaje dokumentacją źródłową, a P1 nadal wymienia dokumenty. E-Transfer przekazuje zaszyfrowane kopie badań między placówkami i udostępnia je pacjentowi.' },
          { q: 'Co trafia do rejestru?', a: 'Tylko zobowiązania i podpisy: korzeń badania, skrót manifestu, zgody i ich odwołania, kotwice dziennika audytu. Żadnych obrazów, danych pacjenta ani kluczy.' },
          { q: 'Kto prowadzi węzły i walidatorów?', a: 'W weryfikacji koncepcji własne węzły i czterech walidatorów w jednym środowisku. W pilotażu decyzja należy do klienta i uczestników; projekt zakłada niezależnych walidatorów z różnych instytucji.' },
          { q: 'Czy przeglądarka obrazów jest częścią systemu?', a: 'Nie. Przeglądarka diagnostyczna jest wyrobem medycznym. E-Transfer dostarcza odebrane badanie do systemu PACS odbiorcy, a lekarz ogląda je w swoim narzędziu.' },
          { q: 'Jak wygląda prawo do usunięcia?', a: 'Przez zniszczenie klucza badania i znacznik w rejestrze zaszyfrowane kopie stają się bezużyteczne; dokumentacja w archiwum szpitala pozostaje zgodnie z ustawowym okresem przechowywania.' },
        ],
      },
      cta: { title: 'Zobacz całą drogę do pilotażu.', lede: 'Cztery etapy, bramki decyzyjne i pierwszy sprawdzalny rezultat.', button: { label: 'Harmonogram', page: 'roadmap' } },
    },
    hospitals: {
      title: 'E-Transfer dla szpitali i pracowni – przekazywanie badań bez płyt',
      description: 'Jak placówka ma dołączyć do E-Transfer: brama obok PACS, DICOMweb, zgody podpisane przez szpital, badanie dostarczone do systemu odbiorcy.',
      hero: {
        eyebrow: 'Szpitale i pracownie',
        title: 'Badanie przekazane do innej placówki w minuty, nie w dni.',
        lede:
          'Brama E-Transfer ma stanąć obok Państwa PACS, pobrać badanie przez DICOMweb, zaszyfrować je u Państwa i przekazać jako fragmenty. Placówka odbierająca otrzyma badanie w swoim systemie, a Państwo zachowają archiwum i kontrolę nad zgodami.',
        cta: { label: 'Zobacz platformę', page: 'platform' },
        art: 'pair',
      },
      statement: {
        title: 'Bez wymiany oprogramowania, bez nowej przeglądarki, bez centralnej kopii.',
        text: 'Integracja przez otwarte standardy: DICOMweb do obrazów, OpenID Connect do logowania personelu, HL7 FHIR do opisów w kolejnych etapach.',
        stats: [
          { value: '0', label: 'zmian w istniejącym PACS i HIS' },
          { value: '2', label: 'kopie fragmentów poza placówką, nigdy całe badanie na jednym węźle' },
          { value: '24 h', label: 'domyślna ważność zgody, do zmiany przez szpital' },
          { value: '20 lat', label: 'archiwum szpitala pozostaje dokumentacją źródłową' },
        ],
      },
      features: {
        title: 'Co zmienia się w pracy placówki.',
        lede: 'Cztery momenty, w których E-Transfer ma zastąpić płytę, kuriera i telefon.',
        items: [
          { icon: 'lock', title: 'Wydanie badania', text: 'Personel wybiera badanie i placówkę docelową; brama szyfruje, dzieli i rejestruje badanie bez udziału pacjenta jako kuriera.' },
          { icon: 'key', title: 'Zgoda i jej cofnięcie', text: 'Zgoda podpisana przez szpital, na określony czas; cofnięcie jednym wpisem, widoczne natychmiast.' },
          { icon: 'nodes', title: 'Odbiór badania', text: 'Odebrane badanie trafia do Państwa PACS przez STOW-RS i jest widoczne w Państwa przeglądarce jak każde inne.' },
          { icon: 'ledger', title: 'Ślad dla kontroli', text: 'Kto, kiedy i w jakim zakresie: dziennik podpisany i kotwiczony w rejestrze, z eksportem dla kontroli wewnętrznych.' },
        ],
      },
      list: {
        title: 'Jak przebiega dołączenie.',
        items: [
          { title: 'Rozmowa i kwalifikacja', text: 'Sprawdzenie archiwum, tożsamości i sieci; decyzja o udziale w pilotażu.' },
          { title: 'Instalacja bramy', text: 'Brama w sieci szpitala, połączenie z PACS i systemem tożsamości, klucze placówki.' },
          { title: 'Próba na danych syntetycznych', text: 'Przebieg między Państwa bramą a placówką testową, bez danych pacjentów.' },
          { title: 'Pilotaż kontrolowany', text: 'Rzeczywiste badania za zgodą, nadzór i pomiar czasu oraz kosztu przekazania.' },
        ],
      },
      dark: {
        label: 'Wdrożenie',
        title: 'Czego wymaga pilotaż po stronie placówki.',
        text: 'Lista założeń z planu wdrożenia; ostateczne wymagania ustali etap rozpoznania.',
        cards: [
          { title: 'PACS z DICOMweb', text: 'WADO-RS do pobierania i STOW-RS do dostarczania badań; dla archiwów bez DICOMweb przewidziano bramę pośredniczącą.' },
          { title: 'Tożsamość personelu', text: 'Logowanie przez system tożsamości placówki (OpenID Connect) z dwuskładnikowym uwierzytelnieniem.' },
          { title: 'Klucze placówki', text: 'Para kluczy organizacji do podpisywania zgód i otwierania kapsuł, przechowywana po stronie szpitala.' },
          { title: 'Serwer bramy', text: 'Jedna usługa wewnątrz sieci szpitala; brama nie wystawia obrazów na zewnątrz, tylko zaszyfrowane fragmenty.' },
          { title: 'Osoby odpowiedzialne', text: 'Administrator bramy i osoba nadzorująca zgody; obie role z dziennikiem działań.' },
          { title: 'Ocena skutków', text: 'Ocena skutków dla ochrony danych przed pilotażem, przygotowana wspólnie z inspektorem ochrony danych placówki.' },
        ],
      },
      faq: {
        title: 'Pytania placówek.',
        items: [
          { q: 'Czy pacjent musi coś robić?', a: 'Nie przy przekazaniu między placówkami na podstawie zgody. Udostępnianie przez pacjenta jest osobną funkcją, planowaną przez IKP i mObywatel.' },
          { q: 'Co z archiwami bez DICOMweb?', a: 'Dla archiwów bez DICOMweb projekt przewiduje bramę pośredniczącą po stronie placówki; szczegóły ustali rozpoznanie.' },
          { q: 'Czy obrazy opuszczają szpital?', a: 'Tylko w postaci zaszyfrowanych fragmentów, których żaden węzeł nie przechowuje w komplecie. Klucz badania opuszcza szpital wyłącznie w kapsule dla konkretnego odbiorcy.' },
          { q: 'Ile to kosztuje?', a: 'Projekt zakłada brak opłat transakcyjnych w fazie startowej i limity wgrywania; model kosztów ustali pilotaż.' },
          { q: 'Kto odpowiada za dane?', a: 'Administratorem danych pozostaje placówka; rolę operatora platformy i umowy powierzenia określi etap rozpoznania i ocena skutków.' },
        ],
      },
      cta: { title: 'Dołączmy do pilotażu.', lede: 'Kolejne kroki i terminy w harmonogramie.', button: { label: 'Harmonogram', page: 'roadmap' } },
    },
    doctors: {
      title: 'E-Transfer dla lekarzy – badania pacjenta z innych placówek',
      description: 'Dostęp na podstawie zgody, w Twoim PACS, z historią każdego dostępu. Konsultacja zdalna z kapsułą klucza wystawioną tylko dla Ciebie.',
      hero: {
        eyebrow: 'Lekarze',
        title: 'Badanie z innej placówki w Twoim narzędziu, zanim pacjent wejdzie do gabinetu.',
        lede:
          'E-Transfer ma dostarczać badania obrazowe z innych placówek do systemu PACS Twojego szpitala, na podstawie zgody podpisanej przez placówkę źródłową lub udostępnienia przez pacjenta. Oglądasz je tam, gdzie zawsze.',
        cta: { label: 'Zobacz mechanizmy', page: 'platform', hash: '#features' },
        art: 'film',
      },
      statement: {
        title: 'Nic nowego do nauczenia, nic nowego do instalowania.',
        text: 'Lekarz nie obsługuje E-Transfer bezpośrednio: zgody i przekazania obsługuje placówka, a badanie pojawia się w PACS jak każde inne. Konsultant zewnętrzny otrzymuje kapsułę klucza wystawioną tylko dla niego.',
        stats: [
          { value: '0', label: 'nowych aplikacji do nauczenia' },
          { value: '1', label: 'kapsuła na konsultację, związana z Twoją tożsamością' },
          { value: 'każdy', label: 'dostęp zapisany w podpisanym dzienniku' },
          { value: '24 h', label: 'domyślna ważność dostępu konsultanta' },
        ],
      },
      features: {
        title: 'Cztery sytuacje z gabinetu.',
        lede: 'Gdzie E-Transfer ma zmienić codzienną pracę.',
        items: [
          { icon: 'lock', title: 'Pacjent z innego miasta', text: 'Badanie wykonane gdzie indziej jest w Twoim PACS, bez płyty i bez powtarzania ekspozycji.' },
          { icon: 'key', title: 'Konsultacja specjalisty', text: 'Placówka wydaje zgodę dla wskazanego lekarza; kapsuła otwiera się tylko jego kluczem, na czas konsultacji.' },
          { icon: 'nodes', title: 'Dyżur w nocy', text: 'Placówka źródłowa nie musi być dostępna: fragmenty leżą na węzłach, kapsuła jest u odbiorcy.' },
          { icon: 'ledger', title: 'Pytanie kontroli', text: 'Historia zgody, pobrania i weryfikacji w jednym podpisanym dzienniku, z eksportem.' },
        ],
      },
      dark: {
        label: 'Zasady',
        title: 'Co lekarz widzi, a czego system nie pozwala.',
        text: 'Zakres dostępu wynika ze zgody, nie z roli. System sam wymusza podstawę prawną i odnotowuje każdy wgląd.',
        cards: [
          { title: 'Zakres zgody', text: 'Konkretne badanie, konkretna placówka lub konkretny lekarz, na określony czas.' },
          { title: 'Weryfikacja przed odszyfrowaniem', text: 'Każda pobrana kopia jest sprawdzana ze skrótem w manifeście; uszkodzona kopia jest odrzucana.' },
          { title: 'Opisy i dokumenty', text: 'Opisy badań i dokumenty tekstowe w formacie HL7 FHIR w kolejnych etapach.' },
          { title: 'Bez podglądania', text: 'Brak zgody oznacza brak dostępu także dla administratorów; wyszukiwanie wymaga uprawnienia, bo samo istnienie badania jest daną o zdrowiu.' },
          { title: 'Przeglądarka', text: 'Oglądasz badanie w przeglądarce swojego szpitala, która jest wyrobem medycznym; E-Transfer jej nie zastępuje.' },
          { title: 'Historia dla pacjenta', text: 'Pacjent ma zobaczyć, kto i kiedy oglądał jego badania; każdy dostęp zostawia ślad.' },
        ],
      },
      faq: {
        title: 'Pytania lekarzy.',
        items: [
          { q: 'Czy muszę mieć konto w E-Transfer?', a: 'Nie dla badań dostarczonych do PACS Twojego szpitala; konto w systemie tożsamości placówki wystarczy. Konsultant zewnętrzny potrzebuje pary kluczy wydanej przez swoją placówkę.' },
          { q: 'Jak długo mam dostęp?', a: 'Tyle, ile określa zgoda: domyślnie 24 godziny dla konsultacji, do zmiany przez placówkę wydającą zgodę.' },
          { q: 'Co jeśli badanie jest uszkodzone?', a: 'System odrzuci uszkodzoną kopię i pobierze drugą. Bez poprawnej kopii nie pokaże ani jednego obrazu i zgłosi naprawę.' },
          { q: 'Czy widzę badania z całego kraju?', a: 'Nie ma wyszukiwania bez uprawnienia. Dostęp zaczyna się od zgody placówki źródłowej lub pacjenta.' },
          { q: 'Czy mogę przekazać badanie dalej?', a: 'Przekazanie dalej wymaga nowej zgody placówki źródłowej lub pacjenta; kapsuła jest związana z odbiorcą.' },
        ],
      },
      cta: { title: 'Zobacz, co widzi pacjent.', lede: 'Druga strona tej samej zgody.', button: { label: 'Dla pacjentów', page: 'patients' } },
    },
    patients: {
      title: 'E-Transfer dla pacjentów – Twoje badania, Twoje zgody',
      description: 'Pacjent ma widzieć, kto, kiedy i w jakim zakresie oglądał jego badania, i udostępniać je wybranej placówce. Docelowo przez IKP i mObywatel.',
      hero: {
        eyebrow: 'Pacjenci',
        title: 'Twoje badanie dociera do lekarza, a Ty wiesz, kto je oglądał.',
        lede:
          'E-Transfer ma przekazywać Twoje badania obrazowe między placówkami bez płyty w torbie i bez powtarzania badań. Każdy dostęp zostawia ślad, który masz zobaczyć w swoim koncie pacjenta.',
        cta: { label: 'Zobacz dowody', page: 'platform', hash: '#live' },
        art: 'pair',
      },
      statement: {
        title: 'Dane zostają w szpitalu, kontrola zostaje przy Tobie.',
        text: 'Obraz w postaci jawnej istnieje tylko w placówce, która go wykonała, i w placówce, która otrzymała zgodę. Pośrednicy widzą zaszyfrowane fragmenty albo skróty.',
        stats: [
          { value: '0', label: 'płyt do noszenia między placówkami' },
          { value: 'każdy', label: 'dostęp do badania zapisany i do wglądu' },
          { value: '1', label: 'wpis w rejestrze, by cofnąć zgodę' },
          { value: '20 lat', label: 'dokumentacja w archiwum szpitala zgodnie z ustawą' },
        ],
      },
      features: {
        title: 'Co ma zmienić się dla pacjenta.',
        lede: 'Cztery proste rzeczy.',
        items: [
          { icon: 'lock', title: 'Bez płyty', text: 'Badanie z jednej placówki trafia do następnej w postaci zaszyfrowanej, bez Ciebie jako kuriera.' },
          { icon: 'key', title: 'Udostępnianie', text: 'Udostępniasz badanie wybranej placówce lub lekarzowi na określony czas i możesz cofnąć zgodę.' },
          { icon: 'ledger', title: 'Historia dostępów', text: 'Widzisz, kto, kiedy i w jakim zakresie oglądał Twoje badania.' },
          { icon: 'nodes', title: 'Bez powtarzania', text: 'Mniej powtórzonych badań, gdy wynik z innej placówki jest dostępny na czas.' },
        ],
      },
      dark: {
        label: 'Prywatność',
        title: 'Jak chronione są Twoje dane.',
        text: 'Projekt zakłada privacy by design i zgodność z RODO; zgodność potwierdzi ocena skutków przed pilotażem.',
        cards: [
          { title: 'Szyfrowanie', text: 'Każde badanie ma własny klucz; bez klucza fragmenty są bezużyteczne dla każdego, kto je przechowuje.' },
          { title: 'Pseudonim', text: 'W systemie nie ma Twojego imienia, nazwiska ani numeru PESEL w postaci jawnej; jest jednokierunkowy skrót.' },
          { title: 'Zgoda', text: 'Dostęp wymaga zgody placówki, która wykonała badanie, albo Twojej; nie ma wyszukiwania bez uprawnienia.' },
          { title: 'Ślad', text: 'Każda próba wglądu zostawia ślad, który masz zobaczyć; nic nie dzieje się po cichu.' },
          { title: 'Usunięcie', text: 'Na żądanie klucz badania jest niszczony, a w rejestrze pojawia się znacznik; archiwum szpitala zachowuje dokumentację zgodnie z ustawą.' },
          { title: 'Twoje konto', text: 'Docelowo przez Internetowe Konto Pacjenta i mObywatel, bez nowej aplikacji do instalowania.' },
        ],
      },
      faq: {
        title: 'Pytania pacjentów.',
        items: [
          { q: 'Czy muszę instalować aplikację?', a: 'Docelowo nie: projekt zakłada integrację z Internetowym Kontem Pacjenta i aplikacją mObywatel.' },
          { q: 'Kto może zobaczyć moje badanie?', a: 'Placówka, która je wykonała, i placówka lub lekarz, którym udzielono zgody, na czas jej ważności. Operator platformy i węzły nie widzą obrazu.' },
          { q: 'Czy mogę cofnąć zgodę?', a: 'Tak. Cofnięcie jest wpisem w rejestrze i działa natychmiast; historia zgody i jej cofnięcia pozostaje widoczna.' },
          { q: 'Czy moje dane trafiają za granicę?', a: 'Projekt zakłada węzły w określonej jurysdykcji, na terenie Unii Europejskiej, i wymianę transgraniczną tylko za Twoją wolą i w ramach EHDS.' },
          { q: 'Kiedy to będzie dostępne?', a: 'Projekt jest w fazie przygotowań; pilotaż z udziałem szpitali jest planowany po weryfikacji koncepcji.' },
        ],
      },
      cta: { title: 'Zobacz, jak to działa.', lede: 'Droga jednego badania, krok po kroku, na żywo.', button: { label: 'Platforma', page: 'platform' } },
    },
    institutions: {
      title: 'E-Transfer dla płatnika, nadzoru i programów opieki',
      description: 'Dowody integralności i dostępu bez wglądu w obrazy, zanonimizowane statystyki w kolejnych etapach, ciągłość informacji w programach koordynowanej opieki.',
      hero: {
        eyebrow: 'Płatnik, nadzór i programy opieki',
        title: 'Dowody zamiast deklaracji: integralność i dostęp, które można sprawdzić.',
        lede:
          'Rejestr E-Transfer ma dawać instytucjom nadzorującym i płatnikowi weryfikowalne zobowiązania: że badanie nie zostało zmienione, kto otrzymał dostęp i kiedy go cofnięto. Bez obrazów, bez danych osobowych.',
        cta: { label: 'Zobacz platformę', page: 'platform' },
        art: 'film',
      },
      statement: {
        title: 'Warstwa przekazywania obok P1, nie nowe repozytorium.',
        text: 'E-Transfer nie buduje centralnej kopii obrazów w kraju. Uzupełnia platformę P1 o przekazywanie badań między placówkami i udostępnianie ich pacjentowi, a w kolejnych etapach przygotowuje wymianę w ramach EHDS.',
        stats: [
          { value: '4', label: 'niezależnych walidatorów rejestru w pilotażu' },
          { value: '10 s', label: 'czas bloku: zdarzenie widoczne niemal natychmiast' },
          { value: '0', label: 'obrazów i danych osobowych w rejestrze' },
          { value: '2031', label: 'EHDS obejmie badania obrazowe' },
        ],
      },
      features: {
        title: 'Co otrzymują instytucje.',
        lede: 'Cztery rodzaje dowodów i informacji.',
        items: [
          { icon: 'ledger', title: 'Dowód integralności', text: 'Korzeń badania w rejestrze pozwala w każdej chwili sprawdzić, że badanie nie zostało zmienione.' },
          { icon: 'key', title: 'Historia dostępu', text: 'Zgody, odwołania i kotwice dziennika audytu, odtwarzalne w postępowaniach.' },
          { icon: 'nodes', title: 'Statystyki bez danych osobowych', text: 'Zanonimizowane wskaźniki o przebiegu przekazań w kolejnych etapach, po osobnej ocenie skutków.' },
          { icon: 'lock', title: 'Programy opieki', text: 'Ciągłość informacji między poziomami referencyjnymi, w tym w Krajowej Sieci Onkologicznej.' },
        ],
      },
      dark: {
        label: 'Zgodność',
        title: 'Projektowane pod przepisy, potwierdzane w pilotażu.',
        text: 'Lista wymagań, pod które projekt jest przygotowywany; zgodność potwierdzi ocena skutków i pilotaż.',
        cards: [
          { title: 'RODO, art. 9 i 35', text: 'Dane o zdrowiu jako kategoria szczególna; ocena skutków dla ochrony danych przed pilotażem.' },
          { title: 'Ustawa o prawach pacjenta, art. 29', text: 'Dokumentacja przechowywana 20 lat; archiwum szpitala pozostaje dokumentacją źródłową.' },
          { title: 'EHDS', text: 'Rozporządzenie (UE) 2025/327: badania obrazowe w wymianie europejskiej od 2031 roku.' },
          { title: 'MDR', text: 'Przeglądarka diagnostyczna jest wyrobem medycznym; E-Transfer dostarcza badanie do PACS i nie zastępuje przeglądarki.' },
          { title: 'Wytyczne EROD 02/2025', text: 'Rejestr rozproszony i dane osobowe: w rejestrze tylko zobowiązania, bez danych osobowych; szczegóły poza łańcuchem.' },
          { title: 'Nadzór nad walidatorami', text: 'Projekt zakłada walidatorów z różnych instytucji zaufania publicznego; skład ustali pilotaż.' },
        ],
      },
      faq: {
        title: 'Pytania instytucji.',
        items: [
          { q: 'Czy to konkuruje z P1 albo z centralnym repozytorium?', a: 'Nie. E-Transfer jest warstwą przekazywania między placówkami i udostępniania pacjentowi; centralne repozytoria i P1 pełnią swoje role.' },
          { q: 'Dlaczego rejestr rozproszony?', a: 'Aby żadna pojedyncza instytucja nie kontrolowała historii dostępu; zobowiązania są potwierdzane przez niezależnych walidatorów.' },
          { q: 'Kto jest administratorem danych?', a: 'Placówki pozostają administratorami; rolę operatora i umowy określi rozpoznanie i ocena skutków.' },
          { q: 'Czy dane mogą opuścić Polskę?', a: 'Projekt zakłada węzły w określonej jurysdykcji; wymiana transgraniczna wyłącznie zgodnie z wolą pacjenta i w ramach EHDS.' },
          { q: 'Jak wyglądają statystyki?', a: 'Zanonimizowane wskaźniki są planowane po pilotażu, po osobnej ocenie skutków; nie są częścią pierwszego wydania.' },
        ],
      },
      cta: { title: 'Zobacz harmonogram i bramki decyzyjne.', lede: 'Co musi zostać rozstrzygnięte przed pilotażem.', button: { label: 'Harmonogram', page: 'roadmap' } },
    },
    roadmap: {
      title: 'Harmonogram E-Transfer – od rozpoznania do pilotażu',
      description: 'Cztery etapy, około 6–10 miesięcy do kontrolowanego pilotażu, bramki decyzyjne i pierwszy sprawdzalny rezultat.',
      hero: {
        eyebrow: 'Harmonogram',
        title: 'Od rozpoznania do kontrolowanego pilotażu w około 6–10 miesięcy.',
        lede: 'Plan w czterech etapach, z bramkami decyzyjnymi, które muszą zostać zamknięte, zanim pojawią się dane rzeczywiste.',
        cta: { label: 'Zobacz platformę', page: 'platform' },
        art: 'pair',
      },
      statement: {
        title: 'Pierwszy sprawdzalny rezultat.',
        text: 'Badanie przechodzi między dwoma szpitalami testowymi, przetrzymuje awarię węzła, a jego integralność i historia dostępu dają się zweryfikować.',
        stats: [
          { value: '3–4', label: 'tygodnie rozpoznania' },
          { value: '4–6', label: 'tygodni weryfikacji koncepcji' },
          { value: '12–18', label: 'tygodni produktu minimalnego' },
          { value: '8–12', label: 'tygodni pilotażu kontrolowanego' },
        ],
        note: 'Plan bazowy z planu wdrożenia; wiążące terminy ustali umowa po rozpoznaniu.',
      },
      list: {
        title: 'Cztery etapy.',
        items: [
          { title: 'Rozpoznanie', text: 'Wymagania szpitali, architektura, ocena skutków dla ochrony danych, wybór placówek pilotażowych, decyzje o walidatorach i węzłach.' },
          { title: 'Weryfikacja koncepcji', text: 'Dwa szpitale testowe, dane syntetyczne, cztery węzły, czterech walidatorów, pełny przebieg od wgrania do weryfikacji i osiem sprawdzalnych kroków.' },
          { title: 'Produkt minimalny', text: 'Portale szpitala i lekarza, pulpit administratora, integracja z PACS przez DICOMweb, eksport dziennika audytu, procedury naprawy i odwołania.' },
          { title: 'Pilotaż kontrolowany', text: 'Rzeczywiste placówki, rzeczywiste badania za zgodą, nadzór, pomiar czasu i kosztu przekazania, raport dla decydentów.' },
        ],
      },
      dark: {
        label: 'Bramki decyzyjne',
        title: 'Co musi zostać rozstrzygnięte przed danymi rzeczywistymi.',
        text: 'Żadna z tych decyzji nie blokuje weryfikacji koncepcji; każda blokuje pilotaż.',
        cards: [
          { title: 'Ocena skutków', text: 'Ocena skutków dla ochrony danych i umowy powierzenia; administrator i operator określeni.' },
          { title: 'Okres przechowywania', text: 'Potwierdzenie, że archiwum szpitala pozostaje dokumentacją źródłową przez ustawowe 20 lat.' },
          { title: 'Wyrób medyczny', text: 'Przegląd klasyfikacji: dostarczanie do PACS zamiast własnej przeglądarki diagnostycznej.' },
          { title: 'Walidatorzy i węzły', text: 'Kto prowadzi walidatorów rejestru i węzły przechowywania; zewnętrzna sieć przechowywania tylko po należytej staranności.' },
          { title: 'Placówki pilotażowe', text: 'Co najmniej dwie placówki z PACS obsługującym DICOMweb i zgodą na udział.' },
          { title: 'Model kosztów', text: 'Brak opłat transakcyjnych w fazie startowej; koszty operatora i węzłów ustalone w pilotażu.' },
        ],
      },
      faq: {
        title: 'Pytania o harmonogram.',
        items: [
          { q: 'Czy terminy są wiążące?', a: 'Nie. To plan bazowy z planu wdrożenia; wiążące terminy ustali umowa po rozpoznaniu.' },
          { q: 'Co dostaje decydent po weryfikacji koncepcji?', a: 'Działający przebieg między dwoma szpitalami testowymi, dowody na żywo, raport z wynikami ośmiu kroków i listę decyzji przed pilotażem.' },
          { q: 'Czy można pominąć etapy?', a: 'Nie: dane rzeczywiste wymagają zamkniętych bramek decyzyjnych.' },
          { q: 'Co po pilotażu?', a: 'Rozszerzenie na kolejne placówki i moduły jako osobny program, z własnym planem.' },
        ],
      },
      cta: { title: 'Dołączmy do pilotażu.', lede: 'Co przygotować przed rozmową i kogo zapraszamy.', button: { label: 'Kontakt', page: 'contact' } },
    },
    contact: {
      title: 'Kontakt – E-Transfer',
      description: 'Kontakt w sprawie pilotażu E-Transfer dla szpitali, pracowni, programów opieki i instytucji.',
      hero: {
        eyebrow: 'Kontakt',
        title: 'Rozmowa o pilotażu zaczyna się tutaj.',
        lede:
          'Dane kontaktowe podamy wraz z ogłoszeniem pilotażu. Do tego czasu zapraszamy do zapoznania się z platformą, drogą do pilotażu i tym, czego wymaga udział placówki.',
        cta: { label: 'Zobacz harmonogram', page: 'roadmap' },
        art: 'pair',
      },
      statement: {
        title: 'Co warto przygotować przed rozmową.',
        text: 'Kilka informacji, które przyspieszą kwalifikację placówki do pilotażu.',
      },
      list: {
        title: 'Informacje do rozmowy.',
        items: [
          { title: 'Archiwum obrazów', text: 'Producent i wersja PACS, obsługa DICOMweb (WADO-RS, STOW-RS).' },
          { title: 'Tożsamość personelu', text: 'System tożsamości placówki i obsługa OpenID Connect.' },
          { title: 'Ochrona danych', text: 'Osoba kontaktowa inspektora ochrony danych i stan ocen skutków.' },
          { title: 'Skala', text: 'Liczba badań obrazowych miesięcznie i placówki, z którymi badania są wymieniane najczęściej.' },
        ],
      },
      dark: {
        label: 'Dla kogo',
        title: 'Kogo zapraszamy do pilotażu.',
        text: 'Placówki publiczne i prywatne, programy koordynowanej opieki oraz instytucje nadzorujące.',
        cards: [
          { title: 'Szpitale i pracownie', text: 'Z PACS obsługującym DICOMweb i gotowością do oceny skutków dla ochrony danych.' },
          { title: 'Programy opieki', text: 'Krajowa Sieć Onkologiczna i inne programy z przekazywaniem badań między poziomami opieki.' },
          { title: 'Instytucje', text: 'Płatnik i nadzór zainteresowane dowodami integralności i dostępu.' },
        ],
      },
      faq: {
        title: 'Pytania o kontakt.',
        items: [
          { q: 'Czy mogę już zgłosić placówkę?', a: 'Zgłoszenia przyjmiemy po ogłoszeniu pilotażu; dane kontaktowe pojawią się na tej stronie.' },
          { q: 'Czy są materiały do pobrania?', a: 'Opis produktu i plan wdrożenia są dokumentami roboczymi; udostępnimy je uczestnikom pilotażu.' },
          { q: 'W jakim języku?', a: 'Strona i materiały są dostępne po polsku i po angielsku.' },
        ],
      },
      cta: { title: 'Zobacz, jak to działa.', lede: 'Droga jednego badania, na żywo.', button: { label: 'Platforma', page: 'platform' } },
    },
  },
  proofItems,
  live: { label: 'Sprawdź na żywo' },
  footer: {
    about:
      'E-Transfer to projektowana warstwa wymiany danych medycznych w Polsce. Badanie jest szyfrowane u źródła, dzielone na fragmenty i rozpraszane w sieci węzłów, a prywatny rejestr potwierdza integralność i każdą zgodę. Projekt jest w fazie przygotowań; pilotaż z udziałem szpitali jest planowany po weryfikacji koncepcji.',
    contactTitle: 'Kontakt',
    contactText: 'Dane kontaktowe podamy wraz z ogłoszeniem pilotażu.',
    columns: [
      {
        title: 'Dla kogo',
        links: [
          { label: 'Szpitale i pracownie', page: 'hospitals' },
          { label: 'Lekarze', page: 'doctors' },
          { label: 'Pacjenci', page: 'patients' },
          { label: 'Płatnik i nadzór', page: 'institutions' },
          { label: 'Programy opieki', page: 'institutions', hash: '#features' },
        ],
      },
      {
        title: 'Platforma',
        links: [
          { label: 'Jak to działa', page: 'platform' },
          { label: 'Kto co widzi', page: 'platform', hash: '#who' },
          { label: 'Standardy i prawo', page: 'platform', hash: '#standards' },
          { label: 'Dowody na żywo', page: 'platform', hash: '#live' },
          { label: 'Produkty', page: 'home', hash: '#products' },
        ],
      },
      {
        title: 'Projekt',
        links: [
          { label: 'Harmonogram', page: 'roadmap' },
          { label: 'Bramki decyzyjne', page: 'roadmap', hash: '#details' },
          { label: 'Założenia projektowe', page: 'home', hash: '#intro' },
          { label: 'Kontakt', page: 'contact' },
        ],
      },
      {
        title: 'Język',
        links: [
          { label: 'Polski', page: 'home' },
          { label: 'English version', page: 'home' },
        ],
      },
    ],
    legal: '© 2026 E-Transfer',
    note: 'Ta strona opisuje planowany system, nie usługę dostępną dziś. Wszystkie dane w schemacie są wygenerowane; żadne dane pacjentów nie są przetwarzane.',
  },
  figure,
}
