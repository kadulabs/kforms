/** The text that people read. It is never written inside the components. */
export const messages = {
  loading: 'Cargando…',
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
    unanswered: 'Sin responder',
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
    open: 'Abrir',
    openWhat: (title: string) => `Abrir ${title}`,
    empty: {
      title: 'Todavía no tienes formularios',
      creator: 'Aquí estarán los que crees y los que otras personas compartan contigo.',
      viewer: 'Aquí estarán los que otras personas compartan contigo.',
    },
  },
  madeWith: 'Hecho con Kadu Forms, software libre.',
}
