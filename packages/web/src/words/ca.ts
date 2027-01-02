import { capital } from './capital.ts'
import type { Words } from './words.ts'

const list = new Intl.ListFormat('ca-ES')
const locale = 'ca-ES'

export const ca: Words = {
  language: 'ca',
  unanswered: 'Sense respondre',
  download: 'Descarrega',
  madeWith: 'Fet amb Kadu Forms, programari lliure.',
  links: { privacy: 'Protecció de dades', accessibility: 'Accessibilitat', legal: 'Avís legal' },
  embedded: {
    open: 'Obre en una altra pestanya',
    openForm: 'Obre el formulari',
    newTab: 'en una altra pestanya',
    whose: ['El que responguis ho rep', ', i no pas el web on ets.'],
    account: {
      title: 'Es respon amb el teu compte',
      detail: (institution) =>
        `És el de ${institution}. Per protegir-lo, no es demana dins d’un altre web: el formulari s’obre en una altra pestanya.`,
    },
  },
  languages: {
    title: 'Idioma',
    partly: 'Una part del text està sense traduir.',
  },
  decimalSign: ',',
  quoted: (text) => `«${text}»`,
  when: {
    today: 'avui',
    yesterday: 'ahir',
    short: (date, hasYear) =>
      date.toLocaleDateString(locale, {
        day: 'numeric',
        month: 'short',
        ...(hasYear && { year: 'numeric' }),
      }),
    until: {
      today: (time) => `fins avui, ${time}`,
      tomorrow: (time) => `fins demà, ${time}`,
      day: (day, time) => `fins al ${day}, ${time}`,
    },
    day: (date, hasYear) =>
      date.toLocaleDateString(locale, { day: 'numeric', month: 'long', ...(hasYear && { year: 'numeric' }) }),
    at: (time, isOne) => `${isOne ? 'a la' : 'a les'} ${time}`,
    onDay: (day, at) => `el ${day} ${at}`,
    moment: (day, at) => `${day} ${at}`,
    deadline: (date, day, at) => `${date.toLocaleDateString(locale, { weekday: 'long' })} ${day} ${at}`,
    lasts: (hours, minutes) =>
      [
        ...(hours > 0 ? [`${hours} ${hours === 1 ? 'hora' : 'hores'}`] : []),
        ...(minutes > 0 ? [`${minutes} ${minutes === 1 ? 'minut' : 'minuts'}`] : []),
      ].join(' i '),
  },
  fill: {
    step: (step, total) => `Pas ${step} de ${total}`,
    stepSoFar: (step) => `Pas ${step}`,
    unknownStep: 'Depèn del que responguis',
    steps: 'Passos del formulari',
    done: 'complet',
    questions: 'Preguntes',
    total: (total) => (total === 1 ? 'Una pregunta' : `${total} preguntes`),
    documents: 'Documents per descarregar',
    video: {
      play: (title) => `Mira el vídeo «${title}»`,
      open: (title) => `Mira el vídeo «${title}» en una altra pestanya`,
      here: (site) => `És a ${site}. Quan el mires et connectes amb aquest web.`,
      apart: (site) => `És a ${site}. S’obre en una altra pestanya.`,
      failed: 'Aquí no es pot veure. Prova d’obrir-lo.',
      transcript: 'Llegeix el que s’hi diu',
    },
    atMost: (total) => `Fins a ${total} preguntes`,
    notices: { warning: 'Avís', stop: 'Així no es pot enviar' },
    arrivals: {
      block: (title, questions) =>
        `Apareix un bloc més${title ? `: ${title}` : ''}, amb ${questions === 1 ? 'una pregunta' : `${questions} preguntes`}.`,
      questions: (labels) =>
        labels.length === 1
          ? `Apareix una pregunta més: ${labels[0]}`
          : `Apareixen ${labels.length} preguntes més: ${list.format(labels)}`,
    },
    calculated: 'Es calcula amb el que responguis',
    proposed: 'Es calcula sol, i ho pots canviar',
    proposal: (answer) => `Calculat: ${answer}`,
    takeProposal: 'Fes-lo servir',
    required: 'obligatòria',
    /** What a question is worth. */
    points: (points: string, isOne: boolean) => `${points}\u00a0${isOne ? 'punt' : 'punts'}`,
    score: {
      title: 'Nota',
      total: (points) => `${points} en total.`,
      each: 'Cada pregunta diu els seus punts.',
      onSending: 'Quan l’enviïs veuràs la teva.',
      later: 'La teva es publica més endavant.',
      atTheEnd: 'Compta el que enviïs al final.',
    },
    requiredNoteStart: 'Les preguntes amb',
    requiredNote: 'són obligatòries.',
    chooseOne: 'Tria una opció',
    pick: {
      one: 'Busca o tria una opció',
      several: 'Busca i afegeix les que vulguis',
      found: (total) => (total === 1 ? 'Una opció' : `${total} opcions`),
      none: 'No n’hi ha cap amb això',
      chosen: (total) => (total === 1 ? 'Una de triada' : `${total} de triades`),
      drop: 'Treu',
    },
    rows: {
      number: 'Número',
      add: (row) => `Afegeix ${row}`,
      name: (row, number) => `${capital(row)} ${number}`,
      remove: (row, number) => `Treu ${row} ${number}`,
      removed: (row, number) => `S’ha tret: ${row} ${number}.`,
      undo: 'Desfés',
      count: (total, most) => `${total} de ${most}`,
      full: (most) => `No n’hi caben més de ${most}.`,
      calculated: 'Es calcula',
    },
    schedule: {
      from: 'Primer dia',
      to: 'Últim dia',
      slot: 'franja',
      day: 'Dia',
      start: 'Comença',
      end: 'Acaba',
      waiting: 'Aquí veuràs quins dies surten, quan hi hagi les dates i les hores.',
      off: 'No es compten:',
      dates: 'Mostra les dates',
      more: (total) => `i ${total} més`,
    },
    which: 'Escriu quina',
    clear: 'Desmarca',
    moreHelp: 'Més ajuda',
    readWhole: 'Llegir el text sencer',
    fold: 'Plegar el text',
    alone: 'En marcar-la es treuen les altres',
    places: {
      left: (total, isOne) => (isOne ? 'Queda 1 plaça' : `Queden ${total} places`),
      full: 'Complet',
      answered: 'Ja hi ha resposta',
    },
    levelOf: (level, last) => `${level} de ${last}`,
    end: (level, meaning) => `${level} és «${meaning}»`,
    ends: (low, high) => `${low[0]} és «${low[1]}» i ${high[0]}, «${high[1]}»`,
    ranking: {
      unsorted: 'Encara sense ordenar',
      accept: 'Em va bé aquest ordre',
      sorted: 'Ordenada',
      undo: 'Treu l’ordre',
      noPlace: 'Sense lloc',
      up: 'Puja',
      down: 'Baixa',
      placed: (option, place, total) => `«${option}», al lloc ${place} de ${total}`,
    },
    files: {
      choose: 'Tria fitxers',
      chooseOne: 'Tria un fitxer',
      orPhoto: (choose) => `${choose} o fes una foto`,
      orDrop: { one: 'o deixa’l anar aquí', several: 'o deixa’ls anar aquí' },
      drop: { one: 'Deixa’l anar aquí', several: 'Deixa’ls anar aquí' },
      count: (total, most) => `${total} de ${most}`,
      full: (most) => `Ja hi ha els ${most}. Per canviar-ne un, treu-lo abans.`,
      notHere: 'Aquí ara no es poden adjuntar fitxers.',
      listOf: (question) => `Fitxers de «${question}»`,
      sending: (percent) => `Pujant, ${percent} %`,
      sendingName: 'Pujant',
      scanning: 'Buscant virus',
      keeping: 'Desant',
      sent: 'Pujat',
      cancel: 'Cancel·la',
      remove: 'Treu',
      again: 'Torna-ho a provar',
      waiting: 'Pujant fitxers',
      tooHeavy: (size, most) => `Pesa ${size}, i el màxim són ${most} MB.`,
      noRoom: (most) =>
        most === 1 ? 'Aquí només se n’admet un.' : `Ja n’hi ha ${most}. Treu-ne un i torna a triar aquest.`,
      problems: {
        cut: 'S’ha tallat la connexió.',
        failed: 'No s’ha pogut pujar.',
        busy: 'Hi ha massa fitxers pujant alhora. Torna-ho a provar d’aquí a uns minuts.',
        'not-scanned': 'Ara no podem mirar si té virus. Torna-ho a provar d’aquí a uns minuts.',
        infected: 'Té un virus, i no l’hem desat.',
        gone: 'Ha passat massa temps i ja no el tenim. Treu-lo i torna’l a triar.',
        'signed-out': 'La teva sessió s’ha tancat. Recarrega la pàgina, entra i torna’l a triar.',
        refused: 'Aquest formulari ja no l’admet. Recarrega la pàgina.',
        'too-heavy': 'Pesa massa.',
      },
    },
    yes: 'Sí',
    no: 'No',
    left: (left, limit) =>
      left >= 0 ? `Et queden ${left} de ${limit} caràcters` : `Et sobren ${-left} caràcters`,
    back: 'Anterior',
    next: 'Següent',
    toReview: 'Torna a la revisió',
    error: 'Error:',
    toCorrect: (total) =>
      total === 1 ? 'Hi ha una resposta per corregir' : `Hi ha ${total} respostes per corregir`,
    prefilled: (total) =>
      total === 1
        ? 'Una resposta d’aquesta pàgina ja venia posada a l’enllaç. Comprova-la, i canvia-la si cal.'
        : `${total} respostes d’aquesta pàgina ja venien posades a l’enllaç. Comprova-les, i canvia-les si cal.`,
    copied: (total) =>
      total === 1
        ? 'Una resposta d’aquesta pàgina és la de l’altra vegada. Comprova-la, i canvia-la si cal.'
        : `${total} respostes d’aquesta pàgina són les de l’altra vegada. Comprova-les, i canvia-les si cal.`,
    brought: (total, title) =>
      total === 1
        ? `Una resposta d’aquesta pàgina ve de «${title}». Comprova-la, i canvia-la si cal.`
        : `${total} respostes d’aquesta pàgina venen de «${title}». Comprova-les, i canvia-les si cal.`,
    sentAfter: (title, number) => `S’enviarà unit a «${title}» (${number}).`,
    saved: 'Desat',
    savedDetail: (time) => `en aquest navegador ${time}`,
    notSaved: 'Sense desar.',
    notSavedDetail: 'Aquest navegador no deixa desar el que escrius: si tanques la pàgina, es perd.',
    responsible: 'Responsable',
    audience: 'A qui va dirigit',
    contact: 'Contacte',
    purpose: 'Per a què són les teves dades',
    retention: 'Quant de temps es guarden',
    rights: 'Els teus drets sobre elles',
    closes: 'Es pot enviar fins al',
    about: 'De què va',
    begin: 'Comença',
    goOn: 'Continua',
    erase: 'Esborra el que he escrit',
    confirmErase: 'Vols esborrar tot el que has escrit en aquest formulari? No es pot recuperar.',
    time: {
      saved: 'Desat',
      saving: 'Desant…',
      left: (isOne) => (isOne ? 'Et queda' : 'Et queden'),
      of: (time) => `de ${time}`,
      warning: (time, minutes) => `${minutes === 1 ? 'Et queda' : 'Et queden'} ${time}.`,
      notSavedDetail: 'No hi ha connexió. Continua: ho tornem a provar cada pocs segons.',
      over: {
        title: 'S’ha acabat el temps',
        sending: 'Estem enviant el que has respost.',
        failed: 'No hi ha connexió. El que ja estava desat s’envia sol, encara que tanquis la pàgina.',
        again: 'Torna-ho a provar',
      },
    },
    asWho: {
      start: 'Respons com a',
      end: ', i es desarà el teu nom.',
      change: 'Canvia de compte',
      anonymous: 'La teva resposta és anònima.',
      anonymousDetail: 'Cal el teu compte per respondre, però no es desa amb el que escrius.',
      anonymousOnce: 'S’apunta que has respost, perquè sigui una per persona, però no quina és la teva.',
      invited: 'T’han convidat per correu: qui va crear el formulari sabrà si has respost.',
      invitedAnonymous:
        'T’han convidat per correu: qui va crear el formulari sabrà quantes persones han respost, però no si tu ho has fet.',
    },
  },
  reading: {
    title: 'Ajudes de lectura',
    close: 'Tanca',
    size: 'Text',
    sizes: { normal: 'Normal', large: 'Gran', larger: 'Molt gran' },
    ground: 'Fons',
    grounds: { light: 'Clar', cream: 'Crema', dark: 'Fosc' },
    checks: {
      isSpaced: { name: 'Més separació', detail: 'Entre lletres, paraules i línies' },
      hasLine: { name: 'Línia a línia', detail: 'Atenua la resta' },
      hasVoice: { name: 'Escolta', detail: 'Amb un botó a cada bloc' },
    },
    asItWas: 'Torna a com estava',
    note: 'Val per a tots els formularis, en aquest navegador.',
    moveLine: 'Mou la línia de lectura',
    listen: 'Escolta',
    stop: 'Atura',
    theQuestions: 'les preguntes',
    spoken: {
      required: 'Obligatòria',
      one: 'Opcions',
      several: 'Se’n poden triar diverses',
      rows: 'Files',
      inEachRow: 'Opcions per a cada fila',
      toOrder: 'Per posar en ordre',
      image: 'Imatge',
      video: 'Vídeo',
      documents: 'Per descarregar',
      columns: 'A cada fila',
      inAList: (total) => `Per buscar en una llista de ${total} opcions`,
      levels: (first, last) => `Del ${first} al ${last}`,
    },
  },
  start: {
    title: (time) => `Tens ${time} per respondre`,
    aMoment: 'menys d’un minut',
    isLess: (time, closes) => `No arriba a ${time} perquè el formulari es tanca ${closes}.`,
    detail:
      'El temps corre des que premis «Comença», encara que tanquis la pàgina. Quan s’acaba, s’envia el que hagis respost.',
    start: 'Comença',
    starting: 'Començant…',
    problems: {
      failed:
        'No s’ha pogut començar, i el temps encara no corre. Comprova la connexió i torna a prémer «Comença».',
      'too-many': 'Hi ha massa gent començant alhora. Espera uns minuts i torna a prémer «Comença».',
      changed: 'El formulari acaba de canviar. Torna a llegir el que diu aquí abans de començar.',
    },
  },
  review: {
    title: 'Revisar i enviar',
    note: 'Encara no s’ha enviat res.',
    changeNote: 'Encara no s’ha canviat res.',
    change: 'Canvia',
    changeWhat: (page) => `Canvia «${page}»`,
    short: 'Amb el que has respost no cal res més.',
    shortDetail: 'Les altres pàgines ni s’omplen ni s’envien.',
  },
  change: {
    start: 'Estàs canviant la teva resposta',
    until: (when) => `Fins que premis «Envia», val la que vas enviar ${when}.`,
    isNewVersion: 'El formulari ha canviat des d’aleshores: repassa’l sencer.',
    leave: 'Deixa-la com estava',
    confirmLeave: 'Vols deixar la teva resposta com estava? Es perd el que has escrit ara.',
    correction: {
      title: 'Què cal corregir',
      why: 'Cal corregir-la',
      isChanged: 'ja l’has canviada',
      note: 'També pots canviar la resta. Qui la revisa veurà el que hi posaves abans i el que hi posis ara.',
      reviewNote: 'Fins que no premis «Envia» no es canvia res.',
      explain: 'Si vols explicar alguna cosa',
      explainHelp: 'Per exemple, per què no pots corregir alguna cosa. Ho llegirà qui la revisa.',
    },
  },
  send: {
    send: 'Envia',
    sending: 'Enviant…',
    waitsFor: (files) =>
      files === 1
        ? 'Falta acabar amb un fitxer. Quan acabi, podràs enviar.'
        : `Falta acabar amb ${files} fitxers. Quan acabin, podràs enviar.`,
    canSend: 'Els fitxers ja hi són. Pots enviar.',
    problems: {
      failed: {
        title: 'No s’ha pogut enviar',
        detail: 'El que has escrit continua aquí. Comprova la connexió i torna a prémer «Envia».',
      },
      'too-many': {
        title: 'Hi ha massa enviaments alhora',
        detail: 'El que has escrit continua aquí. Espera uns minuts i torna a prémer «Envia».',
      },
      closed: {
        title: 'Aquest formulari ja no rep respostes',
        detail:
          'S’ha tancat abans que enviessis la teva, i no s’ha enviat. El que has escrit continua en aquest navegador, per si es torna a obrir.',
      },
      suspended: {
        title: 'Ara no s’hi pot respondre',
        detail:
          'S’està revisant aquest formulari, i la teva resposta no s’ha enviat. El que has escrit no s’ha perdut: torna-ho a provar més tard.',
      },
      'not-changed': {
        title: 'Ja no es pot canviar',
        detail:
          'Qui gestiona el formulari l’ha tancat o ha canviat qui pot respondre. Continua valent el que havies enviat.',
      },
      refused: {
        title: 'No s’ha acceptat la resposta',
        detail:
          'Pot ser que el formulari hagi canviat. El que has escrit continua aquí: recarrega la pàgina i revisa-ho.',
      },
      'signed-out': {
        title: 'Per enviar-ho has d’entrar amb el teu compte',
        detail:
          'Encara no s’ha enviat. El que has escrit continua en aquest navegador: entra i torna a prémer «Envia».',
      },
      'not-allowed': {
        title: 'Ja no ets entre els qui poden respondre',
        detail:
          'Qui gestiona el formulari ha canviat la llista mentre responies. No s’ha enviat, i el que has escrit continua en aquest navegador.',
      },
      'already-answered': {
        title: 'Ja havies respost',
        detail: 'Només s’admet una resposta per persona, i ja tenim la teva. Aquesta no s’ha enviat.',
      },
      'conditions-changed': {
        title: 'Ara es desa el teu nom, i abans no',
        detail:
          'Qui gestiona el formulari ho ha canviat mentre responies. No s’ha enviat res, i el que has escrit continua aquí. Recarrega la pàgina i decideix si vols enviar-ho.',
      },
      'nothing-changed': {
        title: 'No has canviat res',
        detail: 'Corregeix el que se’t demana. Si no pots, explica per què i torna a prémer «Envia».',
      },
      full: {
        title: 'El que havies triat ja no està disponible',
        detail:
          'S’ha ocupat mentre responies, i no s’ha enviat res. Tria una altra opció: la resta continua aquí.',
      },
      'files-gone': {
        title: 'Cal tornar a adjuntar els fitxers',
        detail:
          'Ja no tenim algun dels que havies adjuntat, i no s’ha enviat res. Treu-los i torna’ls a triar. La resta continua aquí.',
      },
      'now-timed': {
        title: 'Ara hi ha un temps màxim per respondre',
        detail:
          'Qui gestiona el formulari l’ha posat mentre responies. No s’ha enviat res. Recarrega la pàgina i prem «Comença»: continuaràs amb el que has escrit.',
      },
    },
    signIn: 'Entra',
    reload: 'Recarrega la pàgina',
  },
  sent: {
    title: 'Hem rebut la teva resposta',
    number: 'Número',
    when: 'Data i hora',
    note: 'Guarda aquest número o imprimeix aquesta pàgina. Et caldrà si preguntes per la teva resposta.',
    noteWithAnswers: 'Guarda aquest número, o imprimeix aquesta pàgina amb tot el que has respost.',
    copy: (email) => `T’enviem una còpia a ${email}.`,
    own: {
      start: 'La tens a',
      read: 'per llegir-la quan vulguis.',
      change: 'i allà la pots canviar mentre el formulari rebi respostes.',
      /** It is reviewed: it can be changed until then, or never. */
      request: 'i allà veus en quin punt està.',
      requestChange: 'i allà veus en quin punt està. La pots canviar fins que la comencin a revisar.',
    },
    link: {
      label: 'Guarda aquest enllaç per saber en quin punt està',
      help: 'És només teu: qui el tingui pot llegir el que has respost. Quan surtis d’aquesta pàgina, aquí no tornarà a sortir.',
      copy: 'Copia',
      copied: 'Copiat',
    },
    timeOver: {
      title: 'S’ha acabat el temps',
      detail: 'Hem enviat el que havies respost. No has de fer res més.',
    },
    another: 'Envia una altra resposta',
    print: 'Imprimeix',
    goHome: 'Ves a l’inici',
    again: 'Torna a començar',
  },
  marks: {
    title: 'La teva nota',
    answers: 'Les teves respostes',
    of: (most) => `de ${most}`,
    soFar: (most) => `de ${most} per ara`,
    given: (points, most, isOne) => `${points} de ${most}\u00a0${isOne ? 'punt' : 'punts'}`,
    pending: (questions, points) =>
      questions === 1
        ? `Falta una pregunta, de ${points}, que corregeix una persona.`
        : `Falten ${questions} preguntes, de ${points} en total, que corregeix una persona.`,
    verdicts: {
      right: 'Encertada',
      partly: 'En part',
      wrong: 'No encertada',
      blank: 'Sense respondre',
      pending: 'Per corregir',
    },
    counts: {
      right: (total) => `${total} ${total === 1 ? 'encertada' : 'encertades'}`,
      partly: (total) => `${total} en part`,
      wrong: (total) => `${total} ${total === 1 ? 'no encertada' : 'no encertades'}`,
      blank: (total) => `${total} sense respondre`,
    },
    isRight: '(encertada)',
    isNotRight: '(no encertada)',
    right: 'Correcta:',
    rights: 'Correctes:',
    keep: 'Imprimeix aquesta pàgina si vols guardar la teva nota: quan en surtis no la podràs tornar a veure.',
    later: 'La teva nota es publicarà més endavant.',
    waiting: 'La teva nota encara no s’ha publicat.',
    readThere: 'i allà podràs llegir la teva nota.',
    comment: 'Comentari',
    sendTo: (address) =>
      `Quan es publiqui la teva nota, et poden enviar a ${address} un enllaç per llegir-la.`,
    onlyYours: 'Aquest enllaç és només teu: qui el tingui pot llegir la teva nota i les teves respostes.',
  },
  practice: {
    note: 'És un qüestionari per practicar: pots comprovar cada resposta i canviar-la abans d’enviar.',
    check: 'Comprova',
    again: 'Torna a comprovar',
    blank: 'Primer respon, i després ho comproves.',
    changed: 'Has canviat la resposta.',
    failed: 'No s’ha pogut comprovar. Torna-ho a provar.',
    byPerson: 'No es pot comprovar: la corregeix una persona quan ho envies.',
    chosen: (hits, all, extra) =>
      `Has marcat ${hits < all ? `${hits} de les ${all} correctes` : all === 1 ? 'la correcta' : `les ${all} correctes`}${extra === 0 ? '' : extra === 1 ? ' i 1 que no ho és' : ` i ${extra} que no ho són`}.`,
    rows: (hits, all) => `En tens bé ${hits} de ${all}.`,
    places: (hits, all) =>
      hits === 1 ? `1 de ${all} és al seu lloc.` : `${hits} de ${all} són al seu lloc.`,
    lookAgain: (rows) => `Torna a mirar ${rows}.`,
    canChange: 'La pots canviar i tornar a comprovar.',
    seeRight: 'Mostra la correcta',
  },
  next: {
    title: 'Ara pots emplenar',
    brings: (total) => (total === 1 ? 'Ja té una resposta posada.' : `Ja té ${total} respostes posades.`),
    begin: 'Començar',
    goOn: 'Continuar',
    ask: (title) => `Vols començar una altra vegada «${title}»?`,
    detail:
      'En aquest navegador hi ha una resposta d’aquell formulari que no has enviat. Si continues, es perd.',
    replace: 'Començar una altra vegada',
    cancel: 'Deixar la que tenia',
    failed: 'No s’ha pogut obrir el formulari. Torna-ho a provar.',
  },
  own: {
    title: 'Els meus enviaments',
    missing: {
      title: 'Et falta enviar',
      detail: 'T’han posat com a responsable d’enviar-ho.',
      seeAll: (total) => `Veure-ho tot: ${total}`,
      inTab: (total) => (total === 1 ? 'en falta 1' : `en falten ${total}`),
    },
    change: 'Canvia',
    again: {
      action: 'Fer-ne una altra de semblant',
      ask: 'Vols canviar la que tenies a mitges?',
      detail:
        'En aquest navegador hi ha una resposta d’aquest formulari que no has enviat. Si continues, es perd i comences amb una còpia d’aquesta.',
      replace: 'Començar amb la còpia',
      cancel: 'Deixar la que tenia',
      failed: 'No s’ha pogut obrir el formulari. Torna-ho a provar.',
    },
    follows: 'Ve de',
    followedBy: 'Després vas enviar',
    changedAt: (when) => `Canviada el ${when}`,
    changeUntil: (when) => `La pots canviar fins al ${when}.`,
    over: 'Ja no es pot canviar.',
    justChanged: 'Hem rebut els canvis. Aquesta és ara la teva resposta.',
    told: 'El que hi afegeix qui la va rebre',
    letters: {
      title: 'Documents',
      back: 'Torna al teu enviament',
      backToReceived: 'Torna',
      advice: 'Per desar-lo en un fitxer, tria «Desa com a PDF» on es tria la impressora.',
      print: 'Imprimeix o desa en PDF',
      foot: (number, day) => `Número ${number}, enviat el ${day}`,
      footReceived: (number, day) => `Número ${number}, lliurat el ${day}`,
      keep: 'Guarda aquest enllaç per tornar-lo a llegir',
      onlyYours: 'Aquest enllaç és només teu: qui el tingui pot llegir el que has respost.',
      gone: {
        title: 'Ara no es pot llegir aquest document',
        detail: 'Pot ser que encara no hi sigui, o que ja no faci falta. Mira com està el teu enviament.',
      },
    },
    download: {
      action: 'Baixa',
      note: 'Tot el que has enviat amb el teu compte.',
      formats: { xlsx: 'Full de càlcul', json: 'Dades per a programes', zip: 'Els fitxers' },
    },
    columns: {
      form: 'Formulari',
      number: 'Número',
      when: 'Enviat',
      date: 'Data',
      state: 'Estat',
      actions: 'Què pots fer',
    },
    sent: 'Enviat: ',
    receivedOn: 'Rebut: ',
    received: 'Rebut',
    forYou: 'Ho han emplenat per a tu.',
    ifWrong: ['Si hi ha res que no està bé, escriu a', '.'],
    receivedOnlyYours: 'Aquest enllaç és només teu: qui el tingui pot llegir el que hi diu.',
    changes: {
      never: 'No es pot canviar',
      open: 'Es pot canviar',
      over: 'Ja no es pot canviar',
      until: (until) => `Es pot canviar ${until}`,
    },
    /** Somebody reviews it. */
    request: {
      title: 'En quin punt està',
      why: 'Per què',
      onlyYours:
        'Aquest enllaç és només teu: qui el tingui pot llegir el que vas demanar i el que t’han dit.',
      toCorrect: 'Què cal corregir',
      until: (when) => `Tens temps fins al ${when}.`,
      isLate: (when) =>
        `El termini es va acabar el ${when} i ja no es pot corregir aquí. Si encara ho vols fer, pregunta a qui la revisa.`,
      correct: 'Corregeix',
      correctWhat: (title, number) => `Corregeix ${title}, ${number}`,
      yours: 'La vas corregir tu',
      yourMessage: 'El que vas explicar',
      amended: 'Corregida per qui la revisa',
      before: 'Abans',
      after: 'Ara',
      justCorrected: 'Hem rebut el que has corregit. Ara la tornen a revisar.',
      withdraw: {
        action: 'Retira la sol·licitud',
        ask: 'Vols retirar la sol·licitud?',
        detail:
          'Ningú no la revisarà i ja no la podràs canviar. El que vas respondre no s’esborra: qui la va rebre ho continua veient.',
        why: 'Per què la retires, si ho vols dir',
        cancel: 'No la retiris',
        failed: 'No s’ha pogut fer. Comprova la connexió i torna-ho a provar.',
        done: 'Has retirat la sol·licitud.',
        isLate: 'Ja no es pot retirar. Mira en quin punt està ara.',
      },
    },
    /** What who reviews a request and who has sent it write to each other. */
    messages: {
      title: 'Missatges',
      start: 'Escriure',
      answer: 'Contestar',
      writing: {
        label: 'Missatge per a qui revisa la teva sol·licitud',
        help: 'El llegeix qui revisa la teva sol·licitud.',
        add: 'Envia',
        blank: 'Escriu el missatge.',
        cancel: 'Cancel·la',
        failed: 'No s’ha pogut enviar. Comprova la connexió i torna-ho a provar.',
      },
      you: 'Tu',
      /** Without its name. */
      unit: 'Qui la revisa',
      /** If it is not the address that is known. */
      from: (address: string) => `des de ${address}`,
      arrivedAs: (number) => `va arribar com a ${number}`,
      files: (names: string) => `Amb ${names}.`,
      problems: {
        hasChanged: 'Mentre escrivies ha arribat un altre missatge. Llegeix-lo abans d’enviar el teu.',
        isOver: 'Ja no es pot escriure sobre aquesta sol·licitud.',
        isTooMuch: 'Has escrit molt en poc temps. Espera una estona i torna-ho a provar.',
      },
    },
    score: {
      ready: 'Ja tens la nota',
      partly: 'Falta corregir-ne una part',
      waiting: 'La teva nota encara no s’ha publicat',
    },
    see: 'Mostra',
    changeWhat: (title, number) => `Canvia ${title}, ${number}`,
    seeWhat: (title, number) => `Mostra ${title}, ${number}`,
    note: 'Les respostes anònimes no surten aquí: no es desa quina és la teva.',
    empty: {
      title: 'Encara no has enviat res',
      detail: 'Aquí hi haurà el que enviïs després d’entrar amb el teu compte, tret del que sigui anònim.',
    },
    notFound: {
      title: 'No hi ha cap enviament teu amb aquest número',
      detail: 'Pot ser que estigui mal escrit, o que l’enviessis amb un altre compte.',
      goBack: 'Mostra els meus enviaments',
    },
    replyGone: {
      title: 'Ara no es pot veure',
      detail:
        'Pot ser que ho hagin amagat, o que falti una part de l’enllaç. Torna’l a obrir tal com et va arribar o, si continua sense veure’s, pregunta-ho a qui t’ho va demanar.',
    },
    joined: {
      title: 'Ara és amb una altra sol·licitud',
      detail: (number, into) =>
        `La teva sol·licitud ${number} i la ${into} tracten del mateix, i ara són una de sola: la ${into}.`,
      open: (into) => `Veure la ${into}`,
    },
  },
  app: {
    home: {
      name: 'Formularis',
      intro:
        'Aquí trobaràs els formularis i els tràmits de la universitat, per omplir-los des del mòbil o de l’ordinador.',
      manage: 'Crees o gestiones formularis?',
      goToManage: 'Entra a Els meus formularis',
      own: 'Has respost amb el teu compte?',
      goToOwn: 'Ho tens a Els meus enviaments',
      others: 'Altres formularis',
      search: 'Cerca un formulari',
      found: (total) => (total === 1 ? 'Un formulari' : `${total.toLocaleString('ca-ES')} formularis`),
      notFound: { title: 'No n’hi ha cap amb aquestes paraules', detail: 'Prova amb menys, o amb altres.' },
      seeAll: (total) => `Mostra’ls tots ${total.toLocaleString('ca-ES')}`,
      ofSection: (name) => ` de ${name}`,
      empty: {
        title: 'Aquí encara no hi ha formularis',
        detail: 'Si t’han donat l’adreça d’un, obre-la tal com te l’han donada.',
      },
    },
    section: {
      all: 'Tots els formularis',
      contact: 'Contacte',
      empty: {
        title: 'Ara no hi ha cap formulari obert',
        detail: 'Quan se n’obri algun, el trobaràs aquí.',
      },
    },
    notFound: {
      title: 'Aquesta pàgina no existeix',
      detail: 'Pot ser que l’adreça estigui mal escrita o que el formulari ja no estigui publicat.',
      goHome: 'Ves a l’inici',
    },
    loadError: {
      title: 'No s’ha pogut carregar la pàgina',
      detail: 'Comprova la connexió i torna-ho a provar.',
      retry: 'Torna-ho a provar',
    },
    navigation: 'Principal',
    myForms: 'Els meus formularis',
    toReview: 'Per revisar',
    reports: 'Denúncies',
    sections: 'Seccions',
    waiting: 'per revisar',
    signOut: 'Surt',
    signInFailed: {
      title: 'No s’ha pogut entrar',
      detail: 'Pot ser que hagis trigat massa, o que el servei de comptes no respongui en aquest moment.',
      retry: 'Torna-ho a provar',
    },
  },
  doubts: {
    ask: 'Tens algun dubte? Pregunta’l',
    solved: 'T’ha resolt el dubte?',
    thanks: 'Gràcies per dir-ho.',
    askMore: 'Encara tens el dubte? Pregunta’l',
    title: 'Pregunta el teu dubte',
    about: 'Sobre què',
    wholeForm: 'Tot el formulari',
    wholePage: 'Tota la pàgina',
    text: 'El teu dubte',
    noText: 'Escriu el teu dubte.',
    email: 'El teu correu',
    emailHelp: 'Hi rebràs la resposta.',
    noEmail: 'Escriu el teu correu, perquè et puguin respondre.',
    withAnswers: 'Envia també el que he respost en aquesta pàgina',
    withAllAnswers: 'Envia també el que he respost fins ara',
    whoReads: 'El llegeix qui gestiona aquest formulari.',
    byEmail: (to) => `Rebràs la resposta a ${to}, i la veuràs també aquí.`,
    here: 'Veuràs la resposta aquí i a «Els meus enviaments».',
    anonymous: 'El teu dubte porta el teu nom. El que responguis al formulari, no.',
    send: 'Envia el dubte',
    cancel: 'Cancel·la',
    failed: 'No s’ha pogut enviar el dubte. Comprova la connexió i torna-ho a provar.',
    tooMany: 'Hi ha massa dubtes alhora. Espera uns minuts i torna-ho a provar.',
    over: 'Aquest formulari ja no admet dubtes.',
    sent: 'Dubte enviat',
    sentTo: (to) => `Rebràs la resposta a ${to}. Mentrestant, pots continuar.`,
    sentHere: 'Veuràs la resposta aquí i a «Els meus enviaments». Mentrestant, pots continuar.',
    trial: 'És una prova: no ha arribat a ningú.',
    back: 'Torna on eres',
    another: 'Pregunta una altra cosa',
    mine: 'Els teus dubtes',
    answeredHere: (total) => (total === 1 ? 'Resposta al teu dubte' : 'Respostes als teus dubtes'),
    waitingHere: (total) =>
      total === 1 ? 'El teu dubte, encara sense resposta' : 'Els teus dubtes, encara sense resposta',
    asked: (when) => `Vas preguntar (${when})`,
    answer: (when) => `Resposta (${when})`,
    waiting: 'Encara sense resposta',
    answered: 'Respost',
    closed: 'Tancat sense resposta',
    openForm: 'Obre el formulari',
    seeAll: (total) => `Veure’ls tots: ${total}`,
  },
  report: {
    warning: 'No escriguis contrasenyes en un formulari.',
    link: 'Sembla un engany?',
    back: 'Torna al formulari',
    title: 'Avisa d’aquest formulari',
    detail: (institution) =>
      `Ho revisa qui administra els formularis de ${institution}. Qui l’ha creat no sabrà qui ha avisat.`,
    why: 'Què et sembla estrany?',
    reasons: {
      passwords: 'Demana contrasenyes, claus o dades del banc',
      impostor: 'Es fa passar per una altra persona o per un servei',
      personal: 'Demana dades personals sense dir per a què',
      offensive: 'És ofensiu o fa mal a algú',
      other: 'Una altra cosa',
    },
    noReason: 'Marca’n almenys una.',
    details: 'Explica’ns més',
    detailsHelp: 'Si vols. No escriguis aquí cap contrasenya.',
    noDetails: 'Explica’ns què és.',
    email: 'El teu correu',
    emailHelp: 'Si vols que et puguem preguntar alguna cosa.',
    cancel: 'Cancel·la',
    send: 'Avisa',
    failed: 'No s’ha pogut avisar. Comprova la connexió i torna-ho a provar.',
    tooMany: 'Hi ha massa avisos alhora. Espera uns minuts i torna-ho a provar.',
    done: {
      title: 'Gràcies per avisar',
      detail: 'Ho revisarem. Mentrestant, no l’omplis.',
      password: ['Ja havies escrit la teva contrasenya?', 'Canvia-la ara i escriu a', '.'],
    },
  },
  noMoreEmails: {
    title: 'No vols més correus d’aquest formulari?',
    detail:
      'No t’arribaran més invitacions ni recordatoris. Podràs respondre igualment, i qui et va escriure veurà que no en vols més.',
    action: 'No vull més correus',
    failed: 'No s’ha pogut desar. Torna-ho a provar.',
    done: 'No rebràs més correus d’aquest formulari',
    still: 'Si vols respondre, encara ho pots fer.',
    goToForm: 'Ves al formulari',
    again: 'Torna a rebre correus',
  },
  refused: {
    suspended: {
      title: 'Ara no s’hi pot respondre',
      detail: (institution) =>
        `${institution} està revisant aquest formulari. Ho fa sempre que algú avisa, i no vol dir que tingui res dolent.`,
      later: 'Torna-ho a provar més tard.',
      laterOrWrite: ['Torna-ho a provar més tard o escriu a', '.'],
    },
    stopped: {
      title: 'Aquest formulari s’ha tancat',
      detail: (institution) => `${institution} l’ha tancat, i ja no s’hi pot respondre.`,
      write: ['Si tens dubtes, escriu a', '.'],
    },
    notYet: {
      title: 'Encara no es pot respondre',
      opens: 'S’obre el',
      closes: 'i es tanca el',
    },
    closed: {
      title: 'Ja no rep respostes',
      detail: 'Si creus que encara hauries de poder respondre, pregunta a qui et va donar l’adreça.',
      askContact: 'Si creus que encara hauries de poder respondre, escriu al contacte del formulari.',
    },
    signIn: {
      title: 'Entra amb el teu compte per respondre',
      named: 'Amb la teva resposta es desarà el teu nom.',
      anonymous: 'La teva resposta serà anònima: el teu nom no es desa amb ella.',
      action: 'Entra',
    },
    delivered: {
      signIn: {
        title: 'Entra amb el teu compte per llegir el que és teu',
        detail: 'Cada persona hi llegeix només el que és per a ella.',
      },
      received: {
        title: 'Hi ha alguna cosa per a tu',
        several: (total) => `N’hi ha ${total}, de l’última a la primera.`,
        one: (number, day) => `Número ${number}, del ${day}`,
        read: 'Llegeix-ho',
      },
      nothing: {
        title: 'Encara no hi ha res per a tu',
        detail: (account, hasContact) =>
          `Has entrat com a ${account}.${hasContact ? ' Si creus que hi hauria d’haver alguna cosa, escriu al contacte del formulari.' : ''}`,
      },
    },
    notAllowed: {
      title: 'No ets entre els qui poden respondre',
      detail: (account, hasContact) =>
        `Has entrat com a ${account}.${hasContact ? ' Si creus que hauries de poder, escriu al contacte del formulari.' : ''}`,
      action: 'Entra amb un altre compte',
    },
    full: {
      title: 'Ja no queden places',
      detail:
        'Estan totes ocupades. Si en queda alguna de lliure, podràs respondre en aquesta mateixa adreça.',
    },
    complete: {
      title: 'Ja han arribat totes les respostes',
      detail: 'Se n’esperava una de cada opció, i hi són totes.',
    },
    already: {
      title: 'Ja has respost',
      detail: 'Només s’admet una resposta per persona, i ja tenim la teva.',
      detailWhen: (when, canChange) =>
        `Vas enviar la teva resposta ${when}, i només es pot una vegada.${canChange ? ' Però la pots canviar.' : ''}`,
      elsewhere: {
        title: 'Ja has començat a respondre',
        detail:
          'Només s’admet una resposta per persona. Si encara no l’has enviada, continua al navegador on la vas començar.',
      },
      see: 'Mira la meva resposta',
      seeOrChange: 'Mira o canvia la meva resposta',
    },
  },
}
