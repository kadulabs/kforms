import type { WordLanguage } from '@kaduforms/core'
import { capital } from './capital.ts'

/** «A, B y C». */
const list = new Intl.ListFormat('es')
const locale = 'es-ES'

/** What who answers reads, besides what the form says. The other languages have the same. */
export const es = {
  language: 'es' as WordLanguage,
  unanswered: 'Sin responder',
  download: 'Descargar',
  madeWith: 'Hecho con Kadu Forms, software libre.',
  /** Pages of the university. */
  links: { privacy: 'Protección de datos', accessibility: 'Accesibilidad', legal: 'Aviso legal' },
  /** Inside the page of another web. */
  embedded: {
    open: 'Abrir en otra pestaña',
    openForm: 'Abrir el formulario',
    newTab: 'en otra pestaña',
    /** Before and after the name of the university. */
    whose: ['Lo que respondas lo recibe', ', y no la web en la que estás.'] as [string, string],
    account: {
      title: 'Se responde con tu cuenta',
      detail: (institution: string) =>
        `Es la de ${institution}. Para protegerla, no se pide dentro de otra web: el formulario se abre en otra pestaña.`,
    },
  },
  /** To choose the one of the form. */
  languages: {
    title: 'Idioma',
    partly: 'Parte del texto está sin traducir.',
  },
  /** The other one of `.` and `,` is for the thousands. */
  decimalSign: ',',
  /** The name of something, or what somebody has written. */
  quoted: (text: string) => `«${text}»`,
  /** The dates. A day has its year only if it is another one. */
  when: {
    today: 'hoy',
    yesterday: 'ayer',
    /** In a list: `28 dic`, or `28 dic 2025`. */
    short: (date: Date, hasYear: boolean) =>
      date.toLocaleDateString(locale, {
        day: 'numeric',
        month: 'short',
        ...(hasYear && { year: 'numeric' }),
      }),
    /** The last moment to do something. */
    until: {
      today: (time: string) => `hasta hoy, ${time}`,
      tomorrow: (time: string) => `hasta mañana, ${time}`,
      day: (day: string, time: string) => `hasta el ${day}, ${time}`,
    },
    day: (date: Date, hasYear: boolean) =>
      date.toLocaleDateString(locale, { day: 'numeric', month: 'long', ...(hasYear && { year: 'numeric' }) }),
    /** `isOne` is for one o'clock. */
    at: (time: string, isOne: boolean) => `${isOne ? 'a la' : 'a las'} ${time}`,
    onDay: (day: string, at: string) => `el ${day} ${at}`,
    moment: (day: string, at: string) => `${day} ${at}`,
    deadline: (date: Date, day: string, at: string) =>
      `${date.toLocaleDateString(locale, { weekday: 'long' })} ${day} ${at}`,
    /** `30 minutos`, `2 horas y 5 minutos`. */
    lasts: (hours: number, minutes: number) =>
      [
        ...(hours > 0 ? [`${hours} ${hours === 1 ? 'hora' : 'horas'}`] : []),
        ...(minutes > 0 ? [`${minutes} ${minutes === 1 ? 'minuto' : 'minutos'}`] : []),
      ].join(' y '),
  },
  fill: {
    step: (step: number, total: number) => `Paso ${step} de ${total}`,
    /** While what comes after depends on what is answered. */
    stepSoFar: (step: number) => `Paso ${step}`,
    unknownStep: 'Depende de lo que respondas',
    steps: 'Pasos del formulario',
    done: 'completo',
    questions: 'Preguntas',
    total: (total: number) => (total === 1 ? 'Una pregunta' : `${total} preguntas`),
    /** The name of their list. */
    documents: 'Documentos para descargar',
    video: {
      play: (title: string) => `Ver el vídeo «${title}»`,
      open: (title: string) => `Ver el vídeo «${title}» en otra pestaña`,
      here: (site: string) => `Está en ${site}. Al verlo te conectas con esa web.`,
      apart: (site: string) => `Está en ${site}. Se abre en otra pestaña.`,
      failed: 'Aquí no se puede ver. Prueba a abrirlo.',
      transcript: 'Leer lo que se dice',
    },
    /** Not everybody sees all of them. */
    atMost: (total: number) => `Hasta ${total} preguntas`,
    /** What appears with an answer. */
    /** Over what is said in a block that is not as the others. */
    notices: { warning: 'Aviso', stop: 'Así no se puede enviar' },
    arrivals: {
      block: (title: string | undefined, questions: number) =>
        `Aparece un bloque más${title ? `: ${title}` : ''}, con ${questions === 1 ? 'una pregunta' : `${questions} preguntas`}.`,
      questions: (labels: string[]) =>
        labels.length === 1
          ? `Aparece una pregunta más: ${labels[0]}`
          : `Aparecen ${labels.length} preguntas más: ${list.format(labels)}`,
    },
    /** In place of what is calculated, while it is not known. */
    calculated: 'Se calcula con lo que respondas',
    /** Under the field of what is calculated and can be changed: that it is so, or what it was if somebody has changed it. */
    proposed: 'Se calcula solo, y puedes cambiarlo',
    proposal: (answer: string) => `Calculado: ${answer}`,
    takeProposal: 'Usarlo',
    required: 'obligatoria',
    /** What a question is worth. */
    points: (points: string, isOne: boolean) => `${points}\u00a0${isOne ? 'punto' : 'puntos'}`,
    /** What is said of the score before answering. */
    score: {
      title: 'Nota',
      total: (points: string) => `${points} en total.`,
      /** It is not the same for everybody. */
      each: 'Cada pregunta dice sus puntos.',
      onSending: 'Al enviar ves la tuya.',
      /** When somebody publishes the scores. */
      later: 'La tuya se publica más adelante.',
      /** To practise: what is checked before does not count. */
      atTheEnd: 'Cuenta lo que envíes al final.',
    },
    requiredNote: 'son obligatorias.',
    requiredNoteStart: 'Las preguntas con',
    chooseOne: 'Elige una opción',
    /** A long list, where somebody looks for theirs. */
    pick: {
      one: 'Busca o elige una opción',
      several: 'Busca y añade las que quieras',
      found: (total: number) => (total === 1 ? 'Una opción' : `${total} opciones`),
      none: 'No hay ninguna con eso',
      chosen: (total: number) => (total === 1 ? 'Una elegida' : `${total} elegidas`),
      drop: 'Quitar',
    },
    /** A table with as many rows as somebody needs. `row` is what each one is, such as «gasto». */
    rows: {
      number: 'Número',
      add: (row: string) => `Añadir ${row}`,
      name: (row: string, number: number) => `${capital(row)} ${number}`,
      remove: (row: string, number: number) => `Quitar ${row} ${number}`,
      removed: (row: string, number: number) => `Quitado: ${row} ${number}.`,
      undo: 'Deshacer',
      count: (total: number, most: number) => `${total} de ${most}`,
      full: (most: number) => `No caben más de ${most}.`,
      /** In a row, in place of what is calculated in it, while it is not known. */
      calculated: 'Se calcula',
    },
    /** The same hours each week, from a day until another one. */
    schedule: {
      from: 'Primer día',
      to: 'Último día',
      /** One of the days of each week, with its hours, as it goes inside a sentence. */
      slot: 'franja',
      day: 'Día',
      start: 'Empieza',
      end: 'Termina',
      /** In the place of what comes out. */
      waiting: 'Aquí verás qué días salen, cuando estén las fechas y las horas.',
      /** The days off, that go after it. */
      off: 'No se cuentan:',
      dates: 'Ver las fechas',
      more: (total: number) => `y ${total} más`,
    },
    which: 'Escribe cuál',
    clear: 'Desmarcar',
    /** What opens the help that only some need. */
    moreHelp: 'Más ayuda',
    /** What has to be accepted, when it is long. */
    readWhole: 'Leer el texto entero',
    fold: 'Plegar el texto',
    alone: 'Al marcarla se quitan las demás',
    /** Of an option that only some people can choose. */
    places: {
      left: (total: string, isOne: boolean) => (isOne ? 'Queda 1 plaza' : `Quedan ${total} plazas`),
      full: 'Completo',
      /** Only one was awaited of that option, and it has arrived. */
      answered: 'Ya hay respuesta',
    },
    levelOf: (level: number, last: number) => `${level} de ${last}`,
    end: (level: number, meaning: string) => `${level} es «${meaning}»`,
    ends: (low: [number, string], high: [number, string]) =>
      `${low[0]} es «${low[1]}» y ${high[0]}, «${high[1]}»`,
    /** To put in order. */
    ranking: {
      unsorted: 'Sin ordenar todavía',
      accept: 'Me vale este orden',
      sorted: 'Ordenada',
      undo: 'Quitar el orden',
      noPlace: 'Sin puesto',
      up: 'Subir',
      down: 'Bajar',
      placed: (option: string, place: number, total: number) =>
        `«${option}», en el puesto ${place} de ${total}`,
    },
    /** To attach them. */
    files: {
      choose: 'Elegir ficheros',
      chooseOne: 'Elegir un fichero',
      /** With the camera at hand. */
      orPhoto: (choose: string) => `${choose} o hacer una foto`,
      orDrop: { one: 'o suéltalo aquí', several: 'o suéltalos aquí' },
      drop: { one: 'Suéltalo aquí', several: 'Suéltalos aquí' },
      count: (total: number, most: number) => `${total} de ${most}`,
      full: (most: number) => `Ya están los ${most}. Para cambiar uno, quítalo antes.`,
      notHere: 'Aquí ahora no se pueden adjuntar ficheros.',
      listOf: (question: string) => `Ficheros de «${question}»`,
      sending: (percent: number) => `Subiendo, ${percent} %`,
      sendingName: 'Subiendo',
      scanning: 'Buscando virus',
      keeping: 'Guardando',
      sent: 'Subido',
      cancel: 'Cancelar',
      remove: 'Quitar',
      again: 'Reintentar',
      waiting: 'Subiendo ficheros',
      tooHeavy: (size: string, most: number) => `Pesa ${size}, y el máximo son ${most} MB.`,
      noRoom: (most: number) =>
        most === 1 ? 'Aquí sólo se admite uno.' : `Ya hay ${most}. Quita uno y vuelve a elegir este.`,
      problems: {
        cut: 'Se ha cortado la conexión.',
        failed: 'No se ha podido subir.',
        busy: 'Hay demasiados ficheros subiendo a la vez. Reinténtalo en unos minutos.',
        'not-scanned': 'Ahora no podemos mirar si tiene virus. Reinténtalo en unos minutos.',
        infected: 'Tiene un virus, y no lo hemos guardado.',
        gone: 'Ha pasado demasiado tiempo y ya no lo tenemos. Quítalo y vuelve a elegirlo.',
        'signed-out': 'Tu sesión se ha cerrado. Recarga la página, entra y vuelve a elegirlo.',
        refused: 'Este formulario ya no lo admite. Recarga la página.',
        'too-heavy': 'Pesa demasiado.',
      },
    },
    yes: 'Sí',
    no: 'No',
    left: (left: number, limit: number) =>
      left >= 0 ? `Te quedan ${left} de ${limit} caracteres` : `Te sobran ${-left} caracteres`,
    back: 'Anterior',
    next: 'Siguiente',
    toReview: 'Volver a la revisión',
    error: 'Error:',
    toCorrect: (total: number) =>
      total === 1 ? 'Hay una respuesta que corregir' : `Hay ${total} respuestas que corregir`,
    /** What the link brought, in the page that is seen. */
    prefilled: (total: number) =>
      total === 1
        ? 'Una respuesta de esta página venía ya puesta en el enlace. Compruébala, y cámbiala si hace falta.'
        : `${total} respuestas de esta página venían ya puestas en el enlace. Compruébalas, y cámbialas si hace falta.`,
    /** It begins like one that was sent before. */
    copied: (total: number) =>
      total === 1
        ? 'Una respuesta de esta página es la de la otra vez. Compruébala, y cámbiala si hace falta.'
        : `${total} respuestas de esta página son las de la otra vez. Compruébalas, y cámbialas si hace falta.`,
    /** In a form that goes after another one: what comes from it, and that both are going to be linked. */
    brought: (total: number, title: string) =>
      total === 1
        ? `Una respuesta de esta página viene de «${title}». Compruébala, y cámbiala si hace falta.`
        : `${total} respuestas de esta página vienen de «${title}». Compruébalas, y cámbialas si hace falta.`,
    sentAfter: (title: string, number: string) => `Se enviará unido a «${title}» (${number}).`,
    saved: 'Guardado',
    savedDetail: (time: string) => `en este navegador ${time}`,
    notSaved: 'Sin guardar.',
    notSavedDetail: 'Este navegador no deja guardar lo que escribes: si cierras la página, se pierde.',
    responsible: 'Responsable',
    audience: 'A quién va dirigido',
    contact: 'Contacto',
    purpose: 'Para qué son tus datos',
    retention: 'Cuánto tiempo se guardan',
    /** The page of the university about the data. */
    rights: 'Tus derechos sobre ellos',
    closes: 'Se puede enviar hasta el',
    /** What is under the title, when only that is seen. */
    about: 'De qué va',
    begin: 'Empezar',
    goOn: 'Seguir',
    erase: 'Borrar lo que he escrito',
    confirmErase: '¿Borrar todo lo que has escrito en este formulario? No se puede recuperar.',
    /** With a time limit. */
    time: {
      saved: 'Guardado',
      saving: 'Guardando…',
      left: (isOne: boolean): string => (isOne ? 'Te queda' : 'Te quedan'),
      of: (time: string) => `de ${time}`,
      warning: (time: string, minutes: number) => `${minutes === 1 ? 'Te queda' : 'Te quedan'} ${time}.`,
      notSavedDetail: 'No hay conexión. Sigue: lo volvemos a intentar cada pocos segundos.',
      over: {
        title: 'Se ha acabado el tiempo',
        sending: 'Estamos enviando lo que has respondido.',
        failed: 'No hay conexión. Lo que ya estaba guardado se envía solo, aunque cierres la página.',
        again: 'Volver a intentarlo',
      },
    },
    /** What is kept of who answers. */
    asWho: {
      start: 'Respondes como',
      end: ', y se guardará tu nombre.',
      change: 'Cambiar de cuenta',
      anonymous: 'Tu respuesta es anónima.',
      anonymousDetail: 'Hace falta tu cuenta para responder, pero no se guarda con lo que escribes.',
      anonymousOnce: 'Se apunta que has respondido, para que sea una por persona, pero no cuál es la tuya.',
      /** Who came with the link that it received by email. */
      invited: 'Te han invitado por correo: quien creó el formulario sabrá si has respondido.',
      invitedAnonymous:
        'Te han invitado por correo: quien creó el formulario sabrá cuántas personas han respondido, pero no si tú lo has hecho.',
    },
  },
  reading: {
    title: 'Ayudas de lectura',
    close: 'Cerrar',
    size: 'Texto',
    sizes: { normal: 'Normal', large: 'Grande', larger: 'Muy grande' },
    ground: 'Fondo',
    grounds: { light: 'Claro', cream: 'Crema', dark: 'Oscuro' },
    checks: {
      isSpaced: { name: 'Más separación', detail: 'Entre letras, palabras y líneas' },
      hasLine: { name: 'Línea a línea', detail: 'Atenúa lo demás' },
      hasVoice: { name: 'Escuchar', detail: 'Con un botón en cada bloque' },
    },
    asItWas: 'Volver a como estaba',
    note: 'Vale para todos los formularios, en este navegador.',
    moveLine: 'Mover la línea de lectura',
    listen: 'Escuchar',
    stop: 'Parar',
    theQuestions: 'las preguntas',
    spoken: {
      required: 'Obligatoria',
      one: 'Opciones',
      several: 'Se pueden elegir varias',
      rows: 'Filas',
      inEachRow: 'Opciones para cada fila',
      toOrder: 'Para poner en orden',
      image: 'Imagen',
      video: 'Vídeo',
      documents: 'Para descargar',
      /** Of a table. */
      columns: 'En cada fila',
      /** Of a list that is too long to hear it. */
      inAList: (total: number) => `Para buscar en una lista de ${total} opciones`,
      levels: (first: number, last: number) => `Del ${first} al ${last}`,
    },
  },
  start: {
    title: (time: string) => `Tienes ${time} para responder`,
    aMoment: 'menos de un minuto',
    isLess: (time: string, closes: string) => `No llega a ${time} porque el formulario se cierra ${closes}.`,
    detail:
      'El tiempo corre desde que pulses «Empezar», aunque cierres la página. Al acabarse, se envía lo que hayas respondido.',
    start: 'Empezar',
    starting: 'Empezando…',
    problems: {
      failed:
        'No se ha podido empezar, y el tiempo no corre todavía. Comprueba tu conexión y vuelve a pulsar «Empezar».',
      'too-many': 'Hay demasiada gente empezando a la vez. Espera unos minutos y vuelve a pulsar «Empezar».',
      changed: 'El formulario acaba de cambiar. Vuelve a leer lo que dice aquí antes de empezar.',
    },
  },
  review: {
    title: 'Revisar y enviar',
    note: 'Todavía no se ha enviado nada.',
    changeNote: 'Todavía no se ha cambiado nada.',
    change: 'Cambiar',
    changeWhat: (page: string) => `Cambiar «${page}»`,
    short: 'Con lo que has respondido no hace falta más.',
    shortDetail: 'Las demás páginas ni se rellenan ni se envían.',
  },
  change: {
    start: 'Estás cambiando tu respuesta',
    until: (when: string) => `Hasta que pulses «Enviar», vale la que enviaste ${when}.`,
    isNewVersion: 'El formulario ha cambiado desde entonces: repásalo entero.',
    leave: 'Dejarla como estaba',
    confirmLeave: '¿Dejar tu respuesta como estaba? Se pierde lo que has escrito ahora.',
    /** Who reviews it has asked for it. */
    correction: {
      title: 'Qué hay que corregir',
      why: 'Hay que corregirla',
      isChanged: 'ya la has cambiado',
      note: 'También puedes cambiar lo demás. Quien la revisa verá lo que ponías antes y lo que pongas ahora.',
      reviewNote: 'Hasta que pulses «Enviar» no se cambia nada.',
      explain: 'Si quieres explicar algo',
      explainHelp: 'Por ejemplo, por qué no puedes corregir algo. Lo leerá quien la revisa.',
    },
  },
  send: {
    send: 'Enviar',
    sending: 'Enviando…',
    waitsFor: (files: number) =>
      files === 1
        ? 'Falta terminar con un fichero. En cuanto acabe, podrás enviar.'
        : `Falta terminar con ${files} ficheros. En cuanto acaben, podrás enviar.`,
    canSend: 'Los ficheros ya están. Puedes enviar.',
    problems: {
      failed: {
        title: 'No se ha podido enviar',
        detail: 'Lo que has escrito sigue aquí. Comprueba tu conexión y vuelve a pulsar «Enviar».',
      },
      'too-many': {
        title: 'Hay demasiados envíos a la vez',
        detail: 'Lo que has escrito sigue aquí. Espera unos minutos y vuelve a pulsar «Enviar».',
      },
      closed: {
        title: 'Este formulario ya no recibe respuestas',
        detail:
          'Se ha cerrado antes de que enviaras la tuya, y no se ha enviado. Lo que has escrito sigue en este navegador, por si se vuelve a abrir.',
      },
      suspended: {
        title: 'Ahora no se puede responder',
        detail:
          'Se está revisando este formulario, y tu respuesta no se ha enviado. Lo que has escrito no se ha perdido: prueba más tarde.',
      },
      'not-changed': {
        title: 'Ya no se puede cambiar',
        detail:
          'Quien gestiona el formulario lo ha cerrado o ha cambiado quién puede responder. Sigue valiendo lo que habías enviado.',
      },
      refused: {
        title: 'No se ha aceptado la respuesta',
        detail:
          'Puede que el formulario haya cambiado. Lo que has escrito sigue aquí: recarga la página y revísalo.',
      },
      'signed-out': {
        title: 'Para enviarlo tienes que entrar con tu cuenta',
        detail:
          'Todavía no se ha enviado. Lo que has escrito sigue en este navegador: entra y vuelve a pulsar «Enviar».',
      },
      'not-allowed': {
        title: 'Ya no estás entre quienes pueden responder',
        detail:
          'Quien gestiona el formulario ha cambiado la lista mientras respondías. No se ha enviado, y lo que has escrito sigue en este navegador.',
      },
      'already-answered': {
        title: 'Ya habías respondido',
        detail: 'Sólo se admite una respuesta por persona, y ya tenemos la tuya. Esta no se ha enviado.',
      },
      'conditions-changed': {
        title: 'Ahora se guarda tu nombre, y antes no',
        detail:
          'Quien gestiona el formulario lo ha cambiado mientras respondías. No se ha enviado nada, y lo que has escrito sigue aquí. Recarga la página y decide si quieres enviarlo.',
      },
      'nothing-changed': {
        title: 'No has cambiado nada',
        detail: 'Corrige lo que se te pide. Si no puedes, explica por qué y vuelve a pulsar «Enviar».',
      },
      full: {
        title: 'Lo que habías elegido ya no está disponible',
        detail:
          'Se ha ocupado mientras respondías, y no se ha enviado nada. Elige otra opción: lo demás sigue aquí.',
      },
      'files-gone': {
        title: 'Hay que volver a adjuntar los ficheros',
        detail:
          'Ya no tenemos alguno de los que habías adjuntado, y no se ha enviado nada. Quítalos y vuelve a elegirlos. Lo demás sigue aquí.',
      },
      'now-timed': {
        title: 'Ahora hay un tiempo máximo para responder',
        detail:
          'Quien gestiona el formulario lo ha puesto mientras respondías. No se ha enviado nada. Recarga la página y pulsa «Empezar»: seguirás con lo que has escrito.',
      },
    },
    signIn: 'Entrar',
    reload: 'Recargar la página',
  },
  sent: {
    title: 'Hemos recibido tu respuesta',
    number: 'Número',
    when: 'Fecha y hora',
    note: 'Guarda este número o imprime esta página. Te hará falta si preguntas por tu respuesta.',
    noteWithAnswers: 'Guarda este número, o imprime esta página con todo lo que has respondido.',
    copy: (email: string) => `Te enviamos una copia a ${email}.`,
    own: {
      start: 'La tienes en',
      read: 'para leerla cuando quieras.',
      change: 'y ahí puedes cambiarla mientras el formulario reciba respuestas.',
      /** It is reviewed: it can be changed until then, or never. */
      request: 'y ahí ves en qué está.',
      requestChange: 'y ahí ves en qué está. Puedes cambiarla hasta que la empiecen a revisar.',
    },
    /** To a request, without its name: there is no other way to know what is said of it. */
    link: {
      label: 'Guarda este enlace para saber en qué está',
      help: 'Es sólo tuyo: quien lo tenga puede leer lo que has respondido. Cuando salgas de esta página, aquí no vuelve a salir.',
      copy: 'Copiar',
      copied: 'Copiado',
    },
    /** It was not its person who sent it. */
    timeOver: {
      title: 'Se ha acabado el tiempo',
      detail: 'Hemos enviado lo que habías respondido. No tienes que hacer nada más.',
    },
    another: 'Enviar otra respuesta',
    print: 'Imprimir',
    goHome: 'Ir al inicio',
    /** Only when it was a trial. */
    again: 'Volver a empezar',
  },
  /** The score of who has answered a questionnaire, and which of its answers are right. */
  marks: {
    title: 'Tu nota',
    answers: 'Tus respuestas',
    /** After the points that it has, that are bigger. */
    of: (most: string) => `de ${most}`,
    soFar: (most: string) => `de ${most} por ahora`,
    /** Of one question. */
    given: (points: string, most: string, isOne: boolean) =>
      `${points} de ${most}\u00a0${isOne ? 'punto' : 'puntos'}`,
    pending: (questions: number, points: string) =>
      questions === 1
        ? `Falta una pregunta, de ${points}, que corrige una persona.`
        : `Faltan ${questions} preguntas, de ${points} en total, que corrige una persona.`,
    verdicts: {
      right: 'Acertada',
      partly: 'En parte',
      wrong: 'No acertada',
      blank: 'Sin responder',
      pending: 'Por corregir',
    },
    counts: {
      right: (total: number) => `${total} ${total === 1 ? 'acertada' : 'acertadas'}`,
      partly: (total: number) => `${total} en parte`,
      wrong: (total: number) => `${total} ${total === 1 ? 'no acertada' : 'no acertadas'}`,
      blank: (total: number) => `${total} sin responder`,
    },
    /** After a part of an answer, only read aloud. */
    isRight: '(acertada)',
    isNotRight: '(no acertada)',
    right: 'Correcta:',
    rights: 'Correctas:',
    keep: 'Imprime esta página si quieres guardar tu nota: cuando salgas no la podrás volver a ver.',
    /** When it has just been sent, and then in the page of what was sent. */
    later: 'Tu nota se publicará más adelante.',
    waiting: 'Tu nota todavía no se ha publicado.',
    /** After «You have it in “My submissions”,». */
    readThere: 'y ahí podrás leer tu nota.',
    /** What who has corrected it says. */
    comment: 'Comentario',
    /** The address is the one that has just been written. */
    sendTo: (address: string) =>
      `Cuando se publique tu nota, te pueden enviar a ${address} un enlace para leerla.`,
    onlyYours: 'Este enlace es sólo tuyo: quien lo tenga puede leer tu nota y tus respuestas.',
  },
  /** To try each answer before sending them. */
  practice: {
    note: 'Es un cuestionario para practicar: puedes comprobar cada respuesta y cambiarla antes de enviar.',
    check: 'Comprobar',
    again: 'Comprobar otra vez',
    blank: 'Responde primero, y luego la compruebas.',
    changed: 'Has cambiado la respuesta.',
    failed: 'No se ha podido comprobar. Prueba otra vez.',
    byPerson: 'No se puede comprobar: la corrige una persona cuando lo envías.',
    /** Of the options that are right, and how many are not. */
    chosen: (hits: number, all: number, extra: number) =>
      `Has marcado ${hits < all ? `${hits} de las ${all} correctas` : all === 1 ? 'la correcta' : `las ${all} correctas`}${extra === 0 ? '' : extra === 1 ? ' y 1 que no lo es' : ` y ${extra} que no lo son`}.`,
    rows: (hits: number, all: number) => `Tienes bien ${hits} de ${all}.`,
    places: (hits: number, all: number) =>
      hits === 1 ? `1 de ${all} está en su sitio.` : `${hits} de ${all} están en su sitio.`,
    lookAgain: (rows: string) => `Mira otra vez ${rows}.`,
    canChange: 'Puedes cambiarla y comprobarla otra vez.',
    seeRight: 'Ver la correcta',
  },
  /** The forms that go after the one that has been sent. */
  next: {
    title: 'Ahora puedes rellenar',
    brings: (total: number) =>
      total === 1 ? 'Ya tiene una respuesta puesta.' : `Ya tiene ${total} respuestas puestas.`,
    begin: 'Empezar',
    /** It is already being answered. */
    goOn: 'Seguir',
    ask: (title: string) => `¿Empezar otra vez «${title}»?`,
    detail: 'En este navegador hay una respuesta de ese formulario que no has enviado. Si sigues, se pierde.',
    replace: 'Empezar otra vez',
    cancel: 'Dejar la que tenía',
    failed: 'No se ha podido abrir el formulario. Vuelve a intentarlo.',
  },
  /** What somebody has sent with its account. */
  own: {
    title: 'Mis envíos',
    /** What it is in charge of and has not arrived. */
    missing: {
      title: 'Te falta por enviar',
      detail: 'Te han puesto como responsable de enviarlo.',
      seeAll: (total: number) => `Ver todo: ${total}`,
      /** After the name of this page, in the others. */
      inTab: (total: number) => (total === 1 ? 'falta 1' : `faltan ${total}`),
    },
    change: 'Cambiar',
    /** To send another one that begins like this one. */
    again: {
      action: 'Hacer otra parecida',
      ask: '¿Cambiar la que tenías a medias?',
      detail:
        'En este navegador hay una respuesta de este formulario que no has enviado. Si sigues, se pierde y empiezas con una copia de esta.',
      replace: 'Empezar con la copia',
      cancel: 'Dejar la que tenía',
      failed: 'No se ha podido abrir el formulario. Vuelve a intentarlo.',
    },
    /** The one after which it was sent, and the ones that were sent after it. */
    follows: 'Viene de',
    followedBy: 'Después enviaste',
    changedAt: (when: string) => `Cambiada el ${when}`,
    changeUntil: (when: string) => `Puedes cambiarla hasta el ${when}.`,
    over: 'Ya no se puede cambiar.',
    justChanged: 'Hemos recibido los cambios. Esta es ahora tu respuesta.',
    /** What the unit has filled in for who has sent it. */
    told: 'Lo que añade quien la recibió',
    /** What the form writes with what somebody has sent. */
    letters: {
      title: 'Documentos',
      back: 'Volver a tu envío',
      /** To one that it has not sent. */
      backToReceived: 'Volver',
      advice: 'Para guardarlo en un fichero, elige «Guardar como PDF» donde se elige la impresora.',
      print: 'Imprimir o guardar en PDF',
      foot: (number: string, day: string) => `Número ${number}, enviado el ${day}`,
      /** The same, of one that it has not sent. */
      footReceived: (number: string, day: string) => `Número ${number}, entregado el ${day}`,
      /** After it has been sent without an account: it is the only way to read them again. */
      keep: 'Guarda este enlace para volver a leerlo',
      onlyYours: 'Este enlace es sólo tuyo: quien lo tenga puede leer lo que has respondido.',
      gone: {
        title: 'Ahora no se puede leer este documento',
        detail: 'Puede que todavía no esté, o que ya no haga falta. Mira cómo está tu envío.',
      },
    },
    /** In a file, all of them. */
    download: {
      action: 'Descargar',
      note: 'Todo lo que has enviado con tu cuenta.',
      formats: { xlsx: 'Hoja de cálculo', json: 'Datos para programas', zip: 'Los ficheros' },
    },
    columns: {
      form: 'Formulario',
      number: 'Número',
      when: 'Enviado',
      /** With some that were not sent. */
      date: 'Fecha',
      state: 'Estado',
      actions: 'Qué puedes hacer',
    },
    sent: 'Enviado: ',
    receivedOn: 'Recibido: ',
    /** In place of in which state it is. */
    received: 'Recibido',
    forYou: 'Lo han rellenado para ti.',
    /** Before and after an address of email. */
    ifWrong: ['Si algo no está bien, escribe a', '.'] as [string, string],
    receivedOnlyYours: 'Este enlace es sólo tuyo: quien lo tenga puede leer lo que pone.',
    changes: {
      never: 'No se puede cambiar',
      open: 'Se puede cambiar',
      over: 'Ya no se puede cambiar',
      until: (until: string) => `Se puede cambiar ${until}`,
    },
    /** Somebody reviews it. */
    request: {
      title: 'En qué está',
      why: 'Por qué',
      onlyYours: 'Este enlace es sólo tuyo: quien lo tenga puede leer lo que pediste y lo que te han dicho.',
      /** Something of it has to be corrected. */
      toCorrect: 'Qué hay que corregir',
      until: (when: string) => `Tienes hasta el ${when}.`,
      isLate: (when: string) =>
        `El plazo terminó el ${when} y ya no se puede corregir aquí. Si todavía quieres hacerlo, pregunta a quien la revisa.`,
      correct: 'Corregir',
      correctWhat: (title: string, number: string) => `Corregir ${title}, ${number}`,
      yours: 'La corregiste tú',
      yourMessage: 'Lo que explicaste',
      /** Who reviews it has changed something of what was sent. */
      amended: 'Corregida por quien la revisa',
      before: 'Antes',
      after: 'Ahora',
      justCorrected: 'Hemos recibido lo que has corregido. Ahora la vuelven a revisar.',
      withdraw: {
        action: 'Retirar la solicitud',
        ask: '¿Retirar la solicitud?',
        detail:
          'Nadie la va a revisar y ya no la podrás cambiar. Lo que respondiste no se borra: quien la recibió lo sigue viendo.',
        why: 'Por qué la retiras, si lo quieres decir',
        cancel: 'No retirarla',
        failed: 'No se ha podido hacer. Comprueba tu conexión y vuelve a intentarlo.',
        done: 'Has retirado la solicitud.',
        isLate: 'Ya no se puede retirar. Mira en qué está ahora.',
      },
    },
    /** What who reviews a request and who has sent it write to each other. */
    messages: {
      title: 'Mensajes',
      start: 'Escribir',
      answer: 'Contestar',
      writing: {
        label: 'Mensaje para quien revisa tu solicitud',
        help: 'Lo lee quien revisa tu solicitud.',
        add: 'Enviar',
        blank: 'Escribe el mensaje.',
        cancel: 'Cancelar',
        failed: 'No se ha podido enviar. Comprueba tu conexión y vuelve a intentarlo.',
      },
      you: 'Tú',
      /** Without its name. */
      unit: 'Quien la revisa',
      /** If it is not the address that is known. */
      from: (address: string) => `desde ${address}`,
      arrivedAs: (number: string) => `llegó como ${number}`,
      files: (names: string) => `Con ${names}.`,
      problems: {
        hasChanged: 'Mientras escribías ha llegado otro mensaje. Léelo antes de enviar el tuyo.',
        isOver: 'Ya no se puede escribir sobre esta solicitud.',
        isTooMuch: 'Has escrito mucho en poco tiempo. Espera un rato y vuelve a intentarlo.',
      },
    },
    score: {
      ready: 'Ya está tu nota',
      partly: 'Falta corregir una parte',
      waiting: 'Tu nota todavía no se ha publicado',
    },
    see: 'Ver',
    changeWhat: (title: string, number: string) => `Cambiar ${title}, ${number}`,
    seeWhat: (title: string, number: string) => `Ver ${title}, ${number}`,
    note: 'Las respuestas anónimas no salen aquí: no se guarda cuál es la tuya.',
    empty: {
      title: 'Todavía no has enviado nada',
      detail: 'Aquí estará lo que envíes después de entrar con tu cuenta, menos lo anónimo.',
    },
    notFound: {
      title: 'No hay ningún envío tuyo con ese número',
      detail: 'Puede que esté mal escrito, o que lo enviaras con otra cuenta.',
      goBack: 'Ver mis envíos',
    },
    /** For who opens the link of an email. */
    replyGone: {
      title: 'Ahora no se puede ver',
      detail:
        'Puede que lo hayan ocultado, o que falte una parte del enlace. Ábrelo otra vez como te llegó o, si sigue sin verse, pregunta a quien te lo pidió.',
    },
    /** The link of a request that is now part of another one. */
    joined: {
      title: 'Ahora está con otra solicitud',
      detail: (number: string, into: string) =>
        `Tu solicitud ${number} y la ${into} tratan de lo mismo, y ahora son una sola: la ${into}.`,
      open: (into: string) => `Ver la ${into}`,
    },
  },
  /** What is not of a form: the first page, and what goes around the others. */
  app: {
    home: {
      name: 'Formularios',
      intro:
        'Aquí encontrarás los formularios y trámites de la universidad, para rellenarlos desde el móvil o el ordenador.',
      manage: '¿Creas o gestionas formularios?',
      goToManage: 'Entra en Mis formularios',
      own: '¿Has respondido con tu cuenta?',
      goToOwn: 'Lo tienes en Mis envíos',
      others: 'Otros formularios',
      search: 'Buscar un formulario',
      found: (total: number) =>
        total === 1 ? 'Un formulario' : `${total.toLocaleString('es-ES')} formularios`,
      notFound: { title: 'No hay ninguno con esas palabras', detail: 'Prueba con menos, o con otras.' },
      seeAll: (total: number) => `Ver los ${total.toLocaleString('es-ES')}`,
      /** After what is seen, for who listens to it. */
      ofSection: (name: string) => ` de ${name}`,
      empty: {
        title: 'Aquí todavía no hay formularios',
        detail: 'Si te han dado la dirección de uno, ábrela tal como te la han dado.',
      },
    },
    /** A part of the home page, with the forms of an office. */
    section: {
      all: 'Todos los formularios',
      contact: 'Contacto',
      empty: {
        title: 'Ahora no hay ningún formulario abierto',
        detail: 'Cuando se abra alguno, lo encontrarás aquí.',
      },
    },
    notFound: {
      title: 'Esta página no existe',
      detail: 'Puede que la dirección esté mal escrita o que el formulario ya no esté publicado.',
      goHome: 'Ir al inicio',
    },
    loadError: {
      title: 'No se ha podido cargar la página',
      detail: 'Comprueba tu conexión y vuelve a intentarlo.',
      retry: 'Volver a intentarlo',
    },
    navigation: 'Principal',
    myForms: 'Mis formularios',
    /** The requests that wait for who reads it. */
    toReview: 'Por revisar',
    /** Only for who reviews the ones that look like a trick. */
    reports: 'Denuncias',
    sections: 'Secciones',
    waiting: 'por revisar',
    signOut: 'Salir',
    signInFailed: {
      title: 'No se ha podido entrar',
      detail: 'Puede que hayas tardado demasiado, o que el servicio de cuentas no responda en este momento.',
      retry: 'Volver a intentarlo',
    },
  },
  /** To tell who runs the installation that a form looks like a trick. */
  doubts: {
    /** At the foot of each page, and at the end of the help that was not enough. */
    ask: '¿Tienes alguna duda? Pregúntala',
    /** At the end of the help, with «Yes» and «No». */
    solved: '¿Te ha resuelto la duda?',
    thanks: 'Gracias por decirlo.',
    /** After saying that it did not. */
    askMore: '¿Sigues con la duda? Pregúntala',
    title: 'Pregunta tu duda',
    about: 'Sobre qué',
    wholeForm: 'Todo el formulario',
    wholePage: 'Toda la página',
    text: 'Tu duda',
    noText: 'Escribe tu duda.',
    email: 'Tu correo',
    emailHelp: 'Ahí te llegará la respuesta.',
    noEmail: 'Escribe tu correo, para que te puedan responder.',
    withAnswers: 'Enviar también lo que he respondido en esta página',
    /** If there is only one. */
    withAllAnswers: 'Enviar también lo que he respondido hasta ahora',
    whoReads: 'La lee quien gestiona este formulario.',
    byEmail: (to: string) => `La respuesta te llegará a ${to}, y la verás también aquí.`,
    here: 'Verás la respuesta aquí y en «Mis envíos».',
    anonymous: 'Tu duda lleva tu nombre. Lo que respondas en el formulario, no.',
    send: 'Enviar la duda',
    cancel: 'Cancelar',
    failed: 'No se ha podido enviar la duda. Comprueba tu conexión y vuelve a intentarlo.',
    tooMany: 'Hay demasiadas dudas a la vez. Espera unos minutos y vuelve a intentarlo.',
    over: 'Este formulario ya no admite dudas.',
    sent: 'Duda enviada',
    sentTo: (to: string) => `La respuesta te llegará a ${to}. Mientras, puedes seguir.`,
    sentHere: 'Verás la respuesta aquí y en «Mis envíos». Mientras, puedes seguir.',
    trial: 'Es una prueba: no le ha llegado a nadie.',
    back: 'Volver a donde estabas',
    another: 'Preguntar otra cosa',
    /** What somebody has already asked, where it did it and with what it has sent. */
    mine: 'Tus dudas',
    answeredHere: (total: number): string => (total === 1 ? 'Respuesta a tu duda' : 'Respuestas a tus dudas'),
    waitingHere: (total: number): string =>
      total === 1 ? 'Tu duda, sin responder todavía' : 'Tus dudas, sin responder todavía',
    asked: (when: string) => `Preguntaste (${when})`,
    answer: (when: string) => `Respuesta (${when})`,
    waiting: 'Sin responder todavía',
    answered: 'Respondida',
    closed: 'Cerrada sin respuesta',
    openForm: 'Abrir el formulario',
    seeAll: (total: number) => `Ver todas: ${total}`,
  },
  report: {
    /** At the foot of all the pages of a form. */
    warning: 'No escribas contraseñas en un formulario.',
    link: '¿Parece un engaño?',
    back: 'Volver al formulario',
    title: 'Avisar de este formulario',
    detail: (institution: string) =>
      `Lo revisa quien administra los formularios de ${institution}. Quien lo ha creado no sabrá quién ha avisado.`,
    why: '¿Qué te parece raro?',
    reasons: {
      passwords: 'Pide contraseñas, claves o datos del banco',
      impostor: 'Se hace pasar por otra persona o por un servicio',
      personal: 'Pide datos personales sin decir para qué',
      offensive: 'Es ofensivo o hace daño a alguien',
      other: 'Otra cosa',
    },
    noReason: 'Marca al menos una.',
    details: 'Cuéntanos más',
    detailsHelp: 'Si quieres. No escribas aquí ninguna contraseña.',
    noDetails: 'Cuéntanos qué es.',
    email: 'Tu correo',
    emailHelp: 'Si quieres que podamos preguntarte algo.',
    cancel: 'Cancelar',
    send: 'Avisar',
    failed: 'No se ha podido avisar. Comprueba tu conexión y vuelve a intentarlo.',
    tooMany: 'Hay demasiados avisos a la vez. Espera unos minutos y vuelve a intentarlo.',
    done: {
      title: 'Gracias por avisar',
      detail: 'Lo vamos a revisar. Mientras tanto, no lo rellenes.',
      /** Before and after an address of email. */
      password: ['¿Ya habías escrito tu contraseña?', 'Cámbiala ahora y escribe a', '.'] as [
        string,
        string,
        string,
      ],
    },
  },
  /** For who receives an invitation, and does not want more. */
  noMoreEmails: {
    title: '¿No quieres más correos de este formulario?',
    detail:
      'No te llegarán más invitaciones ni recordatorios. Podrás responder igualmente, y quien te escribió verá que no quieres más.',
    action: 'No quiero más correos',
    failed: 'No se ha podido guardar. Vuelve a intentarlo.',
    done: 'No recibirás más correos de este formulario',
    still: 'Si quieres responder, todavía puedes hacerlo.',
    goToForm: 'Ir al formulario',
    again: 'Volver a recibir correos',
  },
  /** A form, for who cannot answer it. */
  refused: {
    /** While who runs the installation reviews it. */
    suspended: {
      title: 'Ahora no se puede responder',
      detail: (institution: string) =>
        `${institution} está revisando este formulario. Lo hace siempre que alguien avisa, y no quiere decir que tenga nada malo.`,
      later: 'Prueba más tarde.',
      /** Before and after an address of email. */
      laterOrWrite: ['Prueba más tarde o escribe a', '.'] as [string, string],
    },
    /** For good, by who runs the installation. */
    stopped: {
      title: 'Este formulario se ha cerrado',
      detail: (institution: string) => `${institution} lo ha cerrado, y ya no se puede responder.`,
      write: ['Si tienes dudas, escribe a', '.'] as [string, string],
    },
    notYet: {
      title: 'Todavía no se puede responder',
      opens: 'Se abre el',
      closes: 'y se cierra el',
    },
    closed: {
      title: 'Ya no recibe respuestas',
      detail: 'Si crees que todavía deberías poder responder, pregunta a quien te dio la dirección.',
      askContact: 'Si crees que todavía deberías poder responder, escribe al contacto del formulario.',
    },
    signIn: {
      title: 'Entra con tu cuenta para responder',
      named: 'Con tu respuesta se guardará tu nombre.',
      anonymous: 'Tu respuesta será anónima: tu nombre no se guarda con ella.',
      action: 'Entrar',
    },
    /** Nobody answers it: who manages it writes one for each person. */
    delivered: {
      signIn: {
        title: 'Entra con tu cuenta para leer lo tuyo',
        detail: 'Cada persona lee aquí sólo lo que es para ella.',
      },
      received: {
        title: 'Hay algo para ti',
        several: (total: number) => `Hay ${total}, de la última a la primera.`,
        one: (number: string, day: string) => `Número ${number}, del ${day}`,
        read: 'Leerlo',
      },
      nothing: {
        title: 'Todavía no hay nada para ti',
        detail: (account: string, hasContact: boolean) =>
          `Has entrado como ${account}.${hasContact ? ' Si crees que debería haber algo, escribe al contacto del formulario.' : ''}`,
      },
    },
    notAllowed: {
      title: 'No estás entre quienes pueden responder',
      detail: (account: string, hasContact: boolean) =>
        `Has entrado como ${account}.${hasContact ? ' Si crees que deberías poder, escribe al contacto del formulario.' : ''}`,
      action: 'Entrar con otra cuenta',
    },
    full: {
      title: 'Ya no quedan plazas',
      detail: 'Están todas ocupadas. Si queda alguna libre, podrás responder en esta misma dirección.',
    },
    /** Of each option there is already one, and no more are awaited. */
    complete: {
      title: 'Ya han llegado todas las respuestas',
      detail: 'Se esperaba una de cada opción, y están todas.',
    },
    already: {
      title: 'Ya has respondido',
      detail: 'Sólo se admite una respuesta por persona, y ya tenemos la tuya.',
      detailWhen: (when: string, canChange: boolean) =>
        `Enviaste tu respuesta ${when}, y sólo se puede una vez.${canChange ? ' Pero la puedes cambiar.' : ''}`,
      /** Without its name, and with a time limit. */
      elsewhere: {
        title: 'Ya has empezado a responder',
        detail:
          'Sólo se admite una respuesta por persona. Si todavía no la has enviado, sigue en el navegador donde la empezaste.',
      },
      see: 'Ver mi respuesta',
      seeOrChange: 'Ver o cambiar mi respuesta',
    },
  },
}
