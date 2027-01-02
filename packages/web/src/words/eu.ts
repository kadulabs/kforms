import { capital } from './capital.ts'
import type { Words } from './words.ts'

// Many browsers do not know how dates and lists are written in Basque.
const months = [
  'urtarrilaren',
  'otsailaren',
  'martxoaren',
  'apirilaren',
  'maiatzaren',
  'ekainaren',
  'uztailaren',
  'abuztuaren',
  'irailaren',
  'urriaren',
  'azaroaren',
  'abenduaren',
]
const shortMonths = [
  'urt.',
  'ots.',
  'mar.',
  'api.',
  'mai.',
  'eka.',
  'uzt.',
  'abu.',
  'ira.',
  'urr.',
  'aza.',
  'abe.',
]
const weekdays = ['igandea', 'astelehena', 'asteartea', 'asteazkena', 'osteguna', 'ostirala', 'larunbata']
/** It is written as it is said: `2026ko`, but `2025eko`. */
const ofYear = (year: number) => `${year}${[1, 5, 10, 15].includes(year % 20) ? 'eko' : 'ko'}`
const listOf = (names: string[]) =>
  [names.slice(0, -1).join(', '), names.at(-1)].filter(Boolean).join(' eta ')

export const eu: Words = {
  language: 'eu',
  unanswered: 'Erantzun gabe',
  download: 'Deskargatu',
  madeWith: 'Kadu Forms-ekin egina, software librea.',
  links: { privacy: 'Datuen babesa', accessibility: 'Irisgarritasuna', legal: 'Lege-oharra' },
  embedded: {
    open: 'Ireki beste fitxa batean',
    openForm: 'Ireki formularioa',
    newTab: 'beste fitxa batean',
    whose: ['Zure erantzunen hartzailea:', '. Zauden webguneak ez ditu jasotzen.'],
    account: {
      title: 'Zure kontuarekin erantzuten da',
      detail: (institution) =>
        `Kontu hau da: ${institution}. Babesteko, ez da beste webgune baten barruan eskatzen: formularioa beste fitxa batean irekitzen da.`,
    },
  },
  languages: {
    title: 'Hizkuntza',
    partly: 'Testuaren zati bat itzuli gabe dago.',
  },
  decimalSign: ',',
  quoted: (text) => `«${text}»`,
  when: {
    today: 'gaur',
    yesterday: 'atzo',
    short: (date, hasYear) =>
      `${hasYear ? `${date.getFullYear()} ` : ''}${shortMonths[date.getMonth()]} ${date.getDate()}`,
    until: {
      today: (time) => `gaur, ${time}`,
      tomorrow: (time) => `bihar, ${time}`,
      day: (day, time) => `${day}, ${time}`,
    },
    day: (date, hasYear) =>
      // The eleven and the thirty-one already end in that letter.
      `${hasYear ? `${ofYear(date.getFullYear())} ` : ''}${months[date.getMonth()]} ${date.getDate()}${date.getDate() % 20 === 11 ? '' : 'a'}`,
    at: (time) => time,
    onDay: (day, at) => `${day}, ${at}`,
    moment: (day, at) => `${day}, ${at}`,
    deadline: (date, day, at) => `${day}, ${weekdays[date.getDay()]}, ${at}`,
    lasts: (hours, minutes) =>
      [
        ...(hours > 0 ? [hours === 1 ? 'ordu 1' : `${hours} ordu`] : []),
        ...(minutes > 0 ? [minutes === 1 ? 'minutu 1' : `${minutes} minutu`] : []),
      ].join(' eta '),
  },
  fill: {
    step: (step, total) => `${step}. urratsa, ${total}tik`,
    stepSoFar: (step) => `${step}. urratsa`,
    unknownStep: 'Erantzuten duzunaren araberakoa',
    steps: 'Formularioaren urratsak',
    done: 'osatuta',
    questions: 'Galderak',
    total: (total) => (total === 1 ? 'Galdera bat' : `${total} galdera`),
    documents: 'Deskargatzeko dokumentuak',
    video: {
      play: (title) => `Ikusi bideoa: «${title}»`,
      open: (title) => `Ikusi bideoa beste fitxa batean: «${title}»`,
      here: (site) => `Non dago: ${site}. Ikustean, webgune horretara konektatzen zara.`,
      apart: (site) => `Non dago: ${site}. Beste fitxa batean irekitzen da.`,
      failed: 'Hemen ezin da ikusi. Saiatu irekitzen.',
      transcript: 'Irakurri esaten dena',
    },
    atMost: (total) => `Gehienez ${total} galdera`,
    notices: { warning: 'Oharra', stop: 'Horrela ezin da bidali' },
    arrivals: {
      block: (title, questions) =>
        `Beste bloke bat agertu da${title ? `: ${title}` : ''} (${questions === 1 ? 'galdera bat' : `${questions} galdera`}).`,
      questions: (labels) =>
        labels.length === 1
          ? `Beste galdera bat agertu da: ${labels[0]}`
          : `Beste ${labels.length} galdera agertu dira: ${listOf(labels)}`,
    },
    calculated: 'Zure erantzunekin kalkulatzen da',
    proposed: 'Bere kabuz kalkulatzen da, eta alda dezakezu',
    proposal: (answer) => `Kalkulatuta: ${answer}`,
    takeProposal: 'Erabili',
    required: 'nahitaezkoa',
    /** What a question is worth. */
    points: (points: string, isOne: boolean) => (isOne ? 'puntu\u00a01' : `${points}\u00a0puntu`),
    score: {
      title: 'Nota',
      total: (points) => `${points} guztira.`,
      each: 'Galdera bakoitzak bere puntuak ditu idatzita.',
      onSending: 'Bidaltzean zurea ikusiko duzu.',
      later: 'Zurea geroago argitaratuko da.',
      atTheEnd: 'Amaieran bidaltzen duzunak balio du.',
    },
    requiredNoteStart: '',
    requiredNote: 'duten galderak nahitaezkoak dira.',
    chooseOne: 'Aukeratu bat',
    pick: {
      one: 'Bilatu edo aukeratu bat',
      several: 'Bilatu eta gehitu nahi dituzunak',
      found: (total) => (total === 1 ? 'Aukera bat' : `${total} aukera`),
      none: 'Ez dago horrelakorik',
      chosen: (total) => (total === 1 ? 'Bat aukeratuta' : `${total} aukeratuta`),
      drop: 'Kendu',
    },
    rows: {
      number: 'Zenbakia',
      add: (row) => `Gehitu: ${row}`,
      name: (row, number) => `${capital(row)} ${number}`,
      remove: (row, number) => `Kendu: ${row} ${number}`,
      removed: (row, number) => `Kenduta: ${row} ${number}.`,
      undo: 'Desegin',
      count: (total, most) => `${total} / ${most}`,
      full: (most) => `Ez dira ${most} baino gehiago sartzen.`,
      calculated: 'Kalkulatzen da',
    },
    schedule: {
      from: 'Lehen eguna',
      to: 'Azken eguna',
      slot: 'ordu-tarte',
      day: 'Eguna',
      start: 'Hasiera',
      end: 'Amaiera',
      waiting: 'Hemen ikusiko duzu zein egun ateratzen diren, datak eta orduak jarritakoan.',
      off: 'Ez dira zenbatzen:',
      dates: 'Ikusi datak',
      more: (total) => `eta beste ${total}`,
    },
    which: 'Idatzi zein',
    clear: 'Kendu marka',
    moreHelp: 'Laguntza gehiago',
    readWhole: 'Irakurri testu osoa',
    fold: 'Tolestu testua',
    alone: 'Hau markatzean, besteak kentzen dira',
    places: {
      left: (total, isOne) => (isOne ? 'Leku 1 geratzen da' : `${total} leku geratzen dira`),
      full: 'Beteta',
      answered: 'Badago erantzuna',
    },
    levelOf: (level, last) => `${level} / ${last}`,
    end: (level, meaning) => `${level}: «${meaning}»`,
    ends: (low, high) => `${low[0]}: «${low[1]}»; ${high[0]}: «${high[1]}»`,
    ranking: {
      unsorted: 'Oraindik ordenatu gabe',
      accept: 'Ordena honek balio dit',
      sorted: 'Ordenatuta',
      undo: 'Kendu ordena',
      noPlace: 'Posturik gabe',
      up: 'Igo',
      down: 'Jaitsi',
      placed: (option, place, total) => `«${option}», ${place}. postuan, ${total}tik`,
    },
    files: {
      choose: 'Aukeratu fitxategiak',
      chooseOne: 'Aukeratu fitxategi bat',
      orPhoto: (choose) => `${choose} edo egin argazki bat`,
      orDrop: { one: 'edo jaregin hemen', several: 'edo jaregin hemen' },
      drop: { one: 'Jaregin hemen', several: 'Jaregin hemen' },
      count: (total, most) => `${total} / ${most}`,
      full: (most) => `Dagoeneko ${most} fitxategi daude, gehienezkoa. Bat aldatzeko, kendu lehenago.`,
      notHere: 'Orain ezin da hemen fitxategirik erantsi.',
      listOf: (question) => `Fitxategiak: «${question}»`,
      sending: (percent) => `Igotzen, % ${percent}`,
      sendingName: 'Igotzen',
      scanning: 'Birusak bilatzen',
      keeping: 'Gordetzen',
      sent: 'Igota',
      cancel: 'Utzi',
      remove: 'Kendu',
      again: 'Saiatu berriro',
      waiting: 'Fitxategiak igotzen',
      tooHeavy: (size, most) => `Tamaina: ${size}. Gehienekoa ${most} MB da.`,
      noRoom: (most) =>
        most === 1
          ? 'Hemen bakarra onartzen da.'
          : `Dagoeneko ${most} daude. Kendu bat eta aukeratu berriro hau.`,
      problems: {
        cut: 'Konexioa eten da.',
        failed: 'Ezin izan da igo.',
        busy: 'Fitxategi gehiegi igotzen ari dira aldi berean. Saiatu berriro minutu batzuk barru.',
        'not-scanned': 'Orain ezin dugu begiratu birusik duen. Saiatu berriro minutu batzuk barru.',
        infected: 'Birus bat du, eta ez dugu gorde.',
        gone: 'Denbora gehiegi igaro da eta jada ez dugu. Kendu eta aukeratu berriro.',
        'signed-out': 'Zure saioa itxi da. Kargatu berriro orria, sartu eta aukeratu berriro.',
        refused: 'Formulario honek jada ez du onartzen. Kargatu berriro orria.',
        'too-heavy': 'Handiegia da.',
      },
    },
    yes: 'Bai',
    no: 'Ez',
    left: (left, limit) =>
      left >= 0 ? `${left} karaktere geratzen dira, ${limit}tik` : `${-left} karaktere soberan dituzu`,
    back: 'Aurrekoa',
    next: 'Hurrengoa',
    toReview: 'Itzuli berrikuspenera',
    error: 'Errorea:',
    toCorrect: (total) =>
      total === 1 ? 'Erantzun bat zuzendu behar da' : `${total} erantzun zuzendu behar dira`,
    prefilled: (total) =>
      total === 1
        ? 'Orri honetako erantzun bat estekan zetorren jarrita. Begiratu, eta aldatu behar bada.'
        : `Orri honetako ${total} erantzun estekan zetozen jarrita. Begiratu, eta aldatu behar bada.`,
    copied: (total) =>
      total === 1
        ? 'Orri honetako erantzun bat aurreko aldikoa da. Begiratu, eta aldatu behar bada.'
        : `Orri honetako ${total} erantzun aurreko aldikoak dira. Begiratu, eta aldatu behar bada.`,
    brought: (total, title) =>
      total === 1
        ? `Orri honetako erantzun bat «${title}» formulariotik dator. Begiratu, eta aldatu behar bada.`
        : `Orri honetako ${total} erantzun «${title}» formulariotik datoz. Begiratu, eta aldatu behar bada.`,
    sentAfter: (title, number) => `Honi lotuta bidaliko da: «${title}» (${number}).`,
    saved: 'Gordeta',
    savedDetail: (time) => `nabigatzaile honetan (${time})`,
    notSaved: 'Gorde gabe.',
    notSavedDetail:
      'Nabigatzaile honek ez du uzten idazten duzuna gordetzen: orria ixten baduzu, galdu egingo da.',
    responsible: 'Arduraduna',
    audience: 'Norentzat den',
    contact: 'Kontaktua',
    purpose: 'Zertarako diren zure datuak',
    retention: 'Zenbat denboraz gordetzen diren',
    rights: 'Datu horien gaineko zure eskubideak',
    closes: 'Bidaltzeko azken unea',
    about: 'Zeri buruzkoa den',
    begin: 'Hasi',
    goOn: 'Jarraitu',
    erase: 'Ezabatu idatzi dudana',
    confirmErase: 'Formulario honetan idatzi duzun guztia ezabatu nahi duzu? Ezin da berreskuratu.',
    time: {
      saved: 'Gordeta',
      saving: 'Gordetzen…',
      left: () => 'Geratzen den denbora:',
      of: (time) => `(guztira, ${time})`,
      warning: (time) => `Geratzen den denbora: ${time}.`,
      notSavedDetail: 'Ez dago konexiorik. Jarraitu: segundo gutxiro saiatzen gara berriro.',
      over: {
        title: 'Denbora amaitu da',
        sending: 'Erantzun duzuna bidaltzen ari gara.',
        failed: 'Ez dago konexiorik. Gordeta zegoena bere kabuz bidaltzen da, orria ixten baduzu ere.',
        again: 'Saiatu berriro',
      },
    },
    asWho: {
      start: 'Zure izena:',
      end: '. Erantzunarekin batera gordeko da.',
      change: 'Aldatu kontua',
      anonymous: 'Zure erantzuna anonimoa da.',
      anonymousDetail: 'Zure kontua behar da erantzuteko, baina ez da idazten duzunarekin gordetzen.',
      anonymousOnce:
        'Erantzun duzula idazten da, pertsona bakoitzeko bat izan dadin, baina ez zein den zurea.',
      invited: 'Posta elektronikoz gonbidatu zaituzte: formularioa sortu duenak erantzun duzun jakingo du.',
      invitedAnonymous:
        'Posta elektronikoz gonbidatu zaituzte: formularioa sortu duenak zenbat pertsonak erantzun duten jakingo du, baina ez zuk erantzun duzun.',
    },
  },
  reading: {
    title: 'Irakurtzeko laguntzak',
    close: 'Itxi',
    size: 'Testua',
    sizes: { normal: 'Arrunta', large: 'Handia', larger: 'Oso handia' },
    ground: 'Atzealdea',
    grounds: { light: 'Argia', cream: 'Krema', dark: 'Iluna' },
    checks: {
      isSpaced: { name: 'Tarte gehiago', detail: 'Letren, hitzen eta lerroen artean' },
      hasLine: { name: 'Lerroz lerro', detail: 'Gainerakoa apaltzen du' },
      hasVoice: { name: 'Entzun', detail: 'Botoi batekin bloke bakoitzean' },
    },
    asItWas: 'Itzuli zegoen bezala',
    note: 'Formulario guztietarako balio du, nabigatzaile honetan.',
    moveLine: 'Mugitu irakurketa-lerroa',
    listen: 'Entzun',
    stop: 'Gelditu',
    theQuestions: 'galderak',
    spoken: {
      required: 'Nahitaezkoa',
      one: 'Aukerak',
      several: 'Bat baino gehiago aukera daiteke',
      rows: 'Errenkadak',
      inEachRow: 'Errenkada bakoitzerako aukerak',
      toOrder: 'Ordenan jartzeko',
      image: 'Irudia',
      video: 'Bideoa',
      documents: 'Deskargatzeko',
      columns: 'Errenkada bakoitzean',
      inAList: (total) => `${total} aukerako zerrenda batean bilatzeko`,
      levels: (first, last) => `${first} eta ${last} artean`,
    },
  },
  start: {
    title: (time) => `Erantzuteko denbora: ${time}`,
    aMoment: 'minutu bat baino gutxiago',
    isLess: (time, closes) => `Ez da ${time} izatera iristen, formularioa lehenago ixten delako (${closes}).`,
    detail:
      'Denbora «Hasi» sakatzen duzunetik aurrera doa, orria ixten baduzu ere. Amaitzean, erantzun duzuna bidaltzen da.',
    start: 'Hasi',
    starting: 'Hasten…',
    problems: {
      failed:
        'Ezin izan da hasi, eta denbora oraindik ez doa aurrera. Egiaztatu konexioa eta sakatu berriro «Hasi».',
      'too-many': 'Jende gehiegi hasten ari da aldi berean. Itxaron minutu batzuk eta sakatu berriro «Hasi».',
      changed: 'Formularioa aldatu berri da. Irakurri berriro hemen dioena hasi aurretik.',
    },
  },
  review: {
    title: 'Berrikusi eta bidali',
    note: 'Oraindik ez da ezer bidali.',
    changeNote: 'Oraindik ez da ezer aldatu.',
    change: 'Aldatu',
    changeWhat: (page) => `Aldatu: «${page}»`,
    short: 'Erantzun duzunarekin ez da besterik behar.',
    shortDetail: 'Beste orriak ez dira betetzen, ezta bidaltzen ere.',
  },
  change: {
    start: 'Erantzun hau aldatzen ari zara:',
    until: (when) => `«Bidali» sakatu arte, lehen bidali zenuenak balio du (${when}).`,
    isNewVersion: 'Formularioa aldatu egin da ordutik: berrikusi osorik.',
    leave: 'Utzi zegoen bezala',
    confirmLeave: 'Zure erantzuna zegoen bezala utzi nahi duzu? Orain idatzi duzuna galdu egingo da.',
    correction: {
      title: 'Zer zuzendu behar den',
      why: 'Hau zuzendu behar da',
      isChanged: 'aldatu duzu',
      note: 'Gainerakoa ere alda dezakezu. Berrikusten duenak lehen jarri zenuena eta orain jartzen duzuna ikusiko ditu.',
      reviewNote: '«Bidali» sakatu arte ez da ezer aldatzen.',
      explain: 'Zerbait azaldu nahi baduzu',
      explainHelp: 'Adibidez, zergatik ezin duzun zerbait zuzendu. Berrikusten duenak irakurriko du.',
    },
  },
  send: {
    send: 'Bidali',
    sending: 'Bidaltzen…',
    waitsFor: (files) =>
      files === 1
        ? 'Fitxategi bat oraindik ez dago prest. Amaitu bezain laster, bidali ahal izango duzu.'
        : `${files} fitxategi oraindik ez daude prest. Amaitu bezain laster, bidali ahal izango duzu.`,
    canSend: 'Fitxategiak prest daude. Bidal dezakezu.',
    problems: {
      failed: {
        title: 'Ezin izan da bidali',
        detail: 'Idatzi duzuna hemen dago oraindik. Egiaztatu konexioa eta sakatu berriro «Bidali».',
      },
      'too-many': {
        title: 'Bidalketa gehiegi daude aldi berean',
        detail: 'Idatzi duzuna hemen dago oraindik. Itxaron minutu batzuk eta sakatu berriro «Bidali».',
      },
      closed: {
        title: 'Formulario honek jada ez du erantzunik jasotzen',
        detail:
          'Zurea bidali aurretik itxi da, eta ez da bidali. Idatzi duzuna nabigatzaile honetan dago oraindik, berriro irekitzen bada ere.',
      },
      suspended: {
        title: 'Orain ezin da erantzun',
        detail:
          'Formulario hau berrikusten ari dira, eta zure erantzuna ez da bidali. Idatzi duzuna ez da galdu: saiatu geroago.',
      },
      'not-changed': {
        title: 'Jada ezin da aldatu',
        detail:
          'Formularioa kudeatzen duenak itxi egin du, edo nork erantzun dezakeen aldatu du. Lehen bidali zenuenak balio du oraindik.',
      },
      refused: {
        title: 'Ez da erantzuna onartu',
        detail:
          'Baliteke formularioa aldatu izana. Idatzi duzuna hemen dago oraindik: kargatu berriro orria eta berrikusi.',
      },
      'signed-out': {
        title: 'Bidaltzeko, zure kontuarekin sartu behar duzu',
        detail:
          'Oraindik ez da bidali. Idatzi duzuna nabigatzaile honetan dago oraindik: sartu eta sakatu berriro «Bidali».',
      },
      'not-allowed': {
        title: 'Jada ez zaude erantzun dezaketenen artean',
        detail:
          'Formularioa kudeatzen duenak zerrenda aldatu du erantzuten ari zinen bitartean. Ez da bidali, eta idatzi duzuna nabigatzaile honetan dago oraindik.',
      },
      'already-answered': {
        title: 'Lehendik erantzunda zeneukan',
        detail:
          'Pertsona bakoitzeko erantzun bakarra onartzen da, eta zurea badugu lehendik. Hau ez da bidali.',
      },
      'conditions-changed': {
        title: 'Orain zure izena gordetzen da, eta lehen ez',
        detail:
          'Formularioa kudeatzen duenak aldatu du erantzuten ari zinen bitartean. Ez da ezer bidali, eta idatzi duzuna hemen dago oraindik. Kargatu berriro orria eta erabaki bidali nahi duzun.',
      },
      'nothing-changed': {
        title: 'Ez duzu ezer aldatu',
        detail: 'Zuzendu eskatzen zaizuna. Ezin baduzu, azaldu zergatik eta sakatu berriro «Bidali».',
      },
      full: {
        title: 'Aukeratu zenuena ez dago jada erabilgarri',
        detail:
          'Erantzuten ari zinela bete da, eta ez da ezer bidali. Aukeratu beste bat: gainerakoa hemen dago oraindik.',
      },
      'files-gone': {
        title: 'Fitxategiak berriro erantsi behar dira',
        detail:
          'Erantsi zenituen batzuk jada ez ditugu, eta ez da ezer bidali. Kendu eta aukeratu berriro. Gainerakoa hemen dago oraindik.',
      },
      'now-timed': {
        title: 'Orain gehienezko denbora bat dago erantzuteko',
        detail:
          'Formularioa kudeatzen duenak jarri du erantzuten ari zinen bitartean. Ez da ezer bidali. Kargatu berriro orria eta sakatu «Hasi»: idatzi duzunarekin jarraituko duzu.',
      },
    },
    signIn: 'Sartu',
    reload: 'Kargatu berriro orria',
  },
  sent: {
    title: 'Zure erantzuna jaso dugu',
    number: 'Zenbakia',
    when: 'Data eta ordua',
    note: 'Gorde zenbaki hau edo inprimatu orri hau. Beharko duzu zure erantzunari buruz galdetzen baduzu.',
    noteWithAnswers: 'Gorde zenbaki hau, edo inprimatu orri hau erantzun duzun guztiarekin.',
    copy: (email) => `Kopia bat bidaliko dizugu helbide honetara: ${email}.`,
    own: {
      start: 'Hemen duzu:',
      read: 'nahi duzunean irakurtzeko.',
      change: 'eta bertan alda dezakezu, formularioak erantzunak jasotzen dituen bitartean.',
      /** It is reviewed: it can be changed until then, or never. */
      request: 'eta hor ikus dezakezu nola dagoen.',
      requestChange: 'eta hor ikus dezakezu nola dagoen. Alda dezakezu berrikusten hasi arte.',
    },
    link: {
      label: 'Gorde esteka hau nola dagoen jakiteko',
      help: 'Zurea bakarrik da: daukan edonork irakur ditzake zure erantzunak. Orri honetatik irtetean, ez da hemen berriro agertuko.',
      copy: 'Kopiatu',
      copied: 'Kopiatuta',
    },
    timeOver: {
      title: 'Denbora amaitu da',
      detail: 'Erantzun zenuena bidali dugu. Ez duzu beste ezer egin behar.',
    },
    another: 'Bidali beste erantzun bat',
    print: 'Inprimatu',
    goHome: 'Joan hasierara',
    again: 'Hasi berriro',
  },
  marks: {
    title: 'Zure nota',
    answers: 'Zure erantzunak',
    of: (most) => `/ ${most}`,
    soFar: (most) => `/ ${most}, oraingoz`,
    given: (points, most) => `${points} / ${most}\u00a0puntu`,
    pending: (questions, points) =>
      questions === 1
        ? `Galdera bat falta da (${points}), pertsona batek zuzentzekoa.`
        : `${questions} galdera falta dira (${points} guztira), pertsona batek zuzentzekoak.`,
    verdicts: {
      right: 'Zuzena',
      partly: 'Zati batean zuzena',
      wrong: 'Okerra',
      blank: 'Erantzun gabe',
      pending: 'Zuzentzeke',
    },
    counts: {
      right: (total) => `${total} zuzen`,
      partly: (total) => `${total} zati batean zuzen`,
      wrong: (total) => `${total} oker`,
      blank: (total) => `${total} erantzun gabe`,
    },
    isRight: '(zuzena)',
    isNotRight: '(okerra)',
    right: 'Erantzun zuzena:',
    rights: 'Erantzun zuzenak:',
    keep: 'Inprimatu orri hau zure nota gorde nahi baduzu: hemendik irtetean ezin izango duzu berriro ikusi.',
    later: 'Zure nota geroago argitaratuko da.',
    waiting: 'Zure nota oraindik ez da argitaratu.',
    readThere: 'eta bertan irakurri ahal izango duzu zure nota.',
    comment: 'Iruzkina',
    sendTo: (address) =>
      `Zure nota argitaratzen denean, hura irakurtzeko esteka bat bidal diezazukete helbide honetara: ${address}.`,
    onlyYours: 'Esteka hau zurea bakarrik da: daukan edonork irakur ditzake zure nota eta zure erantzunak.',
  },
  practice: {
    note: 'Praktikatzeko galdetegia da: erantzun bakoitza egiaztatu eta alda dezakezu, bidali aurretik.',
    check: 'Egiaztatu',
    again: 'Egiaztatu berriro',
    blank: 'Erantzun lehenengo, eta gero egiaztatu.',
    changed: 'Erantzuna aldatu duzu.',
    failed: 'Ezin izan da egiaztatu. Saiatu berriro.',
    byPerson: 'Ezin da egiaztatu: pertsona batek zuzentzen du, bidaltzen duzunean.',
    chosen: (hits, all, extra) => `Zuzenak: ${hits} / ${all}.${extra === 0 ? '' : ` Okerrak: ${extra}.`}`,
    rows: (hits, all) => `Ondo: ${hits} / ${all}.`,
    places: (hits, all) => `Bere lekuan: ${hits} / ${all}.`,
    lookAgain: (rows) => `Begiratu berriro: ${rows}.`,
    canChange: 'Aldatu eta berriro egiazta dezakezu.',
    seeRight: 'Ikusi erantzun zuzena',
  },
  next: {
    title: 'Orain hau bete dezakezu',
    brings: (total) => (total === 1 ? 'Erantzun bat jarrita dauka.' : `${total} erantzun jarrita dauzka.`),
    begin: 'Hasi',
    goOn: 'Jarraitu',
    ask: (title) => `«${title}» berriro hasi nahi duzu?`,
    detail:
      'Nabigatzaile honetan bidali ez duzun formulario horren erantzun bat dago. Aurrera eginez gero, galdu egingo da.',
    replace: 'Berriro hasi',
    cancel: 'Nuena utzi',
    failed: 'Ezin izan da formularioa ireki. Saiatu berriro.',
  },
  own: {
    title: 'Nire bidalketak',
    missing: {
      title: 'Bidaltzeko daukazuna',
      detail: 'Hori bidaltzeko arduradun gisa agertzen zara.',
      seeAll: (total) => `Ikusi guztiak: ${total}`,
      inTab: (total) => `${total} falta`,
    },
    change: 'Aldatu',
    again: {
      action: 'Antzeko beste bat egin',
      ask: 'Erdizka zenuena ordeztu nahi duzu?',
      detail:
        'Nabigatzaile honetan bidali ez duzun formulario honen erantzun bat dago. Aurrera eginez gero, galdu egingo da, eta honen kopia batekin hasiko zara.',
      replace: 'Kopiarekin hasi',
      cancel: 'Nuena utzi',
      failed: 'Ezin izan da formularioa ireki. Saiatu berriro.',
    },
    follows: 'Honen ondorengoa:',
    followedBy: 'Gero bidali zenuena:',
    changedAt: (when) => `Aldatuta: ${when}`,
    changeUntil: (when) => `Aldatzeko azken unea: ${when}.`,
    over: 'Jada ezin da aldatu.',
    justChanged: 'Aldaketak jaso ditugu. Hau da orain zure erantzuna.',
    told: 'Jaso dutenek gehitutakoa',
    letters: {
      title: 'Dokumentuak',
      back: 'Itzuli bidalitakora',
      backToReceived: 'Itzuli',
      advice: 'Fitxategi batean gordetzeko, aukeratu «Gorde PDF gisa» inprimagailua aukeratzen den lekuan.',
      print: 'Inprimatu edo gorde PDFan',
      foot: (number, day) => `${number} zenbakia, bidaltze-data: ${day}`,
      footReceived: (number, day) => `${number} zenbakia, emate-data: ${day}`,
      keep: 'Gorde esteka hau berriro irakurtzeko',
      onlyYours: 'Esteka hau zurea bakarrik da: daukan edonork irakur ditzake zure erantzunak.',
      gone: {
        title: 'Orain ezin da dokumentu hau irakurri',
        detail:
          'Baliteke oraindik prest ez egotea, edo jada beharrezkoa ez izatea. Begiratu nola dagoen bidalitakoa.',
      },
    },
    download: {
      action: 'Deskargatu',
      note: 'Zure kontuarekin bidali duzun guztia.',
      formats: { xlsx: 'Kalkulu-orria', json: 'Programetarako datuak', zip: 'Fitxategiak' },
    },
    columns: {
      form: 'Formularioa',
      number: 'Zenbakia',
      when: 'Bidalita',
      date: 'Data',
      state: 'Egoera',
      actions: 'Zer egin dezakezun',
    },
    sent: 'Bidalita: ',
    receivedOn: 'Jasota: ',
    received: 'Jasota',
    forYou: 'Zuretzat bete dute.',
    ifWrong: ['Zerbait ondo ez badago, idatzi hona:', '.'],
    receivedOnlyYours: 'Esteka hau zurea bakarrik da: daukan edonork irakur dezake hor jartzen duena.',
    changes: {
      never: 'Ezin da aldatu',
      open: 'Alda daiteke',
      over: 'Jada ezin da aldatu',
      until: (until) => `Aldatzeko azken unea: ${until}`,
    },
    /** Somebody reviews it. */
    request: {
      title: 'Nola dagoen',
      why: 'Zergatik',
      onlyYours:
        'Esteka hau zurea bakarrik da: daukan edonork irakur ditzake eskatu zenuena eta esan dizutena.',
      toCorrect: 'Zer zuzendu behar den',
      until: (when) => `Azken unea: ${when}.`,
      isLate: (when) =>
        `Epea amaitu da (${when}), eta hemen jada ezin da zuzendu. Oraindik egin nahi baduzu, galdetu berrikusten ari denari.`,
      correct: 'Zuzendu',
      correctWhat: (title, number) => `Zuzendu: ${title}, ${number}`,
      yours: 'Zuk zuzendu zenuen',
      yourMessage: 'Zuk azaldutakoa',
      amended: 'Berrikusten duenak zuzendua',
      before: 'Lehen',
      after: 'Orain',
      justCorrected: 'Zuzendu duzuna jaso dugu. Orain berriro berrikusten ari dira.',
      withdraw: {
        action: 'Erretiratu eskaera',
        ask: 'Eskaera erretiratu nahi duzu?',
        detail:
          'Inork ez du berrikusiko, eta ezingo duzu aldatu. Erantzun zenuena ez da ezabatzen: jaso zuenak ikusten jarraituko du.',
        why: 'Zergatik erretiratzen duzun, esan nahi baduzu',
        cancel: 'Ez erretiratu',
        failed: 'Ezin izan da egin. Egiaztatu konexioa eta saiatu berriro.',
        done: 'Eskaera erretiratu duzu.',
        isLate: 'Jada ezin da erretiratu. Begiratu nola dagoen orain.',
      },
    },
    /** What who reviews a request and who has sent it write to each other. */
    messages: {
      title: 'Mezuak',
      start: 'Idatzi',
      answer: 'Erantzun',
      writing: {
        label: 'Zure eskaera berrikusten duenarentzako mezua',
        help: 'Zure eskaera berrikusten duenak irakurtzen du.',
        add: 'Bidali',
        blank: 'Idatzi mezua.',
        cancel: 'Utzi',
        failed: 'Ezin izan da bidali. Egiaztatu konexioa eta saiatu berriro.',
      },
      you: 'Zu',
      /** Without its name. */
      unit: 'Berrikusten duena',
      /** If it is not the address that is known. */
      from: (address: string) => `${address} helbidetik`,
      arrivedAs: (number) => `${number} gisa iritsi zen`,
      files: (names: string) => `Fitxategiak: ${names}.`,
      problems: {
        hasChanged: 'Idazten ari zinela beste mezu bat iritsi da. Irakurri zurea bidali aurretik.',
        isOver: 'Jada ezin da eskaera honi buruz idatzi.',
        isTooMuch: 'Asko idatzi duzu denbora gutxian. Itxaron pixka bat eta saiatu berriro.',
      },
    },
    score: {
      ready: 'Zure nota prest dago',
      partly: 'Zati bat zuzentzeko dago',
      waiting: 'Zure nota oraindik ez da argitaratu',
    },
    see: 'Ikusi',
    changeWhat: (title, number) => `Aldatu: ${title}, ${number}`,
    seeWhat: (title, number) => `Ikusi: ${title}, ${number}`,
    note: 'Erantzun anonimoak ez dira hemen agertzen: ez da gordetzen zein den zurea.',
    empty: {
      title: 'Oraindik ez duzu ezer bidali',
      detail: 'Hemen egongo da zure kontuarekin sartu ondoren bidaltzen duzuna, anonimoa izan ezik.',
    },
    notFound: {
      title: 'Ez dago zure bidalketarik zenbaki horrekin',
      detail: 'Baliteke gaizki idatzita egotea, edo beste kontu batekin bidali izana.',
      goBack: 'Ikusi nire bidalketak',
    },
    replyGone: {
      title: 'Orain ezin da ikusi',
      detail:
        'Baliteke ezkutatu izana, edo estekaren zati bat falta izatea. Ireki berriro iritsi zitzaizun bezala eta, oraindik ikusten ez bada, galdetu eskatu zizunari.',
    },
    joined: {
      title: 'Orain beste eskaera batekin dago',
      detail: (number, into) =>
        `Zure ${number} eta ${into} eskaerak gauza berari buruzkoak dira, eta orain bakarra dira: ${into}.`,
      open: (into) => `Ikusi ${into}`,
    },
  },
  app: {
    home: {
      name: 'Formularioak',
      intro:
        'Hemen aurkituko dituzu unibertsitateko formularioak eta izapideak, mugikorretik edo ordenagailutik betetzeko.',
      manage: 'Formularioak sortzen edo kudeatzen dituzu?',
      goToManage: 'Sartu Nire formularioak atalean',
      own: 'Zure kontuarekin erantzun duzu?',
      goToOwn: 'Nire bidalketak atalean daukazu',
      others: 'Beste formularioak',
      search: 'Bilatu formulario bat',
      found: (total) => (total === 1 ? 'Formulario bat' : `${total.toLocaleString('eu-ES')} formulario`),
      notFound: {
        title: 'Ez dago hitz horiek dituenik',
        detail: 'Saiatu hitz gutxiagorekin, edo besteekin.',
      },
      seeAll: (total) => `Ikusi ${total.toLocaleString('eu-ES')}ak`,
      ofSection: (name) => `: ${name}`,
      empty: {
        title: 'Hemen oraindik ez dago formulariorik',
        detail: 'Baten helbidea eman badizute, ireki eman dizuten bezalaxe.',
      },
    },
    section: {
      all: 'Formulario guztiak',
      contact: 'Kontaktua',
      empty: {
        title: 'Orain ez dago formulariorik irekita',
        detail: 'Bat irekitzen denean, hemen aurkituko duzu.',
      },
    },
    notFound: {
      title: 'Orri hau ez da existitzen',
      detail: 'Baliteke helbidea gaizki idatzita egotea edo formularioa jada argitaratuta ez egotea.',
      goHome: 'Joan hasierara',
    },
    loadError: {
      title: 'Ezin izan da orria kargatu',
      detail: 'Egiaztatu konexioa eta saiatu berriro.',
      retry: 'Saiatu berriro',
    },
    navigation: 'Nagusia',
    myForms: 'Nire formularioak',
    toReview: 'Berrikusteko',
    reports: 'Salaketak',
    sections: 'Atalak',
    waiting: 'berrikusteko',
    signOut: 'Irten',
    signInFailed: {
      title: 'Ezin izan da sartu',
      detail: 'Baliteke denbora gehiegi igaro izana, edo kontuen zerbitzuak une honetan ez erantzutea.',
      retry: 'Saiatu berriro',
    },
  },
  doubts: {
    ask: 'Zalantzarik baduzu? Galdetu',
    solved: 'Zalantza argitu dizu?',
    thanks: 'Eskerrik asko esateagatik.',
    askMore: 'Zalantza argitu gabe? Galdetu',
    title: 'Galdetu zure zalantza',
    about: 'Zeri buruz',
    wholeForm: 'Formulario osoa',
    wholePage: 'Orri osoa',
    text: 'Zure zalantza',
    noText: 'Idatzi zure zalantza.',
    email: 'Zure helbide elektronikoa',
    emailHelp: 'Hor jasoko duzu erantzuna.',
    noEmail: 'Idatzi zure helbide elektronikoa, erantzun ahal izateko.',
    withAnswers: 'Bidali orri honetan erantzun dudana ere',
    withAllAnswers: 'Bidali orain arte erantzun dudana ere',
    whoReads: 'Formulario hau kudeatzen duenak irakurtzen du.',
    byEmail: (to) => `Erantzuna hona iritsiko zaizu: ${to}. Hemen ere ikusiko duzu.`,
    here: 'Erantzuna hemen eta «Nire bidalketak» atalean ikusiko duzu.',
    anonymous: 'Zure zalantzak zure izena darama. Formularioan erantzuten duzunak, ez.',
    send: 'Bidali zalantza',
    cancel: 'Utzi',
    failed: 'Ezin izan da zalantza bidali. Egiaztatu konexioa eta saiatu berriro.',
    tooMany: 'Zalantza gehiegi daude aldi berean. Itxaron minutu batzuk eta saiatu berriro.',
    over: 'Formulario honek ez du zalantzarik onartzen dagoeneko.',
    sent: 'Zalantza bidali da',
    sentTo: (to) => `Erantzuna hona iritsiko zaizu: ${to}. Bitartean, jarraitu dezakezu.`,
    sentHere: 'Erantzuna hemen eta «Nire bidalketak» atalean ikusiko duzu. Bitartean, jarraitu dezakezu.',
    trial: 'Proba bat da: ez zaio inori iritsi.',
    back: 'Itzuli zeunden lekura',
    another: 'Galdetu beste zerbait',
    mine: 'Zure zalantzak',
    answeredHere: (total) => (total === 1 ? 'Zure zalantzaren erantzuna' : 'Zure zalantzen erantzunak'),
    waitingHere: (total) =>
      total === 1 ? 'Zure zalantza, oraindik erantzun gabe' : 'Zure zalantzak, oraindik erantzun gabe',
    asked: (when) => `Zuk galdetua (${when})`,
    answer: (when) => `Erantzuna (${when})`,
    waiting: 'Oraindik erantzun gabe',
    answered: 'Erantzunda',
    closed: 'Erantzunik gabe itxita',
    openForm: 'Ireki formularioa',
    seeAll: (total) => `Ikusi denak: ${total}`,
  },
  report: {
    warning: 'Ez idatzi pasahitzik formulario batean.',
    link: 'Iruzurra dirudi?',
    back: 'Itzuli formulariora',
    title: 'Eman formulario honen berri',
    detail: (institution) =>
      `Formularioak administratzen dituenak berrikusten du (${institution}). Sortu duenak ez du jakingo nork eman duen abisua.`,
    why: 'Zer iruditzen zaizu arraroa?',
    reasons: {
      passwords: 'Pasahitzak, gakoak edo bankuko datuak eskatzen ditu',
      impostor: 'Beste pertsona baten edo zerbitzu baten itxura egiten du',
      personal: 'Datu pertsonalak eskatzen ditu, zertarako esan gabe',
      offensive: 'Iraingarria da edo min egiten dio norbaiti',
      other: 'Beste zerbait',
    },
    noReason: 'Markatu gutxienez bat.',
    details: 'Kontatu gehiago',
    detailsHelp: 'Nahi baduzu. Ez idatzi hemen pasahitzik.',
    noDetails: 'Kontatu zer den.',
    email: 'Zure helbide elektronikoa',
    emailHelp: 'Zerbait galdetu ahal izatea nahi baduzu.',
    cancel: 'Utzi',
    send: 'Bidali abisua',
    failed: 'Ezin izan da abisua bidali. Egiaztatu konexioa eta saiatu berriro.',
    tooMany: 'Abisu gehiegi daude aldi berean. Itxaron minutu batzuk eta saiatu berriro.',
    done: {
      title: 'Eskerrik asko abisatzeagatik',
      detail: 'Berrikusiko dugu. Bitartean, ez bete.',
      password: ['Zure pasahitza idatzi duzu dagoeneko?', 'Aldatu orain eta idatzi hona:', '.'],
    },
  },
  noMoreEmails: {
    title: 'Ez duzu formulario honen mezu gehiagorik nahi?',
    detail:
      'Ez zaizu gonbidapen edo gogorarazpen gehiagorik iritsiko. Hala ere, erantzun ahal izango duzu, eta idatzi dizunak ikusiko du ez duzula gehiagorik nahi.',
    action: 'Ez dut mezu gehiagorik nahi',
    failed: 'Ezin izan da gorde. Saiatu berriro.',
    done: 'Ez duzu formulario honen mezu gehiagorik jasoko',
    still: 'Erantzun nahi baduzu, oraindik egin dezakezu.',
    goToForm: 'Joan formulariora',
    again: 'Jaso berriro mezuak',
  },
  refused: {
    suspended: {
      title: 'Orain ezin da erantzun',
      detail: (institution) =>
        `Formulario hau berrikusten ari dira (${institution}). Norbaitek abisua ematen duen guztietan egiten dute, eta horrek ez du esan nahi ezer txarrik duenik.`,
      later: 'Saiatu geroago.',
      laterOrWrite: ['Saiatu geroago edo idatzi hona:', '.'],
    },
    stopped: {
      title: 'Formulario hau itxi egin da',
      detail: (institution) => `Unibertsitateak itxi du (${institution}), eta jada ezin da erantzun.`,
      write: ['Zalantzarik baduzu, idatzi hona:', '.'],
    },
    notYet: {
      title: 'Oraindik ezin da erantzun',
      opens: 'Irekiera:',
      closes: '· Itxiera:',
    },
    closed: {
      title: 'Jada ez du erantzunik jasotzen',
      detail:
        'Oraindik erantzuteko aukera izan beharko zenukeela uste baduzu, galdetu helbidea eman zizunari.',
      askContact:
        'Oraindik erantzuteko aukera izan beharko zenukeela uste baduzu, idatzi formularioaren kontaktuari.',
    },
    signIn: {
      title: 'Sartu zure kontuarekin erantzuteko',
      named: 'Zure erantzunarekin zure izena gordeko da.',
      anonymous: 'Zure erantzuna anonimoa izango da: zure izena ez da harekin gordetzen.',
      action: 'Sartu',
    },
    delivered: {
      signIn: {
        title: 'Sartu zure kontuarekin zurea irakurtzeko',
        detail: 'Hemen, pertsona bakoitzak berea bakarrik irakurtzen du.',
      },
      received: {
        title: 'Badago zerbait zuretzat',
        several: (total) => `${total} daude, azkenetik lehenengora.`,
        one: (number, day) => `${number} zenbakia (${day})`,
        read: 'Irakurri',
      },
      nothing: {
        title: 'Oraindik ez dago ezer zuretzat',
        detail: (account, hasContact) =>
          `Kontu honekin sartu zara: ${account}.${hasContact ? ' Zerbait egon beharko lukeela uste baduzu, idatzi formularioaren kontaktuari.' : ''}`,
      },
    },
    notAllowed: {
      title: 'Ez zaude erantzun dezaketenen artean',
      detail: (account, hasContact) =>
        `Kontu honekin sartu zara: ${account}.${hasContact ? ' Aukera izan beharko zenukeela uste baduzu, idatzi formularioaren kontaktuari.' : ''}`,
      action: 'Sartu beste kontu batekin',
    },
    full: {
      title: 'Ez da lekurik geratzen',
      detail:
        'Denak beteta daude. Lekuren bat libre geratzen bada, helbide honetan bertan erantzun ahal izango duzu.',
    },
    complete: {
      title: 'Erantzun guztiak iritsi dira',
      detail: 'Aukera bakoitzeko bat espero zen, eta denak daude.',
    },
    already: {
      title: 'Lehendik erantzun duzu',
      detail: 'Pertsona bakoitzeko erantzun bakarra onartzen da, eta zurea badugu lehendik.',
      detailWhen: (when, canChange) =>
        `Zure erantzuna bidalita dago (${when}), eta behin bakarrik egin daiteke.${canChange ? ' Baina alda dezakezu.' : ''}`,
      elsewhere: {
        title: 'Lehendik hasi zara erantzuten',
        detail:
          'Pertsona bakoitzeko erantzun bakarra onartzen da. Oraindik bidali ez baduzu, jarraitu hasi zinen nabigatzailean.',
      },
      see: 'Ikusi nire erantzuna',
      seeOrChange: 'Ikusi edo aldatu nire erantzuna',
    },
  },
}
