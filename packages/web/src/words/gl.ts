import { capital } from './capital.ts'
import type { Words } from './words.ts'

// Many browsers do not know how dates and lists are written in Galician.
const months = [
  'xaneiro',
  'febreiro',
  'marzo',
  'abril',
  'maio',
  'xuño',
  'xullo',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'decembro',
]
const shortMonths = ['xan', 'feb', 'mar', 'abr', 'maio', 'xuño', 'xul', 'ago', 'set', 'out', 'nov', 'dec']
const weekdays = ['domingo', 'luns', 'martes', 'mércores', 'xoves', 'venres', 'sábado']
const listOf = (names: string[]) => [names.slice(0, -1).join(', '), names.at(-1)].filter(Boolean).join(' e ')

export const gl: Words = {
  language: 'gl',
  unanswered: 'Sen responder',
  download: 'Descargar',
  madeWith: 'Feito con Kadu Forms, software libre.',
  links: { privacy: 'Protección de datos', accessibility: 'Accesibilidade', legal: 'Aviso legal' },
  embedded: {
    open: 'Abrir noutra lapela',
    openForm: 'Abrir o formulario',
    newTab: 'noutra lapela',
    whose: ['O que respondas recíbeo', ', e non a web na que estás.'],
    account: {
      title: 'Respóndese coa túa conta',
      detail: (institution) =>
        `É a de ${institution}. Para protexela, non se pide dentro doutra web: o formulario ábrese noutra lapela.`,
    },
  },
  languages: {
    title: 'Idioma',
    partly: 'Unha parte do texto está sen traducir.',
  },
  decimalSign: ',',
  quoted: (text) => `«${text}»`,
  when: {
    today: 'hoxe',
    yesterday: 'onte',
    short: (date, hasYear) =>
      `${date.getDate()} ${shortMonths[date.getMonth()]}${hasYear ? ` ${date.getFullYear()}` : ''}`,
    until: {
      today: (time) => `ata hoxe, ${time}`,
      tomorrow: (time) => `ata mañá, ${time}`,
      day: (day, time) => `ata o ${day}, ${time}`,
    },
    day: (date, hasYear) =>
      `${date.getDate()} de ${months[date.getMonth()]}${hasYear ? ` de ${date.getFullYear()}` : ''}`,
    at: (time, isOne) => `${isOne ? 'á' : 'ás'} ${time}`,
    onDay: (day, at) => `o ${day} ${at}`,
    moment: (day, at) => `${day} ${at}`,
    deadline: (date, day, at) => `${weekdays[date.getDay()]} ${day} ${at}`,
    lasts: (hours, minutes) =>
      [
        ...(hours > 0 ? [`${hours} ${hours === 1 ? 'hora' : 'horas'}`] : []),
        ...(minutes > 0 ? [`${minutes} ${minutes === 1 ? 'minuto' : 'minutos'}`] : []),
      ].join(' e '),
  },
  fill: {
    step: (step, total) => `Paso ${step} de ${total}`,
    stepSoFar: (step) => `Paso ${step}`,
    unknownStep: 'Depende do que respondas',
    steps: 'Pasos do formulario',
    done: 'completo',
    questions: 'Preguntas',
    total: (total) => (total === 1 ? 'Unha pregunta' : `${total} preguntas`),
    documents: 'Documentos que podes descargar',
    video: {
      play: (title) => `Ver o vídeo «${title}»`,
      open: (title) => `Ver o vídeo «${title}» noutra lapela`,
      here: (site) => `Está en ${site}. Ao velo conéctaste con esa web.`,
      apart: (site) => `Está en ${site}. Ábrese noutra lapela.`,
      failed: 'Aquí non se pode ver. Proba a abrilo.',
      transcript: 'Ler o que se di',
    },
    atMost: (total) => `Ata ${total} preguntas`,
    notices: { warning: 'Aviso', stop: 'Así non se pode enviar' },
    arrivals: {
      block: (title, questions) =>
        `Aparece un bloque máis${title ? `: ${title}` : ''}, con ${questions === 1 ? 'unha pregunta' : `${questions} preguntas`}.`,
      questions: (labels) =>
        labels.length === 1
          ? `Aparece unha pregunta máis: ${labels[0]}`
          : `Aparecen ${labels.length} preguntas máis: ${listOf(labels)}`,
    },
    calculated: 'Calcúlase co que respondas',
    proposed: 'Calcúlase só, e podes cambialo',
    proposal: (answer) => `Calculado: ${answer}`,
    takeProposal: 'Usalo',
    required: 'obrigatoria',
    /** What a question is worth. */
    points: (points: string, isOne: boolean) => `${points}\u00a0${isOne ? 'punto' : 'puntos'}`,
    score: {
      title: 'Nota',
      total: (points) => `${points} en total.`,
      each: 'Cada pregunta di os seus puntos.',
      onSending: 'Ao enviar ves a túa.',
      later: 'A túa publícase máis adiante.',
      atTheEnd: 'Conta o que envíes ao final.',
    },
    requiredNoteStart: 'As preguntas con',
    requiredNote: 'son obrigatorias.',
    chooseOne: 'Escolle unha opción',
    pick: {
      one: 'Busca ou elixe unha opción',
      several: 'Busca e engade as que queiras',
      found: (total) => (total === 1 ? 'Unha opción' : `${total} opcións`),
      none: 'Non hai ningunha con iso',
      chosen: (total) => (total === 1 ? 'Unha elixida' : `${total} elixidas`),
      drop: 'Quitar',
    },
    rows: {
      number: 'Número',
      add: (row) => `Engadir ${row}`,
      name: (row, number) => `${capital(row)} ${number}`,
      remove: (row, number) => `Quitar ${row} ${number}`,
      removed: (row, number) => `Quitado: ${row} ${number}.`,
      undo: 'Desfacer',
      count: (total, most) => `${total} de ${most}`,
      full: (most) => `Non caben máis de ${most}.`,
      calculated: 'Calcúlase',
    },
    which: 'Escribe cal',
    clear: 'Desmarcar',
    moreHelp: 'Máis axuda',
    readWhole: 'Ler o texto enteiro',
    fold: 'Pregar o texto',
    alone: 'Ao marcala quítanse as demais',
    places: {
      left: (total, isOne) => (isOne ? 'Queda 1 praza' : `Quedan ${total} prazas`),
      full: 'Completo',
      answered: 'Xa hai resposta',
    },
    levelOf: (level, last) => `${level} de ${last}`,
    end: (level, meaning) => `${level} é «${meaning}»`,
    ends: (low, high) => `${low[0]} é «${low[1]}» e ${high[0]}, «${high[1]}»`,
    ranking: {
      unsorted: 'Aínda sen ordenar',
      accept: 'Váleme esta orde',
      sorted: 'Ordenada',
      undo: 'Quitar a orde',
      noPlace: 'Sen posto',
      up: 'Subir',
      down: 'Baixar',
      placed: (option, place, total) => `«${option}», no posto ${place} de ${total}`,
    },
    files: {
      choose: 'Escoller ficheiros',
      chooseOne: 'Escoller un ficheiro',
      orPhoto: (choose) => `${choose} ou facer unha foto`,
      orDrop: { one: 'ou sóltao aquí', several: 'ou sóltaos aquí' },
      drop: { one: 'Sóltao aquí', several: 'Sóltaos aquí' },
      count: (total, most) => `${total} de ${most}`,
      full: (most) => `Xa están os ${most}. Para cambiar un, quítao antes.`,
      notHere: 'Aquí agora non se poden achegar ficheiros.',
      listOf: (question) => `Ficheiros de «${question}»`,
      sending: (percent) => `Subindo, ${percent} %`,
      sendingName: 'Subindo',
      scanning: 'Buscando virus',
      keeping: 'Gardando',
      sent: 'Subido',
      cancel: 'Cancelar',
      remove: 'Quitar',
      again: 'Volver tentalo',
      waiting: 'Subindo ficheiros',
      tooHeavy: (size, most) => `Pesa ${size}, e o máximo son ${most} MB.`,
      noRoom: (most) =>
        most === 1 ? 'Aquí só se admite un.' : `Xa hai ${most}. Quita un e volve escoller este.`,
      problems: {
        cut: 'Cortouse a conexión.',
        failed: 'Non se puido subir.',
        busy: 'Hai demasiados ficheiros subindo á vez. Volve tentalo nuns minutos.',
        'not-scanned': 'Agora non podemos mirar se ten virus. Volve tentalo nuns minutos.',
        infected: 'Ten un virus, e non o gardamos.',
        gone: 'Pasou demasiado tempo e xa non o temos. Quítao e volve escollelo.',
        'signed-out': 'A túa sesión pechouse. Recarga a páxina, entra e volve escollelo.',
        refused: 'Este formulario xa non o admite. Recarga a páxina.',
        'too-heavy': 'Pesa demasiado.',
      },
    },
    yes: 'Si',
    no: 'Non',
    left: (left, limit) =>
      left >= 0 ? `Quédanche ${left} de ${limit} caracteres` : `Sóbranche ${-left} caracteres`,
    back: 'Anterior',
    next: 'Seguinte',
    toReview: 'Volver á revisión',
    error: 'Erro:',
    toCorrect: (total) =>
      total === 1 ? 'Hai unha resposta que corrixir' : `Hai ${total} respostas que corrixir`,
    prefilled: (total) =>
      total === 1
        ? 'Unha resposta desta páxina xa viña posta na ligazón. Compróbaa, e cámbiaa se fai falta.'
        : `${total} respostas desta páxina xa viñan postas na ligazón. Compróbaas, e cámbiaas se fai falta.`,
    copied: (total) =>
      total === 1
        ? 'Unha resposta desta páxina é a da outra vez. Compróbaa, e cámbiaa se fai falta.'
        : `${total} respostas desta páxina son as da outra vez. Compróbaas, e cámbiaas se fai falta.`,
    saved: 'Gardado',
    savedDetail: (time) => `neste navegador ${time}`,
    notSaved: 'Sen gardar.',
    notSavedDetail: 'Este navegador non deixa gardar o que escribes: se pechas a páxina, pérdese.',
    responsible: 'Responsable',
    audience: 'A quen vai dirixido',
    contact: 'Contacto',
    purpose: 'Para que son os teus datos',
    retention: 'Canto tempo se gardan',
    rights: 'Os teus dereitos sobre eles',
    closes: 'Pódese enviar ata o',
    about: 'De que vai',
    begin: 'Comezar',
    goOn: 'Seguir',
    erase: 'Borrar o que escribín',
    confirmErase: 'Borrar todo o que escribiches neste formulario? Non se pode recuperar.',
    time: {
      saved: 'Gardado',
      saving: 'Gardando…',
      left: (isOne) => (isOne ? 'Quédache' : 'Quédanche'),
      of: (time) => `de ${time}`,
      warning: (time, minutes) => `${minutes === 1 ? 'Quédache' : 'Quédanche'} ${time}.`,
      notSavedDetail: 'Non hai conexión. Segue: volvemos tentalo cada poucos segundos.',
      over: {
        title: 'Acabouse o tempo',
        sending: 'Estamos enviando o que respondiches.',
        failed: 'Non hai conexión. O que xa estaba gardado envíase só, aínda que peches a páxina.',
        again: 'Volver tentalo',
      },
    },
    asWho: {
      start: 'Respondes como',
      end: ', e gardarase o teu nome.',
      change: 'Cambiar de conta',
      anonymous: 'A túa resposta é anónima.',
      anonymousDetail: 'Fai falta a túa conta para responder, pero non se garda co que escribes.',
      anonymousOnce: 'Apúntase que respondiches, para que sexa unha por persoa, pero non cal é a túa.',
      invited: 'Convidáronte por correo: quen creou o formulario saberá se respondiches.',
      invitedAnonymous:
        'Convidáronte por correo: quen creou o formulario saberá cantas persoas responderon, pero non se ti o fixeches.',
    },
  },
  reading: {
    title: 'Axudas de lectura',
    close: 'Pechar',
    size: 'Texto',
    sizes: { normal: 'Normal', large: 'Grande', larger: 'Moi grande' },
    ground: 'Fondo',
    grounds: { light: 'Claro', cream: 'Crema', dark: 'Escuro' },
    checks: {
      isSpaced: { name: 'Máis separación', detail: 'Entre letras, palabras e liñas' },
      hasLine: { name: 'Liña a liña', detail: 'Atenúa o demais' },
      hasVoice: { name: 'Escoitar', detail: 'Cun botón en cada bloque' },
    },
    asItWas: 'Volver a como estaba',
    note: 'Vale para todos os formularios, neste navegador.',
    moveLine: 'Mover a liña de lectura',
    listen: 'Escoitar',
    stop: 'Parar',
    theQuestions: 'as preguntas',
    spoken: {
      required: 'Obrigatoria',
      one: 'Opcións',
      several: 'Pódense escoller varias',
      rows: 'Filas',
      inEachRow: 'Opcións para cada fila',
      toOrder: 'Para poñer en orde',
      image: 'Imaxe',
      video: 'Vídeo',
      documents: 'Para descargar',
      columns: 'En cada fila',
      inAList: (total) => `Para buscar nunha lista de ${total} opcións`,
      levels: (first, last) => `Do ${first} ao ${last}`,
    },
  },
  start: {
    title: (time) => `Tes ${time} para responder`,
    aMoment: 'menos dun minuto',
    isLess: (time, closes) => `Non chega a ${time} porque o formulario se pecha ${closes}.`,
    detail:
      'O tempo corre desde que premas «Comezar», aínda que peches a páxina. Ao acabarse, envíase o que respondeses.',
    start: 'Comezar',
    starting: 'Comezando…',
    problems: {
      failed:
        'Non se puido comezar, e o tempo aínda non corre. Comproba a túa conexión e volve premer «Comezar».',
      'too-many': 'Hai demasiada xente comezando á vez. Agarda uns minutos e volve premer «Comezar».',
      changed: 'O formulario acaba de cambiar. Volve ler o que di aquí antes de comezar.',
    },
  },
  review: {
    title: 'Revisar e enviar',
    note: 'Aínda non se enviou nada.',
    changeNote: 'Aínda non se cambiou nada.',
    change: 'Cambiar',
    changeWhat: (page) => `Cambiar «${page}»`,
    short: 'Co que respondiches non fai falta máis.',
    shortDetail: 'As demais páxinas nin se enchen nin se envían.',
  },
  change: {
    start: 'Estás cambiando a túa resposta',
    until: (when) => `Ata que premas «Enviar», vale a que enviaches ${when}.`,
    isNewVersion: 'O formulario cambiou desde entón: repásao enteiro.',
    leave: 'Deixala como estaba',
    confirmLeave: 'Deixar a túa resposta como estaba? Pérdese o que escribiches agora.',
    correction: {
      title: 'Que hai que corrixir',
      why: 'Hai que corrixila',
      isChanged: 'xa a cambiaches',
      note: 'Tamén podes cambiar o demais. Quen a revisa verá o que poñías antes e o que poñas agora.',
      reviewNote: 'Ata que premas «Enviar» non se cambia nada.',
      explain: 'Se queres explicar algo',
      explainHelp: 'Por exemplo, por que non podes corrixir algo. Lerao quen a revisa.',
    },
  },
  send: {
    send: 'Enviar',
    sending: 'Enviando…',
    waitsFor: (files) =>
      files === 1
        ? 'Falta rematar cun ficheiro. En canto remate, poderás enviar.'
        : `Falta rematar con ${files} ficheiros. En canto rematen, poderás enviar.`,
    canSend: 'Os ficheiros xa están. Podes enviar.',
    problems: {
      failed: {
        title: 'Non se puido enviar',
        detail: 'O que escribiches segue aquí. Comproba a túa conexión e volve premer «Enviar».',
      },
      'too-many': {
        title: 'Hai demasiados envíos á vez',
        detail: 'O que escribiches segue aquí. Agarda uns minutos e volve premer «Enviar».',
      },
      closed: {
        title: 'Este formulario xa non recibe respostas',
        detail:
          'Pechouse antes de que enviases a túa, e non se enviou. O que escribiches segue neste navegador, por se se volve abrir.',
      },
      suspended: {
        title: 'Agora non se pode responder',
        detail:
          'Estase a revisar este formulario, e a túa resposta non se enviou. O que escribiches non se perdeu: proba máis tarde.',
      },
      'not-changed': {
        title: 'Xa non se pode cambiar',
        detail:
          'Quen xestiona o formulario pechouno ou cambiou quen pode responder. Segue valendo o que enviaras.',
      },
      refused: {
        title: 'Non se aceptou a resposta',
        detail: 'Pode que o formulario cambiase. O que escribiches segue aquí: recarga a páxina e revísao.',
      },
      'signed-out': {
        title: 'Para envialo tes que entrar coa túa conta',
        detail:
          'Aínda non se enviou. O que escribiches segue neste navegador: entra e volve premer «Enviar».',
      },
      'not-allowed': {
        title: 'Xa non estás entre quen pode responder',
        detail:
          'Quen xestiona o formulario cambiou a lista mentres respondías. Non se enviou, e o que escribiches segue neste navegador.',
      },
      'already-answered': {
        title: 'Xa responderas',
        detail: 'Só se admite unha resposta por persoa, e xa temos a túa. Esta non se enviou.',
      },
      'conditions-changed': {
        title: 'Agora gárdase o teu nome, e antes non',
        detail:
          'Quen xestiona o formulario cambiouno mentres respondías. Non se enviou nada, e o que escribiches segue aquí. Recarga a páxina e decide se queres envialo.',
      },
      'nothing-changed': {
        title: 'Non cambiaches nada',
        detail: 'Corrixe o que se che pide. Se non podes, explica por que e volve premer «Enviar».',
      },
      full: {
        title: 'O que escolleras xa non está dispoñible',
        detail:
          'Ocupouse mentres respondías, e non se enviou nada. Escolle outra opción: o demais segue aquí.',
      },
      'files-gone': {
        title: 'Hai que volver achegar os ficheiros',
        detail:
          'Xa non temos algún dos que achegaras, e non se enviou nada. Quítaos e volve escollelos. O demais segue aquí.',
      },
      'now-timed': {
        title: 'Agora hai un tempo máximo para responder',
        detail:
          'Quen xestiona o formulario púxoo mentres respondías. Non se enviou nada. Recarga a páxina e preme «Comezar»: seguirás co que escribiches.',
      },
    },
    signIn: 'Entrar',
    reload: 'Recargar a páxina',
  },
  sent: {
    title: 'Recibimos a túa resposta',
    number: 'Número',
    when: 'Data e hora',
    note: 'Garda este número ou imprime esta páxina. Farache falta se preguntas pola túa resposta.',
    noteWithAnswers: 'Garda este número, ou imprime esta páxina con todo o que respondiches.',
    copy: (email) => `Enviámosche unha copia a ${email}.`,
    own: {
      start: 'Tela en',
      read: 'para lela cando queiras.',
      change: 'e aí pódela cambiar mentres o formulario reciba respostas.',
      /** It is reviewed: it can be changed until then, or never. */
      request: 'e aí ves en que está.',
      requestChange: 'e aí ves en que está. Podes cambiala ata que a empecen a revisar.',
    },
    link: {
      label: 'Garda esta ligazón para saber en que está',
      help: 'É só túa: quen a teña pode ler o que respondiches. Cando saias desta páxina, aquí non volve saír.',
      copy: 'Copiar',
      copied: 'Copiada',
    },
    timeOver: {
      title: 'Acabouse o tempo',
      detail: 'Enviamos o que responderas. Non tes que facer nada máis.',
    },
    another: 'Enviar outra resposta',
    print: 'Imprimir',
    goHome: 'Ir ao inicio',
    again: 'Volver comezar',
  },
  marks: {
    title: 'A túa nota',
    answers: 'As túas respostas',
    of: (most) => `de ${most}`,
    soFar: (most) => `de ${most} por agora`,
    given: (points, most, isOne) => `${points} de ${most}\u00a0${isOne ? 'punto' : 'puntos'}`,
    pending: (questions, points) =>
      questions === 1
        ? `Falta unha pregunta, de ${points}, que corrixe unha persoa.`
        : `Faltan ${questions} preguntas, de ${points} en total, que corrixe unha persoa.`,
    verdicts: {
      right: 'Acertada',
      partly: 'En parte',
      wrong: 'Non acertada',
      blank: 'Sen responder',
      pending: 'Por corrixir',
    },
    counts: {
      right: (total) => `${total} ${total === 1 ? 'acertada' : 'acertadas'}`,
      partly: (total) => `${total} en parte`,
      wrong: (total) => `${total} ${total === 1 ? 'non acertada' : 'non acertadas'}`,
      blank: (total) => `${total} sen responder`,
    },
    isRight: '(acertada)',
    isNotRight: '(non acertada)',
    right: 'Correcta:',
    rights: 'Correctas:',
    keep: 'Imprime esta páxina se queres gardar a túa nota: cando saias non a poderás volver ver.',
    later: 'A túa nota publicarase máis adiante.',
    waiting: 'A túa nota aínda non se publicou.',
    readThere: 'e aí poderás ler a túa nota.',
    comment: 'Comentario',
    sendTo: (address) => `Cando se publique a túa nota, pódenche enviar a ${address} unha ligazón para lela.`,
    onlyYours: 'Esta ligazón é só túa: quen a teña pode ler a túa nota e as túas respostas.',
  },
  practice: {
    note: 'É un cuestionario para practicar: podes comprobar cada resposta e cambiala antes de enviar.',
    check: 'Comprobar',
    again: 'Comprobar outra vez',
    blank: 'Responde primeiro, e despois compróbala.',
    changed: 'Cambiaches a resposta.',
    failed: 'Non se puido comprobar. Proba outra vez.',
    byPerson: 'Non se pode comprobar: corríxea unha persoa cando o envías.',
    chosen: (hits, all, extra) =>
      `Marcaches ${hits < all ? `${hits} das ${all} correctas` : all === 1 ? 'a correcta' : `as ${all} correctas`}${extra === 0 ? '' : extra === 1 ? ' e 1 que non o é' : ` e ${extra} que non o son`}.`,
    rows: (hits, all) => `Tes ben ${hits} de ${all}.`,
    places: (hits, all) =>
      hits === 1 ? `1 de ${all} está no seu sitio.` : `${hits} de ${all} están no seu sitio.`,
    lookAgain: (rows) => `Mira outra vez ${rows}.`,
    canChange: 'Podes cambiala e comprobala outra vez.',
    seeRight: 'Ver a correcta',
  },
  own: {
    title: 'Os meus envíos',
    missing: {
      title: 'Fáltache por enviar',
      detail: 'Puxéronte como responsable de envialo.',
      seeAll: (total) => `Ver todo: ${total}`,
      inTab: (total) => (total === 1 ? 'falta 1' : `faltan ${total}`),
    },
    change: 'Cambiar',
    again: {
      action: 'Facer outra parecida',
      ask: 'Cambiar a que tiñas a medias?',
      detail:
        'Neste navegador hai unha resposta deste formulario que non enviaches. Se segues, pérdese e comezas cunha copia desta.',
      replace: 'Comezar coa copia',
      cancel: 'Deixar a que tiña',
      failed: 'Non se puido abrir o formulario. Téntao outra vez.',
    },
    changedAt: (when) => `Cambiada o ${when}`,
    changeUntil: (when) => `Pódela cambiar ata o ${when}.`,
    over: 'Xa non se pode cambiar.',
    justChanged: 'Recibimos os cambios. Esta é agora a túa resposta.',
    told: 'O que engade quen a recibiu',
    letters: {
      title: 'Documentos',
      back: 'Volver ao teu envío',
      backToReceived: 'Volver',
      advice: 'Para gardalo nun ficheiro, escolle «Gardar como PDF» onde se escolle a impresora.',
      print: 'Imprimir ou gardar en PDF',
      foot: (number, day) => `Número ${number}, enviado o ${day}`,
      footReceived: (number, day) => `Número ${number}, entregado o ${day}`,
      keep: 'Garda esta ligazón para volver lelo',
      onlyYours: 'Esta ligazón é só túa: quen a teña pode ler o que respondiches.',
      gone: {
        title: 'Agora non se pode ler este documento',
        detail: 'Pode que aínda non estea, ou que xa non faga falta. Mira como está o teu envío.',
      },
    },
    download: {
      action: 'Descargar',
      note: 'Todo o que enviaches coa túa conta.',
      formats: { xlsx: 'Folla de cálculo', json: 'Datos para programas', zip: 'Os ficheiros' },
    },
    columns: {
      form: 'Formulario',
      number: 'Número',
      when: 'Enviado',
      date: 'Data',
      state: 'Estado',
      actions: 'Que podes facer',
    },
    sent: 'Enviado: ',
    receivedOn: 'Recibido: ',
    received: 'Recibido',
    forYou: 'Cubrírono para ti.',
    ifWrong: ['Se algo non está ben, escribe a', '.'],
    receivedOnlyYours: 'Esta ligazón é só túa: quen a teña pode ler o que pon.',
    changes: {
      never: 'Non se pode cambiar',
      open: 'Pódese cambiar',
      over: 'Xa non se pode cambiar',
      until: (until) => `Pódese cambiar ${until}`,
    },
    /** Somebody reviews it. */
    request: {
      title: 'En que está',
      why: 'Por que',
      onlyYours: 'Esta ligazón é só túa: quen a teña pode ler o que pediches e o que che dixeron.',
      toCorrect: 'Que hai que corrixir',
      until: (when) => `Tes ata o ${when}.`,
      isLate: (when) =>
        `O prazo rematou o ${when} e xa non se pode corrixir aquí. Se aínda queres facelo, pregunta a quen a revisa.`,
      correct: 'Corrixir',
      correctWhat: (title, number) => `Corrixir ${title}, ${number}`,
      yours: 'Corrixíchela ti',
      yourMessage: 'O que explicaches',
      amended: 'Corrixida por quen a revisa',
      before: 'Antes',
      after: 'Agora',
      justCorrected: 'Recibimos o que corrixiches. Agora volven revisala.',
      withdraw: {
        action: 'Retirar a solicitude',
        ask: 'Queres retirar a solicitude?',
        detail:
          'Ninguén a vai revisar e xa non a poderás cambiar. O que respondiches non se borra: quen a recibiu segue véndoo.',
        why: 'Por que a retiras, se o queres dicir',
        cancel: 'Non retirala',
        failed: 'Non se puido facer. Comproba a conexión e volve intentalo.',
        done: 'Retiraches a solicitude.',
        isLate: 'Xa non se pode retirar. Mira en que está agora.',
      },
    },
    score: {
      ready: 'Xa está a túa nota',
      partly: 'Falta corrixir unha parte',
      waiting: 'A túa nota aínda non se publicou',
    },
    see: 'Ver',
    changeWhat: (title, number) => `Cambiar ${title}, ${number}`,
    seeWhat: (title, number) => `Ver ${title}, ${number}`,
    note: 'As respostas anónimas non saen aquí: non se garda cal é a túa.',
    empty: {
      title: 'Aínda non enviaches nada',
      detail: 'Aquí estará o que envíes despois de entrar coa túa conta, agás o anónimo.',
    },
    notFound: {
      title: 'Non hai ningún envío teu con ese número',
      detail: 'Pode que estea mal escrito, ou que o enviases con outra conta.',
      goBack: 'Ver os meus envíos',
    },
    replyGone: {
      title: 'Agora non se pode ver',
      detail:
        'Pode que o ocultasen, ou que falte unha parte da ligazón. Ábrea outra vez como che chegou ou, se segue sen verse, pregúntalle a quen cho pediu.',
    },
  },
  app: {
    home: {
      name: 'Formularios',
      intro:
        'Aquí atoparás os formularios e trámites da universidade, para cubrilos desde o móbil ou o ordenador.',
      manage: 'Creas ou xestionas formularios?',
      goToManage: 'Entra en Os meus formularios',
      own: 'Respondiches coa túa conta?',
      goToOwn: 'Telo en Os meus envíos',
      empty: {
        title: 'Aquí aínda non hai formularios',
        detail: 'Se che deron o enderezo dun, ábreo tal como cho deron.',
      },
    },
    notFound: {
      title: 'Esta páxina non existe',
      detail: 'Pode que o enderezo estea mal escrito ou que o formulario xa non estea publicado.',
      goHome: 'Ir ao inicio',
    },
    loadError: {
      title: 'Non se puido cargar a páxina',
      detail: 'Comproba a túa conexión e téntao de novo.',
      retry: 'Tentar de novo',
    },
    navigation: 'Principal',
    myForms: 'Os meus formularios',
    toReview: 'Por revisar',
    reports: 'Denuncias',
    waiting: 'por revisar',
    signOut: 'Saír',
    signInFailed: {
      title: 'Non se puido entrar',
      detail: 'Pode que tardases demasiado, ou que o servizo de contas non responda neste momento.',
      retry: 'Tentar de novo',
    },
  },
  report: {
    warning: 'Non escribas contrasinais nun formulario.',
    link: 'Parece un engano?',
    back: 'Volver ao formulario',
    title: 'Avisar deste formulario',
    detail: (institution) =>
      `Revísao quen administra os formularios de ${institution}. Quen o creou non saberá quen avisou.`,
    why: 'Que che parece raro?',
    reasons: {
      passwords: 'Pide contrasinais, claves ou datos do banco',
      impostor: 'Faise pasar por outra persoa ou por un servizo',
      personal: 'Pide datos persoais sen dicir para que',
      offensive: 'É ofensivo ou faille dano a alguén',
      other: 'Outra cousa',
    },
    noReason: 'Marca polo menos unha.',
    details: 'Cóntanos máis',
    detailsHelp: 'Se queres. Non escribas aquí ningún contrasinal.',
    noDetails: 'Cóntanos que é.',
    email: 'O teu correo',
    emailHelp: 'Se queres que poidamos preguntarche algo.',
    cancel: 'Cancelar',
    send: 'Avisar',
    failed: 'Non se puido avisar. Comproba a túa conexión e téntao de novo.',
    tooMany: 'Hai demasiados avisos á vez. Agarda uns minutos e téntao de novo.',
    done: {
      title: 'Grazas por avisar',
      detail: 'Imos revisalo. Mentres tanto, non o enchas.',
      password: ['Xa escribiras o teu contrasinal?', 'Cámbiao agora e escribe a', '.'],
    },
  },
  noMoreEmails: {
    title: 'Non queres máis correos deste formulario?',
    detail:
      'Non che chegarán máis convites nin recordatorios. Poderás responder igualmente, e quen che escribiu verá que non queres máis.',
    action: 'Non quero máis correos',
    failed: 'Non se puido gardar. Téntao de novo.',
    done: 'Non recibirás máis correos deste formulario',
    still: 'Se queres responder, aínda podes facelo.',
    goToForm: 'Ir ao formulario',
    again: 'Volver recibir correos',
  },
  refused: {
    suspended: {
      title: 'Agora non se pode responder',
      detail: (institution) =>
        `${institution} está a revisar este formulario. Faino sempre que alguén avisa, e non quere dicir que teña nada malo.`,
      later: 'Proba máis tarde.',
      laterOrWrite: ['Proba máis tarde ou escribe a', '.'],
    },
    stopped: {
      title: 'Este formulario pechouse',
      detail: (institution) => `${institution} pechouno, e xa non se pode responder.`,
      write: ['Se tes dúbidas, escribe a', '.'],
    },
    notYet: {
      title: 'Aínda non se pode responder',
      opens: 'Ábrese o',
      closes: 'e péchase o',
    },
    closed: {
      title: 'Xa non recibe respostas',
      detail: 'Se cres que aínda deberías poder responder, pregunta a quen che deu o enderezo.',
      askContact: 'Se cres que aínda deberías poder responder, escribe ao contacto do formulario.',
    },
    signIn: {
      title: 'Entra coa túa conta para responder',
      named: 'Coa túa resposta gardarase o teu nome.',
      anonymous: 'A túa resposta será anónima: o teu nome non se garda con ela.',
      action: 'Entrar',
    },
    delivered: {
      signIn: {
        title: 'Entra coa túa conta para ler o teu',
        detail: 'Cada persoa le aquí só o que é para ela.',
      },
      received: {
        title: 'Hai algo para ti',
        several: (total) => `Hai ${total}, da última á primeira.`,
        one: (number, day) => `Número ${number}, do ${day}`,
        read: 'Lelo',
      },
      nothing: {
        title: 'Aínda non hai nada para ti',
        detail: (account, hasContact) =>
          `Entraches como ${account}.${hasContact ? ' Se cres que debería haber algo, escribe ao contacto do formulario.' : ''}`,
      },
    },
    notAllowed: {
      title: 'Non estás entre quen pode responder',
      detail: (account, hasContact) =>
        `Entraches como ${account}.${hasContact ? ' Se cres que deberías poder, escribe ao contacto do formulario.' : ''}`,
      action: 'Entrar con outra conta',
    },
    full: {
      title: 'Xa non quedan prazas',
      detail: 'Están todas ocupadas. Se queda algunha libre, poderás responder neste mesmo enderezo.',
    },
    complete: {
      title: 'Xa chegaron todas as respostas',
      detail: 'Agardábase unha de cada opción, e están todas.',
    },
    already: {
      title: 'Xa respondiches',
      detail: 'Só se admite unha resposta por persoa, e xa temos a túa.',
      detailWhen: (when, canChange) =>
        `Enviaches a túa resposta ${when}, e só se pode unha vez.${canChange ? ' Pero pódela cambiar.' : ''}`,
      elsewhere: {
        title: 'Xa comezaches a responder',
        detail:
          'Só se admite unha resposta por persoa. Se aínda non a enviaches, segue no navegador onde a comezaches.',
      },
      see: 'Ver a miña resposta',
      seeOrChange: 'Ver ou cambiar a miña resposta',
    },
  },
}
