/** «A, B y C». */
const list = new Intl.ListFormat('es')
/** «A, B o C». */
const alternatives = new Intl.ListFormat('es', { type: 'disjunction' })

/** The text that people read. It is never written inside the components. */
export const messages = {
  loading: 'Cargando…',
  unanswered: 'Sin responder',
  download: 'Descargar',
  loadError: {
    title: 'No se ha podido cargar la página',
    detail: 'Comprueba tu conexión y vuelve a intentarlo.',
    retry: 'Volver a intentarlo',
  },
  home: {
    name: 'Formularios',
    intro:
      'Aquí encontrarás los formularios y trámites de la universidad, para rellenarlos desde el móvil o el ordenador.',
    manage: '¿Creas o gestionas formularios?',
    goToManage: 'Entra en Mis formularios',
    own: '¿Has respondido con tu cuenta?',
    goToOwn: 'Lo tienes en Mis envíos',
    empty: {
      title: 'Aquí todavía no hay formularios',
      detail: 'Si te han dado la dirección de uno, ábrela tal como te la han dado.',
    },
  },
  notFound: {
    title: 'Esta página no existe',
    detail: 'Puede que la dirección esté mal escrita o que el formulario ya no esté publicado.',
    goHome: 'Ir al inicio',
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
    /** Not everybody sees all of them. */
    atMost: (total: number) => `Hasta ${total} preguntas`,
    /** What appears with an answer. */
    arrivals: {
      block: (title: string | undefined, questions: number) =>
        `Aparece un bloque más${title ? `: ${title}` : ''}, con ${questions === 1 ? 'una pregunta' : `${questions} preguntas`}.`,
      questions: (labels: string[]) =>
        labels.length === 1
          ? `Aparece una pregunta más: ${labels[0]}`
          : `Aparecen ${labels.length} preguntas más: ${list.format(labels)}`,
    },
    required: 'obligatoria',
    requiredNote: 'son obligatorias.',
    requiredNoteStart: 'Las preguntas con',
    chooseOne: 'Elige una opción',
    which: 'Escribe cuál',
    clear: 'Desmarcar',
    alone: 'Al marcarla se quitan las demás',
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
    saved: 'Guardado',
    savedDetail: (time: string) => `en este navegador ${time}`,
    notSaved: 'Sin guardar.',
    notSavedDetail: 'Este navegador no deja guardar lo que escribes: si cierras la página, se pierde.',
    responsible: 'Responsable',
    audience: 'A quién va dirigido',
    contact: 'Contacto',
    closes: 'Se puede enviar hasta el',
    erase: 'Borrar lo que he escrito',
    confirmErase: '¿Borrar todo lo que has escrito en este formulario? No se puede recuperar.',
    /** With a time limit. */
    time: {
      left: (isOne: boolean) => (isOne ? 'Te queda' : 'Te quedan'),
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
    },
  },
  /** Before beginning, with a time limit. */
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
  /** To change what was sent. */
  change: {
    start: 'Estás cambiando tu respuesta',
    until: (when: string) => `Hasta que pulses «Enviar», vale la que enviaste ${when}.`,
    isNewVersion: 'El formulario ha cambiado desde entonces: repásalo entero.',
    leave: 'Dejarla como estaba',
    confirmLeave: '¿Dejar tu respuesta como estaba? Se pierde lo que has escrito ahora.',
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
  own: {
    title: 'Mis envíos',
    columns: {
      form: 'Formulario',
      number: 'Número',
      when: 'Enviado',
      changes: 'Cambios',
      actions: 'Qué puedes hacer',
    },
    sent: 'Enviado: ',
    changes: {
      never: 'No se puede cambiar',
      open: 'Se puede cambiar',
      over: 'Ya no se puede cambiar',
      until: (when: string) => `Se puede cambiar hasta ${when}`,
    },
    see: 'Ver',
    change: 'Cambiar',
    changeWhat: (title: string, number: string) => `Cambiar ${title}, ${number}`,
    changedAt: (when: string) => `Cambiada el ${when}`,
    changeUntil: (when: string) => `Puedes cambiarla hasta ${when}.`,
    justChanged: 'Hemos recibido los cambios. Esta es ahora tu respuesta.',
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
  },
  manage: {
    navigation: 'Principal',
    myForms: 'Mis formularios',
    signOut: 'Salir',
    signInFailed: {
      title: 'No se ha podido entrar',
      detail: 'Puede que hayas tardado demasiado, o que el servicio de cuentas no responda en este momento.',
      retry: 'Volver a intentarlo',
    },
  },
  myForms: {
    columns: {
      title: 'Formulario',
      address: 'Dirección',
      state: 'Estado',
      submissions: 'Respuestas',
      last: 'La última',
      owner: 'De quién es',
      actions: 'Qué puedes hacer',
    },
    submissions: (total: number) => (total === 1 ? ' respuesta' : ' respuestas'),
    last: 'Última: ',
    create: 'Crear formulario',
    untitled: 'Formulario sin título',
    own: 'Tuyo',
    of: (owner: string) => `De ${owner}`,
    seeSubmissions: 'Ver respuestas',
    submissionsOf: (title: string) => `Ver respuestas de ${title}`,
    open: 'Abrir',
    openWhat: (title: string) => `Abrir ${title}`,
    edit: 'Editar',
    editWhat: (title: string) => `Editar ${title}`,
    empty: {
      title: 'Todavía no tienes formularios',
      creator: 'Aquí estarán los que crees y los que otras personas compartan contigo.',
      viewer: 'Aquí estarán los que otras personas compartan contigo.',
    },
  },
  managedForm: {
    states: {
      draft: 'Borrador',
      scheduled: 'Programado',
      open: 'Recibe respuestas',
      closed: 'Cerrado',
    },
    navigation: 'Este formulario',
    edit: 'Editar',
    preview: 'Vista previa',
    submissions: 'Respuestas',
    members: 'Personas',
    settings: 'Ajustes',
    open: 'Abrir el formulario',
    newTab: '(en otra pestaña)',
    notShared: {
      title: 'No puedes ver esta página',
      detail: (email: string) =>
        `Has entrado como ${email}, y esto no se ha compartido contigo. Pídeselo a quien creó el formulario o, si tienes otra cuenta, sal y entra con ella.`,
    },
    goToMyForms: 'Ir a mis formularios',
  },
  submissions: {
    files: (total: number) => `${total} ficheros`,
    count: (found: number, total: number, isSearch: boolean) => {
      const all = `${total.toLocaleString('es-ES')} ${total === 1 ? 'respuesta' : 'respuestas'}`
      return isSearch ? `${found.toLocaleString('es-ES')} de ${all}` : all
    },
    search: 'Buscar en las respuestas',
    number: 'Número',
    date: 'Fecha',
    changedAt: 'Cambiada',
    neverChanged: 'No se ha cambiado',
    personName: 'Enviado por',
    personEmail: 'Correo de la cuenta',
    nobody: 'No se sabe',
    sort: 'Ordenar',
    newest: 'Las más recientes primero',
    oldest: 'Las más antiguas primero',
    by: (label: string) => `Por «${label}»`,
    byReversed: (label: string) => `Por «${label}», al revés`,
    download: 'Descargar',
    downloadAll: (total: number) =>
      total === 1
        ? 'La única respuesta.'
        : `Las ${total.toLocaleString('es-ES')} respuestas, no sólo las de esta página.`,
    downloadFound: (found: number) =>
      found === 1 ? 'La respuesta encontrada.' : `Las ${found.toLocaleString('es-ES')} encontradas.`,
    attached: 'Los ficheros',
    formats: { xlsx: 'Hoja de cálculo', csv: 'Texto separado por comas', json: 'Datos para programas' },
    pages: 'Páginas',
    range: (first: number, last: number, found: number) =>
      `${first.toLocaleString('es-ES')}–${last.toLocaleString('es-ES')} de ${found.toLocaleString('es-ES')}`,
    previous: 'Anterior',
    next: 'Siguiente',
    draft: {
      title: 'Todavía no se puede responder',
      detail: 'Este formulario es un borrador. Cuando se publique, aquí estarán sus respuestas.',
      edit: 'Seguir editándolo',
    },
    none: {
      title: 'Todavía no ha llegado ninguna respuesta',
      detail: 'Comparte la dirección del formulario con quien tenga que rellenarlo.',
      address: 'Dirección del formulario',
      copy: 'Copiar',
      copied: 'Copiada',
    },
    notFound: {
      title: (search: string) => `Ninguna respuesta contiene «${search}»`,
      detail: 'Comprueba cómo está escrito o prueba con menos palabras.',
      clear: 'Quitar la búsqueda',
    },
  },
  submission: {
    title: (number: string) => `Respuesta ${number}`,
    by: 'Enviado por',
    back: 'Volver a las respuestas',
    backToSearch: (search: string) => `Volver a la búsqueda «${search}»`,
    isTimeOver: 'Se envió sola al acabarse el tiempo: puede que falten respuestas obligatorias.',
    others: 'Otras respuestas',
    place: (position: number, found: number) =>
      `${position.toLocaleString('es-ES')} de ${found.toLocaleString('es-ES')}`,
    print: 'Imprimir',
    notFound: {
      title: 'Esa respuesta no existe',
      detail: 'Puede que el número esté mal escrito.',
      goBack: 'Ver todas las respuestas',
    },
  },
  members: {
    title: 'Quién puede ver las respuestas',
    detail: 'Las ven y las descargan. No pueden cambiar el formulario ni añadir a nadie.',
    notices:
      'Marca a quién avisar por correo cuando lleguen respuestas. Será un correo cada cuarto de hora, como mucho, con un enlace y sin lo que han respondido.',
    noEmail:
      'No se puede avisar por correo de las respuestas nuevas: falta un servidor de correo, que pone quien administra Kadu Forms.',
    notify: 'Avisar por correo',
    notifyWhen: 'Podrás avisarle cuando entre',
    notChecked: { you: 'Falta comprobar tu correo', other: 'Falta comprobar su correo' },
    owner: 'Lo creaste tú',
    invited: 'Aún no ha entrado',
    remove: 'Quitar',
    who: (who: string) => ` a ${who}`,
    email: 'Añadir a alguien por su correo',
    add: 'Añadir',
    notAnEmail: 'Escribe un correo completo, como nombre@example.org.',
    alreadyThere: (who: string) => `${who} ya está en la lista.`,
    added: (who: string) => `${who} ya puede ver las respuestas. No le llega ningún aviso: díselo tú.`,
    invitedNow: (who: string) =>
      `${who} podrá ver las respuestas cuando entre con ese correo. No le llega ningún aviso: díselo tú.`,
    removed: (who: string) => `${who} ya no puede ver las respuestas.`,
    undo: 'Deshacer',
    failed: 'No se ha podido guardar el cambio. Comprueba tu conexión y vuelve a intentarlo.',
  },
  /** A form, for who cannot answer it. */
  refused: {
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
    notAllowed: {
      title: 'No estás entre quienes pueden responder',
      detail: (account: string, hasContact: boolean) =>
        `Has entrado como ${account}.${hasContact ? ' Si crees que deberías poder, escribe al contacto del formulario.' : ''}`,
      action: 'Entrar con otra cuenta',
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
  preview: {
    title: 'Vista previa',
    seeAs: 'Verlo como en',
    computer: 'Ordenador',
    phone: 'Móvil',
    note: 'Es una prueba: nada de lo que escribas se envía ni se guarda.',
    frame: (form: string) => `${form}, vista previa`,
  },
  publish: {
    publish: 'Publicar',
    publishing: 'Publicando…',
    publishVersion: (version: number) => `Publicar la versión ${version}`,
    firstTime: (address: string, who: 'anyone' | 'account' | 'list') =>
      `${{ anyone: 'Quien tenga la dirección podrá responder:', account: 'Quien entre con su cuenta podrá responder, en la dirección', list: 'Quien esté en la lista podrá responder, en la dirección' }[who]} ${address}. Después lo podrás seguir cambiando: hasta que no vuelvas a publicar, nadie lo verá.`,
    replaces: (version: number, when: string) =>
      `Sustituye a la versión ${version}, publicada ${when}. La dirección es la misma.`,
    toCorrect: (total: number) =>
      total === 1
        ? 'Hay una cosa que corregir antes de publicar'
        : `Hay ${total} cosas que corregir antes de publicar`,
    toCorrectDetail: 'Pulsa cada una para ir a su sitio.',
    meanwhile: (version: number) => `Mientras, sigue publicada la versión ${version}.`,
    changedElsewhere:
      'No se ha publicado: lo has cambiado en otra ventana. Aquí tienes cómo está ahora. Míralo y vuelve a pulsar.',
    failed: 'No se ha podido publicar. Comprueba tu conexión y vuelve a intentarlo.',
    done: {
      title: (version: number) => `Publicada la versión ${version}`,
      open: 'Ya se puede responder. Comparte la dirección con quien tenga que hacerlo.',
      scheduled: 'Todavía no se puede responder, pero ya puedes compartir la dirección.',
      closed: 'El formulario está cerrado. Para que se pueda responder, ábrelo en Ajustes.',
    },
    nothingNew: {
      title: (version: number) => `La versión ${version} está publicada`,
      detail: (when: string) => `Se publicó ${when}. No hay cambios nuevos que publicar.`,
    },
    mistakes: {
      wholeForm: 'Todo el formulario',
      page: (title: string) => `Página «${title}»`,
      pageNumber: (number: number) => `Página ${number}`,
      inPage: (page: string, question: string) => `${page}, «${question}»`,
      block: (title: string) => `bloque «${title}»`,
      ofForm: { title: 'No tiene título', empty: 'No tiene ninguna pregunta' },
      ofPage: { title: 'Le falta el título', empty: 'No tiene ninguna pregunta' },
      noImageText: 'No dice qué se ve en su imagen',
      ofBranches: {
        'no-source': 'Depende de una pregunta que ya no existe',
        'source-not-before': 'Depende de una pregunta que está después',
        'source-moves': 'Depende de una pregunta que cambia de sitio',
        'no-answers': 'No dice con qué respuestas aparece',
        'unknown-answer': 'Depende de una respuesta que ya no existe',
        'no-target': 'Va a una página que ya no existe',
        'target-not-after': 'Va a una página que está antes',
        'two-deciders': 'En su página ya hay otra pregunta que decide a dónde se va',
        unreachable: 'Nadie puede llegar a esta página',
      },
      ofQuestion: {
        'no-text': 'Le falta el texto',
        'greater-than': 'El mínimo es mayor que el máximo',
        'more-than-options': 'Pide marcar más opciones de las que tiene',
        dates: 'La primera fecha es posterior a la última',
        'too-many-options': 'Tiene más de siete opciones, y no caben',
        'no-files': 'Pide un fichero, y aquí no se pueden adjuntar',
      },
      ofOptions: {
        none: 'No tiene opciones',
        blank: 'Una de sus opciones no tiene texto',
        repeated: (option: string) => `La opción «${option}» está repetida`,
      },
      ofRows: {
        none: 'No tiene filas',
        blank: 'Una de sus filas no tiene texto',
        repeated: (row: string) => `La fila «${row}» está repetida`,
      },
    },
    changes: {
      title: 'Qué cambia',
      added: 'Nueva',
      addedDetail: 'saldrá sin responder en las respuestas que ya tienes.',
      changed: 'Cambia',
      removed: 'Se quita',
      removedDetail: 'Lo que ya te respondieron se conserva.',
      label: (before: string) => `antes decía «${before}»`,
      required: 'ahora es obligatoria',
      notRequired: 'ya no es obligatoria',
      help: 'cambia su ayuda',
      image: 'cambia su imagen',
      rest: 'cambia lo que se puede responder',
      branches: 'cambia cuándo aparece o a dónde lleva',
      options: {
        added: (total: number, first: string) =>
          total === 1 ? `tiene una opción más, «${first}»` : `tiene ${total} opciones más`,
        removed: (total: number, first: string) =>
          total === 1 ? `ya no tiene la opción «${first}»` : `tiene ${total} opciones menos`,
        other: 'cambian sus opciones',
      },
      outside: {
        card: 'Los datos del formulario',
        parts: 'Los títulos, los textos, el orden o cuándo aparecen sus páginas y bloques',
        order: 'El orden de las preguntas',
      },
      kept: (submissions: number) =>
        submissions === 1
          ? 'La respuesta que ya ha llegado se queda como está.'
          : `Las ${submissions.toLocaleString('es-ES')} respuestas que ya han llegado se quedan como están. Nadie tiene que volver a responder.`,
    },
    answering: {
      title: 'Ajustes',
      anyone: 'Responde cualquiera que tenga la dirección.',
      account: (isAnonymous: boolean, isOnce: boolean) =>
        `Responde quien entre con su cuenta${isOnce ? ', una vez' : ''}. ${isAnonymous ? 'Las respuestas son anónimas.' : 'Se guarda quién es.'}`,
      list: (isAnonymous: boolean, isOnce: boolean) =>
        `Responden sólo las personas y grupos de la lista${isOnce ? ', una vez' : ''}. ${isAnonymous ? 'Las respuestas son anónimas.' : 'Se guarda quién es.'}`,
      emptyList: 'La lista está vacía: ahora no puede responder nadie.',
      listed: 'Sale en la página de inicio.',
      notListed: 'No sale en la página de inicio.',
      change: 'Cambiar los ajustes',
      notified: (people: number) =>
        people === 0
          ? 'Nadie recibe avisos por correo.'
          : people === 1
            ? 'Se avisa por correo a una persona.'
            : `Se avisa por correo a ${people} personas.`,
      choose: 'Elegir a quién',
      changeNotified: 'Cambiar',
    },
    file: {
      title: 'La definición, en un fichero',
      detail:
        'Las páginas y las preguntas, con sus imágenes y sin respuestas. Sirve para guardarla o para crear otro formulario.',
      download: 'Descargar la definición',
      failed: 'No se ha podido descargar. Comprueba tu conexión y vuelve a intentarlo.',
    },
  },
  settings: {
    title: 'Ajustes',
    detail: 'Lo que cambies aquí vale al momento, sin publicar.',
    failed: 'No se ha podido cambiar. Comprueba tu conexión y vuelve a intentarlo.',
    who: {
      title: 'Quién puede responder',
      anyone: { name: 'Cualquiera que tenga la dirección', detail: 'Sin entrar con ninguna cuenta' },
      account: { name: 'Quien entre con su cuenta', detail: 'Se guarda quién responde, y se le dice' },
      list: { name: 'Sólo las personas y grupos que digas', detail: 'También entran con su cuenta' },
      once: 'Una respuesta por persona',
      onceAnonymous: 'Si son anónimas, cuenta desde que lo marcas',
      anonymous: 'Respuestas anónimas',
      anonymousDetail: 'No se guarda quién responde, y se le dice antes de empezar',
      anonymousLater: 'No se guarda quién responde. Las que tenían nombre lo conservan',
      changes: 'Se puede cambiar lo enviado',
      changesDetail: 'Mientras el formulario reciba respuestas',
      noChanges: 'Con respuestas anónimas no se puede: no se sabe cuál es de cada persona',
      noChangesInTime: 'Con un tiempo máximo no se puede: se podría seguir después',
    },
    when: {
      title: 'Cuándo',
      draft: 'Se podrá responder cuando lo publiques.',
      open: 'Hasta que lo cierres.',
      willOpen: (opens: string, closes?: string) =>
        `Se abrirá ${opens}${closes ? ` y se cerrará ${closes}` : ''}.`,
      willClose: (closes: string) => `Se cerrará ${closes}.`,
      isLate: 'La fecha de cierre ya ha pasado.',
      closed: 'Quien entre verá que ya no se puede responder.',
      change: {
        scheduled: 'Empezar a recibir respuestas',
        open: 'Dejar de recibir respuestas',
        closed: 'Volver a recibir respuestas',
      },
      opensAt: 'Se abre',
      closesAt: 'Se cierra',
      datesHelp: 'Fecha y hora. Lo que dejes vacío lo haces tú con el botón.',
      wrong: 'No se han guardado: se tiene que cerrar después de abrirse.',
      timeLimit: 'Tiempo máximo para responder, en minutos',
      timeLimitHelp: 'Vacío, sin límite. Al acabarse, se envía lo que se haya respondido.',
      message: 'Mensaje para cuando esté cerrado',
      messageHelp: 'Se lee debajo de «Ya no recibe respuestas».',
    },
    finish: {
      title: 'Al terminar',
      message: 'Mensaje al terminar',
      messageHelp: 'Se lee debajo de «Hemos recibido tu respuesta».',
      another: 'Ofrecer enviar otra respuesta',
      notAnother: 'Con una respuesta por persona no se puede',
      copy: 'Enviar una copia por correo',
      copyDetail: 'A quien responde, con lo que ha escrito',
      noEmail: 'No se puede: aquí no se envían correos',
      noAccount: 'Sólo si se responde con la cuenta: es de donde sale la dirección',
      anonymous: 'Con respuestas anónimas no se puede',
    },
    home: {
      title: 'Página de inicio',
      show: 'Que salga en la página de inicio',
      detail: 'Cualquiera que entre verá su título y su resumen, mientras reciba respuestas',
      limited: 'Sólo lo verá ahí quien esté en la lista, después de entrar',
    },
    allowlist: {
      title: 'En la lista',
      count: (groups: number, people: number) =>
        [
          groups > 0 && (groups === 1 ? '1 grupo' : `${groups.toLocaleString('es-ES')} grupos`),
          people > 0 && (people === 1 ? '1 persona' : `${people.toLocaleString('es-ES')} personas`),
        ]
          .filter(Boolean)
          .join(' y '),
      empty: 'Está vacía: ahora no puede responder nadie.',
      search: 'Buscar en la lista',
      found: (total: number) =>
        total === 1 ? '1 en la lista' : `${total.toLocaleString('es-ES')} en la lista`,
      nobody: 'No hay nadie con ese nombre ni ese correo.',
      rest: (total: number) =>
        total === 1 ? 'Ver la que falta' : `Ver las ${total.toLocaleString('es-ES')} que faltan`,
      group: 'Grupo',
      unknownGroup: 'Grupo. Aún no ha entrado nadie',
      removed: (who: string) => `${who} ya no está en la lista.`,
      failed: 'No se ha podido guardar el cambio. Comprueba tu conexión y vuelve a intentarlo.',
      people: {
        label: 'Añadir personas por su correo',
        help: 'Puedes pegar muchos a la vez.',
        wrong: (pieces: string[]) => {
          const some = pieces.slice(0, 3).map((piece) => `«${piece.slice(0, 60)}»`)
          const rest = pieces.length - some.length
          return `No se ha añadido a nadie. ${pieces.length === 1 ? 'Esto no es un correo' : 'Esto no son correos'}: ${some.join(', ')}${rest > 0 ? ` y ${rest} más` : ''}.`
        },
        tooMany: (total: number, most: number) =>
          `Hay ${total.toLocaleString('es-ES')} correos. Añade como mucho ${most.toLocaleString('es-ES')} cada vez.`,
        added: (total: number) =>
          total === 0
            ? 'Ya estaban en la lista.'
            : total === 1
              ? 'Una persona más en la lista. No le llega ningún aviso: díselo tú.'
              : `${total.toLocaleString('es-ES')} personas más en la lista. No les llega ningún aviso: díselo tú.`,
      },
      groups: {
        label: 'Añadir un grupo',
        help: 'Elige uno o escribe su nombre. Sólo salen los grupos de quienes ya han entrado.',
        missing: 'Elige un grupo, o escribe su nombre.',
        added: (total: number) => (total === 0 ? 'Ya estaba en la lista.' : 'Un grupo más en la lista.'),
      },
    },
  },
  newForm: {
    title: 'Crear formulario',
    name: 'Título',
    nameHelp: 'Es lo primero que se lee. Podrás cambiarlo.',
    missing: 'Escribe un título.',
    create: 'Crear',
    creating: 'Creando…',
    cancel: 'Cancelar',
    failed: 'No se ha podido crear. Comprueba tu conexión y vuelve a intentarlo.',
    start: 'Punto de partida',
    starts: {
      blank: { name: 'En blanco', detail: 'Una página, sin preguntas' },
      copy: { name: 'Una copia de otro formulario tuyo', detail: 'Con sus páginas y sus preguntas' },
      file: { name: 'Un fichero', detail: 'Con la definición de un formulario' },
    },
    copy: {
      which: 'Qué formulario',
      help: 'Se copian las páginas y las preguntas, no las respuestas ni los ajustes.',
    },
    file: {
      which: 'Qué fichero',
      help: 'El que se descarga en «Publicar», de este Kadu Forms o de otro.',
      missing: 'Elige un fichero.',
      notJson: 'Ese fichero no es la definición de un formulario, o le falta un trozo.',
      other: 'Ese fichero no es la definición de un formulario.',
      wrong: 'Esa definición tiene algo mal escrito.',
      image: 'Una de sus imágenes no se puede abrir, o pesa más de 5 MB.',
      more: (total: number) => (total === 1 ? 'Y una cosa más.' : `Y ${total} cosas más.`),
    },
    notAllowed: {
      title: 'No puedes crear formularios',
      detail:
        'En tu universidad sólo puede hacerlo quien tiene permiso. Pídeselo a quien se ocupa de Kadu Forms y, cuando lo tengas, sal y vuelve a entrar.',
    },
  },
  edit: {
    title: 'Editar',
    saving: 'Guardando…',
    saved: 'Guardado',
    failed: 'No se ha podido guardar',
    retry: 'Reintentar',
    leave: 'Lo último que has cambiado no está guardado. ¿Salir y perderlo?',
    history: 'Deshacer y rehacer',
    undo: 'Deshacer',
    redo: 'Rehacer',
    undone: 'Deshecho.',
    redone: 'Rehecho.',
    signedOut: {
      title: 'Tu sesión ha terminado.',
      detail: 'Entra en otra pestaña, vuelve a esta y pulsa «Reintentar». Lo que has cambiado sigue aquí.',
      signIn: 'Entrar en otra pestaña',
    },
    conflict: {
      title: (when: string) => `Lo has cambiado en otra ventana ${when}.`,
      detail: 'Lo que has cambiado en esta desde entonces no se ha guardado. Elige con qué sigues.',
      takeTheirs: 'Con lo de la otra ventana',
      keepMine: 'Con lo de esta',
    },
    narrow: {
      title: 'Para editar hace falta una pantalla más ancha',
      detail: 'Ábrelo en un ordenador.',
      seeSubmissions: 'Ver respuestas',
    },
    parts: 'Partes del formulario',
    formData: 'Datos del formulario',
    questions: (total: number) => (total === 1 ? 'pregunta' : 'preguntas'),
    shuffled: 'En orden aleatorio',
    addPage: 'Añadir página',
    addBlock: 'Añadir bloque',
    addQuestion: 'Añadir pregunta',
    addQuestionAfter: (question: string) => `después de «${question}»`,
    addQuestionTo: (block: string) => `al final de «${block}»`,
    first: { title: 'Añade la primera pregunta', detail: '¿Qué quieres que te respondan?' },
    page: 'Página',
    block: 'Bloque',
    /** While they have no text. */
    untitled: {
      form: 'Formulario sin título',
      page: 'Página sin título',
      block: 'Bloque sin título',
      question: 'Pregunta sin texto',
      option: 'Opción sin texto',
      row: 'Fila sin texto',
    },
    /** What only appears with an answer, and where each page goes. */
    branches: {
      onlyIf: 'Sólo si',
      is: 'es',
      has: 'incluye',
      either: (answers: string[]) => alternatives.format(answers),
      fromTo: (first: string, last: string) => `de ${first} a ${last}`,
      condition: 'Aparece sólo si…',
      noSources: 'Antes no hay ninguna pregunta con respuestas para elegir',
      source: 'La pregunta',
      chooseSource: 'Elige una pregunta',
      sourceGone: 'La que había ya no existe, o está después. Elige otra, o quita la marca.',
      halfDone: 'Falta decir con qué respuestas aparece',
      answers: 'tiene una de estas respuestas',
      conditionHelp: 'Si no aparece, no se pregunta ni se envía.',
      end: 'Terminar',
      noPage: 'Una página que ya no existe',
      whenEnds: 'Al acabar, ir a',
      nextPage: 'La página siguiente',
      endHelp: 'Terminar lleva a revisar y enviar.',
      endDepends: 'Al acabar, según',
      endGoes: 'Al acabar, va a',
      endDiffers: 'Al acabar no siempre va a la siguiente',
      otherwise: 'Lo demás',
      except: 'Salvo según',
      outcomes: 'Según la respuesta',
      changes: 'Cambia algo',
      changesNothing: 'Siempre igual',
      withAnswer: 'Con esta respuesta',
      atTheEnd: 'Al acabar la página',
      atTheEndWith: (answer: string) => `Al acabar la página, con «${answer}»`,
      goOn: 'Seguir',
      appears: (total: number) => (total === 1 ? 'Aparece' : 'Aparecen'),
      and: ' y ',
      outcomesHelp: 'Para que algo aparezca con una respuesta, elígelo y marca «Aparece sólo si…».',
      otherDecides: 'A dónde se va al acabar esta página lo decide',
    },
    bar: {
      what: (name: string) => `Qué hacer con «${name}»`,
      properties: 'Ir a sus propiedades',
      up: 'Subir',
      down: 'Bajar',
      duplicate: 'Duplicar',
      remove: 'Eliminar',
    },
    /** For who does not see how the page changes. */
    done: {
      moved: (name: string, position: number, total: number) => `«${name}» es ahora ${position} de ${total}.`,
      movedInto: (name: string, into: string) => `«${name}» está ahora en «${into}».`,
      duplicated: (name: string) => `Duplicado «${name}».`,
      removed: (name: string) => `Eliminado «${name}». Se puede deshacer.`,
    },
    types: {
      text: { name: 'Texto', hint: 'Una línea o varias', title: 'Pregunta de texto' },
      number: { name: 'Número', hint: 'Con mínimo y máximo', title: 'Pregunta de número' },
      date: { name: 'Fecha', hint: 'Un día del calendario', title: 'Pregunta de fecha' },
      email: { name: 'Correo', hint: 'Una dirección de correo', title: 'Pregunta de correo' },
      choice: { name: 'Una opción', hint: 'De una lista, sólo una', title: 'Pregunta de una opción' },
      choices: {
        name: 'Varias opciones',
        hint: 'De una lista, las que quiera',
        title: 'Pregunta de varias opciones',
      },
      'yes-no': { name: 'Sí o no', hint: 'Una de las dos', title: 'Pregunta de sí o no' },
      rating: {
        name: 'Valoración',
        hint: 'Con estrellas, corazones o números',
        title: 'Pregunta de valoración',
      },
      nps: { name: 'Recomendación', hint: 'Del 0 al 10', title: 'Pregunta de recomendación' },
      matrix: {
        name: 'Escala por filas',
        hint: 'Varias frases, las mismas opciones',
        title: 'Pregunta de escala por filas',
      },
      ranking: { name: 'Ordenar', hint: 'Una lista, por preferencia', title: 'Pregunta de ordenar' },
      file: { name: 'Fichero', hint: 'Un PDF, una foto…', title: 'Pregunta de fichero' },
    },
    properties: {
      back: 'Volver al formulario',
      title: 'Título',
      description: 'Descripción',
      where: 'Está en',
      pageNumber: (number: number, title: string) => `${number}. ${title}`,
      image: {
        title: 'Imagen',
        add: 'Añadir imagen',
        change: 'Cambiar',
        remove: 'Quitar',
        cancel: 'Cancelar',
        addIt: 'Añadir una imagen',
        changeIt: 'Cambiar la imagen',
        addTo: (option: string) => `Añadir una imagen a «${option}»`,
        ofOption: (option: string) => `Imagen de «${option}»`,
        sending: (percentage: number) => `Subiendo, ${percentage} %`,
        sendingWhat: (name: string) => `Subiendo «${name}»`,
        measures: (width: number, height: number) => `${width} × ${height}`,
        pixels: 'píxeles',
        alt: 'Qué se ve',
        altHelp: 'Se le lee en voz alta a quien no puede verla.',
        optionAltHelp: (option: string) =>
          `Se lee después de «${option}». Vacío si no añade nada a ese nombre.`,
        decorative: 'Es sólo un adorno',
        decorativeHelp: 'No hace falta verla para responder',
        size: 'Tamaño',
        small: 'Pequeña',
        wide: 'A lo ancho',
        problems: {
          other: 'Aquí sólo valen imágenes JPG, PNG y WebP.',
          broken: 'Esa imagen no se puede abrir. Puede que le falte un trozo.',
          heavy: 'Pesa demasiado. Prueba con otra más pequeña.',
          tooMany: 'Has subido muchas en poco tiempo. Espera unos minutos.',
          failed: 'No se ha podido subir. Comprueba tu conexión y vuelve a intentarlo.',
        },
      },
      form: {
        address: 'Dirección',
        addressHelp: (host: string) => `Lo que va detrás de ${host}/`,
        addressOpen: 'Si la cambias, la de antes seguirá llevando a él.',
        addressTaken: 'Ya la tiene otro formulario. Prueba con otra.',
        addressReserved: 'Esa la usa Kadu Forms. Prueba con otra.',
        addressFailed: 'No se ha podido cambiar. Comprueba tu conexión y vuelve a intentarlo.',
        summary: 'Resumen',
        summaryHelp: 'Una frase, la que sale en la lista de formularios.',
        descriptionHelp: 'Se lee al empezar a rellenarlo.',
        responsibleHelp: 'La unidad que lo gestiona.',
        contactHelp: 'Un correo o un teléfono para las dudas.',
        numbered: 'Preguntas numeradas',
        numberedHelp: 'Los números cambian solos al mover una',
        hideSteps: 'Ocultar los pasos',
        hideStepsHelp: 'Quien responde no ve qué páginas hay, sólo cuántas preguntas',
        noSteps: 'Con una sola página no hay pasos',
      },
      page: {
        titleHelp: 'Es también el nombre del paso.',
        onlyTitleHelp: 'Con una sola página, se puede dejar en blanco.',
        descriptionHelp: 'Sale debajo del título, antes del primer bloque.',
      },
      block: {
        descriptionHelp: 'Sale debajo del título, antes de las preguntas.',
        shuffle: 'Preguntas en orden aleatorio',
        shuffleHelp: 'Cada persona las ve en un orden distinto',
      },
      question: {
        label: 'Pregunta',
        help: 'Ayuda',
        required: 'Obligatoria',
        fixed: 'Siempre en su sitio',
        fixedHelp: 'Las demás de su bloque cambian de orden',
        message: 'Mensaje propio',
        messageHelp: 'Lo que se lee al pasarse de un límite. Vacío, se explica cuál es.',
        answer: 'Respuesta',
        oneLine: 'Una línea',
        severalLines: 'Varias líneas',
        min: 'Mínimo',
        max: 'Máximo',
        lengthHelp: 'De caracteres. Vacíos, sin límite.',
        numberHelp: 'Vacíos, vale cualquier número.',
        decimals: 'Decimales',
        decimalsHelp: 'Cuántos se admiten. Vacío, ninguno.',
        from: 'Desde',
        to: 'Hasta',
        dateHelp: 'Vacíos, vale cualquier día.',
        show: 'Se ven',
        atSight: 'Todas',
        dropdown: 'Al desplegar',
        atLeast: 'Como mínimo',
        atMost: 'Como máximo',
        choicesHelp: 'Cuántas se pueden marcar. Vacíos, las que se quiera.',
        options: {
          id: 'options',
          title: 'Opciones',
          one: (number: number) => `Opción ${number}`,
          add: 'Añadir opción',
        },
        rows: {
          id: 'rows',
          title: 'Filas',
          one: (number: number) => `Fila ${number}`,
          add: 'Añadir fila',
        },
        columnsHelp: (most: number) => `Caben ${most} como máximo. Son las mismas en todas las filas.`,
        rankingHelp: 'Salen en este orden hasta que cada persona las ordena.',
        rankingShuffledHelp: 'Cada persona las encuentra en un orden distinto, y las ordena.',
        optionsHelp: 'Pega una lista para añadir varias a la vez.',
        optionDescription: (number: number) => `Descripción de la opción ${number}`,
        optionDescriptionHint: 'Descripción, si hace falta',
        atTheEnd: {
          other: 'Otro',
          all: 'Todas las anteriores',
          none: 'Ninguna de las anteriores',
        },
        add: (label: string) => `Añadir «${label}»`,
        otherHelp: 'Con un hueco para escribir cuál',
        aboveHelp: 'No se puede marcar junto con otra',
        shuffleOptions: 'Opciones en orden aleatorio',
        file: {
          notHere:
            'Aquí no se pueden adjuntar ficheros, y con esta pregunta el formulario no se puede publicar. Lo activa quien administra Kadu Forms.',
          most: 'Cuántos, como máximo',
          kinds: 'De qué tipo',
          names: {
            pdf: { name: 'PDF', detail: undefined },
            document: { name: 'Documentos de texto', detail: 'Word, OpenDocument, RTF y TXT' },
            sheet: { name: 'Hojas de cálculo', detail: 'Excel, OpenDocument y CSV' },
            slides: { name: 'Presentaciones', detail: 'PowerPoint y OpenDocument' },
            image: { name: 'Imágenes', detail: 'JPG, PNG, HEIC… También fotos del móvil' },
            audio: { name: 'Audio', detail: 'MP3, M4A, WAV, OGG…' },
            video: { name: 'Vídeo', detail: 'MP4, MOV, WebM… Suelen pesar mucho' },
            archive: { name: 'Comprimidos', detail: 'ZIP, 7z, RAR…' },
          },
          any: 'Cualquiera',
          anyDetail: 'Menos programas. Al marcarla se quitan las demás',
          size: 'Tamaño máximo de cada uno',
          sizeHelp: (limit: number) => `Aquí no puede pasar de ${limit} MB.`,
        },
        levels: 'Niveles',
        symbol: 'Dibujo',
        symbols: { star: 'Estrellas', heart: 'Corazones', number: 'Números' },
        end: (level: number) => `El ${level} es`,
        endsHelp: 'Se lee debajo de cada extremo. Puedes dejarlo vacío.',
        shuffleOptionsHelp: 'Cada persona las ve en un orden distinto',
      },
      notANumber: 'Escribe un número.',
      notAWholeNumber: 'Escribe un número sin decimales.',
      between: (min: string, max: string) => `Tiene que estar entre ${min} y ${max}.`,
      atLeast: (min: string) => `El mínimo es ${min}.`,
    },
  },
  madeWith: 'Hecho con Kadu Forms, software libre.',
}
