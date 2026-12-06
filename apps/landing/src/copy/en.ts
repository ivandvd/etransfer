import type { Copy } from './types'

export const en: Copy = {
  lang: 'en',
  brand: { name: 'E-Transfer', tagline: 'Medical data exchange' },
  nav: {
    how: 'How it works',
    why: 'Why now',
    who: 'Who sees what',
    standards: 'Standards and law',
    roadmap: 'Roadmap',
  },
  langSwitch: { label: 'PL', href: '/', title: 'Wersja polska' },
  hero: {
    title: 'Imaging that follows the patient.',
    lede:
      'E-Transfer is a planned layer for exchanging medical data between care providers. A study is encrypted at the source, split into fragments and spread across a network of nodes, while a private ledger confirms its integrity and every access grant. No node stores a whole study. No intermediary sees the image.',
    primary: 'See how it works',
    secondary: 'Who sees what',
    note:
      'This run happens in your browser: real AES-256-GCM encryption, SHA-256 digests and an RSA-OAEP capsule (WebCrypto) on a generated test study. The ledger is simulated as a hash chain.',
  },
  figure: {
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
    repairBlocked: 'repair held · one node would have to store the whole study',
    nothingToRepair: 'every fragment has two copies',
  },
  journey: {
    title: 'The journey of one study',
    steps: [
      {
        title: 'Encryption at the source',
        body:
          'The E-Transfer gateway runs inside the hospital and takes the study from the PACS. Every image is encrypted separately with a key generated for this study alone, before anything leaves the building. Plaintext exists only here.',
      },
      {
        title: 'Digests and the root',
        body:
          'A SHA-256 digest, the fingerprint of the data, is computed for every encrypted fragment. The digests build a Merkle tree crowned by a single value: the cryptographic root of the study. Changing one byte changes the root.',
      },
      {
        title: 'Distribution',
        body:
          'The fragments go to storage nodes in two copies, each on a different node. No node holds a full copy of the study, and even a complete set of fragments without the key remains noise.',
      },
      {
        title: 'Entry in the ledger',
        body:
          "Only the study root, the manifest digest and the source hospital's signature enter the private ledger. The ledger holds no images, no patient data and no keys. It is a notary, not an archive.",
      },
      {
        title: 'Grant and capsule',
        body:
          "The source hospital grants access to a named provider for a set time. It seals the study key in a capsule that only the recipient's private key can open. The grant is signed and recorded in the ledger.",
      },
      {
        title: 'Retrieval and verification',
        body:
          'The receiving hospital fetches the fragments from the nodes in parallel, checks every digest against the manifest and decrypts the study on its own premises. A copy whose digest disagrees with the record is rejected before decryption. The received study is delivered into the recipient PACS.',
      },
    ],
  },
  proofs: {
    title: 'What can be checked',
    intro:
      'Four situations the system is meant to survive. Each one can be triggered here, on the running flow, and watched on the right.',
    items: [
      {
        key: 'node',
        title: 'Node failure',
        body:
          'Every fragment has two copies on different nodes. When one node fails, the study still assembles in full, and a repair job restores the missing copies on the remaining nodes. Repair has a limit, though: it will never assemble a whole study on one node.',
        actions: { kill: 'Switch off a node', repair: 'Run repair', restore: 'Restore nodes' },
      },
      {
        key: 'byte',
        title: 'One changed byte',
        body:
          'A changed byte in any copy of a fragment means a different digest. The recipient compares the digest of every fetched copy with the manifest before decrypting: the damaged copy is rejected and marked for repair, and the study is assembled from the valid one. Without a valid copy the recipient sees no image at all.',
        actions: { flip: 'Change one byte', restore: 'Restore the fragment' },
      },
      {
        key: 'offline',
        title: 'Source hospital unavailable',
        body:
          'The fragments sit on the nodes and the capsule sits with the recipient. When the hospital that made the study is unreachable, through an outage, at night or during server-room work, the study can still be fetched and verified.',
        actions: { off: 'Switch off Hospital A', on: 'Switch on Hospital A' },
      },
      {
        key: 'revoke',
        title: 'Revoked grant',
        body:
          'Revoking a grant is an entry in the ledger. From that moment the nodes will not release fragments to that recipient, and the history of the grant and its revocation stays visible for good.',
        actions: { revoke: 'Revoke the grant', regrant: 'Grant again' },
      },
    ],
  },
  why: {
    title: 'Why now',
    paragraphs: [
      "An imaging study made in one hospital rarely reaches the next one in the form it was made. It travels with the patient on a disc, gets summarised in a report, or is simply repeated. Poland's P1 platform exchanges electronic medical documentation; the images themselves stay in the PACS archives of individual providers.",
      'The European Health Data Space (EHDS) will cover medical imaging from 2031. Providers will need a way to pass studies between each other and share them with the patient without building one central copy of every image in the country.',
      'E-Transfer does not replace P1, hospital archives or central repositories. It is a transfer layer. The study stays where it was made, and what travels is encrypted, digested and recorded in the ledger.',
    ],
  },
  who: {
    title: 'Who sees what',
    lede:
      'The rule is simple: the image in plaintext exists only in the hospital that made it and in the hospital that received a grant. Everyone else sees noise, digests or nothing.',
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
  },
  standards: {
    title: 'Standards and law',
    lede:
      'The system is designed for the requirements below. Conformance will be confirmed only by a data protection impact assessment and a pilot with hospitals.',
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
  },
  roadmap: {
    title: 'Roadmap',
    lede: 'From discovery to a controlled pilot: about 6 to 10 months, in four stages.',
    phases: [
      { name: 'Discovery', duration: '3 to 4 weeks', text: 'Hospital requirements, architecture, data protection impact assessment, choice of pilot sites.' },
      { name: 'Proof of concept', duration: '4 to 6 weeks', text: 'Two test hospitals, synthetic data, four nodes, four validators, the full flow from upload to verification.' },
      { name: 'Minimum product', duration: '12 to 18 weeks', text: 'Hospital and doctor portals, an administrator dashboard, PACS integration over DICOMweb, audit log export.' },
      { name: 'Controlled pilot', duration: '8 to 12 weeks', text: 'Real providers, real studies with consent, oversight, measured time and cost of a transfer.' },
    ],
    outcome:
      'The first verifiable result: a study moves between two test hospitals, survives a node failure, and its integrity and access history can be verified.',
  },
  footer: {
    status: 'Project in preparation',
    note:
      'This page describes a planned system, not a service available today. All data in the run is generated; no patient data is processed.',
    made: 'E-Transfer · 2026',
  },
}
