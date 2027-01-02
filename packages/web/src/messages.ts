import type { FormState, Regraded } from '@kaduforms/api'
import { mostDocuments, type RequestState, type Told, type UsualState } from '@kaduforms/core'
import { es as ofResults } from './results/words/es.ts'
import { es } from './words/es.ts'

/** In the middle of a sentence. */
const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1)
/** «A, B o C». */
const alternatives = new Intl.ListFormat('es', { type: 'disjunction' })
/** ««A», «B» o «C»». */
const anyOf = (names: string[]) => alternatives.format(names.map((name) => `«${name}»`))
/** «A, B y C». */
const list = new Intl.ListFormat('es')
/** «A, B, C y 12 más». */
const someOf = (pieces: string[], most = 6) =>
  list.format(
    pieces.length > most
      ? [...pieces.slice(0, most - 1), `${written(pieces.length - most + 1)} más`]
      : pieces,
  )
const written = (total: number) => total.toLocaleString('es-ES')
const inWorkingDays = (days: number) => (days === 1 ? '1 día laborable' : `${written(days)} días laborables`)
const hasChanged = 'Mientras lo decidías ha cambiado cuántas hay. Míralo y vuelve a pulsar.'
/** «What somebody has written.» */
const quoted = (said: string) => `«${said}»${/[.!?…]$/.test(said) ? '' : '.'}`
const ofPeople = (people: number) => `Grupo de ${people === 1 ? '1 persona' : `${written(people)} personas`}.`
/** What is only known when somebody publishes the scores: all of it, or what a person corrects. */
const whatIsLater = (isLater: boolean) => (isLater ? 'su nota' : 'después lo que corrijas')

/** What who answers a questionnaire sees of its score. */
const whatIsTold: Record<Exclude<Told, 'nothing'>, string> = {
  score: 'su nota',
  marks: 'su nota y sus aciertos',
  everything: 'su nota, sus aciertos y las respuestas correctas',
}

/** «0,5 puntos», with two decimals at most. */
const ofPoints = (points: number) => {
  const text = points.toLocaleString('es-ES', { maximumFractionDigits: 2 })
  return es.fill.points(text, text === '1')
}
/** What happens to some scores when something else is right. Nothing, if none of them changes. */
const whatChanges = ({ up, down, settled }: Regraded) => {
  const said = [
    { ...up, one: 'sube', several: 'suben' },
    { ...down, one: 'baja', several: 'bajan' },
    { total: settled, one: 'ya no tiene que corregirla nadie', several: 'ya no tiene que corregirlas nadie' },
  ]
    .filter(({ total }) => total > 0)
    .map(
      ({ total, one, several, ...rest }, index) =>
        `${index > 0 ? written(total) : total === 1 ? '1 nota' : `${written(total)} notas`} ${total === 1 ? one : several}${'by' in rest && rest.by ? ` ${ofPoints(rest.by)}` : ''}`,
    )
  return list.format(said)
}
const formsOf = (total: number) => (total === 1 ? '1 formulario' : `${written(total)} formularios`)
const someCollections = (names: string[]) =>
  names.length > 3 ? `${written(names.length)} colecciones` : list.format(names.map((name) => `«${name}»`))
const allOf = (submissions: number) => {
  if (submissions === 0) return 'las respuestas que lleguen'
  return submissions === 1 ? 'la respuesta que hay' : `las ${written(submissions)} respuestas`
}

/** Who created a form, or its group. */
interface Whose {
  owner: string
  isOfGroup: boolean
}

/** The text that people read. It is never written inside the components. */
export const messages = {
  // What who answers reads is also seen in the editor and in other pages.
  ...es,
  loadError: es.app.loadError,
  goHome: es.app.notFound.goHome,
  own: es.own,
  manage: { myForms: es.app.myForms },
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
    submissionsIn: (title: string) => ` en «${title}»`,
    last: 'Última: ',
    create: 'Crear formulario',
    untitled: 'Formulario sin título',
    own: 'Tuyo',
    of: 'De ',
    can: {
      owner: 'Tu grupo',
      editor: 'Puedes editar',
      viewer: 'Sólo puedes ver',
      partial: 'Sólo ves algunas',
      summary: 'Sólo ves el resumen',
    },
    kinds: {
      label: 'Qué formularios ver',
      all: 'Todos',
      owner: 'Míos',
      editor: 'Puedo editar',
      viewer: 'Sólo puedo ver',
      forms: (total: number) => (total === 1 ? ' formulario' : ' formularios'),
    },
    search: 'Buscar un formulario',
    found: (total: number) => (total === 1 ? '1 formulario' : `${total.toLocaleString('es-ES')} formularios`),
    none: {
      title: 'No hay ninguno',
      detail: (search: string) => `Ningún formulario tiene «${search}» en su título ni en su dirección.`,
      see: 'Ver todos',
    },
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
  collections: {
    title: 'Colecciones',
    none: 'Junta los formularios que uses a la vez. Sólo las ves tú.',
    /** The second word goes away when there is no room for it. */
    create: ['Nueva', ' colección'],
    of: (title: string) => `Colecciones de «${title}»`,
    add: 'Añadir formularios',
    options: 'Opciones',
    remove: 'Eliminar la colección',
    removeHelp: 'Los formularios no se eliminan',
    empty: {
      title: 'Todavía no tiene formularios',
      detail: 'Un formulario puede estar en varias colecciones.',
    },
    name: 'Nombre',
    missing: 'Escribe un nombre.',
    taken: 'Ya tienes una colección con ese nombre.',
    notCreated: 'No se ha podido crear. Comprueba tu conexión y vuelve a intentarlo.',
    new: {
      title: 'Nueva colección',
      detail: 'Sólo la ves tú. No cambia nada en los formularios.',
      action: 'Crear',
    },
    rename: { title: 'Cambiar el nombre', action: 'Guardar' },
    copy: {
      title: 'Hacer una copia',
      detail: (name: string, total: number, left: number) =>
        `Se crea otra colección con una copia de ${total === 1 ? 'el formulario' : `los ${written(total)} formularios`} de «${name}», en borrador y sin respuestas.${left === 0 ? '' : left === 1 ? ' Otro no se copia, porque sólo lo puedes ver.' : ` Otros ${written(left)} no se copian, porque sólo los puedes ver.`}`,
      name: (name: string) => `${name} (copia)`,
      action: 'Copiar',
    },
    place: {
      one: 'Puede estar en varias. Sólo las ves tú.',
      several: (total: number) => `Poner ${formsOf(total)} en…`,
      severalDetail: (total: number) =>
        `Marca una o varias colecciones. ${total === 1 ? 'Sigue' : 'Siguen'} estando también en las que ya ${total === 1 ? 'estaba' : 'estaban'}.`,
      already: (there: number, total: number) =>
        total === 1
          ? 'Ya está'
          : there === total
            ? `Ya están los ${written(total)}`
            : `${there === 1 ? 'Ya está 1' : `Ya están ${written(there)}`} de los ${written(total)}`,
      search: 'Buscar una colección',
      noneFound: 'Ninguna colección se llama así.',
      other: 'Otra colección',
      create: 'Crear',
      save: 'Guardar',
      put: 'Poner',
      choose: 'Marca alguna colección.',
    },
    fill: {
      title: (name: string) => `Añadir a «${name}»`,
      forms: 'Formularios',
      noneFound: 'Ningún formulario se llama así.',
      action: (total: number) => (total === 0 ? 'Añadir' : `Añadir ${written(total)}`),
      choose: 'Marca algún formulario.',
    },
    pick: {
      start: 'Elegir varios',
      column: 'Elegir',
      one: (title: string) => `Elegir «${title}»`,
      with: 'Con los elegidos',
      total: (total: number) =>
        total === 0 ? 'Ninguno elegido' : total === 1 ? '1 elegido' : `${written(total)} elegidos`,
      all: 'Elegir todos',
      none: 'No elegir ninguno',
      put: 'Poner en una colección',
      putInOther: 'Poner en otra',
      takeOut: 'Quitar de aquí',
    },
    isNowIn: (title: string, names: string[]) =>
      names.length === 0
        ? `«${title}» ya no está en ninguna colección.`
        : `«${title}» está en ${someCollections(names)}.`,
    put: (total: number, names: string[]) =>
      `${formsOf(total)} ${total === 1 ? 'puesto' : 'puestos'} en ${someCollections(names)}.`,
    takenOut: (total: number, name: string) =>
      `${formsOf(total)} ${total === 1 ? 'quitado' : 'quitados'} de «${name}».`,
    removed: (name: string, total: number) =>
      `Has eliminado la colección «${name}».${total === 0 ? '' : total === 1 ? ' Su formulario sigue aquí.' : ` Sus ${written(total)} formularios siguen aquí.`}`,
    copied: (total: number, left: number) =>
      `${formsOf(total)} ${total === 1 ? 'copiado' : 'copiados'}, en borrador.${left === 0 ? '' : left === 1 ? ' Otro no, porque sólo lo puedes ver.' : ` Otros ${written(left)} no, porque sólo los puedes ver.`}`,
    undone: 'Deshecho.',
    failed: 'No se ha podido hacer. Comprueba tu conexión y vuelve a intentarlo.',
    createdIn: (name: string) => `Estará en tu colección «${name}».`,
  },
  trash: {
    title: 'Papelera',
    back: 'Volver a mis formularios',
    detail: (days: number) =>
      `A los ${days} días, cada formulario se borra del todo con sus respuestas. Si recuperas uno, vuelve cerrado: tú decides cuándo recibe respuestas otra vez.`,
    detailIfKept: (days: number) =>
      `A los ${days} días, cada formulario sin respuestas se borra del todo. Si recuperas uno, vuelve cerrado: tú decides cuándo recibe respuestas otra vez.`,
    emptyDetail: (days: number) => `Lo que elimines estará aquí ${days} días.`,
    empty: 'La papelera está vacía',
    seeForms: 'Ver mis formularios',
    columns: {
      title: 'Formulario',
      trashedAt: 'Se eliminó',
      submissions: 'Respuestas',
      until: 'Estará hasta',
      actions: 'Qué puedes hacer',
    },
    trashedAt: 'Se eliminó: ',
    until: 'Hasta el ',
    left: (days: number) => (days === 0 ? 'hoy' : days === 1 ? 'mañana' : `quedan ${days} días`),
    isKept: 'No se borrará',
    restore: 'Recuperar',
    restoreWhat: (title: string) => `Recuperar «${title}»`,
    restored: (title: string, isPublished: boolean) =>
      `«${title}» vuelve a estar en tus formularios${isPublished ? ', cerrado' : ''}.`,
    isGone: (title: string) => `«${title}» ya no está en la papelera.`,
    goToSettings: 'Ir a sus ajustes',
    goToEditor: 'Editarlo',
    erase: 'Borrar del todo',
    eraseWhat: (title: string) => `Borrar del todo «${title}»`,
    askErase: (title: string) => `¿Borrar del todo «${title}»?`,
    eraseSubmissions: (total: number) =>
      total === 1
        ? 'Se borra también su respuesta, con los ficheros que lleve.'
        : `Se borran también sus ${total.toLocaleString('es-ES')} respuestas, con los ficheros que lleven.`,
    erased: (title: string) => `«${title}» se ha borrado del todo.`,
    failed: 'No se ha podido hacer. Comprueba tu conexión y vuelve a intentarlo.',
    trashed: (title: string, until: string) => `«${title}» está en la papelera hasta el ${until}.`,
    undone: (title: string) => `«${title}» vuelve a estar como estaba.`,
  },
  managedForm: {
    states: {
      draft: 'Borrador',
      scheduled: 'Programado',
      open: 'Recibe respuestas',
      delivered: 'Lo rellena la unidad',
      suspended: 'Suspendido',
      closed: 'Cerrado',
    },
    /** Who runs the installation has done it. */
    stopped: {
      suspended: (when: string) => `Está suspendido desde ${when}.`,
      meanwhile: 'Nadie puede responder mientras lo revisa la universidad.',
      closed: (when: string) => `La universidad lo ha cerrado ${when}.`,
      forGood: 'No se puede volver a abrir.',
      kept: (total: number, isYours: boolean) =>
        total === 1
          ? 'La respuesta que hay sigue aquí.'
          : `${isYours ? 'Tus' : 'Las'} ${written(total)} respuestas siguen aquí.`,
      says: (message: string) => `Te dicen: ${quoted(message)}`,
      doubts: '¿Dudas?',
      hidden: {
        title: 'Ahora no puedes ver las respuestas',
        meanwhile: 'Podrás cuando la universidad termine de revisar el formulario.',
        forGood: 'La universidad ha cerrado el formulario y no deja verlas.',
      },
      notRemoved: 'Mientras está suspendido no se puede eliminar, ni eliminar sus respuestas.',
      notRemovedForGood: 'No se puede eliminar, ni eliminar sus respuestas.',
      toRemove: 'Para eliminarlo, o eliminar sus respuestas, escribe a',
      notHandedOver: 'Mientras está suspendido no se puede pasar a nadie.',
      notHandedOverForGood: 'Tal como lo ha cerrado la universidad, no se puede pasar a nadie.',
      notSeen: 'Ahora no los puede ver nadie: el formulario está suspendido.',
      notSeenForGood: 'No los puede ver nadie: la universidad ha cerrado el formulario.',
      notUsed: 'Ahora no funciona: el formulario está suspendido.',
      notUsedForGood: 'No funciona: la universidad ha cerrado el formulario.',
    },
    navigation: 'Este formulario',
    edit: 'Editar',
    preview: 'Vista previa',
    share: 'Compartir',
    submissions: 'Respuestas',
    /** In its place, for who sees none of them. */
    summary: 'Resumen',
    doubts: 'Dudas',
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
  /** For who runs the installation. */
  /** The parts of the home page, for who runs the installation. */
  sections: {
    title: es.app.sections,
    detail:
      'Agrupan los formularios en la página de inicio. Cada una tiene además su propia página, para enlazarla desde la web de un servicio.',
    add: 'Nueva sección',
    name: 'Nombre',
    nameHelp: 'El de un servicio o una oficina, como lo conoce la gente.',
    missing: 'Escribe un nombre.',
    nameTaken: 'Ya hay una sección con ese nombre.',
    create: 'Crear',
    creating: 'Creando…',
    failed: 'No se ha podido guardar. Comprueba tu conexión y vuelve a intentarlo.',
    none: {
      title: 'Todavía no hay secciones',
      detail: 'Sin ellas, la página de inicio es una sola lista con todos los formularios.',
    },
    columns: {
      name: 'Sección',
      address: 'Dirección',
      forms: 'Formularios',
      who: 'Quién pone formularios',
      actions: 'Qué puedes hacer',
    },
    forms: (total: number) => (total === 1 ? ' formulario' : ' formularios'),
    who: {
      title: 'Quién puede poner formularios',
      list: {
        name: 'Sólo las personas y grupos que digas',
        detail: 'Quien administra puede siempre',
      },
      anyone: {
        name: 'Cualquiera que pueda editar un formulario',
        detail: 'Lo elige en los ajustes de su formulario',
      },
      empty: 'Está vacía: ahora sólo puede ponerlos quien administra.',
      /** In the list of sections. */
      short: (isLimited: boolean, allowed: number) =>
        !isLimited
          ? 'Cualquiera'
          : allowed === 0
            ? 'Sólo quien administra'
            : allowed === 1
              ? 'Una persona o grupo'
              : `${allowed.toLocaleString('es-ES')} personas o grupos`,
    },
    change: 'Cambiar',
    which: (name: string) => ` «${name}»`,
    about: {
      title: 'La sección',
      address: 'Dirección',
      addressHelp: (host: string) =>
        `Lo que va detrás de ${host}/section/. Si la cambias, la de antes seguirá llevando a ella.`,
      addressTaken: 'Ya la tiene otra sección. Prueba con otra.',
      addressReserved: 'Esa la usa Kadu Forms. Prueba con otra.',
      summary: 'Para qué es',
      summaryHelp: 'Si quieres. Una frase, que se lee junto al nombre.',
      contact: 'A quién escribir',
      contactHelp: 'Si quieres. Mejor un correo solo: así se puede pulsar.',
    },
    page: 'Su página',
    copied: 'Dirección copiada',
    see: 'Ver la página',
    inside: {
      title: 'Sus formularios',
      none: 'Aquí saldrán los que pongan en ella, cuando estén publicados.',
      takeOut: 'Sacar',
      ask: (title: string) => `¿Sacar «${title}» de la sección?`,
      detail:
        'Seguirá en la página de inicio, sin sección. Si quien lo edita está en la lista, podrá volver a ponerlo.',
      done: (title: string) => `«${title}» ya no está en la sección.`,
    },
    remove: {
      title: 'Eliminar la sección',
      detail: 'Sus formularios no se tocan: se quedan en la página de inicio, sin sección.',
      action: 'Eliminar',
      ask: (name: string) => `¿Eliminar «${name}»?`,
      askDetail: (total: number) =>
        [
          total === 0
            ? ''
            : total === 1
              ? 'Su formulario se queda en la página de inicio, sin sección. '
              : `Sus ${total.toLocaleString('es-ES')} formularios se quedan en la página de inicio, sin sección. `,
          'La dirección de la sección dejará de servir. No se puede deshacer.',
        ].join(''),
      done: (name: string) => `La sección «${name}» ya no está.`,
    },
    notYours: (email: string) =>
      `Has entrado como ${email}. Las secciones las lleva quien administra Kadu Forms.`,
    gone: {
      title: 'Esa sección ya no está',
      detail: 'Puede que otra persona la haya eliminado.',
      goBack: 'Ver las secciones',
    },
  },
  reports: {
    title: es.app.reports,
    which: 'Qué denuncias ver',
    statuses: {
      pending: 'Por revisar',
      suspended: 'Suspendidos',
      closed: 'Cerrados',
      fine: 'Sin problemas',
    },
    columns: {
      title: 'Formulario',
      state: 'Estado',
      reason: 'Qué dicen',
      reports: 'Denuncias',
      last: 'La última',
      owner: 'De quién es',
      actions: 'Qué puedes hacer',
    },
    reports: (total: number) => (total === 1 ? ' denuncia' : ' denuncias'),
    review: 'Revisar',
    none: {
      pending: {
        title: 'No hay nada por revisar',
        detail: 'Aquí estarán los formularios de los que avise alguien porque le parezcan un engaño.',
      },
      suspended: {
        title: 'No hay ninguno suspendido',
        detail: 'Aquí estarán los que suspendas, hasta que los abras o los dejes cerrados.',
      },
      closed: {
        title: 'No has cerrado ninguno',
        detail: 'Aquí estarán los que dejes cerrados.',
      },
      fine: {
        title: 'Todavía no hay ninguno',
        detail: 'Aquí estarán los que hayas mirado y no tengan nada malo.',
      },
    },
    seeAll: (total: number) => `Ver las ${written(total)}`,
    noEmail: 'Sin correo',
    asks: 'Qué pregunta',
    whatToDo: 'Qué hacer',
    decide: {
      pending:
        'Si lo suspendes, nadie puede responder mientras lo revisas. Luego lo abres o lo dejas cerrado.',
      fine: 'Está en «Sin problemas». Si alguien vuelve a avisar, volverá a «Por revisar».',
      since: (when: string, by: string) => `Desde ${when}, por ${by}.`,
      /** Whose it is, or who is in its group. */
      hidden: ({ owner, isOfGroup }: Whose) =>
        isOfGroup ? `Nadie de «${owner}» puede ver las respuestas.` : `${owner} no puede ver las respuestas.`,
      seen: ({ owner, isOfGroup }: Whose) =>
        isOfGroup ? `En «${owner}» pueden ver las respuestas.` : `${owner} puede ver las respuestas.`,
      closed: ({ owner, isOfGroup }: Whose, hidesSubmissions: boolean) =>
        [
          isOfGroup ? `Nadie de «${owner}» puede abrirlo` : `${owner} no puede abrirlo`,
          ...(hidesSubmissions ? ['ver las respuestas.'] : []),
        ].join(' ni ') + (hidesSubmissions ? '' : '.'),
    },
    suspend: {
      action: 'Suspender',
      ask: '¿Suspender este formulario?',
      detail: 'Nadie podrá responder hasta que lo abras.',
      /** Who is told by email. With nobody, it has to be done in another way. */
      told: (names: string[]) =>
        names.length === 0
          ? 'No podemos escribir a quien lo creó: díselo tú.'
          : `A ${list.format(names)} le${names.length > 1 ? 's' : ''} llegará un correo.`,
      hide: ({ owner, isOfGroup }: Whose) =>
        isOfGroup ? `Que nadie de «${owner}» vea las respuestas` : `Que ${owner} no vea las respuestas`,
      hideHelp: 'Tampoco las demás personas con las que se comparte.',
      say: 'Qué decirle',
      sayHelp: (isTold: boolean) =>
        isTold
          ? 'Si quieres. Lo leerá en el correo y en su formulario.'
          : 'Si quieres. Lo leerá en su formulario.',
      done: 'El formulario está suspendido.',
    },
    open: {
      action: 'Volver a abrirlo',
      done: 'El formulario vuelve a estar como lo tenía.',
    },
    close: {
      action: 'Dejarlo cerrado',
      ask: '¿Dejarlo cerrado?',
      detail: ({ owner, isOfGroup }: Whose, hidesSubmissions: boolean) =>
        `${isOfGroup ? `Nadie de «${owner}»` : owner} ${isOfGroup ? '' : 'no '}podrá abrirlo${hidesSubmissions ? ' ni ver las respuestas' : ''}. Tú sí podrás volver a abrirlo.`,
      why: 'Por qué',
      whyHelp: 'Lo leerá quien lo creó. No digas quién ha avisado.',
      missing: 'Escribe por qué.',
      done: 'El formulario está cerrado.',
    },
    haveWritten: (names: string[]) =>
      names.length === 0 ? 'Díselo a quien lo creó.' : `Hemos escrito a ${list.format(names)}.`,
    hasChanged: 'Algo ha cambiado mientras lo mirabas, y no se ha guardado nada. Mira cómo está ahora.',
    done: {
      title: 'Qué se ha hecho',
      what: {
        fine: 'vio que no tenía nada malo',
        suspended: 'lo suspendió',
        opened: 'lo volvió a abrir',
        closed: 'lo dejó cerrado',
      },
      saying: (message: string) => `: ${quoted(message)}`,
    },
    fine: 'No tiene nada malo',
    isFine: (title: string, isOpen: boolean) =>
      `«${title}»${isOpen ? ' sigue abierto.' : ''} ${isOpen ? 'Está' : 'está'} en «Sin problemas».`,
    pendingAgain: (title: string) => `«${title}» vuelve a estar en «Por revisar».`,
    facts: {
      title: 'El formulario',
      created: 'Creado',
      whoAnswers: 'Quién puede responder',
      who: {
        anyone: 'Cualquiera que tenga la dirección',
        account: 'Quien entre con su cuenta',
        list: 'Las personas y los grupos de una lista',
        nobody: 'Nadie: lo rellena la unidad',
      },
      group: (name: string) => `El grupo «${name}»`,
      others: 'Otros suyos',
      total: (others: number) => (others === 0 ? 'Ninguno' : formsOf(others)),
    },
    notYours: (email: string) =>
      `Has entrado como ${email}. Las denuncias sólo las ve quien administra los formularios.`,
    gone: {
      title: 'Este formulario ya no está aquí',
      detail: 'Puede que lo hayan eliminado, o que nadie haya avisado de él.',
      goBack: 'Ver las denuncias',
    },
  },
  submissions: {
    files: (total: number) => `${total} ficheros`,
    count: (found: number, total: number, isSearch: boolean) => {
      const all = `${total.toLocaleString('es-ES')} ${total === 1 ? 'respuesta' : 'respuestas'}`
      return isSearch ? `${found.toLocaleString('es-ES')} de ${all}` : all
    },
    search: 'Buscar en las respuestas',
    /** Before the name of a question that the unit answers. */
    ofTeam: 'Para la unidad',
    number: 'Número',
    date: 'Fecha',
    changedAt: 'Cambiada',
    neverChanged: 'No se ha cambiado',
    personName: 'Enviado por',
    personEmail: 'Correo de la cuenta',
    /** If some of them have arrived by email. */
    senderEmail: 'Correo',
    nobody: 'No se sabe',
    language: 'Idioma',
    score: (most: string | undefined) => (most ? `Nota de ${most}` : 'Nota'),
    /** So that who is beside does not read them. */
    cover: { hide: 'Tapar', show: 'Ver', scores: 'las notas', isCovered: 'Tapada' },
    scoreOf: (points: string, most: string) => `${points} de ${most}`,
    soFar: 'por ahora',
    /** Something else is right now. */
    before: (points: string) => `antes ${points}`,
    state: 'Estado',
    missing: (questions: number) => (questions === 1 ? 'Falta 1' : `Faltan ${questions}`),
    corrected: 'Corregida',
    unreleased: 'Sin publicar',
    released: 'Publicada',
    piles: {
      label: 'Qué respuestas se ven',
      all: 'Todas',
      pending: 'Por corregir',
      corrected: (total: number) => (total === 1 ? 'Corregida' : 'Corregidas'),
      unreleased: 'Sin publicar',
      released: (total: number) => (total === 1 ? 'Publicada' : 'Publicadas'),
      changed: (total: number) => (total === 1 ? 'Ha cambiado' : 'Han cambiado'),
      none: {
        pending: { title: 'No queda ninguna por corregir', detail: 'Las que lleguen saldrán aquí.' },
        corrected: {
          title: 'Todavía no hay ninguna corregida',
          detail: 'A todas les falta alguna pregunta que tiene que leer una persona.',
        },
        unreleased: {
          title: 'No hay ninguna nota sin publicar',
          detail: 'Aquí salen las que ya están corregidas y todavía no ve quien respondió.',
        },
        released: {
          title: 'Todavía no hay ninguna nota publicada',
          detail: 'Quien ha respondido la verá cuando la publiques.',
        },
        changed: {
          title: 'No ha cambiado ninguna nota',
          detail: 'Aquí salen las que son otras porque se cambió después una respuesta correcta.',
        },
      },
      seeAll: 'Ver todas',
    },
    /** Of a request. */
    states: {
      names: {
        received: (total: number) => (total === 1 ? 'Recibida' : 'Recibidas'),
        reviewing: () => 'En revisión',
        correcting: () => 'Por corregir',
        accepted: (total: number) => (total === 1 ? 'Aceptada' : 'Aceptadas'),
        denied: (total: number) => (total === 1 ? 'Denegada' : 'Denegadas'),
        withdrawn: (total: number) => (total === 1 ? 'Retirada' : 'Retiradas'),
      },
      none: (state = '') => ({
        title: state ? `Ninguna está «${state}»` : 'Ninguna está en ese estado',
        detail: 'Cuando haya alguna, saldrá aquí.',
      }),
    },
    columns: {
      action: 'Columnas',
      /** Only if some of them are not seen. */
      shown: (shown: number, all: number) => `${shown} de ${all}`,
      title: 'Columnas de la tabla',
      detail: 'Sólo cambia lo que ves tú. Al buscar se mira en todas, y al descargar van todas.',
      search: 'Buscar una columna',
      noneFound: 'Ninguna columna se llama así.',
      all: { mark: 'Marcar todas', unmark: 'Quitar todas' },
      save: 'Guardar',
    },
    sort: 'Ordenar',
    newest: 'Las más recientes primero',
    oldest: 'Las más antiguas primero',
    best: 'Las notas más altas primero',
    worst: 'Las notas más bajas primero',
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
      ofPart: 'Todavía no ha llegado ninguna de las tuyas',
      detail: 'Comparte la dirección del formulario con quien tenga que rellenarlo.',
    },
    notFound: {
      title: (search: string) => `Ninguna respuesta contiene «${search}»`,
      detail: 'Comprueba cómo está escrito o prueba con menos palabras.',
      clear: 'Quitar la búsqueda',
    },
  },
  /** Of a form in which a question says of what each submission is: what has arrived of each option, and what is missing. */
  expected: {
    title: 'Qué falta',
    search: 'Buscar en la lista',
    until: (deadline: string) => `Se puede responder ${deadline}`,
    closed: 'Ya no se puede responder',
    question: 'Según',
    pages: 'Las páginas de la lista',
    counts: {
      label: 'Qué se ve de la lista',
      missing: (total: number) => (total === 1 ? 'Falta' : 'Faltan'),
      arrived: (total: number) => (total === 1 ? 'Ha llegado' : 'Han llegado'),
      'not-needed': (total: number) => (total === 1 ? 'No hace falta' : 'No hacen falta'),
      all: 'En la lista',
    },
    states: { missing: 'Falta', arrived: 'Ha llegado', 'not-needed': 'No hace falta' },
    columns: { state: 'Estado', submissions: 'Respuestas' },
    pickAll: 'Elegir todo lo que se ve',
    chosen: (total: number) => (total === 1 ? '1 elegida' : `${written(total)} elegidas`),
    noGroup: 'Las demás',
    of: (arrived: number, needed: number) => `${written(arrived)} de ${written(needed)}`,
    more: (total: number) => (total === 1 ? 'y 1 más' : `y ${written(total)} más`),
    saidBy: (name: string | undefined, day: string) => (name ? `${name}, ${day}` : day),
    /** Before what each one says. */
    others: (total: number) =>
      total === 1
        ? 'Hay 1 respuesta que dice algo que no está en la lista:'
        : `Hay ${written(total)} respuestas que dicen algo que no está en la lista:`,
    notFound: (search: string) => `Aquí no hay nada con «${search}»`,
    seeAll: 'Ver toda la lista',
    none: {
      missing: { title: 'No falta nada', detail: 'Ha llegado todo lo que se esperaba.' },
      arrived: 'Todavía no ha llegado nada',
      'not-needed': 'Todo hace falta',
      nobody: 'Todo lo que falta tiene responsable',
    },
    leaveOut: {
      action: (total: number) => (total === 1 ? 'No hace falta' : 'No hacen falta'),
      ask: (options: string[]) =>
        options.length === 1
          ? `¿«${options[0]}» no hace falta?`
          : `¿Estas ${written(options.length)} no hacen falta?`,
      detail: (total: number) =>
        total === 1
          ? 'Dejará de contar como que falta. Quien responde la puede seguir eligiendo.'
          : 'Dejarán de contar como que faltan. Quien responde las puede seguir eligiendo.',
      why: 'Por qué',
      whyHelp: 'Lo leerá quien vea las respuestas',
      missing: 'Escribe por qué no hace falta',
    },
    putBack: (total: number) => (total === 1 ? 'Sí hace falta' : 'Sí hacen falta'),
    isOut: (options: string[]) =>
      options.length === 1
        ? `«${options[0]}» ya no hace falta.`
        : `${written(options.length)} ya no hacen falta.`,
    isBack: (options: string[]) =>
      options.length === 1
        ? `«${options[0]}» vuelve a hacer falta.`
        : `${written(options.length)} vuelven a hacer falta.`,
    failed: 'No se ha podido guardar. Inténtalo otra vez.',
    /** Who has to send each one. */
    inCharge: {
      title: 'Responsables',
      column: 'Responsable',
      nobody: 'Sin responsable',
      put: 'Poner responsable',
      ask: (options: string[]) =>
        options.length === 1
          ? `¿Quién se encarga de «${options[0]}»?`
          : `¿Quién se encarga de estas ${written(options.length)}?`,
      email: 'Correo',
      emailHelp: 'Si son varias personas, sepáralas con comas. En blanco, nadie.',
      notAnEmail: (said: string) => `«${said}» no es un correo`,
      tooMany: (most: number) => `Son ${most} personas como máximo`,
      save: 'Guardar',
      done: (emails: string[], options: string[]) => {
        const these = options.length === 1 ? `«${options[0]}»` : `${written(options.length)}`
        if (emails.length === 0)
          return options.length === 1
            ? `${these} se queda sin responsable.`
            : `${these} se quedan sin responsable.`
        return `${list.format(emails)} ${emails.length === 1 ? 'se encarga' : 'se encargan'} de ${these}.`
      },
      undone: (total: number) => (total === 1 ? 'Está como antes.' : `${written(total)} están como antes.`),
      /** To say all of them at once. */
      list: {
        back: 'Qué falta',
        pasted: 'La lista',
        paste: 'Pega aquí los nombres y los correos',
        pasteHelp:
          'Cópialos de una hoja de cálculo, con cada uno en su fila. Da igual el orden de las columnas, y que haya otras: también vale la hoja que se descarga en «Qué falta».',
        found: 'Lo que va a cambiar',
        nothingYet: 'Aquí verás quién se encarga de cada una, antes de guardarlo',
        changes: (total: number) => `Cambia quién se encarga de ${written(total)}.`,
        nothingNew: 'Con esto no cambia nada.',
        before: 'antes,',
        more: (total: number) => (total === 1 ? 'Y 1 más.' : `Y ${written(total)} más.`),
        same: (total: number) => (total === 1 ? '1 ya estaba así.' : `${written(total)} ya estaban así.`),
        withoutEmail: (total: number) =>
          total === 1
            ? '1 no tiene correo: se queda como está.'
            : `${written(total)} no tienen correo: se quedan como están.`,
        wrong: (total: number) =>
          total === 1
            ? 'Hay 1 línea que no se entiende, y no se guardará:'
            : `Hay ${written(total)} líneas que no se entienden, y no se guardarán:`,
        line: (line: number) => `Línea ${written(line)}`,
        why: {
          unknown: 'No está en la lista',
          several: 'Hay varias con ese nombre: copia también la columna que dice de dónde es cada una',
          'not-an-email': 'El correo está mal escrito',
          'too-many': 'Tiene demasiadas personas',
        },
        save: (total: number) => (total === 1 ? 'Guardar 1 cambio' : `Guardar ${written(total)} cambios`),
        saved: (total: number) =>
          total === 1 ? 'Guardado quién se encarga de 1.' : `Guardado quién se encarga de ${written(total)}.`,
      },
    },
    /** To write to who is in charge of what is missing. */
    remind: {
      action: 'Recordárselo',
      title: 'Recordar lo que falta',
      messageHelp:
        'Lo que falta de cada persona, con un botón para enviarlo, y hasta cuándo se puede responder ya van en el correo.',
      to: (total: number) =>
        total === 0
          ? 'Ahora no hay nadie a quien recordárselo.'
          : total === 1
            ? 'A **la persona** que se encarga de lo que falta.'
            : `A las **${written(total)} personas** que se encargan de lo que falta. Cada una recibe un solo correo, con todo lo suyo.`,
      who: (emails: string[]) => someOf(emails),
      onlyOf: (options: string[]) =>
        options.length === 1
          ? `Sólo a quien se encarga de «${options[0]}». El correo le dice todo lo que falta de lo suyo.`
          : `Sólo a quien se encarga de las ${written(options.length)} que has elegido. El correo le dice todo lo que falta de lo suyo.`,
      toAll: 'Recordar todo lo que falta',
      tooMany: (left: number) =>
        left === 0
          ? 'Hoy ya no puedes enviar más correos. Déjalo para mañana.'
          : `Hoy sólo puedes escribir a ${written(left)}. Elige en «Qué falta» a quién se lo recuerdas hoy.`,
      notYet: (total: number) =>
        total === 1
          ? 'A 1 persona ya se le ha recordado hace menos de un día: no recibirá otro.'
          : `A ${written(total)} personas ya se les ha recordado hace menos de un día: no recibirán otro.`,
      optedOut: (total: number) =>
        total === 1
          ? 'A 1 persona no le llegará: no quiere más correos.'
          : `A ${written(total)} personas no les llegará: no quieren más correos.`,
      ofNobody: (total: number) =>
        total === 1
          ? 'De 1 de las que faltan no se encarga nadie.'
          : `De ${written(total)} de las que faltan no se encarga nadie.`,
      seeThem: (total: number) => (total === 1 ? 'Ponerle responsable' : 'Ponerles responsable'),
      note: 'Cada persona recibe uno al día como mucho.',
      send: (total: number) =>
        total === 0
          ? 'Enviar recordatorios'
          : total === 1
            ? 'Enviar 1 recordatorio'
            : `Enviar ${written(total)} recordatorios`,
      ask: (total: number) =>
        total === 1 ? '¿Enviar 1 recordatorio?' : `¿Enviar ${written(total)} recordatorios?`,
      askDetail: 'Un correo enviado no se puede deshacer. Lo que llegue antes de que salga no se recuerda.',
      sent: (total: number) =>
        total === 1 ? 'Enviado 1 recordatorio.' : `Enviados ${written(total)} recordatorios.`,
      isWaiting: 'Recordatorio en camino',
      at: (when: string) => `Recordatorio: ${when}`,
      failed: (why: string) => `No se pudo enviar. ${why}`,
    },
  },
  results: {
    title: 'Resumen de las respuestas',
    /** Of a questionnaire. */
    pending: (scores: number) =>
      scores === 1
        ? 'Falta 1 nota: tiene algo por corregir. No cuenta en la media.'
        : `Faltan ${written(scores)} notas: tienen algo por corregir. No cuentan en la media.`,
    correctThem: (scores: number) => (scores === 1 ? 'Corregirla' : 'Corregirlas'),
    others: (different: number) =>
      different === 1 ? 'Ver también otra distinta' : `Ver también otras ${written(different)} distintas`,
    /** Of an option that only some people can choose. */
    left: (left: number, places: number) =>
      left === 0
        ? `Completo: ${written(places)} de ${written(places)}`
        : `Quedan ${written(left)} de ${written(places)}`,
    views: 'Cómo ver las respuestas',
    table: 'Tabla',
    summary: 'Resumen',
    correct: 'Corregir',
    missing: 'Qué falta',
    print: 'Imprimir',
    usual: (time: string) => `Suelen tardar ${time}`,
    count: ofResults.count,
    nobody: 'Nadie la ha respondido.',
    /** For who sees no submissions. */
    almostNobody: 'La han respondido menos de tres personas.',
    unread: 'Lo que han escrito sólo lo lee quien puede ver las respuestas.',
    tooFew:
      'Hay menos de tres respuestas. Con tan pocas, el resumen diría qué ha respondido cada persona: se verá cuando haya más.',
    accepted: (total: number) =>
      total === 1
        ? 'Lo ha aceptado 1 persona.'
        : `Lo han aceptado ${total.toLocaleString('es-ES')} personas.`,
    goneTitle: 'Ya no están en el formulario',
    goneDetail: 'Se quitaron, o ahora se responden de otra forma, pero hay quien las respondió antes.',
    files: (total: number) => (total === 1 ? 'Fichero' : 'Ficheros'),
    size: (total: number) => (total === 1 ? 'Ocupa' : 'Ocupan'),
    download: (total: number) => (total === 1 ? 'Descargar el fichero' : 'Descargar los ficheros'),
    of: (question: string) => ` de «${question}»`,
    written: { other: 'Otro:', heard: 'Han escrito en «Otro»:', heardAll: ' textos de «Otro»' },
    seeAll: (total: number) => `Ver las ${total.toLocaleString('es-ES')}`,
    seeAllTexts: (total: number) => `Ver los ${total.toLocaleString('es-ES')}`,
    answersTo: (question: string) => ` respuestas a «${question}»`,
    back: 'Volver al resumen',
    /** Which submissions are counted. */
    narrow: {
      label: 'Qué respuestas se cuentan',
      when: 'Fechas',
      anyDay: 'Todas',
      lastDays: (days: number) => `Últimos ${days} días`,
      own: 'Entre dos fechas',
      from: 'Desde',
      to: 'Hasta',
      hint: 'Pulsa una opción de un gráfico para contar sólo las respuestas que la tienen.',
      answers: (names: string[]) => someOf(names, 3),
      goneQuestion: 'Una pregunta que ya no está',
      removeOne: 'Quitar ',
      removeAll: 'Quitar filtros',
      onlySome: 'Sólo lo que han escrito quienes cumplen los filtros del resumen.',
      /** On paper, where they are not seen. */
      printed: (asked: { name: string; answers: string }[], from?: string, to?: string) =>
        `Sólo se cuentan las respuestas ${list.format([
          ...(from ? [`desde el ${from}`] : []),
          ...(to ? [`hasta el ${to}`] : []),
          ...asked.map(({ name, answers }) => `con «${name}: ${answers}»`),
        ])}.`,
    },
    /** The charts that somebody has chosen to see first. */
    layout: {
      arrange: 'Organizar',
      title: 'Organizar el resumen',
      detail:
        'Elige los gráficos que más importan, en qué orden salen y en qué apartados. Así lo verá quien pueda ver el resumen. Lo demás no se pierde: se puede ver entero cuando haga falta.',
      onlyChosen: 'Éstos son los gráficos elegidos para este formulario.',
      seeAll: 'Ver el resumen entero',
      seeChosen: 'Ver sólo los gráficos elegidos',
      untitled: 'Lo principal',
      part: (number: number) => `Apartado ${number}`,
      partTitle: 'Título',
      partTitleHelp: 'Por ejemplo, «Satisfacción» o «Cómo van las solicitudes».',
      addPart: 'Añadir un apartado',
      partAdded: 'Apartado añadido.',
      partRemoved: 'Apartado quitado.',
      partMoved: (place: number, total: number) => `Ahora es el apartado ${place} de ${total}.`,
      add: 'Añadir gráficos',
      toPart: (number: number) => ` al apartado ${number}`,
      addThem: 'Añadir',
      choose: 'Qué gráficos añadir',
      chooseOne: 'Marca al menos uno.',
      alreadyThere: (canCompare: boolean) =>
        canCompare ? 'Ya está. Puedes ponerlo otra vez, para compararlo de otra forma.' : 'Ya está.',
      search: 'Buscar una pregunta',
      noneFound: 'Ninguna pregunta dice eso.',
      full: (most: number) => `En un apartado caben ${most} gráficos.`,
      added: (charts: number) =>
        charts === 1 ? 'Un gráfico añadido al final.' : `${charts} gráficos añadidos al final.`,
      removed: (chart: string) => `Has quitado «${chart}».`,
      moved: (chart: string, place: number, total: number, part: number) =>
        `«${chart}» está en el lugar ${place} de ${total} del apartado ${part}.`,
      by: 'Comparar según',
      up: 'Subir',
      down: 'Bajar',
      remove: 'Quitar',
      of: (chart: string) => ` «${chart}»`,
      upPart: (number: number) => `Subir el apartado ${number}`,
      downPart: (number: number) => `Bajar el apartado ${number}`,
      removePart: (number: number) => `Quitar el apartado ${number}`,
      save: 'Guardar',
      saved: 'Guardado. Así lo ve ahora quien puede ver el resumen.',
      reset: 'Volver al resumen de siempre',
      asAlways: 'El resumen vuelve a tener todas las preguntas, en el orden del formulario.',
      empty: 'Añade al menos un gráfico.',
      leaving: 'Lo que has cambiado en el resumen no se guardará.',
      /** What is said of all that arrives, and not of a question. */
      about: {
        arrivals: { name: 'Cuándo han llegado', none: 'Han llegado todas el mismo día.' },
        states: { name: 'En qué estado están', none: 'No hay ninguna.' },
        time: { name: 'Cuánto se tarda en resolver', none: 'Todavía no se ha resuelto ninguna.' },
        scores: { name: 'Reparto de las notas', none: 'Todavía no hay ninguna nota terminada.' },
        hits: { name: 'Aciertos de cada pregunta', none: 'Todavía no hay nada corregido.' },
      },
    },
    /** What each group of people says, one beside the other. */
    compare: {
      by: 'Comparar según',
      none: 'Nada',
      hint: 'Los textos, las fechas y los ficheros no se comparan: salen como siempre.',
      printed: (question: string) => `Se comparan según «${question}».`,
      /** In one chart, when the other ones are not compared. */
      inGroups: (question: string) => `Según «${question}»`,
      group: 'Grupo',
      silent: 'No lo han dicho',
      rest: 'Las demás',
      level: (level: string, last: number) => `${level} de ${last}`,
      onlyMost: (options: number) => `Sólo están las ${options} más elegidas.`,
      total: 'En total',
      ofTotal: 'en total',
      index: 'Índice',
      ofIndex: 'de índice',
      scores: 'Nota media de cada grupo',
      few: (groups: number) =>
        groups === 1
          ? 'No está 1 grupo, que tiene menos de tres respuestas.'
          : `No están ${groups} grupos, que tienen menos de tres respuestas cada uno.`,
    },
    /** When they arrive and, if they are requests, how they go. */
    progress: {
      arrivals: 'Cuándo han llegado',
      title: 'Cómo van',
      states: 'En qué estado están',
      state: 'Estado',
      noneToReview: 'No falta ninguna por revisar.',
      waiting: (total: number, days: number) =>
        [
          total === 1 ? 'Falta 1 por revisar.' : `Faltan ${written(total)} por revisar.`,
          days > 0 &&
            `${total === 1 ? 'Llegó' : 'La que más lleva esperando llegó'} hace ${inWorkingDays(days)}.`,
        ]
          .filter(Boolean)
          .join(' '),
      review: (total: number) => (total === 1 ? 'Revisarla' : 'Revisarlas'),
      time: 'Cuánto se tarda en resolver',
      workingDays: 'días laborables',
      averageDays: 'Días de media',
      resolved: (total: number) => (total === 1 ? '1 resuelta' : `${written(total)} resueltas`),
      onlyOne: (days: number) =>
        days === 0 ? 'Se resolvió el mismo día.' : `Se resolvió en ${inWorkingDays(days)}.`,
      aboutTime:
        'Desde que llega hasta que se acepta o se deniega, de lunes a viernes y sin descontar los festivos.',
      resolvedThen: 'Son las que se resolvieron en esas fechas, aunque llegaran antes.',
      noneResolved: 'Todavía no se ha aceptado ni denegado ninguna.',
      noneResolvedThen: 'En esas fechas no se resolvió ninguna.',
      inAndOut: 'Si se resuelven al ritmo al que llegan',
      in: 'Llegan',
      out: 'Se resuelven',
    },
  },
  /** The results that anybody can read. */
  publicResults: {
    publish: 'Publicar los resultados',
    few: 'Los resultados se pueden publicar con 5 respuestas o más: con menos se podría adivinar quién ha respondido qué.',
    title: 'Resultados publicados',
    /** Before and after when they were as they are seen, and how many answers they have. */
    seen: ['Los ve cualquiera que tenga la dirección, como estaban', ', con'] as [string, string],
    arrived: (total: number) => ['Desde entonces', total === 1 ? 'ha llegado' : 'han llegado'].join(' '),
    more: (total: number) => `${written(total)} más`,
    update: 'Actualizar',
    wait: 'Podrás actualizarlos cuando lleguen 3. Con menos, comparando, se sabría qué ha respondido cada persona.',
    change: 'Cambiar qué se ve',
    retire: 'Retirar',
    address: 'Dirección de los resultados',
    open: 'Abrir',
    openHeard: 'los resultados (en otra pestaña)',
    embed: 'Ponerlos dentro de otra web',
    code: 'Pega este código en la página donde quieras que salgan',
    frame: (title: string) => `Resultados de «${title}»`,
    askRetire: '¿Retirar los resultados?',
    retireDetail:
      'Su dirección dejará de funcionar, también en las webs donde los hayas puesto. Las respuestas no se borran, y podrás publicarlos otra vez con la misma dirección.',
    done: {
      published: 'Publicados. Ya los puede ver cualquiera que tenga la dirección.',
      changed: 'Publicados los cambios. La dirección es la misma.',
      updated: (count: string) => `Actualizados. Ahora tienen ${count}.`,
      retired: 'Has retirado los resultados. Su dirección ya no funciona.',
      restored: 'Los resultados vuelven a estar publicados.',
    },
    failed: 'No se ha podido guardar. Comprueba tu conexión y vuelve a intentarlo.',
    /** With what there is now, none of the questions can be told. */
    nothing: 'Ninguna de las preguntas marcadas tiene ya bastantes respuestas. Marca otras.',
    choose: {
      which: 'Qué preguntas se ven',
      all: 'Marcar todas',
      none: 'Quitar todas',
      missing: 'Marca al menos una pregunta.',
      /** Of a questionnaire. */
      quiz: {
        title: 'Las notas',
        scores: 'Reparto de las notas',
        scoresHelp: 'Cuántas personas hay en cada nota, sin decir quién.',
        hits: 'Aciertos de cada pregunta',
        hitsHelp: 'Cuántas personas la aciertan.',
        right: 'Cuál es la correcta',
        rightHelp: 'Señalada en cada pregunta que elijas.',
        rightOpen: 'El formulario sigue abierto: quien no haya respondido la sabrá antes.',
        pending: (scores: number) =>
          scores === 1
            ? 'Todavía no: a 1 nota le falta algo por corregir.'
            : `Todavía no: a ${written(scores)} notas les falta algo por corregir.`,
        few: (least: number) =>
          `No se puede: hacen falta ${least} notas, para que no se sepa cuál es de cada persona.`,
        alike: 'No se puede: casi todas las notas son iguales, y se sabría la de cada persona.',
        noHits: 'No se puede: ninguna pregunta tiene 5 respuestas ya corregidas.',
      },
      other: (option: string) => `Lo escrito en «${option}» no sale, sólo cuántos.`,
      numbers: 'Sin el mínimo ni el máximo: serían de una sola persona.',
      days: {
        day: 'Por días, sin el primero ni el último.',
        week: 'Por semanas, sin el primer día ni el último.',
        month: 'Por meses, sin el primer día ni el último.',
        year: 'Por años, sin el primer día ni el último.',
      },
      times: 'Sin la primera hora ni la última: serían de una sola persona.',
      untold: 'Algo tiene menos de 3 respuestas: saldrá sin número.',
      cannot: {
        text: 'No se puede: lo que alguien escribe puede decir quién es.',
        email: 'No se puede: un correo dice de quién es.',
        file: 'No se puede: un fichero puede llevar datos personales.',
        somebody: 'No se puede: puede decir de quién es.',
        consent: 'No se publica: no dice qué piensa nadie.',
        table: 'No se publica: cada tabla sólo es de quien la ha rellenado.',
        schedule: 'No se publica: cada horario sólo es de quien lo ha puesto.',
        few: 'No se puede: tiene menos de 5 respuestas.',
      },
      say: 'Qué quieres contar',
      message: 'Texto del principio',
      messageHelp:
        'Puedes dejarlo vacío. Por ejemplo, para qué era la encuesta y qué vais a hacer con las respuestas.',
      seen: 'Cómo quedan',
      frame: 'Los resultados, como se verán',
      publishChanges: 'Publicar los cambios',
      publishing: 'Publicando…',
      first: 'Los verá cualquiera que tenga la dirección. Puedes retirarlos cuando quieras.',
      again: (count: string) => `Saldrán con las ${count} que hay ahora. La dirección es la misma.`,
      /** It is still too early for others. */
      asBefore: (count: string, when: string) =>
        `Saldrán con las ${count} que había ${when}, porque desde entonces han cambiado menos de 3.`,
    },
  },
  /** To correct what somebody has answered to a questionnaire. */
  correcting: {
    score: 'La nota',
    of: (points: string, most: string) => `${points} de ${most}`,
    soFar: 'por ahora',
    missing: (questions: number) =>
      questions === 1 ? 'Falta 1 por corregir' : `Faltan ${questions} por corregir`,
    next: 'Siguiente por corregir',
    isLast: 'Es la última por corregir.',
    noneLeft: 'No queda ninguna por corregir.',
    failed: 'No se ha guardado.',
    tryAgain: 'Probar otra vez',
    pointsOf: (question: string, most: string) => `Puntos de «${question}», de ${most}`,
    choosePoints: (question: string) => `Puntos de «${question}», para elegir`,
    most: (most: string) => `de ${most}`,
    changedByYou: (before: string) => `Lo has cambiado tú: antes, ${before}.`,
    changedBy: (who: string | undefined, before: string) =>
      `${who ? `Lo ha cambiado ${who}` : 'Se ha cambiado'}: antes, ${before}.`,
    correctedBy: (who: string) => `La ha corregido ${who}.`,
    goBackTo: (before: string) => `Volver a ${before}`,
    guide: 'Qué mirar:',
    addComment: 'Añadir comentario',
    toAnswer: (question: string) => `a «${question}»`,
    commentOn: (question: string) => `Comentario a «${question}»`,
    overall: 'Comentario de todo el cuestionario',
    overallHelp: {
      released: 'Quien ha respondido lo lee encima de sus respuestas, con su nota.',
      unreleased: 'Quien ha respondido lo leerá encima de sus respuestas, cuando se publique su nota.',
      /** Its score is never told. */
      never:
        'Sólo lo lee quien ve las respuestas. En «Ajustes» está puesto que quien responde no vea su nota.',
    },
    isReleased: 'Su nota está publicada: verá en el momento lo que cambies aquí.',
  },
  /** To accept what arrives to a request, or not. */
  /** What who sees the submissions writes down of one of them. */
  notes: {
    title: 'Notas internas',
    start: 'Añadir una nota',
    label: 'Nota',
    help: 'La leen todas las personas que ven las respuestas, y no quien la envió.',
    add: 'Añadir',
    blank: 'Escribe la nota.',
    you: 'Tú',
    somebody: 'Alguien que ya no está',
    remove: 'Quitar',
    which: (day: string) => `la nota del ${day}`,
    ask: '¿Quitar esta nota?',
    /** In the table. */
    count: (notes: number) => (notes === 1 ? '1 nota interna' : `${notes} notas internas`),
  },
  /** What who reviews a request and who has sent it write to each other. */
  conversation: {
    title: 'Mensajes',
    start: 'Escribir',
    answer: 'Contestar',
    writing: {
      label: 'Mensaje para quien envió la solicitud',
      add: 'Enviar',
      blank: 'Escribe el mensaje.',
    },
    /** What happens with it, before sending it. */
    byEmail: (email: string, takesEmail: boolean) =>
      `Le llega a ${email} tal como lo escribas, sin tu nombre. Puede contestar desde su página${takesEmail ? ' o al propio correo' : ''}.`,
    inAccount: 'No se le puede avisar por correo: lo leerá cuando entre en «Mis envíos». No ve tu nombre.',
    inLink:
      'No sabemos su correo: sólo lo leerá si vuelve a abrir el enlace de su solicitud. No ve tu nombre.',
    /** Without its name. */
    sender: 'Quien la envió',
    sending: { waiting: 'saliendo por correo', sent: 'enviado por correo' },
    failed: (why: string) => `No se le ha podido enviar por correo. ${why}.`,
    arrivedByEmail: 'por correo',
    fromAnother: (address: string) => `por correo desde otra dirección, ${address}, sin comprobar quién es`,
    waiting: 'Espera que le contestes.',
    settle: 'No hace falta contestar',
    hasChanged: 'Mientras escribías ha llegado otro mensaje. Léelo antes de enviar el tuyo.',
    isNew: 'Acaba de llegar otro mensaje. Léelo antes.',
    /** In the table. */
    isUnanswered: 'Con un mensaje sin contestar',
    arrivedAs: (number: string) => `llegó como ${number}`,
  },
  /** What the unit writes again and again. */
  savedTexts: {
    title: 'Textos guardados',
    none: 'Todavía no hay ninguno. Escribe algo que repitas a menudo, y guárdalo aquí.',
    remove: 'Quitar',
    removeOne: (name: string) => `Quitar «${name}»`,
    removed: (name: string) => `Se ha quitado «${name}».`,
    keep: 'Guardar lo que has escrito, con el nombre',
    example: 'Falta un documento',
    help: 'Lo podrá usar quien revise este formulario. Quita antes los datos de esa persona.',
    isThere: 'Ya hay uno que se llama así: se cambiará por éste.',
    save: 'Guardar',
    change: 'Cambiar',
    saved: (name: string) => `Se ha guardado «${name}».`,
    noName: 'Ponle un nombre, para encontrarlo después.',
    tooLong: (longest: number) => `Es demasiado largo: caben ${written(longest)} caracteres.`,
    doesNotFit: 'No cabe con lo que ya has escrito.',
    problems: {
      taken: 'Ya hay uno que se llama así, y es de otra persona. Ponle otro nombre.',
      too_many: 'Hay demasiados guardados. Quita alguno que ya no uses.',
    },
  },
  /** Two requests that are the same. */
  joining: {
    others: (total: number) =>
      total === 1 ? 'Otra solicitud de la misma persona:' : 'Otras solicitudes de la misma persona:',
    rest: (total: number) => `y ${total} más`,
    question: '¿Es de una solicitud que ya había?',
    start: 'Juntarla con ella',
    title: (number: string) => `¿Juntar la ${number} con otra?`,
    detail:
      'Este correo pasa a los mensajes de la otra, con lo que trae y con vuestras notas. Dejan de ser dos, y no se puede deshacer.',
    which: 'Con cuál',
    another: 'Con otra',
    number: 'Su número',
    numberHelp: 'Como K8ZR-2MWT. Está al principio de su página.',
    action: 'Juntarlas',
    blank: 'Escribe el número.',
    unknown: 'No hay ninguna solicitud con ese número en este formulario.',
    isItself: 'Es el número de ésta. Escribe el de la otra.',
    gone: 'Esa solicitud ya no está. Elige otra.',
    hasChanged:
      'Ya se ha hecho algo con esta solicitud, y se perdería. Cierra esta ventana para ver cómo está.',
    done: (number: string) => `La ${number} ya está aquí, en «Mensajes».`,
  },
  /** What who is answering a form asks about it. */
  doubts: {
    title: 'Dudas',
    show: 'Qué dudas se ven',
    waiting: 'Sin responder',
    all: 'Todas',
    /** The ones that are closed until somebody opens them. */
    helps: 'Ayudas',
    wholeForm: 'Todo el formulario',
    page: (number: number, title: string) => `Página ${number}${title && `: ${title}`}`,
    noTitle: 'Un bloque sin título',
    gone: 'Ya no está en el formulario',
    help: 'La ayuda que tiene ahora',
    noHelp: 'No tiene ninguna ayuda escrita.',
    /** Of what who reads «Más ayuda» says. */
    solved: ({ solved, unsolved }: { solved: number; unsolved: number }) =>
      solved + unsolved === 1
        ? solved
          ? 'Ha resuelto la duda la única vez que lo han dicho'
          : 'No ha resuelto la duda la única vez que lo han dicho'
        : `Ha resuelto la duda ${written(solved)} de ${written(solved + unsolved)} veces`,
    noOpinions: 'Nadie ha dicho todavía si resuelve la duda',
    noHelps: {
      title: 'Ninguna pregunta tiene «Más ayuda»',
      detail: 'Se escribe en el editor, en cada pregunta, bloque o página.',
    },
    /** Of a text to accept, with the help that it has. */
    toAccept: 'El texto que se acepta',
    answered: 'Lo que tenía escrito en esa página',
    reply: 'Responder',
    close: 'No hace falta responder',
    /** After one of those two, for who does not see where it is. */
    to: (who: string) => `a ${who}`,
    label: 'Tu respuesta',
    noText: 'Escribe la respuesta.',
    byEmail: 'Le llega por correo, sin decir quién la ha escrito.',
    here: 'La lee al abrir el formulario y en «Mis envíos», sin saber quién la ha escrito.',
    also: 'Responder lo mismo también a',
    send: (total: number) =>
      total === 1 ? 'Enviar la respuesta' : `Enviar la respuesta a ${written(total)}`,
    done: (total: number) =>
      total === 1 ? 'Respuesta enviada.' : `Respuesta enviada a ${written(total)} personas.`,
    isClosed: 'Cerrada sin responder. Sigue en «Todas», por si cambias de idea.',
    remove: {
      action: 'Eliminar',
      /** After it, for who does not see where it is. */
      of: (who: string) => `la duda de ${who}`,
      ask: (who: string) => `¿Eliminar la duda de ${who}?`,
      isFinal: 'No se puede recuperar. Quien preguntó tampoco la verá.',
      withAnswer: 'No se puede recuperar, ni la respuesta. Quien preguntó tampoco las verá.',
      unanswered: 'Nadie la ha respondido, y no se puede recuperar. Quien preguntó tampoco la verá.',
      done: 'Duda eliminada.',
    },
    /** Somebody else has answered them meanwhile. */
    others: (total: number) =>
      total === 1
        ? 'Otra persona ya había respondido una, y se queda como está.'
        : `Otra persona ya había respondido ${written(total)}, y se quedan como están.`,
    by: (name: string) => `Respondió ${name}`,
    closedBy: (name: string, when: string) => `La cerró ${name} sin responder, el ${when}.`,
    emails: {
      waiting: 'El correo está saliendo',
      sent: 'Correo enviado',
      failed: 'El correo no se ha podido entregar',
    },
    /** The email that says that there are new ones. */
    notify: 'Avisarme por correo',
    told: (names: string[], isMine: boolean) =>
      `${isMine ? 'También se' : 'Se'} avisa a ${list.format(names)}.`,
    nobody: 'Nadie recibe un aviso cuando llega una duda.',
    cannotNotify: 'A ti no te podemos avisar, porque tu correo no está comprobado en tu cuenta.',
    notNotified: 'No se ha podido cambiar el aviso. Vuelve a intentarlo.',
    nothingWaiting: { title: 'No hay dudas sin responder' },
    nothing: {
      title: 'Nadie ha preguntado nada todavía',
      detail: 'Cuando alguien pregunte algo mientras responde, lo verás aquí.',
    },
    off: 'Este formulario ya no admite dudas. Se cambia en',
    /** What a part of the form explains. */
    changing: {
      change: 'Cambiar la ayuda',
      write: 'Escribir una ayuda',
      /** After one of those two, for who does not see where it is. */
      of: (name: string) => `de «${name}»`,
      help: 'Ayuda',
      description: 'Descripción',
      more: 'Más ayuda',
      in: (label: string, language: string) => `${label} en ${language}`,
      always: 'Se lee siempre.',
      closed: 'Sale cerrada, y la abre quien la necesita.',
      added:
        'Tu respuesta está al final. Escribe antes la duda, con tus palabras, y quita lo que diga de quién era: la va a leer todo el mundo.',
      language: (name: string) => `En ${name}`,
      stillOld: 'Se sigue leyendo la de antes',
      untranslated: (name: string) => `Sin traducir: se lee en ${name}`,
      toAccept:
        'El texto que se acepta sólo se cambia en el editor: al publicarlo, se vuelve a pedir a quien lo tenía a medias.',
      only: 'Se publica sólo esta ayuda. Lo demás que hayas cambiado en el editor sigue sin publicar.',
      publish: 'Publicar la ayuda',
      done: 'Ayuda publicada. Ya la lee quien abre el formulario.',
      notInDraft: 'En el editor habías escrito otra, que se queda como estaba.',
      undone: 'La ayuda vuelve a ser la de antes.',
      same: 'No has cambiado nada.',
      changedNow:
        'Alguien ha cambiado esta ayuda mientras tanto. Arriba está la que hay ahora: si quieres poner la tuya, publícala otra vez.',
      changed: 'No se ha deshecho, porque alguien ha vuelto a cambiar esta ayuda.',
      /** While a doubt is answered, and after that. */
      also: 'Añadirla también a la ayuda',
      alsoHelp: 'Después de enviarla. La puedes cambiar antes de publicarla.',
      add: 'Añadir a la ayuda',
      answerTo: (who: string) => `la respuesta a ${who}`,
    },
  },
  /** What the unit fills in of a submission. */
  /** Of each question that the unit fills in, in the editor and where it is filled in. */
  ofTeam: {
    who: { answered: 'quien respondió', sent: 'quien la envió' },
    neededFor: (states: string[]) => `Hace falta para ${anyOf(states)}`,
    /** Without the states, they have just been said. */
    reads: (who: string, states: string[] | undefined) =>
      `La lee ${who}${states === undefined ? ', pero sólo entonces' : states.length > 0 ? ` cuando queda en ${anyOf(states)}` : ''}`,
  },
  unit: {
    note: (hasTold: boolean) =>
      `Quien la envió no ve este apartado${hasTold ? ': sólo las respuestas que lo indican' : ''}.`,
    nothing: 'Con lo que respondió, aquí no hay nada que rellenar.',
    save: 'Guardar',
    discard: 'Descartar',
    unsaved: (changes: number) => (changes === 1 ? '1 cambio sin guardar' : `${changes} cambios sin guardar`),
    notices: {
      saved: 'Guardado.',
      discarded: 'Descartado.',
      wrong: 'No se ha guardado: corrige lo que está en rojo.',
      changed:
        'No se ha guardado, porque algo ha cambiado mientras tanto. Ya está puesto: míralo e inténtalo otra vez.',
      failed: 'No se ha podido guardar. Inténtalo otra vez.',
    },
    clash: (theirs: string | undefined) =>
      `Mientras tanto, otra persona ${theirs === undefined ? 'la ha dejado en blanco' : `ha puesto «${theirs}»`}. Si guardas, queda lo tuyo.`,
    takeTheirs: 'Dejar lo suyo',
    others: 'Lo que ya no se pide',
    changes: (changes: number) => (changes === 1 ? '1 cambio guardado' : `${changes} cambios guardados`),
    you: 'Tú',
    somebody: 'Alguien que ya no está',
    /** Between what there was and what there is. */
    nowIs: 'ahora',
    blank: 'En blanco',
    leaving: {
      title: 'Hay cambios sin guardar',
      detail: (name: string) => `Están en «${name}».`,
      save: 'Guardar y seguir',
      discard: 'Seguir sin guardar',
    },
  },
  /** To write in many submissions at once, with a spreadsheet. */
  sheet: {
    back: 'Volver a las respuestas',
    limits: 'Un .xlsx de 10 MB como máximo.',
    choose: 'Elegir la hoja',
    chooseAnother: 'Elegir otra',
    orDrop: 'o suéltala aquí',
    drop: 'Suéltala',
    reading: 'Leyéndola…',
    error: 'Error:',
    problems: {
      'too-heavy': {
        what: 'Es demasiado grande.',
        instead: 'Quita las columnas que no hagan falta y vuelve a guardarla.',
      },
      'other-kind': {
        what: 'No es una hoja de cálculo .xlsx.',
        instead: 'Ábrela con Excel, LibreOffice o Google Sheets y guárdala como .xlsx.',
      },
      'old-excel': {
        what: 'Es un Excel antiguo (.xls), y no se puede leer aquí.',
        instead: 'Ábrelo y guárdalo como .xlsx.',
      },
      password: {
        what: 'Tiene contraseña.',
        instead: 'Ábrela, guarda una copia sin contraseña y elige esa.',
      },
      broken: {
        what: 'No se puede abrir. Puede que esté dañada.',
        instead: 'Ábrela con su programa, guárdala otra vez y prueba con esa.',
      },
      'no-number': {
        what: 'No tiene la columna Número.',
        instead:
          'Hace falta para saber de qué respuesta es cada fila. Descarga la hoja otra vez, y no cambies ese título.',
      },
      'no-email': {
        what: 'No tiene la columna Correo.',
        instead:
          'Hace falta para saber de quién es cada fila. Ponle ese título a la columna con los correos, o descarga la hoja otra vez.',
      },
      'no-columns': {
        what: 'No tiene ninguna de las columnas que se pueden rellenar.',
        instead: 'Los títulos tienen que ser como los de arriba.',
      },
      repeated: { what: 'Tiene dos veces la misma columna.', instead: 'Deja sólo la que vale.' },
      blank: {
        what: 'No hay nada escrito en esas columnas.',
        instead: 'Rellénalas, guarda la hoja y elígela otra vez.',
      },
      'too-long': { what: 'Tiene más de 20.000 filas.', instead: 'Repártelas en varias hojas.' },
      changed: {
        what: 'El formulario ha cambiado mientras tanto, y así no se puede guardar.',
        instead: 'Mira qué se puede rellenar ahora y elige la hoja otra vez.',
      },
      failed: { what: 'No se ha podido comprobar.', instead: 'Mira si tienes conexión y elígela otra vez.' },
    },
    twice: (title: string) => `Tiene dos columnas «${title}».`,
    wrong: {
      title: (total: number) =>
        total === 1 ? 'Hay una cosa por corregir' : `Hay ${written(total)} cosas por corregir`,
      detail: 'No se ha guardado nada. Corrígelo en la hoja, guárdala y elígela otra vez.',
      line: (line: number) => `Fila ${written(line)}`,
      all: 'Toda la fila',
    },
    nothing: 'Lo que pone la hoja es lo que ya había.',
    /** To its people. */
    tell: 'Avisar por correo',
    same: (total: number) =>
      total === 1 ? 'Otra se queda como está.' : `Otras ${written(total)} se quedan como están.`,
    others: (total: number) => `Y ${written(total)} más.`,
    changed:
      'Algo ha cambiado mientras lo mirabas, y no se ha guardado nada. Esto es lo que cambiaría ahora.',
    failed: 'No se ha podido guardar. Comprueba tu conexión y vuelve a intentarlo.',
    before: 'antes',
    blank: 'En blanco',
  },
  /** What is of the unit, in the ones that there are. */
  teamSheet: {
    title: 'Rellenar desde una hoja de cálculo',
    steps: {
      download: {
        title: 'Descarga las respuestas',
        detail: 'Van con lo que ya esté relleno. Si tienes la hoja de antes, también sirve.',
      },
      write: {
        title: 'Rellena estas columnas y guárdala',
        detail:
          'No cambies sus títulos, ni la columna Número. Las demás no se leen: puedes quitarlas. Una casilla en blanco no borra lo que haya.',
      },
      upload: { title: 'Súbela', detail: 'Antes de guardar nada, verás qué va a cambiar.' },
    },
    action: 'Descargar la hoja',
    told: 'lo lee quien respondió',
    willChange: (total: number) =>
      total === 0
        ? 'No hay nada nuevo'
        : total === 1
          ? 'Va a cambiar 1 respuesta'
          : `Van a cambiar ${written(total)} respuestas`,
    unknown: (numbers: string[], others: number) =>
      numbers.length === 1
        ? `Aquí no hay ninguna respuesta con el número ${numbers[0]}. Esa fila no se usa.`
        : `Aquí no hay ninguna respuesta con estos números, y sus filas no se usan: ${numbers.join(', ')}${others > 0 ? ` y ${written(others)} más` : ''}.`,
    withoutNumber: (total: number) =>
      total === 1
        ? 'Una fila no tiene número, y no se usa.'
        : `${written(total)} filas no tienen número, y no se usan.`,
    save: (total: number) => (total === 1 ? 'Guardar 1 respuesta' : `Guardar ${written(total)} respuestas`),
    saved: (total: number) =>
      total === 1 ? 'Guardado en 1 respuesta.' : `Guardado en ${written(total)} respuestas.`,
    nothingToFill: {
      title: 'Aquí no hay nada que rellenar así',
      detail: 'El formulario no tiene preguntas para la unidad, o se calculan solas.',
    },
  },
  /** A form that nobody answers: one for each person, that only reads its own. */
  deliveries: {
    add: 'Añadir desde una hoja de cálculo',
    /** The button that opens both ways to do it, and each one. */
    menu: { add: 'Añadir', one: 'A una persona', sheet: 'Desde una hoja de cálculo' },
    /** By hand. */
    one: {
      add: 'Añadir a una persona',
      change: (number: string) => `Cambiar ${number}`,
      short: 'Cambiar',
      back: (number: string) => `Volver a ${number}`,
      whose: 'Para quién',
      receiverHelp: 'Con el que esa persona entra aquí.',
      hasReader:
        'Esa persona ya ha entrado y lo puede leer. Si era para otra, elimina esta respuesta y añade una nueva.',
      blank: 'Aquí no se puede poner: se queda en blanco.',
      tellHelp: 'Recibe un enlace que abre lo suyo, aunque no tenga cuenta. El correo no dice qué hay.',
      actions: 'Guardar',
      save: (isChange: boolean, isTold: boolean) =>
        `${isChange ? 'Guardar' : 'Añadir'}${isTold ? ' y avisar' : ''}`,
      added: (number: string, isTold: boolean) =>
        `Añadida ${number}. ${isTold ? 'El aviso ya está saliendo.' : 'Su persona ya la puede leer.'}`,
      another: 'Añadir otra',
      changed: (isTold: boolean) =>
        isTold ? 'Guardado. El aviso ya está saliendo.' : 'Guardado. Su persona lee ya lo nuevo.',
      /** Why it has not been kept. */
      failures: {
        already: 'Esa persona ya tiene una igual.',
        changed: 'Alguien ha cambiado algo mientras tanto. Repásalo y guarda otra vez.',
        has_reader: 'Esa persona ya ha entrado y lo puede leer: el correo ya no se puede cambiar.',
        not_delivered: 'Ahora no se puede: el formulario ya no lo rellena la unidad.',
        too_many: 'Hoy ya no puedes avisar a nadie más. Quita la marca y guárdalo sin avisar.',
      },
      leaving: { title: '¿Salir sin guardar?', action: 'Salir' },
    },
    none: {
      title: 'Todavía no hay nada para nadie',
      detail: 'Escribe una fila por persona en una hoja de cálculo. Cada una leerá sólo lo suyo.',
    },
    to: 'Para',
    neverCame: 'todavía no ha entrado nunca con ese correo',
    /** Whether its person has been told by email. */
    notice: {
      waiting: 'El aviso por correo está saliendo.',
      sent: (when: string) => `Se le avisó por correo: ${when}.`,
      failed: (why: string) => `No se le ha podido avisar por correo. ${why}.`,
      never: 'No se le ha avisado por correo.',
      tell: 'Avisar ahora',
      again: 'Volver a avisar',
      tooMany: 'Hoy ya no puedes avisar a más personas. Prueba mañana.',
    },
    /** All the ones that nobody was told of. */
    untold: {
      action: (total: number) => (total === 1 ? 'Enviar 1 aviso' : `Enviar ${written(total)} avisos`),
      ask: (total: number) =>
        total === 1 ? '¿Enviar el aviso que falta?' : `¿Enviar los ${written(total)} avisos que faltan?`,
      detail:
        'Cada persona recibe un enlace que abre lo suyo, aunque no tenga cuenta. El correo no dice qué hay.',
      tooMany: 'Hoy no puedes enviar tantos. Prueba mañana.',
      sent: 'Los avisos ya están saliendo.',
    },
    unreached: {
      title: (total: number) =>
        total === 1
          ? 'No se ha podido avisar por correo a una persona:'
          : `No se ha podido avisar por correo a ${written(total)} personas:`,
      others: (total: number) => `Y ${total === 1 ? 'otra más' : `otras ${written(total)} más`}.`,
      forget: 'Descartar',
    },
    sheet: {
      title: 'Añadir desde una hoja de cálculo',
      steps: {
        download: {
          title: 'Descarga la hoja',
          detail: 'Tiene una columna por pregunta, y lo que ya hayas añadido.',
        },
        write: {
          title: 'Escribe una fila por persona y guárdala',
          detail:
            'Sin cambiar estos títulos. El número déjalo en blanco: se lo pone Kadu Forms. Si cambias algo en una fila que ya tiene número, se cambia esa.',
        },
        upload: { title: 'Súbela', detail: 'Antes de guardar nada, verás qué va a leer cada persona.' },
      },
      action: 'Descargar la hoja',
      email: 'Correo',
      whose: 'de quién es',
      required: 'no puede ir en blanco',
      notInSheet: (labels: string[]) =>
        labels.length === 1
          ? `«${labels[0]}» no se puede escribir en una hoja de cálculo, y se queda en blanco.`
          : `Estas no se pueden escribir en una hoja de cálculo, y se quedan en blanco: ${list.format(labels.map((label) => `«${label}»`))}.`,
      willArrive: (added: number, changed: number) =>
        added + changed === 0
          ? 'No hay nada nuevo'
          : list.format([
              ...(added > 0 ? [`${written(added)} ${added === 1 ? 'nueva' : 'nuevas'}`] : []),
              ...(changed > 0 ? [`${written(changed)} ${changed === 1 ? 'cambia' : 'cambian'}`] : []),
            ]),
      withoutAccount: (people: number) =>
        people === 1
          ? 'Una persona no ha entrado nunca aquí: repasa que su correo esté bien escrito.'
          : `${written(people)} personas no han entrado nunca aquí: repasa que sus correos estén bien escritos.`,
      noServer:
        'Kadu Forms no puede avisar a nadie, porque falta un servidor de correo. Envíales tú la dirección del formulario: al entrar con ese correo, cada persona encuentra lo suyo.',
      tellHelp: (isOnlySome: boolean) =>
        `${isOnlySome ? 'Sólo de las nuevas. ' : ''}Cada persona recibe un enlace que abre lo suyo, aunque no tenga cuenta. El correo no dice qué hay.`,
      tooMany: (left: number) =>
        left === 0
          ? 'Hoy ya no puedes avisar a nadie más. Deja la hoja para mañana, o añádelas sin avisar.'
          : `Hoy sólo puedes avisar a ${left === 1 ? 'una persona más' : `${written(left)} personas más`}. Deja las demás para mañana, o añádelas sin avisar.`,
      change: (number: string) => `cambia ${number}`,
      save: (added: number, changed: number) => {
        const total = written(added + changed)
        if (changed === 0) return added === 1 ? 'Añadir 1' : `Añadir ${total}`
        return added === 0 ? `Cambiar ${total}` : `Guardar ${total}`
      },
      saveAndTell: (added: number, changed: number) =>
        `${changed === 0 ? 'Añadir' : 'Guardar'} ${written(added + changed)} y avisar`,
      saved: (added: number, changed: number, isTold = false) => {
        const total = added + changed
        const kept = total === 1 ? 'Guardada 1 respuesta.' : `Guardadas ${written(total)} respuestas.`
        if (isTold)
          return `${kept} ${added === 1 ? 'El aviso ya está saliendo.' : 'Los avisos ya están saliendo.'}`
        return `${kept} ${total === 1 ? 'Su persona ya la puede leer.' : 'Cada persona ya puede leer la suya.'}`
      },
      nothingToFill: {
        title: 'Aquí no hay nada que escribir así',
        detail: 'El formulario no tiene ninguna pregunta que se pueda poner en una hoja de cálculo.',
      },
    },
  },
  /** The requests that wait for somebody, of all its forms. */
  inbox: {
    title: 'Por revisar',
    which: 'De qué formulario',
    all: 'Todos',
    requests: (total: number) => (total === 1 ? ' solicitud' : ' solicitudes'),
    pages: 'Páginas de solicitudes',
    columns: {
      number: 'Número',
      form: 'Formulario',
      person: 'Enviada por',
      arrived: 'Llegó',
      state: 'Estado',
    },
    /** It is not known who has sent it. */
    noName: 'Sin nombre',
    ago: (days: number) => `hace ${days.toLocaleString('es-ES')} días`,
    /** Who had sent it has done what it was asked for. */
    corrected: 'ya corregida',
    /** And nobody has answered. */
    hasWritten: 'ha escrito',
    waiting: (total: number) =>
      total === 1
        ? 'Hay 1 más que espera a que la corrija quien la envió.'
        : `Hay ${total.toLocaleString('es-ES')} más que esperan a que las corrijan quienes las enviaron.`,
    none: {
      title: 'No queda nada por revisar',
      detail: 'Las solicitudes y las dudas que lleguen irán saliendo aquí.',
    },
    noForms: {
      title: 'Todavía no tienes solicitudes',
      detail:
        'Aquí se juntan las de todos los formularios que puedes ver y son una solicitud. Eso se marca al editarlos.',
    },
    /** Before the requests, if there are both. */
    onlyRequests: 'Solicitudes',
    toAnswer: 'Dudas sin responder',
    doubts: (total: number) => (total === 1 ? '1 duda' : `${written(total)} dudas`),
    /** How many doubts, and when the first one was asked. */
    awaiting: (total: number, days: number) => {
      const when = days === 0 ? 'de hoy' : days === 1 ? 'de ayer' : `de hace ${written(days)} días`
      return `${messages.inbox.doubts(total)}, ${total > 1 && days > 0 ? 'la más antigua ' : ''}${when}`
    },
    /** In the list of forms. */
    toReview: (total: number) => `${total.toLocaleString('es-ES')} por revisar`,
    /** After the last one of a form. */
    others: 'Por revisar en otros formularios',
  },
  reviewing: {
    state: 'En qué está',
    done: 'Qué se ha hecho',
    you: 'Tú',
    onlyHere: 'no lo lee quien la envió',
    /** Who has sent it, when it is what it has done. */
    sender: 'Quien la envió',
    senderMessage: 'Lo que explica',
    /** `into` is how it is called the only one in which it can be put, if its form gives it a name. */
    move: (to: UsualState, from: RequestState, into: string | undefined) => {
      const isWaiting = from.phase === 'waiting'
      if (to === 'accepted') return 'Aceptar'
      if (to === 'denied') return 'Denegar'
      if (to === 'correcting') return isWaiting ? 'Cambiar lo que se pide' : 'Pedir que la corrija'
      if (isWaiting) return 'Dejar de pedirlo'
      if (from.phase !== 'open') return 'Volver a revisarla'
      if (into) return `Pasar a «${into}»`
      return from.kind === 'received' ? 'Poner en revisión' : 'Cambiar de estado'
    },
    ask: (to: UsualState, from: RequestState, number: string, name: string | undefined) => {
      const which = `la solicitud ${name ? `de ${name}` : number}`
      if (to === 'accepted') return `Aceptar ${which}`
      if (to === 'denied') return `Denegar ${which}`
      if (from.phase === 'waiting') return `Dejar de pedir que corrija ${which}`
      return from.phase === 'open' ? `Cambiar de estado ${which}` : `Volver a revisar ${which}`
    },
    /** To choose the one in which it is put, or to say it if there is only one. */
    into: 'En qué queda',
    willBe: (state: string) => `Queda en «${state}».`,
    needed: (state: string) => `Lo que hace falta para «${state}»`,
    /** Of a submission that waits for it. */
    isLate: 'No la ha corregido a tiempo',
    /** In the table. */
    until: (day: string) => `hasta el ${day}`,
    late: 'fuera de plazo',
    /** What has changed since it was asked. */
    corrected: {
      changed: (questions: string) => `Ha cambiado: ${questions}`,
      nothing: 'No ha cambiado ninguna respuesta.',
      before: 'Antes',
      after: 'Ahora',
    },
    /** While somebody says what has to be corrected. */
    asking: {
      start: 'Marca las respuestas que hay que corregir y escribe por qué.',
      mark: 'Pedir que la corrija',
      why: 'Qué hay que corregir',
      unmark: 'Quitar',
      of: (question: string) => ` «${question}»`,
      count: (marked: number) =>
        marked === 0
          ? 'Ninguna respuesta marcada'
          : marked === 1
            ? '1 respuesta por corregir'
            : `${marked} respuestas por corregir`,
      blank: 'Escribe qué hay que corregir.',
      /** To write it with a click. */
      usual: {
        blank: ['Hace falta responderla.'],
        file: ['No se lee bien.', 'Falta una página.', 'No es el documento que se pide.'],
        table: ['Falta alguna fila.', 'Hay una fila que no es correcta.'],
        text: ['Explícalo un poco más.', 'No es correcto.'],
        other: ['No es correcto.'],
      },
      goOn: 'Seguir',
      cancel: 'Cancelar',
      title: (number: string, name: string | undefined) =>
        name ? `Pedir a ${name} que corrija la solicitud` : `Pedir que corrija la solicitud ${number}`,
      action: 'Pedírselo',
      until: 'Hasta qué día',
      untilHelp: 'Ese día incluido. Si no la corrige, puedes darle más tiempo o resolverla.',
      badUntil: 'Pon un día que no haya pasado, de aquí a un año como mucho.',
      message: 'Algo más que le quieras decir',
      onlyMessage: 'Qué hay que corregir',
      messageHelp: 'Lo leerá quien la envió. Tu nombre no sale.',
      emailHelp: (address: string) =>
        `A ${address}. Dice que hay algo que corregir y hasta cuándo, y no qué.`,
    },
    /** To correct something of what was sent. */
    amending: {
      start: 'Corregir algún dato',
      title: 'Corregir datos',
      count: (changed: number) =>
        changed === 0
          ? 'Ningún dato cambiado'
          : changed === 1
            ? '1 dato cambiado'
            : `${changed} datos cambiados`,
      hint: 'Para una errata, o lo que ya te hayan dicho. Si te lo tiene que decir quien la envió, pídele que la corrija.',
      fixed: 'Sólo lo puede cambiar quien la envió.',
      cancel: 'Cancelar',
      goOn: 'Seguir',
      ask: (number: string, name: string | undefined) =>
        `Corregir datos de la solicitud ${name ? `de ${name}` : number}`,
      action: 'Corregir',
      done: 'Datos corregidos.',
      amended: 'Datos corregidos',
      putBack: 'Volver a poner lo de antes',
      putBackReason: 'Se deja como estaba.',
      /** Who sees only some of them has put it among the others. */
      notSeen: (number: string) =>
        `Has corregido la ${number}. Con lo que pone ahora, ya no es de las que puedes ver.`,
      leaving: {
        title: '¿Dejar de corregir los datos?',
        detail: 'Lo que has cambiado no se ha guardado.',
        action: 'Dejarlo',
      },
    },
    /** Before reviewing again one that its person does not want any more. */
    wasWithdrawn: 'La retiró quien la envió: vuelve a revisarla sólo si te lo ha pedido.',
    isRead: {
      account: 'Quien la envió lo verá en «Mis envíos».',
      link: 'Quien la envió lo verá con su enlace, el que le salió al enviarla.',
      nobody: 'No se sabe quién la envió, así que no lo podrá ver: díselo si hace falta.',
    },
    email: 'Avisar por correo',
    emailHelp: (address: string) => `A ${address}. Dice que hay novedades, y no cuáles.`,
    isEmailed: 'se le avisó por correo',
    why: 'Por qué',
    whyHelp: 'Lo leerá quien la envió. Tu nombre no sale.',
    whyHelpAlone: 'Lo leerán las personas que ven las respuestas.',
    missing: 'Escribe por qué.',
    comment: 'Comentario',
    tell: 'Que lo lea quien la envió',
    tellHelp: 'Tu nombre no sale. Sin marcar, sólo lo leen las personas que ven las respuestas.',
    next: 'Siguiente por revisar',
    isLast: 'Es la última por revisar.',
    noneLeft: 'No queda ninguna por revisar.',
    hasChanged: 'Ha cambiado mientras la mirabas, y no se ha hecho nada. Mira cómo está ahora.',
    changed: (state: string, canMove: boolean) =>
      `Ha cambiado mientras la mirabas, y no se ha hecho nada: ahora está «${state}».${canMove ? ' Ciérralo y mírala antes de seguir.' : ' Lo que has escrito sigue aquí, por si lo quieres copiar.'}`,
  },
  /** To correct what everybody has answered to a question, and then to the next one. */
  byQuestion: {
    title: 'Corregir por pregunta',
    questions: 'Preguntas',
    question: 'Pregunta',
    byPerson: 'Las corriges tú',
    byItself: 'Se corrigen solas',
    option: (question: string, pending: number) =>
      `${question} (${pending === 1 ? 'falta 1' : `faltan ${pending.toLocaleString('es-ES')}`})`,
    missing: (pending: number) => (pending === 1 ? 'Falta 1' : `Faltan ${pending.toLocaleString('es-ES')}`),
    wrong: (total: number) =>
      total === 1 ? '1 no acertada' : `${total.toLocaleString('es-ES')} no acertadas`,
    partly: (total: number) => `${total.toLocaleString('es-ES')} en parte`,
    allRight: 'Todas acertadas',
    isDone: 'Corregida',
    nobody: 'Sin respuestas',
    left: (answers: number, questions: number) =>
      `${answers.toLocaleString('es-ES')} por corregir, en ${questions === 1 ? 'una pregunta' : `${questions} preguntas`}`,
    onlyPending: 'Sólo las que faltan',
    withNames: 'Ver de quién es cada una',
    answer: (place: number) => `Respuesta ${place.toLocaleString('es-ES')}`,
    /** Its own name can say whose it is. */
    file: (place: number, name: string) => {
      const [, kind] = /\.([^.]+)$/.exec(name) ?? []
      return `Fichero ${place}${kind ? `, ${kind.toUpperCase()}` : ''}`
    },
    before: 'Respondió una versión anterior',
    beforeWith: (question: string) => `Se le preguntó «${question}»`,
    isReleased: 'Nota publicada: lo ve en el momento',
    more: (total: number) => `Ver ${total.toLocaleString('es-ES')} más`,
    blank: (people: number) =>
      people === 1
        ? '1 persona la ha dejado sin responder.'
        : `${people.toLocaleString('es-ES')} personas la han dejado sin responder.`,
    verdicts: { wrong: 'No acertadas', partly: 'En parte', right: 'Acertadas' },
    together: 'Las que dicen lo mismo están juntas.',
    ifAccepted: 'Si das una por buena, vale también para quien responda desde ahora.',
    accept: 'Dar por buena',
    reject: 'Ya no vale',
    accepted: (answer: string, scores: string) => `«${answer}» ya vale. ${scores}`,
    rejected: (answer: string, scores: string) => `«${answer}» ya no vale. ${scores}`,
    /** Without the points, if they are not the same for all of them. */
    scores: (isMore: boolean, people: number, points?: number) =>
      people === 0
        ? 'No cambia ninguna nota.'
        : `${isMore ? 'Sube' : 'Baja'}${points ? ` ${ofPoints(points)}` : ''} la nota de ${people === 1 ? '1 persona' : `${written(people)} personas`}.`,
    notAccepted: 'No se ha podido cambiar. Vuelve a intentarlo.',
    people: (total: number) => (total === 1 ? '1 persona' : `${total.toLocaleString('es-ES')} personas`),
    byHand: 'Con los puntos cambiados a mano',
    thisQuestion: 'Esta pregunta',
    alone: 'Se corrige sola',
    of: (total: number) => `de ${total.toLocaleString('es-ES')}`,
    keys: 'Escribe los puntos y pulsa Intro para pasar a la siguiente.',
    next: 'Siguiente pregunta',
    isLast: 'Es la última pregunta.',
  },
  /** To publish the scores of a questionnaire, or to hide them. */
  release: {
    /** Of all the ones that can be. */
    publishAll: 'Publicar las notas',
    hideAll: 'Ocultar las notas',
    publish: {
      ask: (total: number) =>
        total === 1 ? '¿Publicar su nota?' : `¿Publicar ${total.toLocaleString('es-ES')} notas?`,
      action: (total: number) =>
        total === 1 ? 'Publicar su nota' : `Publicar ${total.toLocaleString('es-ES')} notas`,
      detail: (total: number, told: Told) =>
        `${total === 1 ? 'Quien ha respondido' : 'Cada persona'} verá ${told === 'nothing' ? 'su nota' : whatIsTold[told]}, y tus comentarios.`,
      pending: (total: number) =>
        total === 1
          ? 'La que falta por corregir no se publica.'
          : `Las ${total.toLocaleString('es-ES')} que faltan por corregir no se publican.`,
      done: (total: number, told: number) =>
        [
          total === 1 ? 'Nota publicada.' : `${total.toLocaleString('es-ES')} notas publicadas.`,
          ...(told > 0
            ? [`Se lo decimos por correo${told < total ? ` a ${told.toLocaleString('es-ES')}` : ''}.`]
            : []),
        ].join(' '),
      /** With an email, that some people need to read it. */
      tell: {
        name: 'Decírselo por correo',
        help: 'Con un enlace para leerla. La nota no va en el correo.',
        only: (byLink: number, total: number) =>
          total === 1
            ? 'Sólo se puede leer con el enlace del correo.'
            : `${byLink.toLocaleString('es-ES')} sólo se ${byLink === 1 ? 'puede' : 'pueden'} leer con el enlace del correo.`,
      },
      notRead: (notRead: number, total: number, sendsEmail: boolean) =>
        `${
          notRead < total ? `${notRead.toLocaleString('es-ES')} no` : 'No'
        } ${notRead === 1 ? 'la' : 'las'} podrá leer nadie: no se sabe quién ${notRead === 1 ? 'la' : 'las'} envió${sendsEmail ? ', ni su correo' : ''}.`,
    },
    hide: {
      ask: (total: number) =>
        total === 1 ? '¿Ocultar su nota?' : `¿Ocultar ${total.toLocaleString('es-ES')} notas?`,
      action: (total: number) =>
        total === 1 ? 'Ocultar su nota' : `Ocultar ${total.toLocaleString('es-ES')} notas`,
      detail: (total: number) =>
        total === 1
          ? 'Dejará de verla, aunque puede que ya la haya leído. No le avisamos, y puedes volver a publicarla.'
          : 'Dejarán de verlas, aunque puede que ya las hayan leído. No avisamos a nadie, y puedes volver a publicarlas.',
      done: (total: number) =>
        total === 1 ? 'Nota ocultada.' : `${total.toLocaleString('es-ES')} notas ocultadas.`,
    },
    found: (search: string, total: number) =>
      total === 1 ? `Es la que contiene «${search}».` : `Son las que contienen «${search}».`,
    pick: {
      with: 'Con las elegidas',
      all: 'Elegir todas las que se ven',
      one: (number: string) => `Elegir la respuesta ${number}`,
      total: (total: number) => `${total.toLocaleString('es-ES')} ${total === 1 ? 'elegida' : 'elegidas'}`,
      /** Followed by which ones they are. */
      others: (total: number) => `Elegir las ${total.toLocaleString('es-ES')}`,
      unreleased: 'sin publicar',
    },
  },
  /** The requests that arrive by email. */
  byEmail: {
    settings: {
      title: 'Solicitudes por correo',
      takes: 'Recibir también las que lleguen por correo',
      help: 'Cada correo que se envíe a su dirección será una solicitud más, y a quien escribe le llega su número',
      notPublished: 'Cuando lo publiques como solicitud',
      address: 'Dirección a la que hay que escribir',
      tooLong: 'La dirección de este formulario es demasiado larga para un correo.',
      always: 'Llegan también con el formulario cerrado. Nadie comprueba que quien escribe sea quien dice.',
      answers: 'Qué va a cada pregunta',
      answersHelp:
        'Lo que no vaya a ninguna se lee en el correo. Lo que falte se le puede pedir, o lo puede completar quien la revisa.',
      noQuestions: 'El formulario no tiene preguntas en las que encaje: todo se lee en el correo.',
      onlyInEmail: 'A ninguna: sólo en el correo',
      parts: {
        text: 'Lo que ha escrito',
        subject: 'El asunto',
        name: 'El nombre de quien escribe',
        address: 'Su dirección de correo',
        files: 'Los ficheros',
      },
    },
    received: {
      title: 'Correo recibido',
      original: 'Descargar el original',
      noSubject: 'Sin asunto',
      noText: 'No tiene texto.',
      /** What came with it and is not with the other files. */
      lost: {
        virus: (name: string) => `«${name}» tenía un virus, y no se ha guardado`,
        program: (name: string) => `«${name}» es un programa`,
        'too-heavy': (name: string) => `«${name}» ocupa demasiado`,
        'no-files': (name: string) => `«${name}» no se ha guardado: aquí no se pueden adjuntar ficheros`,
      },
      inOriginal: 'sólo está en el original',
    },
    /** After who has sent it. */
    unchecked: 'por correo, sin comprobar quién es',
    discarded: {
      title: 'Correos descartados',
      detail: (days: number) =>
        `No parecían solicitudes, y a quien escribió no se le ha contestado. Se borran a los ${days} días.`,
      some: (total: number) =>
        total === 1
          ? 'Ha llegado 1 correo que no parecía una solicitud.'
          : `Han llegado ${written(total)} correos que no parecían solicitudes.`,
      see: (total: number) => (total === 1 ? 'Verlo' : 'Verlos'),
      none: { title: 'No hay ninguno', detail: 'Los correos que no parezcan una solicitud saldrán aquí.' },
      others: (shown: number, total: number) => `Se ven los ${written(shown)} últimos, de ${written(total)}.`,
      nobody: 'No dice quién lo envía',
      files: (names: string[]) => `Con ${names.map((name) => `«${name}»`).join(', ')}.`,
      why: {
        automatic: 'Lo ha escrito un programa, como el aviso de que alguien está de vacaciones.',
        undelivered: 'Es un aviso de que otro correo no ha llegado.',
        list: 'Es para una lista de personas, como un boletín.',
        'no-reply': 'Dice que nadie lee lo que se le conteste.',
        junk: 'El servidor de correo ha pensado que no era deseado.',
        'too-many': 'Esa dirección había enviado más de veinte en una hora.',
        suspended: 'El formulario estaba suspendido.',
      },
      submit: 'Convertir en solicitud',
      done: 'Ya es una solicitud.',
      /** If it answers to one. */
      add: (number: string) => `Añadir a la solicitud ${number}`,
      added: 'El correo ya está en los mensajes de su solicitud.',
      gone: 'Ese correo ya no está entre los descartados.',
    },
  },
  submission: {
    /** What the form writes with it. */
    letters: {
      title: 'Documentos',
      back: 'Volver a la respuesta',
      advice: 'Para guardarlo en un fichero, elige «Guardar como PDF» donde se elige la impresora.',
      print: 'Imprimir o guardar en PDF',
      draft: {
        short: 'borrador',
        long: 'Es un borrador: quien la envió todavía no lo puede leer, porque es para cuando la solicitud esté en otro estado.',
      },
      onlyForTeam: {
        short: 'sólo para quien la recibe',
        long: 'Este documento es sólo para quien ve las respuestas: quien la envió no sabe que existe.',
      },
    },
    title: (number: string) => `Respuesta ${number}`,
    by: 'Enviado por',
    /** The one after which it was sent, and the ones that were sent after it. */
    linked: { follows: 'Viene de', followedBy: 'Después envió' },
    answeredIn: (language: string) => `Respondida en ${language}`,
    versionBefore: (version: number) => `Con la versión ${version} del formulario, que ya no es la de ahora.`,
    seeVersion: 'Ver cómo era',
    took: (time: string) => `Tardó ${time}`,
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
  confirm: {
    cancel: 'Cancelar',
    failed: 'No se ha podido hacer. Comprueba tu conexión y vuelve a intentarlo.',
  },
  removal: {
    remove: 'Eliminar',
    onlyOwner: {
      is: 'Este formulario es de ',
      can: ', que es quien puede eliminarlo y eliminar respuestas.',
      write: (owner: string) => `Escribir a ${owner}`,
    },
    askOne: (number: string) => `¿Eliminar la respuesta ${number}?`,
    removedOne: 'Se ha eliminado la respuesta',
    isFinalOne: 'No se puede recuperar',
    canAnswerAgain: 'Quien la envió podrá volver a responder.',
    cannotAnswerAgain: 'Como es anónima, no se sabe quién la envió: no podrá volver a responder.',
    removeAll: (total: number) =>
      total === 1 ? 'Eliminar la respuesta' : `Eliminar las ${total.toLocaleString('es-ES')} respuestas`,
    askAll: (total: number) =>
      total === 1
        ? '¿Eliminar la única respuesta?'
        : `¿Eliminar las ${total.toLocaleString('es-ES')} respuestas?`,
    removedAll: (total: number) =>
      total === 1
        ? 'Se ha eliminado la respuesta.'
        : `Se han eliminado las ${total.toLocaleString('es-ES')} respuestas.`,
    areFinal: 'No se pueden recuperar',
    norFiles: ', ni sus ficheros',
    downloadBefore: 'Si te van a hacer falta, descarga antes',
    theSubmission: 'la respuesta',
    theSubmissions: 'las respuestas',
    andFiles: { and: ' y ', files: 'los ficheros' },
    write: (total: number) => `Escribe ${total.toLocaleString('es-ES')} para confirmarlo`,
    wrongNumber: (total: number) =>
      `Escribe ${total.toLocaleString('es-ES')}, el número de respuestas que se van a eliminar.`,
    haveChanged: (more: number) =>
      more > 0
        ? `Mientras lo decidías ${more === 1 ? 'ha llegado 1 más' : `han llegado ${more.toLocaleString('es-ES')} más`}. Todavía no se ha eliminado ninguna.`
        : hasChanged,
    submissions: {
      title: 'Las respuestas',
      detail: 'Las que hay ahora. El formulario se queda como está.',
      onlyOne: 'Sólo hay una. El formulario se queda como está.',
      noneYet: 'Todavía no hay ninguna.',
      noneLeft: 'Ya no queda ninguna.',
      areKept: (institution: string) => `${institution} no permite eliminarlas.`,
    },
    hasChanged,
    doubts: {
      title: 'Las dudas',
      detail: 'Con lo que se ha respondido a cada una. Llevan el correo de quien preguntó.',
      remove: (total: number) => (total === 1 ? 'Eliminar la duda' : `Eliminar las ${written(total)} dudas`),
      ask: (total: number) =>
        total === 1 ? '¿Eliminar la única duda?' : `¿Eliminar las ${written(total)} dudas?`,
      isFinal: 'No se pueden recuperar. Quien preguntó tampoco las verá.',
      removed: (total: number) =>
        total === 1 ? 'Se ha eliminado la duda.' : `Se han eliminado las ${written(total)} dudas.`,
    },
    form: {
      title: 'El formulario',
      detail: (total: number, days: number) =>
        total === 0
          ? `Estará ${days} días en la papelera, por si lo quieres recuperar.`
          : `Con ${total === 1 ? 'su respuesta' : `sus ${total.toLocaleString('es-ES')} respuestas`}. Estará ${days} días en la papelera.`,
      draft: (days: number) =>
        `Es un borrador: nadie lo ha visto. Estará ${days} días en la papelera, por si lo quieres recuperar.`,
      isKept: (total: number, isOpen: boolean) =>
        `Tiene ${total === 1 ? '1 respuesta' : `${total.toLocaleString('es-ES')} respuestas`}, así que tampoco se puede eliminar.${isOpen ? ' Si ya no lo necesitas, puedes dejar de recibir respuestas.' : ''}`,
      remove: 'Eliminar el formulario',
      removeDraft: 'Eliminar el borrador',
      ask: (title: string) => `¿Eliminar «${title}»?`,
      askDetail: (total: number, days: number) =>
        `Estará ${days} días en la papelera${total === 0 ? '' : total === 1 ? ', con su respuesta' : `, con sus ${total.toLocaleString('es-ES')} respuestas`}, y podrás recuperarlo. Mientras tanto, nadie puede responder, ni ver las respuestas o sus resultados.`,
    },
    log: {
      title: 'Lo que se ha eliminado',
      all: 'Todas las veces',
      removedOne: (who: string) => `${who} eliminó la respuesta`,
      removedAll: (who: string, total: number) =>
        total === 1
          ? `${who} eliminó la única respuesta`
          : `${who} eliminó ${total.toLocaleString('es-ES')} respuestas`,
      removedDoubts: (who: string, total: number) =>
        total === 1 ? `${who} eliminó una duda` : `${who} eliminó ${written(total)} dudas`,
      seeAll: (total: number) => `Ver las ${total}`,
      seeMost: (total: number) => `Ver las ${total} últimas`,
      seeLast: 'Ver sólo las tres últimas',
    },
  },
  handOver: {
    title: 'Pasar el formulario',
    detail: (group: string | undefined) =>
      `Será de otra persona o de un grupo, con todo lo que tiene. Hasta que lo acepte sigue siendo ${group ? `de «${group}»` : 'tuyo'}.`,
    to: 'A quién',
    help: 'El correo de una persona de la universidad, o el nombre de un grupo.',
    group: (people: number) =>
      `${ofPeople(people)} Lo puede aceptar cualquiera que esté en él, y será de todas esas personas: cualquiera podrá eliminarlo o decidir quién entra.`,
    ownGroup: (people: number) =>
      `${ofPeople(people)} Tú estás en él, así que nadie lo tiene que aceptar. Será de todas esas personas: cualquiera podrá eliminarlo o decidir quién entra.`,
    missing: 'Escribe el correo de una persona, o el nombre de un grupo.',
    unknownGroup: (name: string) =>
      `No ha entrado nadie de un grupo que se llame «${name}». Comprueba el nombre, o escribe el correo de una persona.`,
    isTheirs: 'El formulario ya es suyo.',
    tooMany: 'Hoy ya has escrito a muchas personas. Sigue mañana.',
    after: (group: string | undefined) =>
      group ? `Qué podrán hacer después quienes están en «${group}»` : 'Qué podrás hacer tú después',
    afters: {
      editor: {
        name: 'Editar y ver las respuestas',
        description: 'Todo menos eliminar y decidir quién entra',
      },
      viewer: { name: 'Ver las respuestas', description: 'Sin cambiar nada' },
      nothing: { name: 'Nada', description: 'Saldrá de «Mis formularios»' },
    },
    outcome: {
      title: (isGroup: boolean) => (isGroup ? 'Qué pasa cuando lo acepten' : 'Qué pasa cuando lo acepte'),
      now: 'Qué pasa al pasarlo',
      address: 'La dirección, el código QR y los enlaces siguen valiendo.',
      submissions: (total: number, state: FormState) => {
        if (state === 'draft') return 'Sigue siendo un borrador.'
        const stay =
          total === 0
            ? []
            : [
                total === 1
                  ? 'La respuesta que hay se queda, con sus ficheros.'
                  : `Las ${written(total)} respuestas se quedan, con sus ficheros.`,
              ]
        return [
          ...stay,
          state === 'open' ? 'Sigue recibiendo respuestas.' : 'Sigue como está, sin recibir respuestas.',
        ].join(' ')
      },
      others: 'Quien ya podía entrar sigue pudiendo.',
      can: (isGroup: boolean) =>
        isGroup
          ? 'Quienes están en el grupo podrán eliminarlo, eliminar respuestas y decidir quién entra, también si entras tú.'
          : 'Quien lo reciba podrá eliminarlo, eliminar respuestas y decidir quién entra, también si entras tú.',
      back: (isGroup: boolean) =>
        isGroup
          ? 'Para volver a tenerlo, te lo tendrán que pasar.'
          : 'Para volver a tenerlo, te lo tendrá que pasar.',
      contact: (contact: string) =>
        `En el formulario se lee «Contacto: ${contact}». Eso no cambia. Si hace falta, cámbialo `,
      change: 'en el editor',
    },
    ask: (isGroup: boolean) => (isGroup ? 'Pedir que lo acepten' : 'Pedir que lo acepte'),
    doIt: 'Pasarlo',
    confirm: {
      title: (group: string | undefined) =>
        group ? `¿Pasar el formulario a «${group}»?` : '¿Quedarte tú con el formulario?',
      group: (people: number) =>
        `Será suyo desde ahora mismo. ${people === 1 ? 'Quien entre en el grupo' : `Cualquiera de sus ${written(people)} personas`} podrá eliminarlo, eliminar respuestas y decidir quién entra.`,
      own: (group: string) =>
        `Dejará de ser de «${group}» desde ahora mismo: quienes están en el grupo ya no podrán entrar, si no los añades.`,
    },
    asked: (who: string, { isGroup, isTold }: { isGroup: boolean; isTold: boolean }) =>
      isGroup
        ? `Lo has pedido a ${who}. Quienes están en el grupo lo verán en «Mis formularios», pero no les llega ningún aviso: díselo tú.`
        : `Se lo has pedido a ${who}. ${isTold ? 'Le llegará un correo con el enlace para aceptarlo.' : 'No le llega ningún aviso: dile que entre en «Mis formularios».'}`,
    done: (title: string, group: string | undefined) =>
      group ? `«${title}» ya es de ${group}.` : `«${title}» ya es sólo tuyo.`,
  },
  handover: {
    title: (isGroup: boolean) =>
      isGroup ? '¿Os quedáis con este formulario?' : '¿Te quedas con este formulario?',
    wants: (group: string | undefined) =>
      group ? ` quiere pasarlo a «${group}», que es tu grupo.` : ' quiere pasártelo.',
    until: (day: string, isGroup: boolean) => `${isGroup ? 'Tenéis' : 'Tienes'} hasta el ${day}.`,
    write: [' Si tienes dudas, ', 'escríbele', '.'],
    offered: {
      wants: (title: string, group: string | undefined) =>
        group ? ` quiere pasar «${title}» a «${group}», que es tu grupo.` : ` quiere pasarte «${title}».`,
      see: 'Verlo',
      about: (title: string) => ` «${title}»`,
    },
    facts: {
      address: 'Dirección',
      state: 'Estado',
      submissions: 'Respuestas',
      total: (total: number, last: string | undefined) =>
        last ? `${written(total)}. La última, ${last}` : 'Ninguna',
      who: 'Quién puede entrar',
      members: (people: number, groups: string[]) =>
        list.format([
          ...(people > 0 ? [people === 1 ? '1 persona' : `${written(people)} personas`] : []),
          ...groups.map((group) => `el grupo «${group}»`),
        ]),
      contact: 'Contacto que se lee',
    },
    see: 'Ver el formulario',
    outcome: {
      title: (isGroup: boolean) => (isGroup ? 'Si lo aceptáis' : 'Si lo aceptas'),
      can: (isGroup: boolean) =>
        isGroup
          ? 'Cualquiera del grupo podrá editarlo, ver las respuestas, eliminarlo y decidir quién entra.'
          : 'Podrás editarlo, ver las respuestas, eliminarlo y decidir quién entra.',
      care: (isGroup: boolean) =>
        `${isGroup ? 'Os tocará' : 'Te tocará a ti'} cuidar de las respuestas, con los datos personales que lleven.`,
      after: (who: string, role: 'viewer' | 'editor' | undefined) =>
        role === undefined
          ? `${who} ya no podrá entrar.`
          : `${who} podrá seguir ${role === 'editor' ? 'editándolo' : 'viendo las respuestas'}, hasta que alguien decida otra cosa.`,
    },
    decline: 'No, gracias',
    notNow: 'Ahora no',
    accept: (isGroup: boolean) => (isGroup ? 'Quedárnoslo' : 'Quedármelo'),
    accepted: (title: string, group: string | undefined) =>
      `«${title}» ya es ${group ? `de «${group}»` : 'tuyo'}. Mira quién puede entrar y si el contacto que se lee está bien.`,
    seeWho: 'Ver quién entra',
    declined: (title: string, owner: string) => `Has dicho que no. «${title}» sigue siendo de ${owner}.`,
    gone: {
      title: 'Ya no se puede aceptar',
      detail:
        'Puede que se haya pasado el plazo, que ya no te lo quieran pasar o que alguien haya contestado antes. Si el formulario es tuyo, está en «Mis formularios».',
    },
  },
  members: {
    title: 'Personas',
    detail: {
      owner: 'Quién trabaja contigo en este formulario. Entran con su cuenta, desde «Mis formularios».',
      others: 'Quién trabaja en este formulario.',
    },
    who: 'Quién puede entrar',
    roles: {
      given: {
        summary: 'Ver sólo el resumen',
        partial: 'Ver sólo algunas',
        viewer: 'Ver las respuestas',
        editor: 'Editar y ver las respuestas',
      },
      seen: {
        summary: 'Ve sólo el resumen',
        partial: 'Ve sólo algunas',
        viewer: 'Ve las respuestas',
        editor: 'Edita y ve las respuestas',
      },
      can: {
        summary: 'ver sólo el resumen de las respuestas',
        partial: 'ver sólo algunas respuestas',
        viewer: 'ver las respuestas',
        editor: 'editar el formulario y ver las respuestas',
      },
      of: (who: string) => `Qué puede hacer ${who}`,
      ofNew: 'Qué podrá hacer',
      yours: 'Es tuyo',
      theirs: 'Es suyo',
      ofGroup: { yours: 'Es de tu grupo', theirs: 'Es de este grupo' },
    },
    explained: {
      editor: ['Quien edita', ' cambia el formulario y sus ajustes, lo publica y lo comparte. '],
      viewer: ['Quien ve las respuestas', ' también las descarga.'],
      partial: [' Quien ve sólo algunas', ' hace lo mismo con ellas, y de las demás no sabe nada.'],
      summary: [
        ' Quien ve sólo el resumen',
        ' tiene los gráficos, pero no abre ninguna respuesta ni lee los textos.',
      ],
    },
    parts: {
      ask: (who: string) => `¿Qué respuestas puede ver ${who}?`,
      askGroup: (group: string) => `¿Qué respuestas pueden ver en «${group}»?`,
      askNew: '¿Qué respuestas podrá ver?',
      detail: 'Las que tengan algo de lo que marques.',
      question: 'Según lo que se responda en',
      search: 'Buscar una opción',
      noneFound: 'Ninguna opción tiene ese texto.',
      choose: 'Marca al menos una.',
      save: 'Guardar',
      pick: 'Elegir',
      change: 'Cambiar',
      whose: (who: string) => ` lo que ve ${who}`,
      whoseNew: ' lo que verá',
      isGone: 'Según una pregunta que ya no está: sólo ve las que la respondieron.',
      everyoneSees: 'Ahora ve todas, porque está abierto a toda la universidad.',
      youSee: (parts: { question: string; options: string[] }[]) =>
        parts.length === 0
          ? 'Sólo ves algunas respuestas: las que te tocan.'
          : `Sólo ves ${list.format(
              parts.map(
                ({ question, options }) =>
                  `las que tienen ${alternatives.format(options.map((option) => `«${option}»`))} en «${question}»`,
              ),
            )}.`,
    },
    notices:
      'Los avisos por correo dicen que han llegado respuestas, con un enlace y sin lo que ponen. Llega uno cada cuarto de hora, como mucho.',
    noEmail:
      'No se puede avisar por correo de las respuestas nuevas: falta un servidor de correo, que pone quien administra Kadu Forms.',
    notify: 'Avisar por correo',
    notifyWhen: 'Podrás avisarle cuando entre',
    notChecked: { you: 'Falta comprobar tu correo', other: 'Falta comprobar su correo' },
    group: (people: number) =>
      people === 0
        ? 'Grupo. Aún no ha entrado nadie'
        : `Grupo de la universidad, ${people === 1 ? '1 persona' : `${people.toLocaleString('es-ES')} personas`}`,
    invited: 'Aún no ha entrado',
    byLink: (email: string) => `${email}, entró con el enlace`,
    remove: 'Quitar',
    whom: (who: string) => ` a ${who}`,
    you: ' a ti',
    new: {
      label: 'Añadir a una persona o a un grupo',
      help: 'El correo de una persona, o el nombre de un grupo de la universidad.',
      told: 'A las personas les llegará un correo con el enlace.',
      notTold: 'No les llegará ningún aviso: díselo tú.',
      missing: 'Escribe el correo de una persona, o el nombre de un grupo.',
      tooMany: 'Hoy ya has añadido a muchas personas. Sigue mañana, o añade un grupo.',
    },
    add: 'Añadir',
    notAnEmail: 'Escribe un correo completo, como nombre@example.org.',
    isYours: (isGroup: boolean) =>
      isGroup ? 'El formulario ya es de ese grupo.' : 'El formulario ya es tuyo.',
    alreadyThere: (who: string) => `${who} ya está en la lista.`,
    added: (who: string, can: string, isTold: boolean) =>
      `${who} ya puede ${can}. ${isTold ? 'Le llegará un correo con el enlace.' : 'No le llega ningún aviso: díselo tú.'}`,
    invitedNow: (who: string, can: string, isTold: boolean) =>
      `${who} podrá ${can} cuando entre con ese correo. ${isTold ? 'Le llegará uno con el enlace.' : 'No le llega ningún aviso: díselo tú.'}`,
    addedGroup: (group: string, can: string) =>
      `Quienes están en «${group}» ya pueden ${can}. No les llega ningún aviso: díselo tú.`,
    unknownGroup: (group: string) =>
      `Todavía no ha entrado nadie de un grupo que se llame «${group}». Si es una persona, quítalo y escribe su correo.`,
    changed: (who: string, can: string) => `${who} ahora puede ${can}.`,
    removed: (who: string) => `${who} ya no puede entrar en el formulario.`,
    removedByLink: (who: string) =>
      `${who} ya no puede entrar en el formulario. Si aún tiene el enlace, puede volver: para que no, anúlalo.`,
    removedGroup: (group: string) => `Quienes están en «${group}» ya no pueden entrar en el formulario.`,
    stillIn: (who: string, ways: string[]) =>
      `${who} ya no está en la lista, pero sigue entrando por ${list.format(ways)}.`,
    everyoneIsIn: 'estar abierto a toda la universidad',
    undo: 'Deshacer',
    failed: 'No se ha podido guardar el cambio. Comprueba tu conexión y vuelve a intentarlo.',
    owner: {
      title: 'De quién es',
      yours: 'Es tuyo. Sólo tú puedes eliminarlo, eliminar respuestas y decidir quién entra aquí.',
      ofGroup: (group: string) =>
        `Es de «${group}». Cualquiera que esté en ese grupo, como tú, puede eliminarlo, eliminar respuestas y decidir quién entra aquí.`,
      is: 'Es de ',
      theirs: ', que es quien puede eliminarlo, eliminar respuestas y decidir quién entra aquí.',
      theirsAll:
        ', un grupo de la universidad. Quienes están en él pueden eliminarlo, eliminar respuestas y decidir quién entra aquí.',
      write: ['Si necesitas algo de eso, ', 'escríbele', '.'],
    },
    handover: {
      start: 'Pasarlo a otra persona',
      cancel: 'Cancelar la petición',
      cancelled: 'Has cancelado la petición. No cambia nada.',
      asked: {
        you: 'Has pedido a ',
        by: (who: string) => `${who} ha pedido a `,
        group: 'quienes están en ',
        what: (isGroup: boolean) =>
          isGroup ? ' que se queden con el formulario.' : ' que se quede con el formulario.',
        until: (day: string, isGroup: boolean) => `${isGroup ? 'Tienen' : 'Tiene'} hasta el ${day}.`,
        meanwhile: (group: string | undefined) =>
          `Mientras tanto, sigue siendo ${group ? `de «${group}»` : 'tuyo'}.`,
      },
      declined: 'ha dicho que no se queda con el formulario.',
      expired: 'no ha contestado a tiempo si se quedaba con el formulario.',
      stillThere: (group: string | undefined) => `Sigue siendo ${group ? `de «${group}»` : 'tuyo'}.`,
    },
    leave: {
      action: 'Dejar este formulario',
      detail: 'Saldrá de tu lista. Para volver, te tendrán que añadir otra vez.',
      ask: (title: string) => `¿Dejar «${title}»?`,
      what: {
        editor: 'Ya no podrás editarlo ni ver sus respuestas.',
        viewer: 'Ya no podrás ver sus respuestas.',
        partial: 'Ya no podrás ver las que te tocan.',
        summary: 'Ya no podrás ver su resumen.',
      },
      confirm: 'Dejarlo',
      done: (title: string) => `Has dejado «${title}».`,
      stillIn: (title: string, ways: string[]) =>
        `Ya no estás en la lista de «${title}», pero sigues entrando por ${list.format(ways)}.`,
      byGroup: (groups: string[]) => `Entras por ${list.format(groups)}.`,
      isForEveryone: 'Saldrá de tu lista. Volverá a ella si abres su dirección.',
      sameAsNow: 'Está abierto a toda la universidad, así que puedes volver cuando quieras.',
      onlySeen:
        'Ya no podrás editarlo. Podrás seguir viendo sus respuestas, porque está abierto a toda la universidad.',
    },
    everyone: {
      title: 'Toda la universidad',
      label: 'Quien no esté en la lista puede',
      nothing: 'Nada',
      onlyTheList: 'Sólo entra quien está en la lista.',
      now: {
        viewer: (total: number) =>
          `Cualquiera que entre con una cuenta de la universidad ve ${allOf(total)}, con los datos personales que ${total === 1 ? 'lleve' : 'lleven'}.`,
        editor: (total: number) =>
          `Cualquiera que entre con una cuenta de la universidad cambia el formulario y ve ${allOf(total)}, con los datos personales que ${total === 1 ? 'lleve' : 'lleven'}.`,
      },
      ask: {
        viewer: '¿Que toda la universidad vea las respuestas?',
        editor: '¿Que toda la universidad edite el formulario?',
      },
      before: {
        viewer: 'Cualquiera que entre con su cuenta verá y descargará ',
        editor:
          'Cualquiera que entre con su cuenta podrá cambiarlo, publicarlo y cerrarlo, y verá y descargará ',
      },
      submissions: (total: number) => allOf(total),
      after: (total: number) =>
        `, con los nombres y los correos que ${total === 1 ? 'lleve' : 'lleven'}. Podrás volver atrás, pero no con lo que ya se haya descargado.`,
      confirm: { viewer: 'Que las vea toda la universidad', editor: 'Que lo edite toda la universidad' },
      seen: {
        viewer: 'Cualquiera que entre con una cuenta de la universidad ve las respuestas.',
        editor:
          'Cualquiera que entre con una cuenta de la universidad edita el formulario y ve las respuestas.',
      },
    },
    link: {
      title: 'Con un enlace',
      detail:
        'Para no añadir a cada persona a mano. Quien lo abra y entre con su cuenta de la universidad se queda en la lista.',
      role: 'Quien lo abra podrá',
      create: 'Crear el enlace',
      label: { viewer: 'Enlace para ver las respuestas', editor: 'Enlace para editar y ver las respuestas' },
      help: 'Quien lo abra y entre con su cuenta de la universidad se queda en la lista. No es el enlace para responder.',
      cancel: 'Anular el enlace',
      cancelled: 'El enlace ya no vale.',
      ask: '¿Anular el enlace?',
      forEver: 'Dejará de valer para siempre.',
      stay: (people: number) =>
        people === 0
          ? ' Podrás crear otro enlace.'
          : people === 1
            ? ' La persona que ya ha entrado con él sigue en la lista: si no quieres que esté, quítala. Podrás crear otro enlace.'
            : ` Las ${written(people)} personas que ya han entrado con él siguen en la lista: si no quieres que estén, quítalas. Podrás crear otro enlace.`,
    },
    joined: {
      summary: 'Ya puedes ver el resumen de las respuestas.',
      partial: 'Ya puedes ver las respuestas que te tocan.',
      viewer: 'Ya puedes ver las respuestas.',
      editor: 'Ya puedes editar el formulario y ver las respuestas.',
      owner: 'Es el enlace para que entren otras personas. El formulario ya es tuyo.',
      draft: (title: string) => `Ya puedes editar «${title}». Todavía es un borrador.`,
      later: (title: string) =>
        `Podrás ver las respuestas de «${title}» cuando se publique. Entonces lo tendrás aquí.`,
    },
    gone: {
      title: 'Este enlace ya no vale',
      detail:
        'Quien compartió el formulario lo ha anulado, o la dirección no está completa. Pídele otro. Si ya habías entrado con él, tienes el formulario en «Mis formularios».',
    },
  },
  /** What has been published of a form, one after another. */
  versions: {
    title: 'Versiones',
    seeAll: 'Ver las versiones',
    published: (total: number, when: string) =>
      total === 1
        ? `Se ha publicado una vez, ${when}.`
        : `Se ha publicado ${total.toLocaleString('es-ES')} veces. La última, ${when}.`,
    back: 'Ir a Publicar',
    pages: 'Páginas de versiones',
    name: (version: number) => `Versión ${version}`,
    /** After what can be done with it, for who does not see where it is. */
    of: (version: number) => `la versión ${version}`,
    ofOne: (version: number) => `de la versión ${version}`,
    inUse: 'En uso',
    inDraft: 'En el editor',
    first: (questions: number) =>
      `La primera, con ${questions === 1 ? 'una pregunta' : `${questions} preguntas`}.`,
    small: 'Cambios que no se ven al responder.',
    see: 'Ver',
    recover: 'Recuperar',
    undo: 'Deshacer el cambio',
    isOld: 'Después se ha vuelto a cambiar.',
    ofHelp: {
      before: 'Antes',
      now: 'Ahora',
      nothing: 'No decía nada de esto',
      noLonger: 'Ya no lo dice',
      onlyFormat: 'Sólo cambia su formato.',
    },
    pending: (total: number) =>
      total === 1
        ? 'En el editor hay un cambio sin publicar.'
        : `En el editor hay ${written(total)} cambios sin publicar.`,
    toPublish: 'Ver qué cambia y publicar',
    recovered: (version: number, isInUse: boolean) =>
      isInUse
        ? `El editor vuelve a estar como la versión ${version}, que es la que está publicada.`
        : `El editor tiene ahora lo que decía la versión ${version}. Quien responde no lo ve hasta que lo publiques.`,
    undone: 'El editor vuelve a estar como antes.',
    changed:
      'No se ha recuperado: alguien ha cambiado el formulario mientras tanto. Si quieres seguir, vuelve a pulsar.',
    changedAfter: 'No se ha deshecho: alguien ha cambiado el formulario mientras tanto.',
    helpUndone: 'La ayuda vuelve a decir lo de antes, y ya está publicada.',
    ask: {
      title: (version: number) => `¿Recuperar la versión ${version}?`,
      detail: (total: number) =>
        total === 1
          ? 'En el editor hay un cambio sin publicar, y se pierde.'
          : `En el editor hay ${written(total)} cambios sin publicar, y se pierden.`,
    },
    publishedOn: (when: string) => `Publicada el ${when}`,
    empty: {
      title: 'Todavía no se ha publicado ninguna versión',
      detail: 'Cuando publiques el formulario, aquí verás qué cambia cada vez, y podrás volver atrás.',
    },
    /** What who publishes one can say of it. */
    note: {
      label: 'Nota sobre esta versión',
      help: 'Opcional. Queda en «Versiones», para quien edita el formulario.',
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
  /** To send a form to who has to answer it. */
  share: {
    title: 'Compartir',
    copy: 'Copiar',
    copied: 'Copiado',
    copiedAddress: 'Copiada',
    addressOfForm: 'Dirección del formulario',
    more: 'Código QR y más formas de compartirlo',
    anyone: 'Puede responder cualquiera que tenga la dirección, sin entrar con ninguna cuenta.',
    account: (institution: string) => `Puede responder cualquiera que entre con su cuenta de ${institution}.`,
    delivered: 'Nadie lo responde. Cada persona lee lo suyo en esta dirección, al entrar con su cuenta.',
    change: 'Cambiarlo en Ajustes',
    draft: {
      title: 'Publícalo antes de compartirlo',
      detail:
        'Hasta entonces, su dirección no lleva a ningún sitio. Si todavía no quieres recibir respuestas, elige en Ajustes el día en que se abre: podrás compartirlo desde hoy.',
      choose: 'Elegir cuándo se abre',
    },
    closed: 'Está cerrado. Puedes compartirlo, pero quien entre leerá que ya no se puede responder.',
    open: 'Abrirlo en Ajustes',
    scheduled: (when: string) =>
      `Se abrirá ${when}. Puedes compartirlo ya: hasta entonces, quien entre leerá esa fecha.`,
    changeDate: 'Cambiar la fecha',
    list: (total: number) =>
      total === 0
        ? 'Ahora no puede responder nadie: tu lista está vacía.'
        : total === 1
          ? 'Tu lista sólo tiene una persona o un grupo, que entra con su cuenta. A los demás, la dirección no les sirve.'
          : `Sólo pueden responder las ${total.toLocaleString('es-ES')} personas y grupos de tu lista, entrando con su cuenta. A los demás, la dirección no les sirve.`,
    seeList: 'Ver la lista',
    address: {
      title: 'Dirección y código QR',
      address: 'Dirección',
      short: 'Dirección corta',
      shortDetail: 'Para dictarla o ponerla en un cartel. No cambia nunca, y la otra sigue valiendo.',
      create: 'Crear una dirección corta',
      failed: 'No se ha podido crear. Vuelve a intentarlo.',
    },
    qr: {
      title: 'Código QR',
      of: (address: string) => `Código QR de ${address}`,
      ofQr: 'del código QR',
      png: 'Para documentos y carteles',
      svg: 'Para imprenta',
    },
    /** A link with some answers. */
    prefilled: {
      title: 'Enlace con respuestas ya puestas',
      detail:
        'Por ejemplo, un enlace para cada campus, con el campus ya elegido. Quien responda podrá cambiarlo.',
      which: 'Pregunta que quieres dejar contestada',
      another: 'Otra pregunta',
      choose: 'Elige una pregunta',
      add: 'Añadir',
      allOfThem: 'Ya están todas las preguntas.',
      none: 'Este formulario no tiene ninguna pregunta que se pueda dejar contestada.',
      remove: 'Quitar',
      removeWhich: (question: string) => `Quitar «${question}»`,
      link: 'Enlace',
      isPublic: 'Lo que pongas se lee en el enlace: no escribas datos personales. Aquí no se guarda.',
      itsQr: 'Su QR',
      noQr: 'Es demasiado largo para un código QR.',
    },
    /** Inside the page of another web. */
    embed: {
      title: 'Dentro de otra web',
      detail: 'Pega este código en la página donde quieras que salga.',
      needsAccount:
        'Este formulario pide entrar con la cuenta, y eso no se puede hacer dentro de otra web. Sólo se verá de qué es y un botón que lo abre en otra pestaña.',
      code: 'Código',
      sample: 'Cómo queda',
      sampleOf: (title: string) => `${title}, dentro de otra web`,
      height:
        'Es sólo una muestra: aquí no se puede rellenar. Si el formulario no cabe, se desplaza dentro del marco. Para que se vea más, cambia el número de',
    },
    /** To copy it, and not to answer it. */
    template: {
      title: 'Como plantilla',
      detail:
        'Quien abra el enlace con su cuenta verá el formulario y podrá hacerse una copia. No se copian las respuestas, ni las personas, ni los ajustes.',
      withKeys: 'Es un cuestionario: quien lo abra verá también las respuestas correctas.',
      create: 'Crear el enlace',
      failed: 'No se ha podido crear. Vuelve a intentarlo.',
      link: 'Enlace de la plantilla',
      version: (version: number, when: string) =>
        `Se copia la versión ${version}, publicada ${when}. Lo que hayas cambiado después, no.`,
      cancel: 'Anular el enlace',
      cancelled: 'El enlace ya no vale. Las copias que se han hecho siguen igual.',
      ask: '¿Anular el enlace de la plantilla?',
      forEver: 'Dejará de valer para siempre',
      afterwards:
        ', y nadie podrá hacer más copias con él. Las que ya se han hecho siguen igual. Si más adelante te hace falta, podrás crear otro.',
    },
    /** To answer it by hand. */
    paper: {
      title: 'En papel',
      detail: 'Para quien no puede o no quiere responder con un ordenador. Se rellena a mano',
      copy: ', y después copias tú sus respuestas en el formulario.',
      noCopy:
        '. Como se responde con la cuenta de cada persona, no puedes copiar aquí sus respuestas en su nombre: guárdalas aparte.',
      open: 'Imprimir en blanco',
      newTab: '(en otra pestaña)',
      back: 'Volver a «Compartir»',
      advice: 'Imprímelo en A4. Grapa las hojas de cada persona, para que no se mezclen con las de otra.',
      language: 'Idioma',
      print: 'Imprimir',
    },
  },
  /** To invite people to answer by email, to know how many have, and to remind it to the rest. */
  invitations: {
    title: 'Invitaciones',
    /** In the page to share it. */
    block: {
      title: 'Invitar por correo',
      detail:
        'Escribe a quien quieras que responda. Verás cuántas personas lo han hecho y podrás recordárselo a las demás.',
      invite: 'Invitar',
      see: 'Ver las invitaciones',
      invited: (total: number) => `Has invitado a **${written(total)}**.`,
      answered: (total: number) =>
        total === 0
          ? 'Todavía no ha respondido nadie.'
          : total === 1
            ? 'Ha respondido **1**.'
            : `Han respondido **${written(total)}**.`,
      untold: (total: number) =>
        `Has invitado a **${written(total)}**. Todavía son muy pocas para decir cuántas han respondido, porque las respuestas son anónimas.`,
      atLeast: (total: number) => `Han respondido **${written(total)} o más**.`,
      noServer:
        'No se puede: falta un servidor de correo, que pone quien administra Kadu Forms. Mientras tanto, copia la dirección y mándala desde tu correo.',
      closed: 'Está cerrado: ábrelo antes de invitar a nadie.',
      stopped: 'Ahora no se puede invitar a nadie.',
    },
    /** What is written in an email. */
    mailing: {
      who: 'A quién',
      what: 'Qué les dices',
      subject: 'Asunto',
      noSubject: 'Escribe un asunto.',
      message: 'Mensaje',
      messageHelp:
        'De qué es el formulario, hasta cuándo se puede responder y el botón para hacerlo ya van en el correo.',
      sample: 'Cómo queda el correo',
      asReceived: 'El correo, como se recibe',
      from: 'De',
      trial: {
        send: 'Enviarme una prueba',
        sending: 'Enviando…',
        sent: (to: string) => `Enviada a ${to}`,
        failed: 'No se ha podido enviar la prueba. Vuelve a intentarlo.',
        noAddress: 'No hay ninguna dirección tuya comprobada a la que enviarla.',
        wait: 'Has enviado muchas seguidas. Espera unos minutos.',
      },
      send: 'Enviar',
    },
    invite: {
      back: 'Volver a «Compartir»',
      emails: 'Correos',
      emailsHelp:
        'Pégalos todos a la vez: uno por línea, separados por comas o copiados de una hoja de cálculo. Cada persona recibe el suyo y no ve los demás.',
      noEmails: 'Escribe al menos un correo.',
      allInvited: 'Ya has invitado a todas estas personas.',
      tooMany: (left: number, rest: number) =>
        left === 0
          ? 'Hoy ya no puedes enviar más. Déjalas para mañana.'
          : `Hoy sólo puedes enviar ${written(left)}. Deja ${written(rest)} para mañana.`,
      tooManyAtOnce: (most: number) => `Envía como mucho ${written(most)} cada vez.`,
      /** The people of the list of who can answer. */
      list: {
        add: (total: number) =>
          total === 1
            ? 'Añadir a quien está en la lista'
            : `Añadir las ${written(total)} personas de la lista`,
        added: (total: number) =>
          total === 1
            ? 'Añadida la persona de la lista'
            : `Añadidas las ${written(total)} personas de la lista`,
        groups: (total: number) =>
          total === 1
            ? 'Al grupo no se le puede invitar: no tenemos sus correos.'
            : `A los ${written(total)} grupos no se les puede invitar: no tenemos sus correos.`,
      },
      /** What has been understood of what was pasted. */
      found: {
        good: (total: number) =>
          total === 1 ? '**1 correo** para invitar' : `**${written(total)} correos** para invitar`,
        wrong: (total: number) =>
          total === 1
            ? '**1 no es un correo** y no se le enviará nada'
            : `**${written(total)} no son un correo** y no se les enviará nada`,
        inLine: (piece: string, line: number) => `${piece.slice(0, 60)} (línea ${written(line)})`,
        wrongOnes: (pieces: string[]) =>
          `${someOf(pieces)}. ${pieces.length === 1 ? 'Corrígelo arriba o quítalo' : 'Corrígelos arriba o quítalos'}.`,
        notAllowed: (total: number) =>
          total === 1
            ? '**1 no está en la lista** y, si le escribes, no podrá responder'
            : `**${written(total)} no están en la lista** y, si les escribes, no podrán responder`,
        allow: (total: number) => (total === 1 ? 'Añadirlo a la lista' : 'Añadirlos a la lista'),
        invited: (total: number) =>
          total === 1
            ? '**1 ya tiene su invitación** y no recibirá otra'
            : `**${written(total)} ya tienen su invitación** y no recibirán otra`,
        repeated: (total: number) =>
          total === 1
            ? '**1 está repetido** y sólo se le enviará una vez'
            : `**${written(total)} están repetidos** y sólo se les enviará una vez`,
        remove: (total: number) => (total === 1 ? 'Quitarlo' : 'Quitarlos'),
        whichWrong: (total: number) =>
          total === 1 ? 'el que no es un correo' : `los ${written(total)} que no son un correo`,
        whichNotAllowed: (total: number) =>
          total === 1 ? 'el que no está en la lista' : `los ${written(total)} que no están en la lista`,
        whichInvited: (total: number) =>
          total === 1 ? 'el que ya tiene su invitación' : `los ${written(total)} que ya tienen su invitación`,
        whichRepeated: (total: number) =>
          total === 1 ? 'el correo repetido' : `los ${written(total)} correos repetidos`,
        some: (emails: string[]) => someOf(emails),
      },
      send: (total: number) =>
        total === 0
          ? 'Enviar las invitaciones'
          : total === 1
            ? 'Enviar 1 invitación'
            : `Enviar ${written(total)} invitaciones`,
      ask: (total: number) =>
        total === 1 ? '¿Enviar 1 invitación?' : `¿Enviar ${written(total)} invitaciones?`,
      askDetail:
        'Un correo enviado no se puede deshacer. Mira antes si el asunto y el mensaje están como quieres.',
      sent: (total: number) =>
        total === 1 ? 'Enviada 1 invitación.' : `Enviadas ${written(total)} invitaciones.`,
    },
    /** Without a number, it is of an anonymous form, and it is not said how many are missing. */
    remind: {
      title: (isAnonymous: boolean) =>
        isAnonymous ? 'Recordárselo a quien falte' : 'Recordárselo a quien falta',
      back: 'Volver a las invitaciones',
      to: (total: number) =>
        total === 1
          ? 'A **la persona** que no ha respondido.'
          : `A **${written(total)} personas** que no han respondido.`,
      toUnknown:
        'Se enviará a quien falte. No te decimos a quién ni a cuántas personas, porque las respuestas son anónimas.',
      notYet: (total: number) =>
        total === 1
          ? 'A otra más le escribiste hace menos de un día: podrás recordárselo mañana.'
          : `A otras ${written(total)} les escribiste hace menos de un día: podrás recordárselo mañana.`,
      /** To who it does not arrive. Nothing if there is nobody. */
      others: (failed: number, optedOut: number) => {
        const some = [
          ...(failed === 1 ? ['a la que no se pudo enviar la invitación'] : []),
          ...(failed > 1 ? [`a las ${written(failed)} a las que no se pudo enviar la invitación`] : []),
          ...(optedOut === 1 ? ['a la que no quiere más correos'] : []),
          ...(optedOut > 1 ? [`a las ${written(optedOut)} que no quieren más correos`] : []),
        ]
        return some.length > 0 ? `No les llegará ${some.join(' ni ')}.` : undefined
      },
      note: 'Sólo se puede uno cada 24 horas.',
      send: (total: number | undefined) =>
        total === undefined
          ? 'Enviar el recordatorio'
          : total === 1
            ? 'Enviar 1 recordatorio'
            : `Enviar ${written(total)} recordatorios`,
      ask: (total: number | undefined) =>
        total === undefined
          ? '¿Enviar el recordatorio?'
          : total === 1
            ? '¿Enviar 1 recordatorio?'
            : `¿Enviar ${written(total)} recordatorios?`,
      askDetail: (isAnonymous: boolean) =>
        `${isAnonymous ? 'Le llegará a quien falte, y no se puede deshacer' : 'Un correo enviado no se puede deshacer'}. Hasta mañana a esta hora no podrás enviar otro.`,
      sent: (total: number | undefined) =>
        total === undefined
          ? 'Enviado el recordatorio a quien faltaba.'
          : total === 1
            ? 'Enviado 1 recordatorio.'
            : `Enviados ${written(total)} recordatorios.`,
    },
    search: 'Buscar un correo',
    /** What can be done with all of them. */
    next: {
      inviteMore: 'Invitar a más',
      remind: (total: number) =>
        total === 1 ? 'Recordárselo a quien falta' : `Recordárselo a las ${written(total)} sin responder`,
      /** The others have just received an email. */
      remindSome: (total: number) =>
        total === 1 ? 'Recordárselo a 1 persona' : `Recordárselo a ${written(total)} personas`,
      remindUnknown: 'Recordárselo a quien falte',
      notYet: 'Podrás recordárselo cuando pase un día.',
      noServer:
        'Ahora no se puede enviar ningún correo: falta un servidor de correo, que pone quien administra Kadu Forms.',
    },
    anonymous: 'Las respuestas son anónimas: sabes cuántas personas han respondido, pero no quiénes.',
    sending: {
      invitations: (sent: number, total: number) =>
        `Enviando las invitaciones: van ${written(sent)} de ${written(total)}`,
      reminders: (sent: number, total: number) =>
        `Enviando los recordatorios: van ${written(sent)} de ${written(total)}`,
      unknown: 'Enviando los recordatorios',
      canLeave: 'Puedes cerrar esta página: se siguen enviando.',
    },
    counts: {
      label: 'Personas invitadas, según su estado',
      invited: (total: number) => (total === 1 ? 'Persona invitada' : 'Personas invitadas'),
      answered: (total: number) => (total === 1 ? 'Ha respondido' : 'Han respondido'),
      untold: 'No se dice',
      whyUntold: 'Cuántas han respondido: todavía son muy pocas, y se podría adivinar quién',
      atLeast: 'Han respondido, o alguna más',
      unanswered: () => 'Sin responder',
      failed: () => 'No se pudo enviar',
      opted_out: (total: number) => (total === 1 ? 'No quiere más correos' : 'No quieren más correos'),
      waiting: () => 'Por enviar',
    },
    empty: {
      title: 'Todavía no has invitado a nadie',
      detail: 'Aquí verás a quién has escrito, cuántas personas han respondido y a cuáles les falta.',
    },
    notFound: (search: string) => `Ningún correo tiene «${search}»`,
    nobody: 'Ahora no hay nadie aquí',
    seeAll: 'Ver todas',
    pages: 'Páginas de invitaciones',
    columns: {
      email: 'Correo',
      state: 'Estado',
      invitation: 'Invitación',
      reminder: 'Recordatorio',
      sentAt: 'Se envió',
      actions: 'Qué puedes hacer',
    },
    states: {
      answered: 'Ha respondido',
      unanswered: 'Sin responder',
      sent: 'Enviada',
      waiting: 'Por enviar',
      failed: 'No se pudo enviar',
      opted_out: 'No quiere más correos',
    },
    /** Why it could not be sent. */
    failures: {
      unknown: 'Esa dirección no existe',
      full: 'Su buzón está lleno',
      refused: 'Su servidor de correo no lo acepta',
    },
    again: 'Volver a intentarlo',
    with: (email: string) => `con ${email}`,
    who: (email: string) => `a ${email}`,
    removed: (email: string, wasSent: boolean) =>
      `Has quitado a ${email}. ${wasSent ? 'El correo que ya recibió no se puede deshacer.' : 'No le llegará nada.'}`,
    /** If the number was another one now, it would say whether it had answered. */
    removedAnonymous: (email: string) =>
      `Has quitado a ${email}. Su dirección ya no está, pero sigue contando arriba: si no, se sabría si ha respondido.`,
    failed: 'No se ha podido hacer. Comprueba tu conexión y vuelve a intentarlo.',
  },
  /** To project the form and its results in a room. */
  present: {
    title: 'Presentación',
    present: 'Presentar',
    room: {
      title: 'En una clase o una reunión',
      detail: 'Proyecta el código QR, y después los resultados de cada pregunta según van llegando.',
    },
    scan: 'Escanea el código o entra en',
    closed: 'Ya no se puede responder',
    opens: (when: string) => `Se abre ${when}`,
    answers: (total: number) => (total === 1 ? 'respuesta' : 'respuestas'),
    nobody: 'Todavía no ha respondido nadie',
    hidden: 'Los resultados están ocultos',
    few: 'Con tan pocas se podría adivinar quién ha respondido qué',
    showResults: 'Enseñar los resultados',
    hideResults: 'Ocultar los resultados',
    showRight: 'Enseñar la correcta',
    hideRight: 'Ocultar la correcta',
    /** For who does not see the screen. */
    rightHeard: (right: string) => `Correcta: ${right}.`,
    show: 'Enseñarlos',
    writtenHidden: 'Las respuestas las leerá toda la sala',
    showWritten: 'Enseñarlas',
    latest: (total: number) => (total === 1 ? 'La última' : `Las ${total} últimas`),
    range: (from: number, to: number, total: number) =>
      from === to ? `La ${from} de ${total}` : `De la ${from} a la ${to}, de ${total}`,
    before: 'Ver las anteriores',
    after: 'Ver las más nuevas',
    arrived: (total: number) => (total === 1 ? 'Ha llegado 1 más' : `Han llegado ${total} más`),
    seeArrived: 'Ver las últimas',
    failed: 'No se han podido traer. Comprueba tu conexión.',
    retry: 'Reintentar',
    results: 'Resultados',
    more: 'Ver más',
    toTop: 'Volver arriba',
    questions: 'Preguntas',
    begin: 'Empezar',
    goBack: (number: number) => `Volver a la pregunta ${number}`,
    previous: 'Anterior',
    next: 'Siguiente',
    place: (number: number, total: number) => `${number} de ${total}`,
    placeHeard: (number: number, total: number) => `Pregunta ${number} de ${total}.`,
    /** Around the place, for who hears it: «Pregunta 2 de 5. Ir a una pregunta, tecla L». */
    question: 'Pregunta ',
    toGo: '. Ir a una pregunta',
    toGoWith: '. Ir a una pregunta, tecla ',
    goTo: 'Ir a una pregunta',
    showCode: 'Enseñar el código QR',
    fullScreen: 'Pantalla completa',
    leaveFullScreen: 'Dejar la pantalla completa',
    keys: 'Teclas',
    leave: 'Salir',
    close: 'Cerrar',
    withKey: (name: string, key: string) => `${name}, tecla ${key}`,
    lost: 'Sin conexión: puede haber más respuestas',
    search: 'Número o texto',
    searchHeard: 'Buscar por número o por texto',
    noneFound: 'No hay ninguna pregunta con eso.',
    notShown: 'No se proyecta',
    keyNames: { space: 'Espacio' },
    keyList: {
      next: 'Siguiente',
      previous: 'Anterior',
      results: 'Enseñar u ocultar los resultados',
      right: 'Enseñar u ocultar la correcta',
      code: 'Enseñar el código QR, o volver',
      goTo: 'Ir a una pregunta',
      more: 'Ver más, si no cabe todo',
      full: 'Pantalla completa',
      leave: 'Salir',
    },
    remote: 'Un mando de presentaciones también pasa las preguntas.',
    withLetters: (isQuiz: boolean) => `Usar las teclas R, ${isQuiz ? 'C, ' : ''}Q, L, F, ? y Espacio`,
  },
  publish: {
    publish: 'Publicar',
    publishing: 'Publicando…',
    publishVersion: (version: number) => `Publicar la versión ${version}`,
    firstTime: (address: string, who: 'anyone' | 'account' | 'list' | 'nobody') =>
      `${{ nobody: 'Nadie lo responde: lo rellenas tú, y cada persona leerá lo suyo en la dirección', anyone: 'Quien tenga la dirección podrá responder:', account: 'Quien entre con su cuenta podrá responder, en la dirección', list: 'Quien esté en la lista podrá responder, en la dirección' }[who]} ${address}. Después lo podrás seguir cambiando: hasta que no vuelvas a publicar, nadie lo verá.`,
    replaces: (version: number, when: string) =>
      `Sustituye a la versión ${version}, publicada ${when}. La dirección es la misma.`,
    toCorrect: (total: number) =>
      total === 1
        ? 'Hay una cosa que corregir antes de publicar'
        : `Hay ${total} cosas que corregir antes de publicar`,
    toCorrectDetail: 'Pulsa cada una para ir a su sitio.',
    meanwhile: (version: number) => `Mientras, sigue publicada la versión ${version}.`,
    changedElsewhere:
      'No se ha publicado: alguien ha publicado antes otra versión. Aquí tienes cómo está ahora. Míralo y vuelve a pulsar.',
    stillEditing: (names: string[], question: string | undefined) =>
      `${list.format(names)} ${names.length === 1 ? 'está' : 'están'} cambiando ${question ? `«${question}»` : 'el formulario'} ahora mismo. Se publica como lo ves aquí.`,
    goToEditor: 'Volver al editor',
    failed: 'No se ha podido publicar. Comprueba tu conexión y vuelve a intentarlo.',
    done: {
      title: (version: number) => `Publicada la versión ${version}`,
      open: 'Ya se puede responder. Comparte la dirección con quien tenga que hacerlo.',
      scheduled: 'Todavía no se puede responder, pero ya puedes compartir la dirección.',
      delivered: 'Ya puedes añadir los datos de cada persona.',
      closed: 'El formulario está cerrado. Para que se pueda responder, ábrelo en Ajustes.',
      suspended: 'Se verá cuando la universidad vuelva a abrir el formulario.',
      stopped: 'No se puede responder, porque la universidad ha cerrado el formulario.',
      more: (total: number) =>
        total === 1
          ? 'Mientras tanto se ha cambiado otra cosa, que todavía no está publicada.'
          : `Mientras tanto se han cambiado otras ${total} cosas, que todavía no están publicadas.`,
      seeMore: 'Ver lo que falta por publicar',
    },
    nothingNew: {
      title: (version: number) => `La versión ${version} está publicada`,
      detail: (when: string) => `Se publicó ${when}. No hay cambios nuevos que publicar.`,
      elsewhere: 'No hace falta que la publiques: ya lo ha hecho otra persona, o tú en otra ventana.',
    },
    mistakes: {
      wholeForm: 'Todo el formulario',
      page: (title: string) => `Página «${title}»`,
      pageNumber: (number: number) => `Página ${number}`,
      inPage: (page: string, question: string) => `${page}, «${question}»`,
      block: (title: string) => `bloque «${title}»`,
      ofForm: { title: 'No tiene título', empty: 'No tiene ninguna pregunta' },
      ofPage: { title: 'Le falta el título', empty: 'No tiene ninguna pregunta' },
      ofTeam: {
        empty: 'No tiene ninguna pregunta: añade una o elimina el apartado',
        noState: 'Hace falta para un estado que ya no está',
      },
      ofBanner: 'No dice qué se ve en la imagen de cabecera',
      ofMedia: {
        'no-image-text': 'No dice qué se ve en su imagen',
        'no-video': 'A su vídeo le falta la dirección, o no empieza por «https://»',
        'no-video-title': 'No dice de qué trata su vídeo',
        'no-document-title': 'Uno de sus documentos no dice qué es',
        'too-many-documents': `Tiene más de ${mostDocuments} documentos`,
      },
      ofBranches: {
        'no-source': 'Depende de una pregunta que ya no existe',
        'source-not-before': 'Depende de una pregunta que está después',
        'source-moves': 'Depende de una pregunta que cambia de sitio',
        'source-of-other-type': 'Se compara con una pregunta de otro tipo',
        'no-answers': 'No dice con qué respuestas aparece, o es obligatoria',
        'unknown-answer': 'Depende de una respuesta que no puede tener',
        'never-true': 'Nadie puede cumplir esa condición, por sus límites',
        'no-target': 'Va a una página que ya no existe',
        'target-not-after': 'Va a una página que está antes',
        'two-deciders': 'En su página ya hay otra pregunta que decide a dónde se va',
        unreachable: 'Nadie puede llegar a esta página',
        'stops-everybody': 'No deja enviar a nadie: di con qué respuestas aparece',
        'no-formula': 'Falta decir cómo se calcula',
        'wrong-formula': 'Su cálculo no está bien escrito',
        'never-offered': 'Una de sus opciones no se puede elegir con ninguna respuesta',
      },
      ofNotice: 'Es un aviso y no dice nada: ponle un título',
      ofQuestion: {
        'no-text': 'Le falta el texto',
        'greater-than': 'El mínimo es mayor que el máximo',
        'more-than-options': 'Pide marcar más opciones de las que tiene',
        dates: 'La primera fecha es posterior a la última',
        times: 'La primera hora es posterior a la última',
        'too-many-options': 'Tiene más de siete opciones, y no caben',
        'no-files': 'Pide un fichero, y aquí no se pueden adjuntar',
        pattern: 'Falta escribir qué textos se admiten, o cuáles no',
        'not-for-team': 'La unidad no puede rellenar una pregunta de este tipo',
        'right-not-possible': 'Nadie puede dar su respuesta correcta: está fuera de sus límites',
      },
      ofQuiz: {
        what: 'Es un cuestionario y ninguna pregunta tiene puntos',
        where: 'Pon puntos a alguna, o quita «Es un cuestionario».',
      },
      ofRequest: {
        what: 'No puede ser a la vez un cuestionario y una solicitud',
        where: 'Quita «Es una solicitud» o «Es un cuestionario».',
      },
      ofStates: {
        blank: 'Uno de sus estados no tiene nombre',
        repeated: (state: string) => `El estado «${state}» está repetido`,
      },
      ofLetters: {
        'no-text': 'Le falta el título',
        'empty-letter': 'No dice nada',
        'unknown-datum': 'Tiene un dato de una pregunta que ya no está',
        'no-state': 'Se lee en un estado que ya no está',
        'no-passage': 'Una de sus frases no dice con qué respuestas sale',
        'other-passages': (language: string) =>
          `En ${lower(language)} no salen las mismas frases sólo con algunas respuestas`,
        letter: (title: string) => `Documento «${title}»`,
      },
      /** Of a sentence of a document that is only written with a condition. */
      ofPassages: {
        'no-source': 'Una de sus frases depende de una pregunta que ya no está',
        'source-of-other-type': 'Una de sus frases se compara con una pregunta de otro tipo',
        'no-answers': 'Una de sus frases no dice con qué respuestas sale',
        'unknown-answer': 'Una de sus frases depende de una respuesta que no puede tener',
        'never-true': 'Una de sus frases no sale nunca: nadie puede cumplir su condición',
      },
      ofOptions: {
        none: 'No tiene opciones',
        blank: 'Una de sus opciones no tiene texto',
        repeated: (option: string) => `La opción «${option}» está repetida`,
      },
      ofColumns: {
        none: 'No tiene columnas',
        tooMany: 'Tiene más de diez columnas, y no caben',
        onlyCalculated: 'Todas sus columnas se calculan: no hay nada que rellenar',
        blank: 'Una de sus columnas no tiene nombre',
        repeated: (column: string) => `La columna «${column}» está repetida`,
        options: (column: string, isRepeated: boolean) =>
          isRepeated
            ? `En la columna «${column}» hay una opción repetida`
            : `En la columna «${column}» falta escribir las opciones`,
        limits: (column: string) => `En la columna «${column}», el mínimo va después del máximo`,
        formula: (column: string, what: string) => `Columna «${column}». ${what}`,
        inFormula: {
          'no-source': 'Usa una columna o una pregunta que ya no existe',
          'source-not-before': 'Usa una columna o una pregunta que está después',
          'source-moves': 'Usa una pregunta que cambia de sitio',
          'no-formula': 'Falta decir cómo se calcula',
          'wrong-formula': 'Su cálculo no está bien escrito',
        },
      },
      ofSchedule: {
        noDays: 'No deja elegir ningún día de la semana',
        blank: 'A unos días que no se cuentan les falta el nombre',
        noDay: (name: string) => `Falta la fecha de «${name}»`,
        backwards: (name: string) => `«${name}» acaba antes de empezar`,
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
      requiredIf: 'es obligatoria sólo con algunas respuestas a otra pregunta',
      notRequired: 'ya no es obligatoria',
      help: 'cambia su ayuda',
      toAccept: 'cambia el texto que se acepta',
      format: 'cambia el formato de su texto',
      image: 'cambia su imagen',
      video: 'cambia su vídeo',
      documents: 'cambian sus documentos',
      rest: 'cambia lo que se puede responder',
      columns: 'cambian sus columnas',
      calculation: 'cambia cómo se calcula',
      points: (points: number) => (points > 0 ? `vale ${ofPoints(points)}` : 'ya no tiene puntos'),
      key: 'cambia su respuesta correcta, o lo que se dice de ella',
      branches: 'cambia cuándo aparece o a dónde lleva',
      options: {
        added: (total: number, first: string) =>
          total === 1 ? `tiene una opción más, «${first}»` : `tiene ${total} opciones más`,
        removed: (total: number, first: string) =>
          total === 1 ? `ya no tiene la opción «${first}»` : `tiene ${total} opciones menos`,
        other: 'cambian sus opciones',
        offered: 'cambia con qué respuestas a otra pregunta se ofrecen sus opciones',
      },
      you: 'Tú',
      who: (names: string[]) => list.format(names),
      outside: {
        card: 'Los datos del formulario',
        states: 'Los estados en los que puede estar',
        look: 'Su aspecto',
        parts: 'Los títulos, los textos, el orden o cuándo aparecen sus páginas y bloques',
        order: 'El orden de las preguntas',
        languages: 'Los idiomas en los que se puede leer, o lo que dice en ellos',
        team: 'Lo que rellena la unidad',
        letters: 'Los documentos que se escriben con cada respuesta',
      },
      quiz: (isQuiz: boolean) => (isQuiz ? 'Pasa a ser un cuestionario' : 'Deja de ser un cuestionario'),
      request: (isRequest: boolean) => (isRequest ? 'Pasa a ser una solicitud' : 'Deja de ser una solicitud'),
      /** What they said is the same, although it can be corrected in another way. */
      saidIsKept: 'Lo que ya han respondido no cambia. Nadie tiene que volver a responder.',
      kept: (submissions: number) =>
        submissions === 1
          ? 'La respuesta que ya ha llegado se queda como está.'
          : `Las ${submissions.toLocaleString('es-ES')} respuestas que ya han llegado se quedan como están. Nadie tiene que volver a responder.`,
    },
    /** Something else is right, and it has already been answered. */
    regrading: {
      title: (total: number) =>
        total === 1 ? 'Ha cambiado una respuesta correcta' : `Han cambiado ${total} respuestas correctas`,
      before: 'Antes',
      now: 'Ahora',
      which: (total: number) =>
        total === 1 ? 'Con la respuesta que ya hay' : `Con las ${written(total)} respuestas que ya hay`,
      names: (total: number) =>
        total === 1
          ? { again: 'Corregirla otra vez', stay: 'Dejarla como está' }
          : { again: 'Corregirlas otra vez', stay: 'Dejarlas como están' },
      again: (found: Regraded) => {
        const changed = whatChanges(found)
        const others = found.total - found.up.total - found.down.total - found.settled
        if (!changed) return 'No cambia ninguna nota.'
        const rest =
          others === 1 ? 'La otra se queda igual.' : `Las otras ${written(others)} se quedan igual.`
        return `${changed}.${others > 0 ? ` ${rest}` : ''}`
      },
      stay: 'La nueva vale desde ahora. Dos personas que respondan lo mismo pueden tener notas distintas.',
      byHand: (total: number) =>
        total === 1
          ? 'En una, los puntos los puso una persona: no se tocan.'
          : `En ${written(total)}, los puntos los puso una persona: no se tocan.`,
      known: (people: number) =>
        people === 1
          ? 'Una de esas personas ya puede leer su nota: verá la nueva.'
          : `${written(people)} de esas personas ya pueden leer su nota: verán la nueva.`,
      tell: (people: number) =>
        `Sólo a quien le cambia la nota y ya podía leerla entera: ${people === 1 ? 'una persona' : `${written(people)} personas`}.`,
      done: (found: Regraded, told: number) =>
        [
          `${found.total === 1 ? 'Corregida otra vez la respuesta que había' : `Corregidas otra vez las ${written(found.total)} respuestas que había`}: ${whatChanges(found) || 'no cambia ninguna nota'}.`,
          ...(told > 0
            ? [`Se lo decimos por correo a ${told === 1 ? 'una persona' : `${written(told)} personas`}.`]
            : []),
        ].join(' '),
      see: 'Ver las que han cambiado',
    },
    secrets: {
      title: '¿Pide una contraseña?',
      detail:
        'Nadie debería escribir una contraseña ni una clave en un formulario, y quien lo reciba puede pensar que es un engaño. Si no es eso lo que pides, publícalo igual.',
    },
    ofData: {
      title: '¿Para qué son los datos?',
      /** `asked`: some of the questions, or what its settings ask for. `lacks`: what is not said. */
      detail: (asked: string[], more: number, lacks: 'both' | 'purpose' | 'retention') =>
        `Pide datos de quien responde: ${list.format([...asked, ...(more > 0 ? [`${more} más`] : [])])}. Tiene derecho a saber, antes de responder, ${
          {
            both: 'para qué son y cuánto tiempo se guardan',
            purpose: 'para qué son',
            retention: 'cuánto tiempo se guardan',
          }[lacks]
        }.`,
      account: 'su nombre y su correo, con la cuenta',
      say: 'Decirlo en los datos del formulario',
    },
    score: {
      title: (total: number) => (total === 1 ? '1 cosa de la nota' : `${total} cosas de la nota`),
      byPerson: (where: string) => `${where}. Si se queda así, la corrige una persona.`,
      withoutPoints: 'Tiene respuesta correcta y no tiene puntos',
      doesNotCount: (where: string) => `${where}. No cuenta para la nota.`,
      corrected: (total: number) =>
        total === 1 ? '1 pregunta la corrige una persona' : `${total} preguntas las corrige una persona`,
      which: (names: string[]) =>
        `${someOf(
          names.map((name) => `«${name}»`),
          4,
        )}.`,
    },
    toFill: {
      title: 'Queda algo entre corchetes',
      what: (first: string, others: number) => (others > 0 ? `${first} y ${others} más` : first),
      detail: 'Es lo que tenías que poner tú. Puedes publicarlo así, pero se leerá tal cual.',
    },
    halfTranslated: {
      title: 'Idiomas a medias',
      what: (name: string, missing: number, old: number) =>
        [
          missing > 0
            ? `Al ${name} ${missing === 1 ? 'le falta 1 texto' : `le faltan ${missing} textos`}`
            : `El ${name}`,
          ...(old > 0 ? [`tiene ${old === 1 ? '1 antiguo' : `${old} antiguos`}`] : []),
        ].join(missing > 0 ? ' y ' : ' '),
      missing: (original: string) => `Se puede publicar igual: lo que falta sale en ${original}.`,
      old: 'Se puede publicar igual, pero puede que no digan lo mismo que el original.',
    },
    answering: {
      title: 'Ajustes',
      anyone: 'Responde cualquiera que tenga la dirección.',
      account: (isAnonymous: boolean, isOnce: boolean) =>
        `Responde quien entre con su cuenta${isOnce ? ', una vez' : ''}. ${isAnonymous ? 'Las respuestas son anónimas.' : 'Se guarda quién es.'}`,
      list: (isAnonymous: boolean, isOnce: boolean) =>
        `Responden sólo las personas y grupos de la lista${isOnce ? ', una vez' : ''}. ${isAnonymous ? 'Las respuestas son anónimas.' : 'Se guarda quién es.'}`,
      emptyList: 'La lista está vacía: ahora no puede responder nadie.',
      nobody: 'Nadie lo responde: lo rellena la unidad, y cada persona lee lo suyo.',
      quiz: (points: number) => `Es un cuestionario de ${ofPoints(points)}.`,
      told: (told: Told, isLater: boolean) =>
        told === 'nothing'
          ? 'No ve su nota.'
          : `${isLater ? 'Cuando publiques las notas' : 'Al enviar'}, ve ${whatIsTold[told]}.`,
      practice: 'Es para practicar: puede comprobar cada respuesta antes de enviar.',
      request: (isSeen: boolean) =>
        `Es una solicitud. ${isSeen ? 'Quien la envía ve en «Mis envíos» en qué está.' : 'Al enviarla sale un enlace para ver en qué está.'}`,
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
  /** The forms that are offered to who has sent another one. */
  nextForms: {
    title: 'Otro formulario después',
    detail: 'Se le ofrece a quien ha enviado éste, y empieza con lo que ya ha respondido.',
    add: 'Añadir un formulario',
    noMore: (most: number) => `Como mucho, ${most}. Quita uno para añadir otro.`,
    change: 'Cambiar',
    remove: 'Quitar',
    /** After what each button does, for who does not see beside what it is. */
    which: (title: string) => ` «${title}»`,
    removed: (title: string) => `Ya no se ofrece «${title}».`,
    saved: (title: string) => `Ya se ofrece «${title}» después de éste.`,
    atOnce: 'En cuanto se envía éste.',
    inState: (states: string[]) => `Si la solicitud está en ${anyOf(states)}.`,
    neverNow: 'Nunca: los estados que elegiste ya no existen. Cámbialo.',
    brought: (total: number) =>
      total === 0
        ? 'Empieza en blanco.'
        : total === 1
          ? 'Empieza con una respuesta puesta.'
          : `Empieza con ${written(total)} respuestas puestas.`,
    /** After how it is, if it is not open. */
    notNow: 'Se ofrecerá cuando se pueda responder.',
    choose: {
      title: 'Qué formulario va después',
      back: 'Qué formulario va después',
      list: 'Tus otros formularios',
      search: 'Buscar un formulario',
      found: (total: number) =>
        total === 1 ? '1 formulario encontrado' : `${written(total)} formularios encontrados`,
      none: 'No hay ninguno con ese nombre.',
      rest: (total: number) => `Ver los otros ${written(total)}`,
      nothing: 'No hay ningún otro formulario que pueda ir después',
      nothingDetail: 'Créalo primero en «Mis formularios». No hace falta que esté publicado.',
    },
    one: {
      title: (title: string) => `Después, «${title}»`,
      when: 'Cuándo se ofrece',
      now: 'En cuanto se envía',
      later: 'Cuando la solicitud esté en alguno de estos estados',
      states: 'Estados en los que se ofrece',
      noState: 'Marca al menos un estado.',
      begins: 'Con qué empieza',
      beginsDetail: 'Cada persona lo verá ya puesto, y podrá cambiarlo antes de enviarlo.',
      nothing: 'Empieza en blanco: ninguna de sus preguntas puede empezar con algo de éste.',
      anonymous:
        'Empieza en blanco, porque uno de los dos formularios es anónimo. Si llevara algo de uno a otro, se podría saber de quién es la respuesta sin nombre.',
      hidden: 'Todavía no está publicado, y sólo quien lo puede ver decide con qué empieza.',
      blank: 'En blanco',
      number: 'El número de lo que envió',
      ofTeam: 'Lo que rellena la unidad',
      left: (total: number) =>
        total === 1
          ? 'La otra pregunta empieza en blanco: aquí no hay nada que le sirva.'
          : `Las otras ${written(total)} preguntas empiezan en blanco: aquí no hay nada que les sirva.`,
      linked: 'Los dos envíos',
      isLinked: 'Quedan unidos: desde cada uno se llega al otro.',
      unlinked: {
        anonymous: () => 'No quedan unidos, porque uno de los dos formularios es anónimo.',
        account: () =>
          'No quedan unidos, porque sólo uno de los dos formularios pide la cuenta: el otro dejaría de ser sin nombre.',
        'time-limit': (title: string) => `No quedan unidos, porque «${title}» tiene tiempo máximo.`,
      },
      save: 'Guardar',
      add: 'Ofrecerlo',
      leaving: 'Lo que has elegido no está guardado.',
    },
  },
  settings: {
    title: 'Ajustes',
    detail: 'Lo que cambies aquí vale al momento, sin publicar.',
    failed: 'No se ha podido cambiar. Comprueba tu conexión y vuelve a intentarlo.',
    toldAnonymous:
      'No se puede cambiar: has invitado por correo a personas, y su correo les dice que las respuestas son anónimas.',
    who: {
      title: 'Quién puede responder',
      anyone: { name: 'Cualquiera que tenga la dirección', detail: 'Sin entrar con ninguna cuenta' },
      account: { name: 'Quien entre con su cuenta', detail: 'Se guarda quién responde, y se le dice' },
      list: { name: 'Sólo las personas y grupos que digas', detail: 'También entran con su cuenta' },
      nobody: {
        name: 'Nadie: lo rellena la unidad',
        detail: 'Para certificados, calificaciones o cartas. Cada persona lee sólo lo suyo',
      },
      /** What to do once nobody answers it. */
      byUnit: {
        draft: 'Cuando lo publiques, podrás escribir los datos de cada persona en una hoja de cálculo.',
        delivered: 'Los datos de cada persona los escribes en una hoja de cálculo.',
      },
      once: 'Una respuesta por persona',
      onceAnonymous: 'Si son anónimas, cuenta desde que lo marcas',
      anonymous: 'Respuestas anónimas',
      anonymousDetail: 'No se guarda quién responde, y se le dice antes de empezar',
      anonymousLater: 'No se guarda quién responde. Las que tenían nombre lo conservan',
      changes: 'Se puede cambiar lo enviado',
      changesDetail: 'Mientras el formulario reciba respuestas',
      changesUntilReview: 'Mientras el formulario reciba respuestas y nadie la haya empezado a revisar',
      changesUntilScore: 'Mientras el formulario reciba respuestas y no se publique su nota',
      noChanges: 'Con respuestas anónimas no se puede: no se sabe cuál es de cada persona',
      noChangesInTime: 'Con un tiempo máximo no se puede: se podría seguir después',
      noChangesWithScore: 'En un cuestionario no se puede si se ve la nota al enviar',
    },
    /** What who answers knows of its score. */
    doubts: {
      title: 'Dudas',
      takes: 'Se pueden preguntar dudas',
      help: 'Desde el propio formulario, dejando un correo para que llegue la respuesta',
      helpWithAccount: 'Desde el propio formulario, y la respuesta se lee en la misma pregunta',
      noEmail: 'Sin servidor de correo, sólo si se entra con la cuenta: no habría cómo responder',
      where: 'Las responden las personas que ven las respuestas.',
      see: 'Ver las dudas',
      seeWaiting: (total: number) =>
        total === 1 ? 'Hay 1 sin responder' : `Hay ${written(total)} sin responder`,
    },
    request: {
      title: 'Solicitud',
      withdrawal: 'Se puede retirar',
      help: 'Lo hace quien la envió, mientras no esté aceptada ni denegada.',
      again: 'Después puede enviar otra.',
      notAgain: 'No puede enviar otra: las respuestas son anónimas y no se sabe cuál era la suya.',
    },
    quiz: {
      title: 'Cuestionario',
      told: 'Qué ve quien responde',
      names: {
        nothing: 'Nada',
        score: 'Su nota',
        marks: 'Su nota y sus aciertos',
        everything: 'Todo',
      },
      descriptions: {
        nothing: 'Sólo que ha llegado su respuesta',
        score: 'Por ejemplo, «7,5 de 10»',
        marks: 'También los mensajes de lo que ha elegido',
        everything: 'También las respuestas correctas y las explicaciones',
      },
      untold: 'Sí ve cuántos puntos vale cada pregunta.',
      when: {
        label: 'Cuándo lo ve',
        names: { sent: 'Al enviar', later: 'Cuando publiques las notas' },
        descriptions: {
          sent: 'Lo que corrige una persona, cuando publiques su nota',
          later: 'En «Respuestas», todas a la vez o una a una',
        },
        /** What is said if it is not known who has answered. */
        link: (isAnonymous: boolean, question: string) =>
          `${
            isAnonymous
              ? 'Con respuestas anónimas no se sabe de quién es cada nota: se lee con un enlace que llega'
              : 'No hace falta la cuenta para responder, así que cada persona leerá su nota con un enlace que le llega'
          } al correo que escriba en «${question}».`,
        noAccount: (canAsk: boolean, isLater: boolean) =>
          `No hace falta la cuenta para responder, así que nadie podrá leer ${whatIsLater(isLater)}. Pide ${canAsk ? 'el correo en una pregunta, o ' : ''}que entren con su cuenta.`,
        anonymous: (isLater: boolean) =>
          `Con respuestas anónimas nadie podrá leer ${whatIsLater(isLater)}: no se sabe de quién es.`,
      },
      practice: {
        name: 'Modo práctica',
        help: 'Puede comprobar cada pregunta y cambiarla antes de enviar',
        notAll: 'Sólo si ve «Todo»',
        notLater: 'Sólo si lo ve al enviar',
        notInTime: 'Con tiempo máximo no se puede',
        note: 'Se ven las respuestas correctas y las explicaciones antes de enviar. Sirve para aprender, no para examinar.',
      },
    },
    inLanguage: (name: string) => `En ${name}`,
    when: {
      title: 'Cuándo',
      draft: 'Se podrá responder cuando lo publiques.',
      open: 'Hasta que lo cierres.',
      willOpen: (opens: string, closes?: string) =>
        `Se abrirá ${opens}${closes ? ` y se cerrará ${closes}` : ''}.`,
      willClose: (closes: string) => `Se cerrará ${closes}.`,
      isLate: 'La fecha de cierre ya ha pasado.',
      closed: 'Quien entre verá que ya no se puede responder.',
      suspended: 'Cuando lo vuelvan a abrir, estará como lo tenías.',
      stopped: 'Lo ha cerrado la universidad.',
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
      section: 'En qué sección',
      sectionHelp: 'Sale junto a los demás de ese servicio, y también en la página de la sección',
      noSection: 'En ninguna',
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
    missing: 'Escribe un título.',
    create: 'Crear',
    creating: 'Creando…',
    failed: 'No se ha podido crear. Comprueba tu conexión y vuelve a intentarlo.',
    blank: { title: 'En blanco', help: 'Es lo primero que se lee. Podrás cambiarlo.' },
    copy: {
      title: 'Una copia de otro tuyo',
      which: 'Qué formulario',
      name: 'Título de la copia',
      help: 'Se copian las páginas y las preguntas, no las respuestas ni los ajustes.',
      action: 'Copiar',
    },
    file: {
      title: 'Importar un formulario de Kadu Forms',
      which: 'Fichero del formulario',
      help: 'El fichero .json que se descarga en «Publicar», de este Kadu Forms o de otro.',
      action: 'Importar',
      reading: 'Importando…',
      missing: 'Elige un fichero.',
      notJson: 'Ese fichero no es la definición de un formulario, o le falta un trozo.',
      other: 'Ese fichero no es la definición de un formulario.',
      wrong: 'Esa definición tiene algo mal escrito.',
      image: 'Una de sus imágenes no se puede abrir, o pesa más de 5 MB.',
      document: 'Uno de sus documentos no se puede usar aquí, o pesa más de 10 MB.',
      more: (total: number) => (total === 1 ? 'Y una cosa más.' : `Y ${total} cosas más.`),
    },
    notAllowed: {
      title: 'No puedes crear formularios',
      detail:
        'En tu universidad sólo puede hacerlo quien tiene permiso. Pídeselo a quien se ocupa de Kadu Forms y, cuando lo tengas, sal y vuelve a entrar.',
    },
  },
  /** To begin a form with a document of Word or a PDF. */
  fromDocument: {
    title: 'Desde un documento',
    limits:
      'Un Word (.docx) o un PDF, de 10 MB como máximo. Se lee en tu navegador: no se envía a ningún sitio.',
    choose: 'Elegir un documento',
    chooseAnother: 'Elegir otro',
    orDrop: 'o suéltalo aquí',
    drop: 'Suéltalo',
    opening: 'Abriéndolo…',
    reading: (name: string) => `Leyendo «${name}»`,
    page: (page: number, pages: number) => `Leyendo la página ${page} de ${pages}`,
    cancel: 'Cancelar',
    error: 'Error:',
    problems: {
      'too-heavy': {
        what: 'Pesa más de 10 MB.',
        instead:
          'Si tiene imágenes, quítalas o guárdalas con menos calidad: aquí sólo hacen falta los textos.',
      },
      'other-kind': {
        what: 'No es un Word (.docx) ni un PDF.',
        instead: 'Ábrelo con el programa con el que se escribió y guárdalo como .docx o como PDF.',
      },
      'old-word': {
        what: 'Es un Word antiguo (.doc), y no se puede leer aquí.',
        instead: 'Ábrelo y guárdalo como .docx o como PDF.',
      },
      password: {
        what: 'Tiene contraseña.',
        instead: 'Ábrelo, guarda una copia sin contraseña y elige esa.',
      },
      scanned: {
        what: 'Es un escaneado: son fotos de las páginas, sin texto.',
        instead:
          'Prueba con el Word del que salió. Si no lo tienes, pásalo antes por un programa que reconozca el texto.',
      },
      'no-questions': {
        what: 'No tiene ninguna pregunta que reconozcamos.',
        instead:
          'Buscamos frases que acaban en «?», las que van numeradas y las que dejan un hueco para escribir. Si las tuyas son de otra forma, empieza en blanco.',
      },
      'too-long': {
        what: 'Tiene más de 10.000 letras, y no cabe.',
        instead: 'Guarda una copia sólo con lo que tenga que leer cada persona, y elige esa.',
      },
      broken: {
        what: 'No se puede abrir. Puede que esté dañado.',
        instead: 'Ábrelo con su programa, guárdalo otra vez y prueba con ese.',
      },
    },
    review: {
      title: 'Revisa lo que hemos entendido',
      intro: (name: string) =>
        `De «${name}». Mira si cada pregunta es del tipo que toca. Lo demás lo cambias luego en el editor. Todavía no se ha creado nada.`,
      untitled: 'Sin texto',
      untitledPart: 'Preguntas',
      required: '(obligatoria)',
      kindOf: (name: string) => `Tipo de ${name}`,
      groups: {
        write: 'Escribir',
        choose: 'Elegir',
        rate: 'Valorar',
        person: 'Datos de una persona',
        attach: 'Adjuntar',
        read: 'No es una pregunta',
      },
      kinds: {
        text: 'Texto corto',
        'long-text': 'Texto largo',
        number: 'Número',
        date: 'Fecha',
        time: 'Hora',
        email: 'Correo',
        phone: 'Teléfono',
        web: 'Página web',
        identity: 'DNI o NIE',
        postcode: 'Código postal',
        iban: 'Cuenta bancaria',
        choice: 'Una opción',
        choices: 'Varias opciones',
        'yes-no': 'Sí o no',
        consent: 'Aceptar un texto',
        rating: 'Valoración',
        nps: 'Recomendación',
        matrix: 'Escala por filas',
        ranking: 'Ordenar',
        file: 'Fichero',
        note: 'Explicación',
      },
      doubts: {
        several: 'No dice si se puede marcar más de una.',
        table: 'Estaba en una tabla. Mira si están todas las frases y todas las respuestas.',
        rows: 'Parecen varias frases con las mismas respuestas. Mira si están todas.',
        'two-questions': 'Parecen dos preguntas en una. Podrás separarlas en el editor.',
        label:
          'No tiene número ni acaba en «?», pero parece que hay que contestar algo. Puede ser una pregunta o un título.',
        'no-answers': 'No trae las respuestas. Por cómo pregunta, parece de sí o no.',
        condition:
          'Parece que sólo hay que contestarla a veces, o que hace saltar a otra. Podrás ponerlo en el editor.',
      },
      right: 'Está bien',
      rightFor: (name: string) => `así ${name}`,
      remove: 'Quitar',
      gone: (name: string) => `Quitada: «${name}»`,
      recover: 'Recuperar',
      rows: 'Frases:',
      answers: 'Respuestas:',
      /** The option «Other», that asks which one. */
      other: (name: string) => `${name} (pide cuál)`,
      noOptions: 'El documento no trae las opciones. Las escribirás en el editor.',
      scale: ({ min, max, low, high }: { min: number; max: number; low?: string; high?: string }) =>
        low && high ? `Del ${min} (${low}) al ${max} (${high}).` : `Del ${min} al ${max}.`,
      questions: (total: number) => (total === 1 ? '1 pregunta' : `${total} preguntas`),
      left: (total: number) =>
        total === 0
          ? 'Están todas claras.'
          : total === 1
            ? 'Queda 1 por mirar.'
            : `Quedan ${total} por mirar.`,
      next: 'Ir a la siguiente',
      theForm: 'el formulario',
    },
  },
  templates: {
    title: 'Con una plantilla',
    uses: {
      opinion: 'Opinión',
      registration: 'Inscripción',
      research: 'Investigación',
      procedure: 'Trámites',
    },
    questions: (total: number) => `${total} preguntas`,
    about: (use: 'opinion' | 'registration' | 'research' | 'procedure') =>
      `Plantilla de ${{ opinion: 'opinión', registration: 'inscripción', research: 'investigación', procedure: 'trámites' }[use]}.`,
    size: (questions: number, pages: number) =>
      `${questions === 1 ? 'Una pregunta' : `${questions} preguntas`}, en ${pages === 1 ? 'una página' : `${pages} páginas`}.`,
    /** Of the ones that nobody answers. */
    data: (total: number) => (total === 1 ? '1 dato' : `${total} datos`),
    delivered: (total: number) =>
      `No lo responde nadie: lo rellenas tú, con ${total === 1 ? 'un dato' : `${total} datos`} por persona.`,
    whatIsRead: 'Lo que lee cada persona',
    brackets: 'Lo que está entre corchetes lo pones tú.',
    name: 'Título de tu formulario',
    help: 'Se crea un borrador, y podrás cambiarlo todo.',
    use: 'Usar esta plantilla',
    /** The form of somebody else, that it has shared. */
    sharedBy: 'Te la comparte',
    copy: 'Hacer mi copia',
    copyHelp: 'Se crea un borrador tuyo. Lo que cambies no cambia el original.',
    mayNotCopy:
      'Con tu cuenta no puedes crear formularios, y por eso tampoco una copia. Pide permiso a quien se ocupa de Kadu Forms en tu universidad: este enlace te seguirá valiendo.',
    toWrite: { responsible: '[Tu unidad]', contact: '[tu correo]' },
    gone: {
      title: 'Este enlace ya no vale',
      detail:
        'Quien compartió la plantilla lo ha anulado, o la dirección no está completa. Pídele otro. Si ya hiciste tu copia, sigue siendo tuya.',
    },
  },
  edit: {
    title: 'Editar',
    saving: 'Guardando…',
    saved: 'Guardado',
    failed: 'No se ha podido guardar',
    retry: 'Reintentar',
    leave: 'Lo último que has cambiado no está guardado. ¿Salir y perderlo?',
    leaveOffline:
      'Lo último que has cambiado sólo está en este navegador. Se guardará cuando vuelvas a abrir aquí el editor de este formulario. ¿Salir?',
    history: 'Deshacer y rehacer',
    undo: 'Deshacer',
    redo: 'Rehacer',
    undone: 'Deshecho.',
    redone: 'Rehecho.',
    signedOut: {
      title: 'Tu sesión ha terminado.',
      detail: 'Entra en otra pestaña y vuelve a esta. Lo que has cambiado sigue aquí, y se guardará.',
      signIn: 'Entrar en otra pestaña',
    },
    offline: {
      short: 'Sin conexión',
      title: (when: string) => `Sin conexión desde ${when}.`,
      detail:
        'Puedes seguir: lo que cambies se guarda en este navegador y se junta con lo de los demás al volver.',
      notKept: 'Puedes seguir, pero no cierres esta pestaña: este navegador no deja guardar lo que cambies.',
    },
    notAllowed: {
      title: 'Ya no puedes cambiar este formulario.',
      detail: 'Te han quitado el permiso, o lo han eliminado.',
      notSaved: 'Lo último que has cambiado no se ha guardado.',
      copy: 'Copiar mis textos',
      copied: 'Copiados.',
      notCopied: 'No se han podido copiar.',
      goBack: 'Ir a Mis formularios',
    },
    /** Several people with the same form at the same time. */
    together: {
      names: (names: string[]) => list.format(names),
      others: (total: number) =>
        total === 1 ? 'Hay otra persona editando' : `Hay ${total} personas más editando`,
      now: 'Están editando ahora',
      idle: 'sin tocar nada',
      where: {
        question: (name: string) => `en «${name}»`,
        block: (name: string) => `en el bloque «${name}»`,
        page: (name: string) => `en la página «${name}»`,
        team: (name: string) => `en «${name}»`,
        form: 'en los datos del formulario',
        look: 'en el aspecto',
        quiz: 'en el cuestionario',
        request: 'en la solicitud',
        letters: 'en los documentos',
        languages: 'en los idiomas',
        language: (name: string) => `en la traducción al ${name}`,
        new: 'en algo que acaba de añadir',
      },
      isHere: (names: string[]) => `${names.length === 1 ? 'Está' : 'Están'} aquí ${list.format(names)}`,
      alsoHere: (names: string[], kind: 'question' | 'block' | 'page' | 'team' | 'place') =>
        `${list.format(names)} también ${names.length === 1 ? 'está' : 'están'} ${{ question: 'en esta pregunta', block: 'en este bloque', page: 'en esta página', team: 'aquí', place: 'aquí' }[kind]}. Podéis ${kind === 'question' || kind === 'page' ? 'cambiarla' : 'cambiarlo'} a la vez.`,
      isWriting: (name: string) => `${name} está escribiendo`,
      recovered: 'Recuperada.',
      undecided: (total: number) => (total === 1 ? '1 texto por decidir' : `${total} textos por decidir`),
      /** `isOther`: it is another person, and not the same one in another window. */
      clash: {
        label: 'Dos textos para lo mismo',
        title: (by: string | undefined, wasOffline: boolean) =>
          `${by ? `${by} ha` : 'Has'} cambiado este texto ${by ? '' : 'en otra ventana '}${wasOffline ? 'mientras no tenías conexión' : by ? 'a la vez que tú' : 'a la vez que en ésta'}.`,
        above: 'Arriba está',
        below: (isOther: boolean) => (isOther ? 'el tuyo. Éste es el suyo:' : 'el de aquí. Éste es el otro:'),
        isBlank: (isOther: boolean) =>
          isOther ? 'el tuyo. El suyo está en blanco.' : 'el de aquí. El otro está en blanco.',
        takeTheirs: (isOther: boolean) => (isOther ? 'Dejar el suyo' : 'Dejar el otro'),
        takeMine: (isOther: boolean) => (isOther ? 'Poner el mío' : 'Poner éste'),
        help: (isOther: boolean) =>
          isOther
            ? 'Hasta que elijas, los demás ven el suyo. También puedes juntarlos arriba y poner el tuyo.'
            : 'Hasta que elijas, está guardado el otro. También puedes juntarlos arriba y poner éste.',
        decided: { mine: 'Se queda el de arriba.', theirs: 'Se queda el otro.' },
      },
      removed: {
        who: (name: string | undefined) => (name ? `${name} ha eliminado` : 'En otra ventana has eliminado'),
        what: { question: '', block: 'el bloque ', page: 'la página ', team: 'el apartado ' },
        detail: ', que tenías abierta.',
        detailOfBlock: ', que tenías abierto.',
        recover: 'Recuperarla',
        recoverBlock: 'Recuperarlo',
      },
      back: {
        title: 'Ya hay conexión.',
        resumed: 'Aquí está lo que no llegó a guardarse la última vez.',
        mine: (total: number) =>
          total === 1 ? 'Tu cambio ya está guardado.' : `Tus ${total} cambios ya están guardados.`,
        theirs: (total: number, names: string[]) =>
          `Mientras tanto, ${names.length === 0 ? 'has hecho' : `${list.format(names)} ${names.length === 1 ? 'ha' : 'han'} hecho`} ${total === 1 ? '1 cambio' : `${total} cambios`}${names.length === 0 ? ' en otra ventana' : ''}.`,
        both: (mine: number, theirs: number, names: string[]) =>
          `${mine === 1 ? 'Tu cambio se ha' : `Tus ${mine} cambios se han`} juntado con ${theirs === 1 ? 'el que' : `los ${theirs} que`} ${names.length === 0 ? 'has hecho en otra ventana' : `${names.length === 1 ? 'ha' : 'han'} hecho ${list.format(names)}`} mientras tanto.`,
        undecided: (total: number, names: string[]) =>
          `Se ha juntado todo menos ${total === 1 ? '1 texto' : `${total} textos`}, que también ${names.length === 0 ? 'has cambiado en otra ventana' : `${names.length === 1 ? 'ha' : 'han'} cambiado ${list.format(names)}`}. Elige con cuál os quedáis.`,
        see: 'Ver los suyos',
        hide: 'Ocultar los suyos',
        list: 'Lo que han cambiado los demás',
      },
      close: 'Cerrar',
    },
    narrow: {
      title: 'Para editar hace falta una pantalla más ancha',
      detail: 'Ábrelo en un ordenador.',
      seeSubmissions: 'Ver respuestas',
    },
    parts: 'Partes del formulario',
    formData: 'Datos del formulario',
    /** What is written with the answers of each submission. */
    letters: {
      title: 'Documentos',
      one: 'Documento',
      ofForm: 'Documentos del formulario',
      whatFor:
        'Un certificado, una autorización, un resguardo… Se escribe aquí una vez, y en cada respuesta sale con los datos de quien la envió.',
      add: 'Añadir documento',
      addReceipt: 'Añadir resguardo con lo respondido',
      noMore: (most: number) => `Un formulario puede tener ${most} documentos como mucho.`,
      titleLabel: 'Título',
      textLabel: 'Qué dice',
      textHelp:
        'Con «Dato» pones lo que se responda a una pregunta, y al pulsarlo eliges cómo se escribe. Con «Sólo si…», lo que tengas seleccionado sale sólo con algunas respuestas. Una línea que se queda sin nada que decir no sale.',
      /** Under the name of each one. */
      readBy: {
        team: 'Sólo para quien ve las respuestas',
        person: (states: string[]) =>
          states.length > 0
            ? `Lo lee también quien responde, cuando la solicitud queda en ${anyOf(states)}`
            : 'Lo lee también quien responde, en cuanto lo envía',
      },
      howItWorks: [
        'Cada documento se abre en la página de cada respuesta. Se puede imprimir o guardar en PDF.',
        'No se guarda: se escribe cada vez, con lo que diga aquí la versión publicada. Si corriges una falta, sale corregida en todos.',
      ],
      /** How each datum is written. */
      ways: {
        title: 'Cómo se escribe el dato',
        usual: {
          day: 'Con el mes en letra',
          number: 'En cifras',
          options: 'Lo que se elige',
          text: 'Como lo escriben',
        },
        short: { title: 'En cifras', short: 'en cifras' },
        weekday: { title: 'Con el día de la semana', short: 'con el día de la semana' },
        plain: { title: 'Sin la unidad', short: 'sin la unidad' },
        words: { title: 'En letra', short: 'en letra' },
        boxes: { title: 'Todas las opciones, con casillas', short: 'con casillas' },
        capitals: { title: 'En mayúsculas', short: 'en mayúsculas' },
        inside: (name: string, way: string) => `${name}, ${way}`,
      },
      /** Where there is still something to put. */
      gap: {
        title: (name: string) => (name.startsWith('[') ? `Qué va en ${name}` : 'Qué va en el hueco'),
        left: (gaps: number) => (gaps === 1 ? '1 hueco' : `${gaps} huecos`),
        next: (gaps: number) =>
          gaps === 1 ? '1 hueco: poner lo que va en él' : `${gaps} huecos: poner lo que va en el siguiente`,
      },
      fromDocument: {
        title: 'Desde un documento',
        limits:
          'Un Word (.docx) o un PDF, de 10 MB como máximo. Se lee en tu navegador: no se envía a ningún sitio. Viene el texto, con su negrita y sus listas, y en los huecos se ponen los datos que están claros. Las imágenes, la cabecera y el pie no vienen.',
        /** What has been done, and what is left to do. */
        done(data: number, gaps: number) {
          const put = data === 1 ? '1 dato puesto' : data > 0 ? `${data} datos puestos` : undefined
          const left =
            gaps === 1 ? '1 hueco por rellenar' : gaps > 0 ? `${gaps} huecos por rellenar` : undefined
          const both = [put, left].filter((each) => each !== undefined)
          return both.length > 0
            ? `${both.join(' y ')}. Repásalo.`
            : 'No tenía huecos. Pon los datos con «Dato».'
        },
      },
      /** What is only written for some submissions. */
      passage: {
        title: 'Que salga sólo si…',
        name: 'Sólo si…',
        help: 'Si no se cumple, no sale, ni deja un hueco. Para que salga otra cosa, escríbela al lado con la condición contraria.',
        done: 'Hecho',
        remove: 'Que salga siempre',
        again: 'Poner una condición',
        gone: 'Sólo si… una pregunta que ya no está',
        halfDone: 'Sólo si… falta decir con qué respuestas',
        asInOriginal: 'Cuándo sale en el original',
        always: 'Siempre',
      },
      /** To see one with data, where it is written. */
      preview: {
        seeAs: 'Ver el documento',
        write: 'Escribir',
        read: 'Cómo queda',
        data: 'Con qué datos',
        madeUp: 'Inventados',
        received: 'De una respuesta',
        state: 'Con la solicitud',
        language: 'En qué idioma',
        notYet: (state: string) =>
          `Quien envió esta solicitud todavía no lee este documento: está en «${state}».`,
      },
      forPerson: 'Lo lee también quien responde',
      forPersonHelp: (states: string[]) =>
        states.length > 0
          ? 'Lo encuentra en la página de lo que envió, al llegar a uno de los estados de abajo.'
          : 'Lo encuentra al enviar y en la página de lo que envió.',
      states: 'Cuándo lo lee',
      statesHelp: 'Si no marcas ninguno, desde que lo envía.',
      /** The unit wrote them for itself. */
      untold: (names: string[]) =>
        `Aquí leerá ${list.format(names.map((name) => `«${name}»`))}, que ${names.length === 1 ? 'es' : 'son'} de la unidad y en ningún otro sitio lee.`,
      unknown: (names: string[], isAnonymous: boolean) =>
        `${list.format(names.map((name) => `«${name}»`))} no ${names.length === 1 ? 'saldrá' : 'saldrán'}: ${isAnonymous ? 'en este formulario no se guarda quién responde' : 'este formulario no pide entrar con la cuenta'}. Se cambia en «Ajustes».`,
      remove: 'Eliminar documento',
      removed: (name: string) => `Eliminado «${name}». Se puede deshacer.`,
      /** What is put in it. */
      data: {
        name: 'Dato',
        title: 'Poner un dato de la respuesta',
        search: 'Buscar un dato',
        nothing: 'No hay ninguno que se llame así.',
        gone: 'Un dato que ya no está',
        ofSubmission: 'De la respuesta',
        names: {
          number: { name: 'Número' },
          sent: { name: 'Fecha en que se envió' },
          person: { name: 'Nombre de quien responde', hint: 'Si entró con su cuenta.' },
          email: { name: 'Correo de quien responde', hint: 'Si entró con su cuenta.' },
          state: { name: 'Estado de la solicitud' },
          since: { name: 'Fecha del estado' },
          answers: { name: 'Todas las respuestas', hint: 'Cada pregunta con lo que ha respondido.' },
        },
      },
    },
    /** What is put where nobody has answered anything yet. */
    madeUp: {
      person: 'Ana García López',
      user: 'ana.garcia',
      email: 'ana.garcia@example.org',
      short: 'Texto de ejemplo',
      long: 'Un texto de ejemplo más largo, para ver cómo queda cuando alguien escribe varias frases seguidas. Esta es la segunda, y con ella ya ocupa más de una línea.',
      file: 'documento',
    },
    languages: {
      title: 'Idiomas',
      ofForm: 'Idiomas del formulario',
      texts: (total: number) => (total === 1 ? '1 texto' : `${total} textos`),
      original: 'El original: en el que lo escribes',
      progress: (done: number, total: number) => `${done} de ${total}`,
      missing: (count: number) => (count === 1 ? 'Falta 1' : `Faltan ${count}`),
      old: (count: number) => (count === 1 ? '1 antiguo' : `${count} antiguos`),
      pending: (count: number) => (count === 1 ? 'pendiente' : 'pendientes'),
      upToDate: 'Al día',
      offered: 'Se ofrece',
      notOffered: 'Aún no se ofrece',
      add: 'Añadir idioma',
      withWords: 'También en los botones y los mensajes',
      withoutWords: (words: string) => `Sólo en tus textos: los botones salen en ${words}`,
      another: 'Otro…',
      anotherName: 'Otro idioma',
      choose: 'Elige un idioma',
      addOther: 'Añadir',
      added: (name: string) => `Añadido el ${name}. Todavía no se ofrece a quien responde.`,
      removed: (name: string) => `Quitado el ${name}. Se puede deshacer.`,
      originalLanguage: 'Idioma original',
      originalHelp: 'En el que escribes el formulario. Lo que falte en los demás sale en éste.',
      howItWorks: [
        'Quien responde lo ve en el idioma de su navegador, si está, y puede cambiarlo.',
        'Las respuestas llegan todas juntas, sea cual sea el idioma.',
      ],
      offer: 'Ofrecerlo a quien responde',
      offerPartly: (original: string) => `Lo que falta saldrá en ${original}`,
      offerWhole: 'Sale arriba, para elegirlo',
      words: {
        also: (words: string) => `Los botones y los mensajes también salen en ${words}.`,
        similar: (words: string) => `Los botones y los mensajes salen en ${words}.`,
        original: (words: string, name: string) =>
          `Los botones y los mensajes salen en ${words}: la aplicación no está en ${name}.`,
      },
      remove: (name: string) => `Quitar el ${name}`,
      removeAsk: (name: string) => `¿Quitar el ${name}?`,
      removeDetail: (total: number, name: string) =>
        `${total === 1 ? 'Se borra su única traducción' : `Se borran sus ${total} traducciones`}. Las respuestas que hayan llegado en ${name} se quedan.`,
      removeNow: 'Quitar',
      cancel: 'Cancelar',
      messagesApart: (name: string) =>
        `Los mensajes de Ajustes se traducen allí. Todavía no están en ${name}.`,
      goToSettings: 'Ir a Ajustes',
      translation: (name: string) => `Traducción al ${name}`,
      filter: 'Qué textos se ven',
      filters: { all: 'Todos', missing: 'Sin traducir', old: 'Antiguos' },
      noneMissing: 'Está todo traducido',
      noneOld: 'No hay ninguno antiguo',
      allDone: (total: number, name: string) =>
        total === 1
          ? `El único texto está en ${name} y al día.`
          : `Los ${total} textos están en ${name} y al día.`,
      stillOld: (count: number) =>
        count === 1
          ? 'Queda 1 antiguo: su original ha cambiado desde que se tradujo.'
          : `Quedan ${count} antiguos: sus originales han cambiado desde que se tradujeron.`,
      stillMissing: (count: number) =>
        count === 1 ? 'Queda 1 sin traducir.' : `Quedan ${count} sin traducir.`,
      seeAll: 'Ver todos',
      kinds: {
        title: 'Título',
        summary: 'Resumen',
        description: 'Descripción',
        audience: 'Dirigido a',
        responsible: 'Responsable',
        contact: 'Contacto',
        purpose: 'Para qué son los datos',
        retention: 'Cuánto se guardan',
        state: 'Estado',
        meaning: 'Qué significa',
        letter: 'Documento',
        letterText: 'Qué dice',
        banner: 'Imagen de cabecera',
        logo: 'Logotipo',
        page: 'Página',
        block: 'Bloque',
        question: 'Pregunta',
        help: 'Ayuda',
        moreHelp: 'Más ayuda',
        image: 'Imagen',
        video: 'Vídeo',
        transcript: 'Lo que se dice',
        document: 'Documento',
        option: 'Opción',
        detail: 'Descripción',
        row: 'Fila',
        column: 'Columna',
        dayOff: 'Días que no se cuentan',
        rowName: 'Cada fila es',
        low: 'Mínimo',
        high: 'Máximo',
        unit: 'Unidad',
        message: 'Mensaje de error',
        said: 'Si se elige',
        explanation: 'Explicación',
      },
      several: { option: 'Opciones', row: 'Filas', column: 'Columnas' },
      notTranslated: 'Sin traducir',
      withFormat: 'Con formato',
      copy: 'Copiar el original',
      changed: 'El original cambió',
      before: (from: string) => `(antes decía «${from}»)`,
      stillFine: 'Sigue valiendo',
      confirmed: 'La traducción sigue valiendo.',
      repeated: (count: number) =>
        count === 1 ? 'Puesto en otra igual' : `Puesto en otras ${count} iguales`,
      onlyHere: 'Sólo aquí',
    },
    look: {
      title: 'Aspecto',
      stage: 'Cómo queda',
      stageNote: 'Es el formulario: pulsa dentro para ver sus otras páginas.',
      stageFrame: (form: string) => `${form}, cómo queda`,
      theme: 'Tema',
      ofUniversity: 'El de la universidad',
      usual: 'Es el que viene puesto',
      themes: {
        sea: 'Mar',
        forest: 'Bosque',
        sand: 'Arena',
        brick: 'Teja',
        plum: 'Ciruela',
        slate: 'Grafito',
        sun: 'Sol',
        night: 'Noche',
      },
      own: 'Color propio',
      choose: 'Elegir el color',
      written: 'El color, escrito',
      notAColour: 'Escribe # y seis cifras o letras, como #2b50ec.',
      tuned: {
        detail: 'Con este color no se leería el texto. Donde hay letras y bordes usamos uno más oscuro.',
        own: 'El tuyo',
        toWrite: 'Para el texto',
        option: 'Una opción',
      },
      backdrop: 'Fondo',
      backdrops: { grey: 'Gris', soft: 'Suave', deep: 'Oscuro' },
      cover: 'Portada',
      covers: {
        column: { name: 'En columna', help: 'De qué va el formulario se lee al lado de las preguntas.' },
        top: { name: 'Arriba', help: 'De qué va el formulario se lee encima de las preguntas.' },
        page: {
          name: 'Página aparte',
          help: 'De qué va se lee antes, y las preguntas salen al pulsar «Empezar».',
        },
        title: {
          name: 'Sólo el título',
          help: 'Las preguntas salen lo antes posible. El resto, al pulsar «De qué va».',
        },
      },
      images: {
        banner: 'Imagen de cabecera',
        logo: 'Logotipo del formulario',
        background: 'Imagen de fondo',
      },
      tooSmall: (width: number) => `Se verá borrosa. Mejor si mide ${width} píxeles de ancho o más.`,
      unusedBanner: (cover: string) => `Con «${cover}» no sale. Se guarda por si cambias de portada.`,
      focus: 'Lo que no puede faltar',
      focusHelp: 'Se recorta para que quepa. Pulsa la parte que tiene que verse.',
      focuses: {
        'top-left': 'Arriba a la izquierda',
        top: 'Arriba',
        'top-right': 'Arriba a la derecha',
        left: 'A la izquierda',
        center: 'En el centro',
        right: 'A la derecha',
        'bottom-left': 'Abajo a la izquierda',
        bottom: 'Abajo',
        'bottom-right': 'Abajo a la derecha',
      },
      inComputer: 'En ordenador',
      inPhone: 'En el móvil',
      logoHelp: 'Sale junto al título. El de la universidad no se quita: está siempre arriba.',
      onDark: 'Ponerle un fondo oscuro',
      onDarkHelp: 'Si sobre blanco casi no se ve',
      logoSays: 'Qué pone',
      logoSaysHelp: 'Se lee en voz alta. Vacío si dice lo mismo que el título.',
      backgroundHelp: 'Se ve alrededor de las preguntas, en pantallas anchas. Nunca debajo del texto.',
      reset: 'Volver al aspecto de la universidad',
    },
    /** To say that what arrives is accepted or not. */
    request: {
      title: 'Solicitud',
      isOne: 'sí',
      isRequest: 'Es una solicitud',
      isRequestHelp: 'Alguien revisa cada una, y la acepta o no',
      isQuiz: 'Es un cuestionario, y no puede ser las dos cosas.',
      whatFor:
        'Sirve para una ayuda, un permiso o una reserva. Al marcarlo, cada respuesta está en un estado, y quien la envió lo ve.',
      states: 'En qué puede estar',
      statesHelp: 'Es lo que lee quien la envió. Si se deniega, hay que decir por qué.',
      /** When there are some that are not the usual ones. */
      ownHelp: 'Si quitas un estado, las solicitudes que ya están en él lo conservan.',
      rename: 'Cambiar',
      add: 'Añadir otro',
      /** Of which one, for who does not see where it is. */
      like: (state: string) => ` como «${state}»`,
      ofKind: {
        reviewing: 'Mientras se revisa',
        accepted: 'Si se acepta',
        denied: 'Si se deniega',
      },
      state: (ofKind: string, number: number) => `${ofKind}, estado ${number}`,
      meaning: (state: string) => `Qué significa «${state}»`,
      meaningHint: 'Qué significa, para quien la envió',
      remove: 'Quitar',
      removeThat: (state: string) => `Quitar «${state}»`,
      who: 'Quién interviene',
      reviewers: 'Las revisan las personas que pueden ver las respuestas.',
      seeMembers: 'Ver quiénes son',
      isSeen: 'Quien la envía ve en «Mis envíos» en qué está.',
      noAccount:
        'Se responde sin entrar con la cuenta: al enviarla sale un enlace, y quien lo guarde ve en qué está.',
      isAnonymous:
        'Las respuestas son anónimas: al enviarla sale un enlace, y quien lo guarde ve en qué está.',
      byEmail: 'Al aceptarla o denegarla, se le puede avisar por correo.',
      byEmailIn: (question: string | undefined) =>
        question
          ? `Al aceptarla o denegarla, se le puede avisar en el correo que escriba en «${question}».`
          : 'Para poder avisarle por correo, añade una pregunta de tipo correo.',
      change: 'Cambiar quién puede responder',
    },
    /** To give points and right answers. */
    quiz: {
      title: 'Cuestionario',
      isQuiz: 'Es un cuestionario',
      isRequest: 'Es una solicitud, y no puede ser las dos cosas.',
      isQuizHelp: 'Con puntos, respuestas correctas y nota',
      whatFor:
        'Las preguntas son las mismas. Al marcarlo, cada una puede tener puntos y una respuesta correcta. Si lo quitas, se guardan por si vuelves.',
      ofPoints,
      points: 'Puntos',
      pointsHelp: 'Si lo dejas vacío, la pregunta no cuenta para la nota.',
      inTotal: 'en total',
      ofTotal: (total: string) => `de ${total} en total`,
      toEach: 'Poner 1 punto a cada pregunta',
      given: (total: number) => `Puesto. ${ofPoints(total)} en total.`,
      nothing: 'Todavía no hay ninguna pregunta que pueda tener puntos.',
      atTheEnd: 'Al terminar',
      told: (told: Told, isLater: boolean) =>
        told === 'nothing'
          ? 'Quien responde no ve su nota.'
          : `Quien responde ve ${whatIsTold[told]}${isLater ? ', cuando publiques las notas' : ''}.`,
      practice: 'Es para practicar: puede comprobar cada una antes de enviar.',
      changeTold: 'Cambiarlo en Ajustes',
      missing: { marked: 'Falta marcar la correcta', written: 'Falta escribir la correcta' },
      stays: (missing: string) => `${missing}. Si se queda así, la corrige una persona.`,
      byPerson: 'La corrige una persona',
      right: 'Correcta:',
      rights: 'Correctas:',
      isRight: (option: string) => `Es correcta: «${option}»`,
      markRight: 'Marca la correcta. Si marcas varias, vale cualquiera de ellas.',
      markAllRight: 'Marca todas las correctas.',
      rightAnswer: 'Respuesta correcta',
      rightAnswers: 'Respuestas correctas',
      noneRight: 'Sin correcta',
      chooseRight: 'Elige la correcta de cada una.',
      rightOf: (row: string) => `La correcta de «${row}»`,
      /** Something else is right, and it has already been answered. */
      changed: {
        notice: (before: string, people: number) =>
          `Antes era «${before}», y ya ${people === 1 ? 'ha respondido una persona' : `han respondido ${written(people)} personas`}. Al publicar eliges si ${people === 1 ? 'la corriges' : 'las corriges'} otra vez.`,
        wasByPerson: (people: number) =>
          `Antes la corregía una persona, y ya ${people === 1 ? 'ha respondido una' : `han respondido ${written(people)}`}. Al publicar eliges si ${people === 1 ? 'la corriges' : 'las corriges'} otra vez.`,
        byPerson: 'La corregía una persona',
        whole: (isWhole: boolean) => (isWhole ? 'sólo si están todas' : 'con puntos por cada una'),
        inside: (isInside: boolean) => (isInside ? 'también dentro de un texto más largo' : 'sin nada más'),
      },
      share: {
        title: 'Cómo se puntúa',
        choices: 'Por cada acierto',
        choicesHelp: (each: number | undefined) =>
          `${each === undefined ? 'Los puntos se reparten entre las correctas' : `${ofPoints(each)} por cada correcta`}. Cada una que sobre quita lo mismo, sin bajar de 0.`,
        matrix: 'Por cada fila',
        ranking: 'Por cada una en su sitio',
        each: (each: number) => `${ofPoints(each)} cada una`,
        whole: 'Sólo si están todas',
        wholeHelp: (points: number) => `${ofPoints(points)} o ninguno`,
      },
      who: {
        title: 'Quién la corrige',
        itself: 'Se corrige sola',
        itselfHelp: 'Con las respuestas correctas que escribas',
        person: 'Una persona',
        personHelp: 'La lee y le pone los puntos',
        longText: 'Una persona. Un texto largo no se corrige solo.',
        file: 'Una persona, que abre el fichero.',
      },
      forms: {
        one: (number: number) => `Respuesta correcta ${number}`,
        add: 'Añadir otra forma',
        remove: 'Quitar',
        removeThat: (form: string) => `Quitar «${form}»`,
        help: 'Da igual con mayúsculas o sin ellas, sin tildes o con espacios de más.',
        inside: 'Vale si aparece dentro de lo que escriba',
        insideHelp: (form: string) =>
          form ? `Por ejemplo, «creo que es ${form}»` : 'Aunque escriba algo más',
      },
      guide: 'Qué mirar al corregirla',
      guideHelp: 'Sólo lo lee quien corrige.',
      margin: 'Margen, si lo hay',
      range: (from: string, to: string) => `Vale cualquier número de ${from} a ${to}.`,
      onlyThat: 'Sólo vale ese número. Con un margen, también los de alrededor.',
      notPossible: {
        text: 'Nadie puede responderla: mira qué se admite, el mínimo y el máximo.',
        number: 'Nadie puede responderla: mira el mínimo, el máximo y los decimales.',
        date: 'Nadie puede responderla: está fuera de los días que se aceptan.',
      },
      ranking: 'Opciones, en el orden correcto',
      rankingHelp: 'Quien responde las ve mezcladas.',
      said: {
        title: 'Mensajes y explicación',
        count: (total: number) => (total === 1 ? '1 mensaje' : `${total} mensajes`),
        none: 'Ninguno',
        onlyExplanation: 'Una explicación',
        help: 'Lo que lee quien elige cada una, al ver sus aciertos.',
        isRight: 'Correcta:',
        isNotRight: 'No es correcta:',
        explanation: 'Explicación',
        explanationHelp: 'Por qué es ésa la correcta. Se lee cuando se ven las correctas.',
        written: 'Escrita',
        notWritten: 'Sin escribir',
      },
    },
    questions: (total: number) => (total === 1 ? 'pregunta' : 'preguntas'),
    shuffled: 'En orden aleatorio',
    addPage: 'Añadir página',
    /** What the unit fills in of each submission. */
    team: {
      name: 'Apartado',
      add: 'Añadir preguntas para la unidad',
      note: 'Quien responde no ve nada de esto. Lo rellenáis vosotros en cada respuesta, cuando ya ha llegado.',
      first: { title: 'Añade la primera pregunta', detail: '¿Qué queréis apuntar de cada respuesta?' },
    },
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
      team: 'Para la unidad',
      block: 'Bloque sin título',
      question: 'Pregunta sin texto',
      option: 'Opción sin texto',
      row: 'Fila sin texto',
      column: 'Columna sin nombre',
      letter: 'Documento sin título',
    },
    /** What is calculated with other answers. */
    calculation: {
      by: 'Se calcula con',
      alone: 'Se calcula',
      /** After any of the two. */
      orChanged: ', y se puede cambiar',
      halfDone: 'Falta decir cómo se calcula',
      noneRequires: 'Nadie la responde: se calcula',
      isCalculated: 'Se calcula',
      help: 'Sale con lo que se responda antes',
      canChange: 'Se puede cambiar',
      canChangeHelp: 'Sale ya puesto. Si alguien pone otra cosa, ves las dos',
      how: 'Cómo se calcula',
      howHelp: 'Como en una hoja de cálculo: [Noches]\u00a0*\u00a040',
      add: 'Añadir una pregunta',
      noQuestions: 'Antes no hay ninguna pregunta.',
      addFunction: 'Añadir una función',
      example: (name: string) => `Añadir ${name}`,
      try: 'Pruébalo',
      tryHelp: 'Responde como lo haría cualquiera, para ver qué sale. No se guarda.',
      notYet: 'Cuando digas cómo se calcula, aquí puedes probarlo.',
      result: 'Sale:',
      nothing: 'Todavía no sale nada.',
      gone: 'pregunta que ya no existe',
      isSource: 'Con esta pregunta se calcula',
      /** In a column of a table, with the others of its row. */
      inRow: {
        howHelp: 'Con las columnas de antes: [Kilómetros]\u00a0*\u00a00,26',
        add: 'Añadir una columna o una pregunta',
        columns: 'De la misma fila',
        questions: 'Preguntas de antes de la tabla',
        none: 'Antes no hay ninguna columna ni ninguna pregunta.',
        'unknown-name': (name: string) => `No hay ninguna columna ni ninguna pregunta que se llame «${name}»`,
        'other-result': (got: string, wanted: string) =>
          `Sale ${got}, y esta columna es para ${wanted}. Cambia qué se escribe en ella`,
      },
      groups: {
        number: 'Números',
        day: 'Fechas y horas',
        choice: 'Según lo que se responda',
        text: 'Textos',
      },
      kinds: {
        number: 'un número',
        day: 'una fecha',
        time: 'una hora',
        text: 'un texto',
        boolean: 'algo que se cumpla o no',
        option: 'una opción',
        options: 'varias opciones',
        files: 'ficheros',
        rows: 'las filas de una tabla',
        numbers: 'un número en cada fila',
        days: 'una fecha en cada fila',
        times: 'una hora en cada fila',
        texts: 'un texto en cada fila',
      },
      faults: {
        empty: 'Falta decir cómo se calcula',
        unfinished: 'Está sin terminar. Mira si falta algo al final, o cerrar un paréntesis',
        unexpected: (piece: string) => `No se entiende a partir de «${piece}»`,
        'too-deep': 'Tiene demasiados paréntesis, unos dentro de otros',
        'unknown-function': (name: string) => `No hay ninguna función que se llame «${name}»`,
        'unknown-name': (name: string) => `No hay ninguna pregunta que se llame «${name}»`,
        'wrong-count': (how: string) => `Le falta algo, o le sobra. Se escribe así: ${how}`,
        'wrong-kind': (name: string, wanted: string, got: string) =>
          `Con ${name} hace falta ${wanted}, y hay ${got}`,
        option: 'Para saber si se ha elegido una opción, añádela con su pregunta: [Habitación: Doble]',
        /** Of a table, where there can be several of them. */
        several: (got: string) =>
          `Ahí hay ${got}. Júntalo con una función: SUMA, PROMEDIO, MIN, MAX o CONTAR`,
        'not-usable': (name: string) => `Con la respuesta a «${name}» no se puede calcular`,
        'unknown-option': (name: string) =>
          `«${name}» ya no tiene una de las opciones o de las columnas que usa`,
        'other-result': (got: string, wanted: string) =>
          `Sale ${got}, y esta pregunta es para ${wanted}. Marca «Se calcula» en una que sea para ${got}`,
      },
      functions: {
        sum: {
          name: 'SUMA',
          how: 'SUMA(un número; otro; …)',
          does: 'También los de una columna: SUMA([Gastos: Importe]). Lo que esté en blanco no cuenta',
        },
        average: { name: 'PROMEDIO', how: 'PROMEDIO(un número; otro; …)', does: 'La media' },
        min: { name: 'MIN', how: 'MIN(uno; otro; …)', does: 'El menor. También la primera fecha u hora' },
        max: { name: 'MAX', how: 'MAX(uno; otro; …)', does: 'El mayor. También la última fecha u hora' },
        round: {
          name: 'REDONDEAR',
          how: 'REDONDEAR(un número; decimales)',
          does: 'Sin decir los decimales, a la unidad',
        },
        roundUp: {
          name: 'REDONDEAR.MÁS',
          how: 'REDONDEAR.MÁS(un número)',
          does: 'A la unidad de arriba: 2,1 es 3',
        },
        roundDown: {
          name: 'REDONDEAR.MENOS',
          how: 'REDONDEAR.MENOS(un número)',
          does: 'A la unidad de abajo: 2,9 es 2',
        },
        count: {
          name: 'CONTAR',
          how: 'CONTAR(una pregunta)',
          does: 'Cuántas opciones se han marcado, cuántos ficheros hay o cuántas filas tiene una tabla',
        },
        today: { name: 'HOY', how: 'HOY()', does: 'El día en que se responde' },
        daysBetween: {
          name: 'DÍAS.ENTRE',
          how: 'DÍAS.ENTRE(desde; hasta)',
          does: 'Del 10 al 12 van 2. Para contar los dos, suma 1',
        },
        yearsBetween: {
          name: 'AÑOS.ENTRE',
          how: 'AÑOS.ENTRE(desde; hasta)',
          does: 'Años cumplidos, como una edad',
        },
        addDays: {
          name: 'SUMAR.DÍAS',
          how: 'SUMAR.DÍAS(una fecha; días)',
          does: 'Otra fecha. Para restar, días en negativo',
        },
        addMonths: { name: 'SUMAR.MESES', how: 'SUMAR.MESES(una fecha; meses)', does: 'Otra fecha' },
        year: { name: 'AÑO', how: 'AÑO(una fecha)', does: 'Con cuatro cifras' },
        month: { name: 'MES', how: 'MES(una fecha)', does: 'De 1 a 12' },
        weekday: {
          name: 'DÍA.SEMANA',
          how: 'DÍA.SEMANA(una fecha)',
          does: 'De 1, el lunes, a 7, el domingo',
        },
        minutesBetween: {
          name: 'MINUTOS.ENTRE',
          how: 'MINUTOS.ENTRE(desde; hasta)',
          does: 'De las 9:30 a las 11:00 van 90',
        },
        hoursBetween: {
          name: 'HORAS.ENTRE',
          how: 'HORAS.ENTRE(desde; hasta)',
          does: 'De las 9:30 a las 11:00 van 1,5',
        },
        addMinutes: {
          name: 'SUMAR.MINUTOS',
          how: 'SUMAR.MINUTOS(una hora; minutos)',
          does: 'Otra hora del mismo día',
        },
        if: {
          name: 'SI',
          how: 'SI(condición; si se cumple; si no)',
          does: 'Como SI([Noches] > 7; 30; 40). Puede tener más condiciones: SI(una; 10; otra; 20; 30)',
        },
        and: { name: 'Y', how: 'Y(condición; otra; …)', does: 'Se cumplen todas' },
        or: { name: 'O', how: 'O(condición; otra; …)', does: 'Se cumple alguna' },
        not: { name: 'NO', how: 'NO(condición)', does: 'No se cumple' },
        isBlank: {
          name: 'ESTÁ.VACÍA',
          how: 'ESTÁ.VACÍA(pregunta)',
          does: 'Nadie la ha respondido, o no aparece',
        },
        ifBlank: {
          name: 'SI.VACÍA',
          how: 'SI.VACÍA(pregunta; qué poner)',
          does: 'Su respuesta o, si no hay, otra cosa',
        },
        upper: { name: 'MAYÚSCULAS', how: 'MAYÚSCULAS(un texto)', does: 'ASÍ' },
        lower: { name: 'MINÚSCULAS', how: 'MINÚSCULAS(un texto)', does: 'así' },
      },
      join: 'Para unir textos, pon & entre ellos: "Reserva de " & [Nombre]',
    },
    /** A limit that is what is answered to a question of before. */
    limits: {
      number: {
        name: { min: 'No menor que otro número', max: 'No mayor que otro número' },
        example: {
          min: (there: string, here: string) => `Si allí se pone ${there}, aquí vale ${here} o más.`,
          max: (there: string, here: string) => `Si allí se pone ${there}, aquí vale ${here} o menos.`,
        },
      },
      date: {
        name: { min: 'No antes que otra fecha', max: 'No después que otra fecha' },
        ways: { same: 'El mismo día vale', after: 'Días después', before: 'Días antes' },
        today: 'El día en que se responde',
        exampleToday: {
          min: (there: string, here: string) => `Si se responde el ${there}, vale desde el ${here}.`,
          max: (there: string, here: string) => `Si se responde el ${there}, vale hasta el ${here}.`,
        },
        example: {
          min: (there: string, here: string) => `Si allí se pone el ${there}, aquí vale desde el ${here}.`,
          max: (there: string, here: string) => `Si allí se pone el ${there}, aquí vale hasta el ${here}.`,
        },
      },
      time: {
        name: { min: 'No antes que otra hora', max: 'No después que otra hora' },
        ways: { same: 'La misma hora vale', after: 'Minutos después', before: 'Minutos antes' },
        example: {
          min: (there: string, here: string) => `Si allí se ponen las ${there}, aquí vale desde las ${here}.`,
          max: (there: string, here: string) => `Si allí se ponen las ${there}, aquí vale hasta las ${here}.`,
        },
      },
      margin: 'Margen',
      howMany: 'Cuántos',
      remove: 'Quitar el límite',
      gone: 'La que había ya no existe, está después o es de otro tipo. Elige otra, o quita el límite.',
      ifBlank: 'Si se deja en blanco, no hay límite.',
      source: 'Se compara con',
      isLimitOf: 'Su respuesta es el límite de',
    },
    /** What only appears with an answer, and where each page goes. */
    /** How many people can choose each option. */
    expected: {
      title: 'Esperar una respuesta de cada opción',
      titleHelp: 'Por ejemplo, una de cada grupo, para saber cuáles faltan',
      once: 'Sólo una de cada',
      onceHelp: 'La que ya ha llegado no se puede elegir otra vez',
      where: 'Las que han llegado y las que faltan están en «Respuestas», en «Qué falta».',
    },
    places: {
      title: 'Limitar las plazas',
      titleHelp: 'Cuánta gente puede elegir cada opción',
      noOptions: 'Todavía no hay opciones',
      each: 'En cada opción',
      noLimit: 'Sin límite',
      help: 'Quien responde ve cuántas quedan, y lo que se llena ya no se puede elegir. Cada plaza se ocupa al enviar.',
    },
    branches: {
      onlyIf: 'Sólo si',
      is: 'es',
      has: 'incluye',
      either: (answers: string[]) => alternatives.format(answers),
      /** When it is not one of some answers: whether there is one, or not. */
      states: {
        usual: { answered: 'está respondida', blank: 'está sin responder' },
        consent: { answered: 'está marcada', blank: 'está sin marcar' },
      },
      limits: {
        number: { atLeast: (least: string) => `${least} o más`, atMost: (most: string) => `${most} o menos` },
        date: {
          atLeast: (first: string) => `${first} o después`,
          atMost: (last: string) => `${last} o antes`,
        },
        time: {
          atLeast: (first: string) => `${first} o más tarde`,
          atMost: (last: string) => `${last} o antes`,
        },
        between: (from: string, to: string) => `entre ${from} y ${to}`,
      },
      fromTo: (first: string, last: string) => `de ${first} a ${last}`,
      offered: {
        by: 'Opciones según',
        onlySome: 'No siempre las mismas',
        onlySomeHelp: 'Según lo que se responda en otra pregunta',
        noSources: 'Antes no hay ninguna pregunta con respuestas para elegir',
        source: 'Según qué pregunta',
        with: (answer: string) => `Con «${answer}»`,
        count: (total: number) => (total === 0 ? 'Ninguna' : total === 1 ? '1 opción' : `${total} opciones`),
        always: 'Siempre',
        help: 'Marca cada una con las respuestas que hagan falta. Si con una no queda ninguna, la pregunta no aparece.',
        isSource: 'De esta pregunta dependen las opciones de',
      },
      condition: 'Aparece sólo si…',
      required: {
        onlyIf: 'Obligatoria si',
        condition: 'Obligatoria sólo si…',
        help: 'Con lo demás, se puede dejar en blanco.',
        always: 'Ya es obligatoria siempre',
        halfDone: 'Falta decir con qué respuestas es obligatoria',
        with: (total: number) => (total === 1 ? 'Es obligatoria' : 'Son obligatorias'),
      },
      noSources: 'Antes no hay ninguna pregunta',
      joint: 'Se tienen que cumplir',
      all: 'Todas',
      any: 'Basta una',
      checkNumber: (number: number) => `Condición ${number}`,
      addCheck: 'Añadir otra condición',
      removeCheck: 'Quitar la condición',
      source: 'La pregunta',
      way: 'Cuándo',
      ways: {
        answers: 'Tiene una de estas respuestas',
        limits: 'Está entre estos límites',
        answered: 'Está respondida',
        blank: 'Está sin responder',
      },
      waysOfConsent: { answered: 'Está marcada', blank: 'Está sin marcar' },
      oneLimit: 'Basta con poner uno de los dos.',
      chooseSource: 'Elige una pregunta',
      sourceGone: 'La que había ya no existe, o está después. Elige otra, o quita la marca.',
      halfDone: 'Falta decir con qué respuestas aparece',
      answers: 'Con qué respuestas',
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
      or: ' o ',
      depends: (total: number) => (total === 1 ? 'De esta pregunta depende' : 'De esta pregunta dependen'),
      dependsToo: (total: number) =>
        total === 1 ? 'De esta pregunta también depende' : 'De esta pregunta también dependen',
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
      number: { name: 'Número', hint: 'Una cantidad: €, %, horas…', title: 'Pregunta de número' },
      date: { name: 'Fecha', hint: 'Un día del calendario', title: 'Pregunta de fecha' },
      time: { name: 'Hora', hint: 'Con sus minutos', title: 'Pregunta de hora' },
      calculation: { name: 'Cálculo', hint: 'Sale de lo que se responda', title: 'Cálculo' },
      email: { name: 'Correo', hint: 'Una dirección de correo', title: 'Pregunta de correo' },
      phone: { name: 'Teléfono', hint: 'De aquí o de otro país', title: 'Pregunta de teléfono' },
      web: { name: 'Página web', hint: 'La dirección de una web', title: 'Pregunta de página web' },
      identity: { name: 'DNI o NIE', hint: 'Se comprueba su letra', title: 'Pregunta de DNI o NIE' },
      postcode: { name: 'Código postal', hint: 'De España', title: 'Pregunta de código postal' },
      iban: { name: 'Cuenta bancaria', hint: 'Su IBAN, comprobado', title: 'Pregunta de cuenta bancaria' },
      choice: { name: 'Una opción', hint: 'De una lista, sólo una', title: 'Pregunta de una opción' },
      choices: {
        name: 'Varias opciones',
        hint: 'De una lista, las que quiera',
        title: 'Pregunta de varias opciones',
      },
      'yes-no': { name: 'Sí o no', hint: 'Una de las dos', title: 'Pregunta de sí o no' },
      consent: {
        name: 'Aceptar un texto',
        hint: 'Unas bases, una autorización',
        title: 'Pregunta de aceptar un texto',
      },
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
      table: {
        name: 'Tabla',
        hint: 'Las filas que hagan falta',
        title: 'Pregunta de tabla',
      },
      schedule: {
        name: 'Horario',
        hint: 'Las mismas horas cada semana',
        title: 'Pregunta de horario',
      },
      file: { name: 'Fichero', hint: 'Un PDF, una foto…', title: 'Pregunta de fichero' },
    },
    properties: {
      back: 'Volver al formulario',
      title: 'Título',
      description: 'Descripción',
      where: 'Está en',
      pageNumber: (number: number, title: string) => `${number}. ${title}`,
      team: {
        help: 'Lo que apunta quien mira las respuestas: un número de expediente, un importe, un informe…',
        titleHelp: 'Si no escribes nada, se llama «Para la unidad».',
        descriptionHelp: 'Lo lee quien tiene que rellenarlo.',
        told: 'Quien respondió la puede leer',
        toldHelp: (states: string[]) =>
          `Ve lo que pongáis ${states.length > 0 ? `cuando quede en ${anyOf(states)}` : 'en cuanto lo guardéis'}, en la página de lo que envió.`,
        neededFor: 'Hace falta para',
        neededForHelp: 'No se puede pasar a los estados que marques sin haberla rellenado.',
        /** Of what is calculated, that nobody fills in. */
        toldIn: 'Cuándo la lee',
        toldInHelp: 'Si no marcas ninguno, en cuanto se calcule.',
        stateGone: 'Un estado que ya no está',
      },
      /** For the look of what is written. */
      rich: {
        of: (name: string) => `Formato de «${name}»`,
        open: 'Formato (Alt+F10)',
        bold: 'Negrita',
        italic: 'Cursiva',
        underline: 'Subrayado',
        look: 'Color y tamaño',
        ink: 'Color',
        inks: {
          normal: 'Normal',
          gray: 'Gris',
          red: 'Rojo',
          orange: 'Naranja',
          green: 'Verde',
          blue: 'Azul',
          purple: 'Morado',
        },
        size: 'Tamaño',
        sizes: { small: 'Pequeño', normal: 'Normal', large: 'Grande' },
        clear: 'Quitar el formato',
        list: 'Lista',
        lists: { dots: 'Con puntos', numbers: 'Numerada', none: 'Sin lista' },
        link: 'Enlace',
        linkText: 'Texto',
        address: 'Dirección',
        addressHelp: 'De una web o de correo.',
        notAnAddress: 'Escribe una como example.org o ana@example.org.',
        addLink: 'Poner el enlace',
        changeLink: 'Cambiarlo',
        cancel: 'Cancelar',
        removeLink: 'Quitar',
        formula: {
          name: 'Fórmula',
          view: 'Cómo queda',
          nothing: 'Aquí se ve cómo queda.',
          asBefore: 'Así estaba antes del error.',
          write: 'Escríbela',
          writeHelp: 'En LaTeX, o con los botones de debajo.',
          aloud: 'Cómo se lee en voz alta',
          aloudHelp: 'Se propone sola. Cámbiala si se dice de otra manera.',
          aloudIsOld: 'La fórmula ha cambiado: mira si se lee así. Si lo borras, se propone otra vez.',
          place: 'Dónde va',
          inTheSentence: 'En la frase',
          inItsLine: 'En su propia línea',
          put: 'Poner la fórmula',
          change: 'Cambiar la fórmula',
          remove: 'Quitar la fórmula',
          mistakes: {
            nothing: 'Escribe la fórmula.',
            gap: 'Queda un hueco por rellenar: □. Si tiene que verse así, escribe «\\square».',
            unknown: (name: string, other?: string) =>
              `No existe «${name}».${other ? ` Prueba con «${other}».` : ''}`,
            unknownBlock: (name: string) => `No existe «\\begin{${name}}».`,
            withoutItsPart: (name: string) => `Falta lo que va después de «${name}».`,
            extra: (name: string) => `Sobra «${name}», o falta algo antes.`,
            notHere: (name: string) => `«${name}» no se puede poner aquí.`,
            openBrace: 'Falta cerrar una llave: }.',
            extraBrace: 'Sobra una llave: }, o falta abrirla.',
            openBracket: 'Falta «\\right» para cerrar lo que abre «\\left».',
            openBlock: 'Falta el «\\end» de lo que abre «\\begin», o es de otro.',
            incomplete: 'Falta una parte: lo que va entre llaves.',
            twice: 'Hay dos potencias o dos subíndices seguidos. Usa llaves para decir qué va dentro de qué.',
            other: 'No se entiende.',
          },
          groupsName: 'Símbolos',
          groups: {
            basic: 'Básico',
            calculus: 'Cálculo',
            greek: 'Griegas',
            compare: 'Comparar',
            arrows: 'Flechas',
            sets: 'Conjuntos',
          },
          symbols: {
            fraction: 'Fracción',
            power: 'Potencia',
            subscript: 'Subíndice',
            powerAndSubscript: 'Potencia y subíndice',
            squareRoot: 'Raíz cuadrada',
            root: 'Raíz con índice',
            parentheses: 'Paréntesis que crecen',
            absoluteValue: 'Valor absoluto',
            vector: 'Vector',
            bar: 'Barra encima',
            prime: 'Prima',
            plusMinus: 'Más menos',
            minusPlus: 'Menos más',
            times: 'Por, con aspa',
            dot: 'Por, con punto',
            divided: 'Entre',
            infinity: 'Infinito',
            degrees: 'Grados',
            percent: 'Por ciento',
            dots: 'Puntos suspensivos',
            angle: 'Ángulo',
            parallel: 'Paralelo',
            therefore: 'Por tanto',
            equal: 'Igual',
            notEqual: 'Distinto',
            almostEqual: 'Casi igual',
            less: 'Menor',
            greater: 'Mayor',
            lessOrEqual: 'Menor o igual',
            greaterOrEqual: 'Mayor o igual',
            toTheRight: 'A la derecha',
            isIn: 'Pertenece',
            reals: 'Reales',
            sum: 'Sumatorio',
            sumWithLimits: 'Sumatorio con límites',
            productWithLimits: 'Productorio con límites',
            integral: 'Integral',
            integralWithLimits: 'Integral con límites',
            doubleIntegral: 'Integral doble',
            limit: 'Límite',
            derivative: 'Derivada',
            partialDerivative: 'Derivada parcial',
            partial: 'Parcial',
            gradient: 'Gradiente',
            differential: 'Diferencial de x',
            sine: 'Seno',
            cosine: 'Coseno',
            tangent: 'Tangente',
            naturalLogarithm: 'Logaritmo neperiano',
            logarithm: 'Logaritmo',
            maximum: 'Máximo',
            matrix: 'Matriz',
            cases: 'Sistema o función a trozos',
            alpha: 'Alfa',
            beta: 'Beta',
            gamma: 'Gamma',
            delta: 'Delta',
            epsilon: 'Épsilon',
            zeta: 'Zeta',
            eta: 'Eta',
            theta: 'Theta',
            kappa: 'Kappa',
            lambda: 'Lambda',
            mu: 'Mi',
            nu: 'Ni',
            xi: 'Xi',
            pi: 'Pi',
            rho: 'Ro',
            sigma: 'Sigma',
            tau: 'Tau',
            upsilon: 'Ípsilon',
            phi: 'Fi',
            chi: 'Ji',
            psi: 'Psi',
            omega: 'Omega',
            capitalGamma: 'Gamma mayúscula',
            capitalDelta: 'Delta mayúscula',
            capitalTheta: 'Theta mayúscula',
            capitalLambda: 'Lambda mayúscula',
            capitalXi: 'Xi mayúscula',
            capitalPi: 'Pi mayúscula',
            capitalSigma: 'Sigma mayúscula',
            capitalPhi: 'Fi mayúscula',
            capitalPsi: 'Psi mayúscula',
            capitalOmega: 'Omega mayúscula',
            equivalent: 'Equivalente',
            congruent: 'Congruente',
            similar: 'Semejante',
            proportional: 'Proporcional',
            muchLess: 'Mucho menor',
            muchGreater: 'Mucho mayor',
            toTheLeft: 'A la izquierda',
            toBothSides: 'A los dos lados',
            up: 'Arriba',
            down: 'Abajo',
            mapsTo: 'Se lleva a',
            implies: 'Implica',
            impliedBy: 'Implicado por',
            ifAndOnlyIf: 'Si y sólo si',
            equilibrium: 'Equilibrio',
            grows: 'Crece',
            decreases: 'Decrece',
            isNotIn: 'No pertenece',
            subset: 'Contenido',
            subsetOrEqual: 'Contenido o igual',
            notSubset: 'No contenido',
            superset: 'Contiene',
            union: 'Unión',
            intersection: 'Intersección',
            empty: 'Vacío',
            forAll: 'Para todo',
            exists: 'Existe',
            doesNotExist: 'No existe',
            and: 'Y',
            or: 'O',
            no: 'No',
            naturals: 'Naturales',
            integers: 'Enteros',
            rationals: 'Racionales',
            complexes: 'Complejos',
          },
        },
      },
      video: {
        title: 'Vídeo',
        add: 'Añadir vídeo',
        remove: 'Quitar',
        nowhere: 'Sin dirección todavía',
        here: 'Se ve en el formulario',
        apart: 'Se abre en otra pestaña',
        notWhole: 'Tiene que empezar por «https://»',
        url: 'Dirección',
        urlHelp: 'Copia la de YouTube, la de Vimeo o la de la web donde esté.',
        about: 'De qué trata',
        aboutHelp: 'Se lee junto al vídeo.',
        transcript: 'Lo que se dice',
        transcriptHelp: 'Para quien no puede oírlo. Se despliega debajo del vídeo.',
      },
      image: {
        title: 'Imagen',
        /** «Imagen, vídeo o documento»: what can be added there. */
        titleOf: ([first = '', ...others]: string[]) => alternatives.format([first, ...others.map(lower)]),
        add: 'Añadir imagen',
        change: 'Cambiar',
        remove: 'Quitar',
        changeThat: (what: string) => `Cambiar ${lower(what)}`,
        removeThat: (what: string) => `Quitar ${lower(what)}`,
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
      /** A model to fill in, or what has to be read before answering. */
      documents: {
        title: 'Documentos para descargar',
        one: 'Documento',
        add: 'Añadir documento',
        another: 'Añadir otro documento',
        most: (total: number) => `Caben ${total}. Para añadir otro, quita uno.`,
        change: 'Cambiar',
        remove: 'Quitar',
        changeThat: (name: string) => `Cambiar «${name}»`,
        removeThat: (name: string) => `Quitar «${name}»`,
        name: 'Qué es',
        nameHelp: 'Es lo que se pulsa para descargarlo.',
        problems: {
          heavy: (megabytes: number) => `Pesa demasiado. Puede ser de hasta ${megabytes} MB.`,
          empty: 'Ese fichero está vacío.',
          program: 'Los programas no se pueden dar a descargar.',
          infected: 'Tiene un virus, así que no se ha subido.',
          tooMany: 'Has subido muchos en poco tiempo. Espera unos minutos.',
          notHere: 'Ahora mismo no se pueden subir ficheros.',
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
        purpose: 'Para qué son los datos',
        purposeHelp: 'En una frase: «Organizar el taller y avisarte si cambia algo.»',
        retention: 'Cuánto tiempo se guardan',
        retentionHelp:
          'Por ejemplo, «Hasta que acabe el curso». No se eliminan solos: hazlo tú cuando llegue.',
        numbered: 'Preguntas numeradas',
        numberedHelp: 'Los números cambian solos al mover una',
        hideSteps: 'Ocultar los pasos',
        hideStepsHelp: 'Quien responde no ve qué páginas hay, sólo cuántas preguntas',
        noSteps: 'Con una sola página no hay pasos',
      },
      moreHelp: {
        title: 'Más ayuda',
        help: 'Sale cerrada, y la abre quien la necesita: casos dudosos, preguntas frecuentes, las normas…',
        written: 'Escrita',
        notWritten: 'Sin escribir',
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
        notice: 'Qué es',
        usual: 'Una parte de la página',
        notices: { warning: 'Un aviso', stop: 'Un aviso que no deja enviar' },
        stopHelp:
          'Quien lo ve no puede seguir, ni enviar el formulario, hasta que cambie lo que ha respondido.',
      },
      question: {
        label: 'Pregunta',
        help: 'Ayuda',
        required: 'Obligatoria',
        consent: {
          label: 'Junto a la casilla',
          help: 'Texto que se acepta',
          helpHelp: 'Se lee antes de la casilla. Si es largo, sale plegado y se puede abrir entero.',
          requiredHelp: 'Si no la marca, no puede enviar el formulario',
        },
        fixed: 'Siempre en su sitio',
        fixedHelp: 'Las demás de su bloque cambian de orden',
        message: 'Mensaje propio',
        messageHelp: 'Lo que se lee si la respuesta no se admite. Vacío, se explica por qué.',
        answer: 'Respuesta',
        oneLine: 'Una línea',
        severalLines: 'Varias líneas',
        min: 'Mínimo',
        max: 'Máximo',
        lengthHelp: 'De caracteres. Vacíos, sin límite.',
        pattern: {
          title: 'Qué se admite',
          of: {
            text: {
              any: 'Cualquier texto',
              help: 'Basta con que cumpla uno. Da igual en mayúsculas o en minúsculas.',
            },
            email: {
              any: 'Cualquier correo',
              help: 'Lo que va detrás de la @, como example.org. Basta con que cumpla uno.',
            },
          },
          rules: {
            digits: 'Sólo cifras',
            starts: 'Lo que empiece por…',
            ends: 'Lo que acabe en…',
            has: 'Lo que lleve…',
            lacks: 'Lo que no lleve…',
          },
          digitsHelp:
            'Los espacios, los puntos y los guiones se quitan solos. Di cuántas son en Mínimo y Máximo.',
          titles: { starts: 'Empieza por', ends: 'Acaba en', has: 'Lleva', lacks: 'No lleva' },
          lacksHelp: 'No se admite si lleva alguno. Da igual en mayúsculas o en minúsculas.',
          texts: {
            one: (number: number) => `Texto ${number}`,
            add: 'Añadir otro',
            remove: 'Quitar',
            removeThat: (each: string) => `Quitar «${each}»`,
          },
        },
        numberHelp: 'Vacíos, vale cualquier número.',
        decimals: 'Decimales',
        decimalsHelp: 'Cuántos se admiten. Vacío, ninguno.',
        passport: 'También un pasaporte',
        passportHelp: 'Para quien no tiene DNI ni NIE. Su número no se puede comprobar.',
        from: 'Desde',
        to: 'Hasta',
        dateHelp: 'Vacíos, vale cualquier día.',
        timeHelp: 'Vacíos, vale cualquier hora.',
        unit: 'Unidad',
        unitHelp: 'Se lee detrás del número. Por ejemplo, €, % u horas.',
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
        /** Of a table that somebody fills in. */
        columns: {
          id: 'columns',
          title: 'Columnas',
          one: (number: number) => `Columna ${number}`,
          add: 'Añadir columna',
          help: (most: number) => `Caben ${most} como máximo. En el móvil, cada fila es una ficha.`,
        },
        column: {
          typeOf: (column: string) => `Qué se escribe en «${column}»`,
          isCalculated: 'Se calcula',
          number: 'Unidad y límites',
          date: 'Primer y último día',
          time: 'Primera y última hora',
          decimals: (total: number) => (total === 1 ? '1 decimal' : `${total} decimales`),
          options: (total: number) => (total === 1 ? '1 opción' : `${total} opciones`),
          yes: 'Sí',
          no: 'No',
        },
        table: {
          rowName: 'Cada fila es',
          rowNameHelp: 'En singular: gasto, autor, asignatura… Sale en «Añadir gasto» y en «Gasto 1».',
          least: 'Filas, como mínimo',
          most: 'Como máximo',
          rowsHelp: (most: number) =>
            `El mínimo es para quien la empiece: si puede dejarla en blanco, no le obliga. Hasta ${most}.`,
        },
        columnsHelp: (most: number) => `Caben ${most} como máximo. Son las mismas en todas las filas.`,
        schedule: {
          periodHelp: 'Entre qué fechas tiene que estar. Vacías, vale cualquiera.',
          days: 'Qué días se pueden elegir',
          earliest: 'Empieza, como pronto',
          latest: 'Termina, como tarde',
          hoursHelp: 'Por ejemplo, las horas en que abre el edificio. Vacías, vale cualquiera.',
          daysOff: {
            id: 'days-off',
            title: 'Días que no se cuentan',
            one: (number: number) => `Motivo ${number}`,
            add: 'Añadir días',
          },
          daysOffHelp: 'Festivos, vacaciones… Quien responde ve cuáles le tocan, y no salen en sus fechas.',
          dayOff: { from: 'Primer día', to: 'Último día', toHelp: 'Sin el último, es sólo uno.' },
        },
        rankingHelp: 'Salen en este orden hasta que cada persona las ordena.',
        rankingShuffledHelp: 'Cada persona las encuentra en un orden distinto, y las ordena.',
        optionsHelp: 'Pega una lista para añadir varias a la vez.',
        closedOptionsHelp: 'Pega una lista para añadir varias a la vez. Al desplegar no se ven las imágenes.',
        manyOptionsHelp:
          'Pega una lista para añadir varias a la vez. Son muchas: si se ven al desplegar, se pueden buscar.',
        optionDescription: (number: number) => `Descripción de la opción ${number}`,
        descriptionOf: (option: string) => `Descripción de ${option}`,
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
      tooManyDecimals: (most: number) => `Con ${most} decimales como mucho.`,
      between: (min: string, max: string) => `Tiene que estar entre ${min} y ${max}.`,
      atLeast: (min: string) => `El mínimo es ${min}.`,
    },
  },
}
