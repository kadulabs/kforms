/** The text that people read. It is never written inside the components. */
export const messages = {
  loading: 'Cargando…',
  unanswered: 'Sin responder',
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
    empty: {
      title: 'Todavía no hay formularios publicados',
      detail: 'Cuando se publique el primero, aparecerá en esta página.',
    },
  },
  notFound: {
    title: 'Esta página no existe',
    detail: 'Puede que la dirección esté mal escrita o que el formulario ya no esté publicado.',
    goHome: 'Ir al inicio',
  },
  fill: {
    step: (step: number, total: number) => `Paso ${step} de ${total}`,
    steps: 'Pasos del formulario',
    done: 'completo',
    questions: 'Preguntas',
    total: (total: number) => (total === 1 ? 'Una pregunta' : `${total} preguntas`),
    required: 'obligatoria',
    requiredNote: 'son obligatorias.',
    requiredNoteStart: 'Las preguntas con',
    chooseOne: 'Elige una opción',
    which: 'Escribe cuál',
    clear: 'Desmarcar',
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
    erase: 'Borrar lo que he escrito',
    confirmErase: '¿Borrar todo lo que has escrito en este formulario? No se puede recuperar.',
  },
  review: {
    title: 'Revisar y enviar',
    note: 'Todavía no se ha enviado nada.',
    change: 'Cambiar',
    changeWhat: (page: string) => `Cambiar «${page}»`,
  },
  send: {
    send: 'Enviar',
    sending: 'Enviando…',
    problems: {
      failed: {
        title: 'No se ha podido enviar',
        detail: 'Lo que has escrito sigue aquí. Comprueba tu conexión y vuelve a pulsar «Enviar».',
      },
      'too-many': {
        title: 'Hay demasiados envíos a la vez',
        detail: 'Lo que has escrito sigue aquí. Espera unos minutos y vuelve a pulsar «Enviar».',
      },
      refused: {
        title: 'No se ha aceptado la respuesta',
        detail:
          'Puede que el formulario haya cambiado. Lo que has escrito sigue aquí: recarga la página y revísalo.',
      },
    },
  },
  sent: {
    title: 'Hemos recibido tu respuesta',
    number: 'Número',
    when: 'Fecha y hora',
    note: 'Guarda este número o imprime esta página. Te hará falta si preguntas por tu respuesta.',
    print: 'Imprimir',
    goHome: 'Ir al inicio',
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
      submissions: 'Respuestas',
      last: 'La última',
      owner: 'De quién es',
      actions: 'Qué puedes hacer',
    },
    submissions: (total: number) => (total === 1 ? ' respuesta' : ' respuestas'),
    last: 'Última: ',
    own: 'Tuyo',
    of: (owner: string) => `De ${owner}`,
    seeSubmissions: 'Ver respuestas',
    submissionsOf: (title: string) => `Ver respuestas de ${title}`,
    open: 'Abrir',
    openWhat: (title: string) => `Abrir ${title}`,
    empty: {
      title: 'Todavía no tienes formularios',
      creator: 'Aquí estarán los que crees y los que otras personas compartan contigo.',
      viewer: 'Aquí estarán los que otras personas compartan contigo.',
    },
  },
  managedForm: {
    navigation: 'Este formulario',
    submissions: 'Respuestas',
    members: 'Personas',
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
    count: (found: number, total: number, isSearch: boolean) => {
      const all = `${total.toLocaleString('es-ES')} ${total === 1 ? 'respuesta' : 'respuestas'}`
      return isSearch ? `${found.toLocaleString('es-ES')} de ${all}` : all
    },
    search: 'Buscar en las respuestas',
    number: 'Número',
    date: 'Fecha',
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
    formats: { xlsx: 'Hoja de cálculo', csv: 'Texto separado por comas', json: 'Datos para programas' },
    pages: 'Páginas',
    range: (first: number, last: number, found: number) =>
      `${first.toLocaleString('es-ES')}–${last.toLocaleString('es-ES')} de ${found.toLocaleString('es-ES')}`,
    previous: 'Anterior',
    next: 'Siguiente',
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
    back: 'Volver a las respuestas',
    backToSearch: (search: string) => `Volver a la búsqueda «${search}»`,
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
    owner: 'Lo creaste tú',
    invited: 'Aún no ha entrado',
    remove: 'Quitar',
    removeWho: (who: string) => ` a ${who}`,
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
  madeWith: 'Hecho con Kadu Forms, software libre.',
}
