import type { Copy, FigureCopy, ProofCopy, StandardsList, WhoTable } from './types'

const figure: FigureCopy = {
  hospitalA: 'Hospital A',
  hospitalB: 'Hospital B',
  sourceSub: 'PACS · E-Transfer gateway',
  recipientSub: 'recipient · E-Transfer gateway',
  nodes: 'Storage nodes',
  nodesShort: 'Nodes',
  off: 'off',
  copies: (live, total) => `${live}/${total} copies`,
  ledger: 'Ledger',
  ledgerSub: 'chain of entries',
  entry: {
    register: 'study registered',
    grant: 'grant for Hospital B · 24 h',
    revoke: 'grant revoked',
    regrant: 'grant for Hospital B renewed',
    repair: 'replicas repaired',
  },
  key: 'Study key',
  digests: 'Fragment digests',
  root: 'Study root',
  manifest: 'Manifest',
  capsule: 'Capsule',
  capsuleFor: 'study key sealed for Hospital B · 24 h',
  capsuleRevoked: 'grant revoked',
  statusA: {
    source: '12 images · DICOM',
    key: 'study key generated',
    encrypt: '12 fragments encrypted',
    digest: 'digests computed · root ready',
    place: 'fragments on nodes · 2 copies',
    register: 'study registered',
    offline: 'unavailable',
  },
  statusB: {
    idle: 'no access',
    granted: 'grant received · capsule',
    retrieving: 'fetching and verifying',
    open: '12 images · verified',
    openFromNodes: '12 images · verified · without Hospital A',
    rejectedCopy: (blob, node) => `copy of fragment ${blob + 1} from node ${node + 1} rejected · digest mismatch`,
    deniedRevoked: 'refused · grant revoked',
    deniedMissing: (count) => `no valid copy of ${count === 1 ? '1 fragment' : `${count} fragments`} · study not read`,
  },
  proofLabel: 'Proof',
  steps: {
    source: { title: 'The study is made in the hospital', text: 'Twelve images reach the E-Transfer gateway straight from PACS. In this form they never leave the hospital.' },
    key: { title: 'The gateway generates a study key', text: 'One AES-256-GCM key per study. It never leaves the hospital in the clear.' },
    encrypt: { title: 'Every image is encrypted', text: 'Twelve images become twelve encrypted fragments.' },
    digest: { title: 'Every fragment gets a digest', text: 'The digests fold into the study root: one value that will prove nothing has changed.' },
    place: { title: 'The fragments spread across the nodes', text: 'Two copies of every fragment, always on different nodes. No node holds a whole study.' },
    register: { title: 'The ledger records the study root', text: 'An entry in the private chain. From now on any change to the study would show.' },
    grant: { title: 'Hospital A grants access', text: 'The study key is sealed in a capsule for Hospital B for 24 hours. The consent goes into the ledger too.' },
    retrieve: { title: 'Hospital B fetches the fragments', text: 'From the nodes, not from Hospital A. Every copy is checked against its digest before it is accepted.' },
    open: { title: 'The study opens at the recipient', text: 'The key from the capsule decrypts the fragments. Twelve images, verified.' },
  },
  repairBlocked: 'repair held · one node would have to store the whole study',
  nothingToRepair: 'every fragment has two copies',
}

const proofItems: ProofCopy[] = [
  {
    key: 'node',
    title: 'Node failure',
    body: 'Every fragment has two copies on different nodes. When one node fails, the study still assembles in full, and a repair job restores the missing copies. Repair will never assemble a whole study on one node.',
    actions: { kill: 'Switch off a node', repair: 'Run repair', restore: 'Restore nodes' },
  },
  {
    key: 'byte',
    title: 'One changed byte',
    body: 'A changed byte means a different digest. The recipient compares the digest of every fetched copy with the manifest before decrypting: the damaged copy is rejected and the study is assembled from the valid one.',
    actions: { flip: 'Change one byte', restore: 'Restore the fragment' },
  },
  {
    key: 'offline',
    title: 'Source hospital unavailable',
    body: 'The fragments sit on the nodes and the capsule sits with the recipient. When the hospital that made the study is unreachable, the study can still be fetched and verified.',
    actions: { off: 'Switch off Hospital A', on: 'Switch on Hospital A' },
  },
  {
    key: 'revoke',
    title: 'Revoked grant',
    body: 'Revoking a grant is an entry in the ledger. From that moment the nodes will not release fragments to that recipient, and the history of the grant and its revocation stays visible.',
    actions: { revoke: 'Revoke the grant', regrant: 'Grant again' },
  },
]

const liveNote =
  'The diagram runs for real: AES-256-GCM, SHA-256 and an RSA-OAEP capsule in your browser, on a generated test study. The ledger is simulated as a hash chain.'

const whoTable: WhoTable = {
  title: 'Who sees what.',
  lede: 'The image in plaintext exists only in the hospital that made it and in the hospital that received a grant. Everyone else sees noise, digests or nothing.',
  columns: ['Image', 'Encrypted fragments', 'Study key', 'Digests and grants'],
  columnsShort: ['Image', 'Fragments', 'Key', 'Digests, grants'],
  rows: [
    { actor: 'Source hospital', marks: ['yes', 'yes', 'yes', 'yes'], note: 'makes the study, encrypts, issues grants' },
    { actor: 'Storage nodes', marks: ['no', 'partial', 'no', 'no'], note: 'some fragments, never a whole study' },
    { actor: 'Ledger validators', marks: ['no', 'no', 'no', 'yes'], note: 'digests, signatures and events only' },
    { actor: 'Receiving hospital', marks: ['partial', 'yes', 'partial', 'yes'], note: 'after a grant, for as long as it is valid' },
    { actor: 'Platform operator', marks: ['no', 'no', 'no', 'yes'], note: 'metadata and grants, no image and no key' },
    { actor: 'Patient', marks: ['no', 'no', 'no', 'yes'], note: 'history of grants and access to their own studies' },
  ],
  legend: { yes: 'has access', partial: 'partly or for a time', no: 'never' },
}

const standards: StandardsList = {
  title: 'Standards and law.',
  lede: 'The system is designed for the requirements below. Conformance will be confirmed only by a data protection impact assessment and a pilot with hospitals.',
  groups: [
    {
      heading: 'Exchange and imaging',
      items: [
        { term: 'DICOM, DICOMweb', text: 'the study is taken from the source PACS (WADO-RS) and delivered into the recipient PACS (STOW-RS)' },
        { term: 'HL7 FHIR', text: 'reports and text documents in later stages' },
        { term: 'OpenID Connect', text: 'staff sign in through the identity systems of their providers' },
      ],
    },
    {
      heading: 'Cryptography',
      items: [
        { term: 'AES-256-GCM', text: 'a separate key for every study, a separate nonce for every fragment' },
        { term: 'SHA-256, Merkle tree', text: 'a digest for every fragment, one root for the study' },
        { term: 'Key capsules', text: 'the study key sealed for a named recipient, with an expiry' },
        { term: 'Hyperledger Besu, QBFT', text: 'a private ledger run by independent validators' },
      ],
    },
    {
      heading: 'Law',
      items: [
        { term: 'GDPR, Art. 9 and 35', text: 'health data as a special category; an impact assessment before the pilot' },
        { term: 'Polish Patient Rights Act, Art. 29', text: 'records kept for 20 years; the hospital archive remains the record of authority' },
        { term: 'EHDS, Regulation (EU) 2025/327', text: 'medical imaging in European exchange from 2031' },
        { term: 'MDR, MDCG 2019-11', text: 'a diagnostic viewer is a medical device; E-Transfer delivers the study into the PACS and does not replace the viewer' },
      ],
    },
  ],
}

export const en: Copy = {
  lang: 'en',
  brand: { name: 'E-Transfer', wordmark: 'e-transfer' },
  utility: {
    discover: { label: 'Discover E-Transfer', page: 'platform' },
    help: { label: 'How to join the pilot?', page: 'contact' },
    langLabel: 'PL',
    langTitle: 'Wersja polska',
  },
  nav: {
    items: [
      { label: 'Platform', page: 'platform' },
      { label: 'Hospitals', page: 'hospitals' },
      { label: 'Doctors', page: 'doctors' },
      { label: 'Patients', page: 'patients' },
      { label: 'Institutions', page: 'institutions' },
      { label: 'Roadmap', page: 'roadmap' },
    ],
    cta: { label: 'Contact', page: 'contact' },
    menu: 'Menu',
    close: 'Close',
  },
  home: {
    title: 'E-Transfer – secure exchange of medical data in Poland',
    description:
      'A planned layer for exchanging medical data between care providers in Poland: a study is encrypted at the source, split into fragments and spread across a network of nodes, while a private ledger confirms its integrity and every access grant.',
    hero: {
      title: 'Secure exchange of medical data in Poland.',
      lede:
        'E-Transfer is a planned exchange layer between care providers: a study is encrypted at the source, split into fragments and spread across a network of nodes, while a private ledger confirms its integrity and every access grant.',
      cta: { label: 'Learn more', page: 'platform' },
    },
    intro: {
      title: 'One exchange layer for hospitals, doctors, patients and the institutions that oversee the system.',
      stats: [
        { value: '2', label: 'copies of every fragment, always on different nodes' },
        { value: '4', label: 'independent ledger validators in the pilot' },
        { value: '10 s', label: 'block time: a grant is visible in the ledger almost at once' },
        { value: '0', label: 'transaction fees in the launch phase' },
      ],
      note: 'Design parameters from the product description and the implementation plan, not results of a running system.',
    },
    platform: {
      title: 'The E-Transfer network: a gateway in every hospital, storage nodes and a private ledger.',
      lede:
        'The image in plaintext exists only inside the hospital. What travels is encrypted, digested and recorded in the ledger. No node stores a whole study.',
      layers: [
        { key: 'l1', title: 'Providers and users', text: 'Hospitals through HIS and PACS, doctors in the portal, patients through IKP, supervising institutions: everyone enters through their own provider’s gateway.' },
        { key: 'l2', title: 'Capsules and consents', text: 'The manifest of fragments and the study key sealed for a named recipient for a set time, with a consent signed by the source hospital.' },
        { key: 'l3', title: 'Data rails', text: 'Encrypted fragments travel between providers over DICOMweb; a readable image exists only inside the hospital.' },
        { key: 'l4', title: 'Encryption and ledger', text: 'Every image is encrypted at the source and given a digest; a private chain with independent validators records study roots, consents and revocations.' },
        { key: 'base', title: 'Node network', text: 'Fragments in two copies, always on different machines, with regular proofs of possession. No node holds a whole study.' },
      ],
      callouts: {
        users: 'Doctors',
        patients: 'Patients · IKP',
        his: 'HIS · PACS',
        institutions: 'Institutions · NFZ, MZ',
        portal: 'Doctor portal',
        hashes: 'Digests and study roots',
        validators: 'QBFT validators',
        pseudonym: 'Pseudonymisation',
        rails: 'DICOMweb · HL7 FHIR',
      },
      cta: { label: 'See the platform', page: 'platform' },
    },
    audiences: {
      label: 'Who it is for',
      title: 'One network for every participant in the health system.',
      lede: 'Public and private hospitals, doctors, patients and oversight institutions, on equal terms.',
      body:
        'E-Transfer is meant to work as an integration layer above existing HIS and PACS systems and next to the national P1 platform, the Patient Internet Account (IKP) and the mObywatel app. A provider joins without replacing its software.',
      tabs: [
        {
          name: 'Hospitals',
          title: 'Hospitals and imaging centres',
          text: 'A study is passed to another provider without a disc or a courier. The gateway runs next to the PACS and the received study lands in the recipient system over DICOMweb.',
          cta: { label: 'For hospitals', page: 'hospitals' },
        },
        {
          name: 'Doctors',
          title: 'Doctors',
          text: "Access to a patient's studies from other providers on the basis of a grant, with a history of every access. A remote consultation receives a key sealed for it alone.",
          cta: { label: 'For doctors', page: 'doctors' },
        },
        {
          name: 'Patients',
          title: 'Patients',
          text: 'A view of who looked at their studies, when and to what extent, and sharing with a chosen provider; through IKP and mObywatel in later stages.',
          cta: { label: 'For patients', page: 'patients' },
        },
        {
          name: 'Payer and oversight',
          title: 'Payer and oversight',
          text: 'The National Health Fund, the Ministry of Health and supervisory bodies: evidence of integrity and access without seeing the images; anonymised statistics in later stages.',
          cta: { label: 'For institutions', page: 'institutions' },
        },
        {
          name: 'Care programmes',
          title: 'Coordinated care programmes',
          text: 'The National Oncology Network and similar programmes: continuity of information between the levels of care.',
          cta: { label: 'For care programmes', page: 'institutions', hash: '#features' },
        },
      ],
    },
    standards: {
      label: 'Designed for the standards and the law',
      items: ['DICOM', 'DICOMweb', 'HL7 FHIR', 'OpenID Connect', 'AES-256-GCM', 'SHA-256', 'Hyperledger Besu', 'QBFT', 'GDPR', 'EHDS', 'P1 platform', 'IKP', 'mObywatel', 'MDR'],
    },
    features: {
      title: "From an encrypted study to a doctor's decision.",
      lede: 'Four mechanisms that together make a study reach the place where the patient is treated, and nowhere else.',
      items: [
        { icon: 'lock', title: 'Encryption at the source', text: 'A separate key for every study, a separate nonce for every fragment. Plaintext never leaves the hospital.' },
        { icon: 'nodes', title: 'Distribution and repair', text: 'Two copies on different nodes, proofs of storage and a repair job that will never assemble a whole study on one node.' },
        { icon: 'key', title: 'Grants and capsules', text: 'The study key sealed for a named recipient, with an expiry. Revoking a grant is an entry in the ledger.' },
        { icon: 'ledger', title: 'Ledger and audit', text: 'The study root, the manifest digest and signatures in a private ledger; a detailed log signed and anchored in the chain.' },
      ],
    },
    products: {
      label: 'Products and solutions',
      title: 'Solutions built on one exchange layer for medical data.',
      paragraphs: [
        'E-Transfer products are meant to help providers pass studies on, share them with patients and account for access, without building a central copy of every image in the country.',
        'Further modules, such as the mental-health record or anonymised analytics for the payer, are planned after the pilot.',
      ],
      cta: 'Read more',
      cards: [
        { title: 'Study transfer', text: 'An imaging study moves between hospitals as encrypted fragments and lands in the recipient PACS.', link: { label: 'Read more', page: 'hospitals' } },
        { title: 'Sharing with the patient', text: 'The patient shares a study with a chosen provider or doctor and sees the history of access.', link: { label: 'Read more', page: 'patients' } },
        { title: 'Remote consultation', text: 'A key capsule for one named doctor, for the time of the consultation, revoked with one ledger entry.', link: { label: 'Read more', page: 'doctors' } },
        { title: 'PACS and HIS integration', text: 'DICOMweb to fetch and deliver studies, HL7 FHIR for reports and documents in later stages.', link: { label: 'Read more', page: 'platform', hash: '#standards' } },
        { title: 'Audit log', text: 'Who accessed what, when and to what extent: export for internal audits and investigations.', link: { label: 'Read more', page: 'institutions' } },
        { title: 'Planned modules', text: 'The mental-health record, anonymous indicators for the payer and the ministry, exchange under EHDS.', link: { label: 'Read more', page: 'roadmap' } },
      ],
    },
    proofs: {
      title: 'Proofs you can check live.',
      tabs: [
        { label: 'Proofs', page: 'home', hash: '#proofs' },
        { label: 'Standards', page: 'platform', hash: '#standards' },
        { label: 'Roadmap', page: 'roadmap' },
      ],
      more: { label: 'See the platform', page: 'platform' },
      cards: [
        { key: 'node', title: 'Node failure', text: 'The study still assembles in full, and repair restores the missing copies.' },
        { key: 'byte', title: 'One changed byte', text: 'The damaged copy is rejected before decryption; the study is assembled from the valid one.' },
        { key: 'offline', title: 'Source hospital unavailable', text: 'The fragments sit on the nodes and the capsule with the recipient: the study can still be fetched.' },
      ],
      live: { title: 'Try it live', note: liveNote },
    },
    roadmap: {
      label: 'Roadmap',
      title: 'From discovery to a controlled pilot in about 6 to 10 months.',
      phases: [
        { name: 'Discovery', duration: '3 to 4 weeks', text: 'Hospital requirements, architecture, data protection impact assessment, choice of pilot sites.' },
        { name: 'Proof of concept', duration: '4 to 6 weeks', text: 'Two test hospitals, synthetic data, four nodes, four validators, the full flow from upload to verification.' },
        { name: 'Minimum product', duration: '12 to 18 weeks', text: 'Hospital and doctor portals, an administrator dashboard, PACS integration over DICOMweb, audit log export.' },
        { name: 'Controlled pilot', duration: '8 to 12 weeks', text: 'Real providers, real studies with consent, oversight, measured time and cost of a transfer.' },
      ],
      outcome:
        'The first verifiable result: a study moves between two test hospitals, survives a node failure, and its integrity and access history can be verified.',
      cta: { label: 'The full roadmap', page: 'roadmap' },
    },
    cta: {
      title: 'Let studies reach the place where the patient is treated.',
      lede: 'See how E-Transfer is meant to work in the hospital, for the doctor and for the patient, and what the road to the pilot looks like.',
      button: { label: 'See how it works', page: 'platform' },
    },
  },
  pages: {
    platform: {
      title: 'The E-Transfer platform – how the exchange of medical data works',
      description:
        'The four layers of the platform: hospital gateway, storage nodes, control plane and private ledger. What travels, who sees what, and which standards and laws it is designed for.',
      hero: {
        eyebrow: 'Platform',
        title: 'Four layers, one rule: the image stays in the hospital.',
        lede:
          'E-Transfer is meant to consist of a gateway in every provider, a network of storage nodes, a control plane that coordinates grants and manifests, and a private ledger that confirms integrity and access the way a notary does.',
        cta: { label: 'See the live proofs', page: 'platform', hash: '#live' },
        art: 'bloom',
      },
      statement: {
        title: 'An integration layer above the systems hospitals already have.',
        text: 'The gateway connects to the PACS over DICOMweb and to the provider identity system over OpenID Connect. Nothing replaces the hospital archive: it remains the record of authority, and E-Transfer passes on encrypted copies.',
        stats: [
          { value: '1', label: 'key per study, never stored in plaintext' },
          { value: '2', label: 'copies of every fragment on different nodes' },
          { value: '4', label: 'ledger validators in the pilot' },
          { value: '24 h', label: 'default validity of a grant' },
        ],
      },
      features: {
        title: 'Four layers.',
        lede: 'Each layer sees only what it needs for its work.',
        items: [
          { icon: 'lock', title: 'Hospital gateway', text: 'The only place where the study exists in plaintext. It takes the study from the PACS, encrypts every image separately and computes the digests.' },
          { icon: 'nodes', title: 'Storage nodes', text: 'Hold encrypted fragments in two copies, answer proof-of-storage challenges and take part in repair.' },
          { icon: 'key', title: 'Control plane', text: 'Catalogue, patient references, policies, grants, capsules, manifests and jobs. It coordinates but is never an authority: the hospital signs the grants.' },
          { icon: 'ledger', title: 'Ledger', text: 'A private chain with independent validators. It accepts only commitments and signatures: study roots, manifest digests, grants, revocations, audit anchors.' },
        ],
      },
      dark: {
        label: 'Security',
        title: 'What travels, and what never leaves the provider.',
        text: 'The design follows privacy by design: data minimisation in every layer and no single point of trust.',
        cards: [
          { title: 'Encryption at the source', text: 'AES-256-GCM, a separate key per study, a separate nonce per fragment; the key is never stored in plaintext.' },
          { title: 'Key capsules', text: "The study key sealed with the recipient's public key, bound to the grant identifier and its expiry." },
          { title: 'Pseudonymisation', text: 'The patient reference is a one-way keyed digest from a trusted source; name, surname and the national ID number never enter the system in plaintext.' },
          { title: 'Proofs of storage', text: 'Nodes answer challenges: the digest of a fragment with a random value. A missing answer triggers repair.' },
          { title: 'Audit log', text: 'Every access event recorded and signed off chain; its root anchored in the ledger periodically.' },
          { title: 'Revocation and deletion', text: 'Revoking a grant is a ledger entry; deleting a study destroys its key and leaves a marker in the ledger, while the hospital archive is kept.' },
        ],
      },
      table: whoTable,
      standards,
      live: { title: 'Live proofs.', note: liveNote },
      faq: {
        title: 'Questions about the platform.',
        items: [
          { q: 'Does E-Transfer replace the PACS or the P1 platform?', a: 'No. The hospital archive remains the record of authority and P1 keeps exchanging documents. E-Transfer passes encrypted copies of studies between providers and shares them with the patient.' },
          { q: 'What goes into the ledger?', a: 'Only commitments and signatures: the study root, the manifest digest, grants and their revocations, audit anchors. No images, no patient data, no keys.' },
          { q: 'Who runs the nodes and the validators?', a: 'In the proof of concept, our own nodes and four validators in one environment. In the pilot the decision belongs to the client and the participants; the design assumes independent validators from different institutions.' },
          { q: 'Is the image viewer part of the system?', a: 'No. A diagnostic viewer is a medical device. E-Transfer delivers the received study into the recipient PACS, and the doctor views it in their own tool.' },
          { q: 'How does the right to erasure work?', a: 'By destroying the study key and leaving a marker in the ledger the encrypted copies become useless; the records in the hospital archive stay for the statutory retention period.' },
        ],
      },
      cta: { title: 'See the whole road to the pilot.', lede: 'Four stages, decision gates and the first verifiable result.', button: { label: 'Roadmap', page: 'roadmap' } },
    },
    hospitals: {
      title: 'E-Transfer for hospitals and imaging centres – study transfer without discs',
      description: 'How a provider joins E-Transfer: a gateway next to the PACS, DICOMweb, grants signed by the hospital, the study delivered into the recipient system.',
      hero: {
        eyebrow: 'Hospitals and imaging centres',
        title: 'A study passed to another provider in minutes, not days.',
        lede:
          'The E-Transfer gateway is meant to stand next to your PACS, take the study over DICOMweb, encrypt it on your premises and pass it on as fragments. The receiving provider gets the study in its own system, and you keep the archive and control of the grants.',
        cta: { label: 'See the platform', page: 'platform' },
        art: 'pair',
      },
      statement: {
        title: 'No software replaced, no new viewer, no central copy.',
        text: 'Integration through open standards: DICOMweb for images, OpenID Connect for staff sign-in, HL7 FHIR for reports in later stages.',
        stats: [
          { value: '0', label: 'changes to the existing PACS and HIS' },
          { value: '2', label: 'copies of fragments outside the provider, never a whole study on one node' },
          { value: '24 h', label: 'default validity of a grant, adjustable by the hospital' },
          { value: '20 yrs', label: 'the hospital archive remains the record of authority' },
        ],
      },
      features: {
        title: "What changes in the provider's work.",
        lede: 'Four moments where E-Transfer is meant to replace the disc, the courier and the phone call.',
        items: [
          { icon: 'lock', title: 'Releasing a study', text: 'Staff choose the study and the destination; the gateway encrypts, splits and registers the study without the patient as a courier.' },
          { icon: 'key', title: 'A grant and its revocation', text: 'A grant signed by the hospital, for a set time; revoked with one entry, visible at once.' },
          { icon: 'nodes', title: 'Receiving a study', text: 'A received study lands in your PACS over STOW-RS and shows in your viewer like any other.' },
          { icon: 'ledger', title: 'A trail for audits', text: 'Who, when and to what extent: a log signed and anchored in the ledger, exportable for internal audits.' },
        ],
      },
      list: {
        title: 'How joining works.',
        items: [
          { title: 'Conversation and qualification', text: 'A check of the archive, identity and network; the decision to take part in the pilot.' },
          { title: 'Gateway installation', text: 'The gateway in the hospital network, connected to the PACS and the identity system, with the provider keys.' },
          { title: 'A run on synthetic data', text: 'A flow between your gateway and a test provider, with no patient data.' },
          { title: 'Controlled pilot', text: 'Real studies with consent, oversight, and measured time and cost of a transfer.' },
        ],
      },
      dark: {
        label: 'Deployment',
        title: 'What the pilot requires on the provider side.',
        text: 'Assumptions from the implementation plan; the final requirements are set in discovery.',
        cards: [
          { title: 'PACS with DICOMweb', text: 'WADO-RS to fetch and STOW-RS to deliver studies; for archives without DICOMweb a bridging gateway is foreseen.' },
          { title: 'Staff identity', text: 'Sign-in through the provider identity system (OpenID Connect) with two-factor authentication.' },
          { title: 'Provider keys', text: 'An organisation key pair to sign grants and open capsules, kept on the hospital side.' },
          { title: 'Gateway server', text: 'One service inside the hospital network; the gateway exposes no images outside, only encrypted fragments.' },
          { title: 'Responsible people', text: 'A gateway administrator and a person overseeing grants; both roles with an activity log.' },
          { title: 'Impact assessment', text: "A data protection impact assessment before the pilot, prepared with the provider's data protection officer." },
        ],
      },
      faq: {
        title: 'Questions from providers.',
        items: [
          { q: 'Does the patient have to do anything?', a: 'Not for a transfer between providers on the basis of a grant. Sharing by the patient is a separate function, planned through IKP and mObywatel.' },
          { q: 'What about archives without DICOMweb?', a: 'For archives without DICOMweb the design foresees a bridging gateway on the provider side; the details are set in discovery.' },
          { q: 'Do images leave the hospital?', a: 'Only as encrypted fragments, of which no node holds a complete set. The study key leaves the hospital only inside a capsule for a named recipient.' },
          { q: 'What does it cost?', a: 'The design assumes no transaction fees in the launch phase and upload limits; the cost model is set in the pilot.' },
          { q: 'Who is responsible for the data?', a: 'The provider remains the data controller; the role of the platform operator and the processing agreements are defined in discovery and the impact assessment.' },
        ],
      },
      cta: { title: 'Join the pilot.', lede: 'The next steps and dates are in the roadmap.', button: { label: 'Roadmap', page: 'roadmap' } },
    },
    doctors: {
      title: "E-Transfer for doctors – a patient's studies from other providers",
      description: 'Access on the basis of a grant, in your own PACS, with a history of every access. A remote consultation with a key capsule issued for you alone.',
      hero: {
        eyebrow: 'Doctors',
        title: 'A study from another provider, in your own tool, before the patient walks in.',
        lede:
          'E-Transfer is meant to deliver imaging studies from other providers into the PACS of your hospital, on the basis of a grant signed by the source provider or a share by the patient. You view them where you always do.',
        cta: { label: 'See the mechanisms', page: 'platform', hash: '#features' },
        art: 'film',
      },
      statement: {
        title: 'Nothing new to learn, nothing new to install.',
        text: 'A doctor does not operate E-Transfer directly: the provider handles grants and transfers, and the study appears in the PACS like any other. An external consultant receives a key capsule issued for them alone.',
        stats: [
          { value: '0', label: 'new applications to learn' },
          { value: '1', label: 'capsule per consultation, bound to your identity' },
          { value: 'every', label: 'access recorded in a signed log' },
          { value: '24 h', label: "default validity of a consultant's access" },
        ],
      },
      features: {
        title: 'Four situations from the practice.',
        lede: 'Where E-Transfer is meant to change daily work.',
        items: [
          { icon: 'lock', title: 'A patient from another city', text: 'A study made elsewhere is in your PACS, without a disc and without repeating the exposure.' },
          { icon: 'key', title: 'A specialist consultation', text: "The provider issues a grant for a named doctor; the capsule opens only with that doctor's key, for the time of the consultation." },
          { icon: 'nodes', title: 'A night shift', text: 'The source provider need not be online: the fragments sit on the nodes and the capsule with the recipient.' },
          { icon: 'ledger', title: 'A question from an audit', text: 'The history of the grant, the retrieval and the verification in one signed log, with export.' },
        ],
      },
      dark: {
        label: 'Rules',
        title: 'What a doctor sees, and what the system does not allow.',
        text: 'The scope of access follows from the grant, not from the role. The system enforces the legal basis itself and records every view.',
        cards: [
          { title: 'Scope of a grant', text: 'A named study, a named provider or a named doctor, for a set time.' },
          { title: 'Verification before decryption', text: 'Every fetched copy is checked against the digest in the manifest; a damaged copy is rejected.' },
          { title: 'Reports and documents', text: 'Reports and text documents in HL7 FHIR in later stages.' },
          { title: 'No browsing', text: 'No grant means no access, for administrators too; search needs an entitlement, because the existence of a study is health data.' },
          { title: 'The viewer', text: "You view the study in your hospital's viewer, which is a medical device; E-Transfer does not replace it." },
          { title: 'History for the patient', text: 'The patient is meant to see who viewed their studies and when; every access leaves a trace.' },
        ],
      },
      faq: {
        title: 'Questions from doctors.',
        items: [
          { q: 'Do I need an E-Transfer account?', a: 'Not for studies delivered into the PACS of your hospital; an account in the provider identity system is enough. An external consultant needs a key pair issued by their own provider.' },
          { q: 'How long do I have access?', a: 'As long as the grant says: 24 hours by default for a consultation, adjustable by the provider issuing the grant.' },
          { q: 'What if a study is damaged?', a: 'The system rejects the damaged copy and fetches the other one. Without a valid copy it shows no image at all and reports it for repair.' },
          { q: 'Can I see studies from the whole country?', a: 'There is no search without an entitlement. Access starts with a grant from the source provider or from the patient.' },
          { q: 'Can I pass a study on?', a: 'Passing it on needs a new grant from the source provider or the patient; a capsule is bound to its recipient.' },
        ],
      },
      cta: { title: 'See what the patient sees.', lede: 'The other side of the same grant.', button: { label: 'For patients', page: 'patients' } },
    },
    patients: {
      title: 'E-Transfer for patients – your studies, your grants',
      description: 'The patient is meant to see who viewed their studies, when and to what extent, and to share them with a chosen provider. Through IKP and mObywatel in later stages.',
      hero: {
        eyebrow: 'Patients',
        title: 'Your study reaches the doctor, and you know who looked at it.',
        lede:
          'E-Transfer is meant to pass your imaging studies between providers without a disc in your bag and without repeated scans. Every access leaves a trace you are meant to see in your patient account.',
        cta: { label: 'See the proofs', page: 'platform', hash: '#live' },
        art: 'pair',
      },
      statement: {
        title: 'The data stays in the hospital, the control stays with you.',
        text: 'The image in plaintext exists only in the provider that made it and in the provider that received a grant. Intermediaries see encrypted fragments or digests.',
        stats: [
          { value: '0', label: 'discs to carry between providers' },
          { value: 'every', label: 'access to a study recorded and visible to you' },
          { value: '1', label: 'ledger entry to revoke a grant' },
          { value: '20 yrs', label: 'records in the hospital archive as the law requires' },
        ],
      },
      features: {
        title: 'What is meant to change for the patient.',
        lede: 'Four simple things.',
        items: [
          { icon: 'lock', title: 'No disc', text: 'A study from one provider reaches the next in encrypted form, without you as the courier.' },
          { icon: 'key', title: 'Sharing', text: 'You share a study with a chosen provider or doctor for a set time, and you can revoke the grant.' },
          { icon: 'ledger', title: 'Access history', text: 'You see who viewed your studies, when and to what extent.' },
          { icon: 'nodes', title: 'No repeats', text: 'Fewer repeated scans when the result from another provider is available in time.' },
        ],
      },
      dark: {
        label: 'Privacy',
        title: 'How your data is protected.',
        text: 'The design follows privacy by design and the GDPR; conformance will be confirmed by an impact assessment before the pilot.',
        cards: [
          { title: 'Encryption', text: 'Every study has its own key; without the key the fragments are useless to anyone who stores them.' },
          { title: 'Pseudonym', text: 'The system holds no name, surname or national ID number in plaintext; it holds a one-way digest.' },
          { title: 'Grant', text: 'Access needs a grant from the provider that made the study, or from you; there is no search without an entitlement.' },
          { title: 'Trace', text: 'Every attempt to view leaves a trace you are meant to see; nothing happens quietly.' },
          { title: 'Erasure', text: 'On request the study key is destroyed and a marker appears in the ledger; the hospital archive keeps the records as the law requires.' },
          { title: 'Your account', text: 'Through the Patient Internet Account and mObywatel in later stages, with no new app to install.' },
        ],
      },
      faq: {
        title: 'Questions from patients.',
        items: [
          { q: 'Do I have to install an app?', a: 'In the long run, no: the design assumes integration with the Patient Internet Account and the mObywatel app.' },
          { q: 'Who can see my study?', a: 'The provider that made it, and the provider or doctor given a grant, for as long as it is valid. The platform operator and the nodes do not see the image.' },
          { q: 'Can I revoke a grant?', a: 'Yes. Revocation is a ledger entry and takes effect at once; the history of the grant and its revocation stays visible.' },
          { q: 'Does my data go abroad?', a: 'The design assumes nodes in a defined jurisdiction within the European Union, and cross-border exchange only by your will and under EHDS.' },
          { q: 'When will this be available?', a: 'The project is in preparation; a pilot with hospitals is planned after the proof of concept.' },
        ],
      },
      cta: { title: 'See how it works.', lede: 'The journey of one study, step by step, live.', button: { label: 'Platform', page: 'platform' } },
    },
    institutions: {
      title: 'E-Transfer for the payer, oversight and care programmes',
      description: 'Evidence of integrity and access without seeing the images, anonymised statistics in later stages, continuity of information in coordinated care programmes.',
      hero: {
        eyebrow: 'Payer, oversight and care programmes',
        title: 'Evidence instead of declarations: integrity and access that can be checked.',
        lede:
          'The E-Transfer ledger is meant to give oversight institutions and the payer verifiable commitments: that a study was not changed, who received access and when it was revoked. No images, no personal data.',
        cta: { label: 'See the platform', page: 'platform' },
        art: 'film',
      },
      statement: {
        title: 'A transfer layer next to P1, not a new repository.',
        text: 'E-Transfer builds no central copy of images in the country. It complements the P1 platform with transfers between providers and sharing with the patient, and in later stages prepares exchange under EHDS.',
        stats: [
          { value: '4', label: 'independent ledger validators in the pilot' },
          { value: '10 s', label: 'block time: an event visible almost at once' },
          { value: '0', label: 'images and personal data in the ledger' },
          { value: '2031', label: 'EHDS will cover medical imaging' },
        ],
      },
      features: {
        title: 'What institutions receive.',
        lede: 'Four kinds of evidence and information.',
        items: [
          { icon: 'ledger', title: 'Proof of integrity', text: 'The study root in the ledger lets anyone check at any time that the study was not changed.' },
          { icon: 'key', title: 'Access history', text: 'Grants, revocations and audit anchors, reproducible in proceedings.' },
          { icon: 'nodes', title: 'Statistics without personal data', text: 'Anonymised indicators about transfers in later stages, after a separate impact assessment.' },
          { icon: 'lock', title: 'Care programmes', text: 'Continuity of information between the levels of care, including the National Oncology Network.' },
        ],
      },
      dark: {
        label: 'Compliance',
        title: 'Designed for the rules, confirmed in the pilot.',
        text: 'The requirements the project is being prepared for; conformance will be confirmed by the impact assessment and the pilot.',
        cards: [
          { title: 'GDPR, Art. 9 and 35', text: 'Health data as a special category; a data protection impact assessment before the pilot.' },
          { title: 'Polish Patient Rights Act, Art. 29', text: 'Records kept for 20 years; the hospital archive remains the record of authority.' },
          { title: 'EHDS', text: 'Regulation (EU) 2025/327: medical imaging in European exchange from 2031.' },
          { title: 'MDR', text: 'A diagnostic viewer is a medical device; E-Transfer delivers the study into the PACS and does not replace the viewer.' },
          { title: 'EDPB Guidelines 02/2025', text: 'Distributed ledgers and personal data: only commitments in the ledger, no personal data; the details stay off chain.' },
          { title: 'Oversight of validators', text: 'The design assumes validators from different institutions of public trust; the line-up is set in the pilot.' },
        ],
      },
      faq: {
        title: 'Questions from institutions.',
        items: [
          { q: 'Does this compete with P1 or a central repository?', a: 'No. E-Transfer is a layer for transfers between providers and sharing with the patient; central repositories and P1 keep their roles.' },
          { q: 'Why a distributed ledger?', a: 'So that no single institution controls the history of access; commitments are confirmed by independent validators.' },
          { q: 'Who is the data controller?', a: 'Providers remain the controllers; the role of the operator and the agreements are defined in discovery and the impact assessment.' },
          { q: 'Can the data leave Poland?', a: 'The design assumes nodes in a defined jurisdiction; cross-border exchange only by the will of the patient and under EHDS.' },
          { q: 'What do the statistics look like?', a: 'Anonymised indicators are planned after the pilot, after a separate impact assessment; they are not part of the first release.' },
        ],
      },
      cta: { title: 'See the roadmap and the decision gates.', lede: 'What has to be settled before the pilot.', button: { label: 'Roadmap', page: 'roadmap' } },
    },
    roadmap: {
      title: 'E-Transfer roadmap – from discovery to the pilot',
      description: 'Four stages, about 6 to 10 months to a controlled pilot, decision gates and the first verifiable result.',
      hero: {
        eyebrow: 'Roadmap',
        title: 'From discovery to a controlled pilot in about 6 to 10 months.',
        lede: 'A plan in four stages, with decision gates that have to be closed before any real data.',
        cta: { label: 'See the platform', page: 'platform' },
        art: 'pair',
      },
      statement: {
        title: 'The first verifiable result.',
        text: 'A study moves between two test hospitals, survives a node failure, and its integrity and access history can be verified.',
        stats: [
          { value: '3–4', label: 'weeks of discovery' },
          { value: '4–6', label: 'weeks of proof of concept' },
          { value: '12–18', label: 'weeks of minimum product' },
          { value: '8–12', label: 'weeks of controlled pilot' },
        ],
        note: 'A baseline from the implementation plan; binding dates are set by the agreement after discovery.',
      },
      list: {
        title: 'Four stages.',
        items: [
          { title: 'Discovery', text: 'Hospital requirements, architecture, data protection impact assessment, choice of pilot sites, decisions on validators and nodes.' },
          { title: 'Proof of concept', text: 'Two test hospitals, synthetic data, four nodes, four validators, the full flow from upload to verification and eight verifiable steps.' },
          { title: 'Minimum product', text: 'Hospital and doctor portals, an administrator dashboard, PACS integration over DICOMweb, audit log export, repair and revocation procedures.' },
          { title: 'Controlled pilot', text: 'Real providers, real studies with consent, oversight, measured time and cost of a transfer, a report for decision makers.' },
        ],
      },
      dark: {
        label: 'Decision gates',
        title: 'What has to be settled before real data.',
        text: 'None of these decisions blocks the proof of concept; each of them blocks the pilot.',
        cards: [
          { title: 'Impact assessment', text: 'A data protection impact assessment and processing agreements; controller and operator defined.' },
          { title: 'Retention period', text: 'Confirmation that the hospital archive remains the record of authority for the statutory 20 years.' },
          { title: 'Medical device', text: 'A classification review: delivery into the PACS instead of an own diagnostic viewer.' },
          { title: 'Validators and nodes', text: 'Who runs the ledger validators and the storage nodes; an external storage network only after due diligence.' },
          { title: 'Pilot sites', text: 'At least two providers with a PACS that supports DICOMweb and consent to take part.' },
          { title: 'Cost model', text: 'No transaction fees in the launch phase; operator and node costs set in the pilot.' },
        ],
      },
      faq: {
        title: 'Questions about the roadmap.',
        items: [
          { q: 'Are the dates binding?', a: 'No. This is a baseline from the implementation plan; binding dates are set by the agreement after discovery.' },
          { q: 'What does a decision maker get after the proof of concept?', a: 'A working flow between two test hospitals, live proofs, a report on the eight steps and the list of decisions before the pilot.' },
          { q: 'Can stages be skipped?', a: 'No: real data requires closed decision gates.' },
          { q: 'What comes after the pilot?', a: 'Expansion to further providers and modules as a separate programme, with its own plan.' },
        ],
      },
      cta: { title: 'Join the pilot.', lede: 'What to prepare before the conversation and who is invited.', button: { label: 'Contact', page: 'contact' } },
    },
    contact: {
      title: 'Contact – E-Transfer',
      description: 'Contact about the E-Transfer pilot for hospitals, imaging centres, care programmes and institutions.',
      hero: {
        eyebrow: 'Contact',
        title: 'The conversation about the pilot starts here.',
        lede:
          'Contact details will be published with the pilot announcement. Until then, see the platform, the road to the pilot and what taking part requires of a provider.',
        cta: { label: 'See the roadmap', page: 'roadmap' },
        art: 'pair',
      },
      statement: {
        title: 'What to prepare before the conversation.',
        text: 'A few pieces of information that speed up the qualification of a provider for the pilot.',
      },
      list: {
        title: 'Information for the conversation.',
        items: [
          { title: 'Image archive', text: 'PACS vendor and version, DICOMweb support (WADO-RS, STOW-RS).' },
          { title: 'Staff identity', text: 'The provider identity system and OpenID Connect support.' },
          { title: 'Data protection', text: 'A contact for the data protection officer and the state of impact assessments.' },
          { title: 'Scale', text: 'Imaging studies per month and the providers with which studies are exchanged most often.' },
        ],
      },
      dark: {
        label: 'Who it is for',
        title: 'Who is invited to the pilot.',
        text: 'Public and private providers, coordinated care programmes and oversight institutions.',
        cards: [
          { title: 'Hospitals and imaging centres', text: 'With a PACS that supports DICOMweb and readiness for a data protection impact assessment.' },
          { title: 'Care programmes', text: 'The National Oncology Network and other programmes that pass studies between levels of care.' },
          { title: 'Institutions', text: 'The payer and oversight bodies interested in evidence of integrity and access.' },
        ],
      },
      faq: {
        title: 'Questions about contact.',
        items: [
          { q: 'Can I already register a provider?', a: 'Registrations open with the pilot announcement; contact details will appear on this page.' },
          { q: 'Are there materials to download?', a: 'The product description and the implementation plan are working documents; they will be shared with pilot participants.' },
          { q: 'In which language?', a: 'The site and the materials are available in Polish and in English.' },
        ],
      },
      cta: { title: 'See how it works.', lede: 'The journey of one study, live.', button: { label: 'Platform', page: 'platform' } },
    },
  },
  proofItems,
  live: { label: 'Try it live' },
  footer: {
    about:
      'E-Transfer is a planned layer for exchanging medical data in Poland. A study is encrypted at the source, split into fragments and spread across a network of nodes, while a private ledger confirms integrity and every grant. The project is in preparation; a pilot with hospitals is planned after the proof of concept.',
    contactTitle: 'Contact',
    contactText: 'Contact details will be published with the pilot announcement.',
    columns: [
      {
        title: 'Who it is for',
        links: [
          { label: 'Hospitals and imaging centres', page: 'hospitals' },
          { label: 'Doctors', page: 'doctors' },
          { label: 'Patients', page: 'patients' },
          { label: 'Payer and oversight', page: 'institutions' },
          { label: 'Care programmes', page: 'institutions', hash: '#features' },
        ],
      },
      {
        title: 'Platform',
        links: [
          { label: 'How it works', page: 'platform' },
          { label: 'Who sees what', page: 'platform', hash: '#who' },
          { label: 'Standards and law', page: 'platform', hash: '#standards' },
          { label: 'Live proofs', page: 'platform', hash: '#live' },
          { label: 'Products', page: 'home', hash: '#products' },
        ],
      },
      {
        title: 'Project',
        links: [
          { label: 'Roadmap', page: 'roadmap' },
          { label: 'Decision gates', page: 'roadmap', hash: '#details' },
          { label: 'Design parameters', page: 'home', hash: '#intro' },
          { label: 'Contact', page: 'contact' },
        ],
      },
      {
        title: 'Language',
        links: [
          { label: 'English', page: 'home' },
          { label: 'Wersja polska', page: 'home' },
        ],
      },
    ],
    legal: '© 2026 E-Transfer',
    note: 'This page describes a planned system, not a service available today. All data in the diagram is generated; no patient data is processed.',
  },
  figure,
}
