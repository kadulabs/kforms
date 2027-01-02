import { capital } from './capital.ts'
import type { Words } from './words.ts'

const list = new Intl.ListFormat('en-GB')
const locale = 'en-GB'

export const en: Words = {
  language: 'en',
  unanswered: 'Not answered',
  download: 'Download',
  madeWith: 'Made with Kadu Forms, free software.',
  links: { privacy: 'Data protection', accessibility: 'Accessibility', legal: 'Legal notice' },
  embedded: {
    open: 'Open in another tab',
    openForm: 'Open the form',
    newTab: 'in another tab',
    whose: ['Your answers go to', ', and not to the website you are on.'],
    account: {
      title: 'You answer with your account',
      detail: (institution) =>
        `It is the one from ${institution}. To protect it, we do not ask for it inside another website: the form opens in another tab.`,
    },
  },
  languages: {
    title: 'Language',
    partly: 'Some of the text has not been translated.',
  },
  decimalSign: '.',
  quoted: (text) => `“${text}”`,
  when: {
    today: 'today',
    yesterday: 'yesterday',
    short: (date, hasYear) =>
      date.toLocaleDateString(locale, {
        day: 'numeric',
        month: 'short',
        ...(hasYear && { year: 'numeric' }),
      }),
    until: {
      today: (time) => `until today, ${time}`,
      tomorrow: (time) => `until tomorrow, ${time}`,
      day: (day, time) => `until ${day}, ${time}`,
    },
    day: (date, hasYear) =>
      date.toLocaleDateString(locale, { day: 'numeric', month: 'long', ...(hasYear && { year: 'numeric' }) }),
    at: (time) => `at ${time}`,
    onDay: (day, at) => `on ${day} ${at}`,
    moment: (day, at) => `${day} ${at}`,
    deadline: (date, day, at) => `${date.toLocaleDateString(locale, { weekday: 'long' })} ${day} ${at}`,
    lasts: (hours, minutes) =>
      [
        ...(hours > 0 ? [`${hours} ${hours === 1 ? 'hour' : 'hours'}`] : []),
        ...(minutes > 0 ? [`${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`] : []),
      ].join(' and '),
  },
  fill: {
    step: (step, total) => `Step ${step} of ${total}`,
    stepSoFar: (step) => `Step ${step}`,
    unknownStep: 'It depends on your answers',
    steps: 'Steps of the form',
    done: 'completed',
    questions: 'Questions',
    total: (total) => (total === 1 ? 'One question' : `${total} questions`),
    documents: 'Documents to download',
    video: {
      play: (title) => `Watch the video “${title}”`,
      open: (title) => `Watch the video “${title}” in another tab`,
      here: (site) => `It is on ${site}. Watching it connects you to that website.`,
      apart: (site) => `It is on ${site}. It opens in another tab.`,
      failed: 'It cannot be played here. Try opening it.',
      transcript: 'Read what is said',
    },
    atMost: (total) => `Up to ${total} questions`,
    notices: { warning: 'Please note', stop: 'It cannot be sent like this' },
    arrivals: {
      block: (title, questions) =>
        `Another section appears${title ? `: ${title}` : ''}, with ${questions === 1 ? 'one question' : `${questions} questions`}.`,
      questions: (labels) =>
        labels.length === 1
          ? `Another question appears: ${labels[0]}`
          : `${labels.length} more questions appear: ${list.format(labels)}`,
    },
    calculated: 'It is worked out from your answers',
    proposed: 'It is worked out for you, and you can change it',
    proposal: (answer) => `Worked out: ${answer}`,
    takeProposal: 'Use it',
    required: 'required',
    /** What a question is worth. */
    points: (points: string, isOne: boolean) => `${points}\u00a0${isOne ? 'point' : 'points'}`,
    score: {
      title: 'Score',
      total: (points) => `${points} in total.`,
      each: 'Each question says how many points it is worth.',
      onSending: 'You will see yours when you send it.',
      later: 'Yours will be published later.',
      atTheEnd: 'What you send at the end is what counts.',
    },
    requiredNoteStart: 'Questions marked with',
    requiredNote: 'are required.',
    chooseOne: 'Choose an option',
    pick: {
      one: 'Search or choose one',
      several: 'Search and add as many as you want',
      found: (total) => (total === 1 ? 'One option' : `${total} options`),
      none: 'There is none with that',
      chosen: (total) => (total === 1 ? 'One chosen' : `${total} chosen`),
      drop: 'Remove',
    },
    rows: {
      number: 'Number',
      add: (row) => `Add ${row}`,
      name: (row, number) => `${capital(row)} ${number}`,
      remove: (row, number) => `Remove ${row} ${number}`,
      removed: (row, number) => `Removed: ${row} ${number}.`,
      undo: 'Undo',
      count: (total, most) => `${total} of ${most}`,
      full: (most) => `There is no room for more than ${most}.`,
      calculated: 'Worked out',
    },
    schedule: {
      from: 'First day',
      to: 'Last day',
      slot: 'time slot',
      day: 'Day',
      start: 'Starts',
      end: 'Ends',
      waiting: 'The days will show here once the dates and the times are filled in.',
      off: 'Not counted:',
      dates: 'See the dates',
      more: (total) => `and ${total} more`,
    },
    which: 'Write which one',
    clear: 'Clear',
    moreHelp: 'More help',
    readWhole: 'Read the whole text',
    fold: 'Fold the text',
    alone: 'Choosing it clears the others',
    places: {
      left: (total, isOne) => (isOne ? '1 place left' : `${total} places left`),
      full: 'Full',
      answered: 'Already answered',
    },
    levelOf: (level, last) => `${level} out of ${last}`,
    end: (level, meaning) => `${level} is “${meaning}”`,
    ends: (low, high) => `${low[0]} is “${low[1]}” and ${high[0]} is “${high[1]}”`,
    ranking: {
      unsorted: 'Not in order yet',
      accept: 'This order is fine',
      sorted: 'In order',
      undo: 'Undo the order',
      noPlace: 'No position',
      up: 'Move up',
      down: 'Move down',
      placed: (option, place, total) => `“${option}”, in position ${place} of ${total}`,
    },
    files: {
      choose: 'Choose files',
      chooseOne: 'Choose a file',
      orPhoto: (choose) => `${choose} or take a photo`,
      orDrop: { one: 'or drop it here', several: 'or drop them here' },
      drop: { one: 'Drop it here', several: 'Drop them here' },
      count: (total, most) => `${total} of ${most}`,
      full: (most) => `You have attached all ${most}. To change one, remove it first.`,
      notHere: 'Files cannot be attached here at the moment.',
      listOf: (question) => `Files for “${question}”`,
      sending: (percent) => `Uploading, ${percent}%`,
      sendingName: 'Uploading',
      scanning: 'Checking for viruses',
      keeping: 'Saving',
      sent: 'Uploaded',
      cancel: 'Cancel',
      remove: 'Remove',
      again: 'Try again',
      waiting: 'Uploading files',
      tooHeavy: (size, most) => `It is ${size}, and the maximum is ${most} MB.`,
      noRoom: (most) =>
        most === 1
          ? 'Only one is accepted here.'
          : `There are already ${most}. Remove one and choose this one again.`,
      problems: {
        cut: 'The connection was lost.',
        failed: 'It could not be uploaded.',
        busy: 'Too many files are being uploaded at the same time. Try again in a few minutes.',
        'not-scanned': 'We cannot check it for viruses at the moment. Try again in a few minutes.',
        infected: 'It has a virus, and we have not kept it.',
        gone: 'Too much time has passed and we no longer have it. Remove it and choose it again.',
        'signed-out': 'You have been signed out. Reload the page, sign in and choose it again.',
        refused: 'This form no longer accepts it. Reload the page.',
        'too-heavy': 'It is too big.',
      },
    },
    yes: 'Yes',
    no: 'No',
    left: (left, limit) =>
      left >= 0 ? `${left} of ${limit} characters left` : `${-left} characters too many`,
    back: 'Back',
    next: 'Next',
    toReview: 'Back to the review',
    error: 'Error:',
    toCorrect: (total) =>
      total === 1 ? 'There is one answer to correct' : `There are ${total} answers to correct`,
    prefilled: (total) =>
      total === 1
        ? 'One answer on this page was already filled in by the link. Check it, and change it if you need to.'
        : `${total} answers on this page were already filled in by the link. Check them, and change them if you need to.`,
    copied: (total) =>
      total === 1
        ? 'One answer on this page is from last time. Check it, and change it if you need to.'
        : `${total} answers on this page are from last time. Check them, and change them if you need to.`,
    brought: (total, title) =>
      total === 1
        ? `One answer on this page comes from “${title}”. Check it, and change it if you need to.`
        : `${total} answers on this page come from “${title}”. Check them, and change them if you need to.`,
    sentAfter: (title, number) => `It will be sent linked to “${title}” (${number}).`,
    saved: 'Saved',
    savedDetail: (time) => `in this browser ${time}`,
    notSaved: 'Not saved.',
    notSavedDetail: 'This browser does not let us save what you write: if you close the page, it is lost.',
    responsible: 'Run by',
    audience: 'Who it is for',
    contact: 'Contact',
    purpose: 'What your data is for',
    retention: 'How long it is kept',
    rights: 'Your rights over it',
    closes: 'Open until',
    about: 'What it is about',
    begin: 'Start',
    goOn: 'Continue',
    erase: 'Delete what I have written',
    confirmErase: 'Delete everything you have written in this form? You cannot get it back.',
    time: {
      saved: 'Saved',
      saving: 'Saving…',
      left: () => 'You have',
      of: (time) => `left of ${time}`,
      warning: (time) => `You have ${time} left.`,
      notSavedDetail: 'There is no connection. Carry on: we try again every few seconds.',
      over: {
        title: 'Your time is up',
        sending: 'We are sending your answers.',
        failed:
          'There is no connection. What was already saved is sent by itself, even if you close the page.',
        again: 'Try again',
      },
    },
    asWho: {
      start: 'You are answering as',
      end: ', and your name will be kept.',
      change: 'Change account',
      anonymous: 'Your answers are anonymous.',
      anonymousDetail: 'You need your account to answer, but it is not kept with what you write.',
      anonymousOnce:
        'We note that you have answered, so that each person answers once, but not which answers are yours.',
      invited:
        'You have been invited by email: whoever created the form will know whether you have answered.',
      invitedAnonymous:
        'You have been invited by email: whoever created the form will know how many people have answered, but not whether you have.',
    },
  },
  reading: {
    title: 'Reading aids',
    close: 'Close',
    size: 'Text',
    sizes: { normal: 'Normal', large: 'Large', larger: 'Very large' },
    ground: 'Background',
    grounds: { light: 'Light', cream: 'Cream', dark: 'Dark' },
    checks: {
      isSpaced: { name: 'More spacing', detail: 'Between letters, words and lines' },
      hasLine: { name: 'Line by line', detail: 'It dims the rest' },
      hasVoice: { name: 'Listen', detail: 'With a button in each section' },
    },
    asItWas: 'Back to how it was',
    note: 'It applies to all the forms, in this browser.',
    moveLine: 'Move the reading line',
    listen: 'Listen',
    stop: 'Stop',
    theQuestions: 'to the questions',
    spoken: {
      required: 'Required',
      one: 'Options',
      several: 'You can choose more than one',
      rows: 'Rows',
      inEachRow: 'Options for each row',
      toOrder: 'To put in order',
      image: 'Image',
      video: 'Video',
      documents: 'To download',
      columns: 'In each row',
      inAList: (total) => `To look for in a list of ${total} options`,
      levels: (first, last) => `From ${first} to ${last}`,
    },
  },
  start: {
    title: (time) => `You have ${time} to answer`,
    aMoment: 'less than a minute',
    isLess: (time, closes) => `It is less than ${time} because the form closes ${closes}.`,
    detail:
      'The time starts when you press “Start”, and it runs even if you close the page. When it is up, the answers you have given are sent.',
    start: 'Start',
    starting: 'Starting…',
    problems: {
      failed:
        'It could not be started, and the time is not running yet. Check your connection and press “Start” again.',
      'too-many':
        'Too many people are starting at the same time. Wait a few minutes and press “Start” again.',
      changed: 'The form has just changed. Read what it says here again before you start.',
    },
  },
  review: {
    title: 'Review and send',
    note: 'Nothing has been sent yet.',
    changeNote: 'Nothing has been changed yet.',
    change: 'Change',
    changeWhat: (page) => `Change “${page}”`,
    short: 'With your answers, nothing else is needed.',
    shortDetail: 'The other pages are neither filled in nor sent.',
  },
  change: {
    start: 'You are changing your submission',
    until: (when) => `Until you press “Send”, the one you sent ${when} is the one that counts.`,
    isNewVersion: 'The form has changed since then: go through all of it.',
    leave: 'Leave it as it was',
    confirmLeave: 'Leave your answers as they were? What you have written now is lost.',
    correction: {
      title: 'What you have to correct',
      why: 'This has to be corrected',
      isChanged: 'you have changed it',
      note: 'You can change the rest too. Whoever reviews it will see what you had before and what you write now.',
      reviewNote: 'Nothing changes until you press “Send”.',
      explain: 'If you want to explain something',
      explainHelp: 'For example, why you cannot correct something. Whoever reviews it will read it.',
    },
  },
  send: {
    send: 'Send',
    sending: 'Sending…',
    waitsFor: (files) =>
      files === 1
        ? 'One file is not ready yet. As soon as it is, you will be able to send.'
        : `${files} files are not ready yet. As soon as they are, you will be able to send.`,
    canSend: 'The files are ready. You can send now.',
    problems: {
      failed: {
        title: 'It could not be sent',
        detail: 'What you have written is still here. Check your connection and press “Send” again.',
      },
      'too-many': {
        title: 'Too many people are sending at the same time',
        detail: 'What you have written is still here. Wait a few minutes and press “Send” again.',
      },
      closed: {
        title: 'This form is no longer open',
        detail:
          'It was closed before you sent your answers, and they have not been sent. What you have written is still in this browser, in case it opens again.',
      },
      suspended: {
        title: 'You cannot answer right now',
        detail:
          'This form is being reviewed, and your answers have not been sent. What you have written is not lost: try again later.',
      },
      'not-changed': {
        title: 'It can no longer be changed',
        detail:
          'The people who run the form have closed it, or have changed who can answer it. What you had sent still counts.',
      },
      refused: {
        title: 'Your answers were not accepted',
        detail:
          'The form may have changed. What you have written is still here: reload the page and check it.',
      },
      'signed-out': {
        title: 'You have to sign in to send it',
        detail:
          'It has not been sent yet. What you have written is still in this browser: sign in and press “Send” again.',
      },
      'not-allowed': {
        title: 'You are no longer among the people who can answer',
        detail:
          'The people who run the form changed the list while you were answering. It has not been sent, and what you have written is still in this browser.',
      },
      'already-answered': {
        title: 'You had already answered',
        detail:
          'Each person can answer only once, and we already have your answers. These have not been sent.',
      },
      'conditions-changed': {
        title: 'Your name is kept now, and before it was not',
        detail:
          'The people who run the form changed this while you were answering. Nothing has been sent, and what you have written is still here. Reload the page and decide whether you want to send it.',
      },
      'nothing-changed': {
        title: 'You have not changed anything',
        detail: 'Correct what you are asked to. If you cannot, explain why and press “Send” again.',
      },
      full: {
        title: 'What you had chosen is no longer available',
        detail:
          'It was taken while you were answering, and nothing has been sent. Choose another option: the rest is still here.',
      },
      'files-gone': {
        title: 'You have to attach the files again',
        detail:
          'We no longer have some of the files you had attached, and nothing has been sent. Remove them and choose them again. The rest is still here.',
      },
      'now-timed': {
        title: 'There is a time limit now',
        detail:
          'The people who run the form set it while you were answering. Nothing has been sent. Reload the page and press “Start”: you will continue with what you have written.',
      },
    },
    signIn: 'Sign in',
    reload: 'Reload the page',
  },
  sent: {
    title: 'We have received your answers',
    number: 'Number',
    when: 'Date and time',
    note: 'Keep this number or print this page. You will need it if you ask about your answers.',
    noteWithAnswers: 'Keep this number, or print this page with all your answers.',
    copy: (email) => `We are sending a copy to ${email}.`,
    own: {
      start: 'You have them in',
      read: 'to read them whenever you want.',
      change: 'and you can change them there while the form is open.',
      /** It is reviewed: it can be changed until then, or never. */
      request: 'where you can see its progress.',
      requestChange: 'where you can see its progress. You can change it until somebody starts to review it.',
    },
    link: {
      label: 'Keep this link to see how it is going',
      help: 'It is only yours: anyone who has it can read your answers. Once you leave this page, it will not be shown here again.',
      copy: 'Copy',
      copied: 'Copied',
    },
    timeOver: {
      title: 'Your time is up',
      detail: 'We have sent the answers you had given. You do not have to do anything else.',
    },
    another: 'Send another one',
    print: 'Print',
    goHome: 'Go to the home page',
    again: 'Start again',
  },
  marks: {
    title: 'Your score',
    answers: 'Your answers',
    of: (most) => `out of ${most}`,
    soFar: (most) => `out of ${most} so far`,
    given: (points, most, isOne) => `${points} out of ${most}\u00a0${isOne ? 'point' : 'points'}`,
    pending: (questions, points) =>
      questions === 1
        ? `One question, worth ${points}, still has to be marked by a person.`
        : `${questions} questions, worth ${points} in total, still have to be marked by a person.`,
    verdicts: {
      right: 'Correct',
      partly: 'Partly correct',
      wrong: 'Incorrect',
      blank: 'Not answered',
      pending: 'Not marked yet',
    },
    counts: {
      right: (total) => `${total} correct`,
      partly: (total) => `${total} partly correct`,
      wrong: (total) => `${total} incorrect`,
      blank: (total) => `${total} not answered`,
    },
    isRight: '(correct)',
    isNotRight: '(incorrect)',
    right: 'Correct answer:',
    rights: 'Correct answers:',
    keep: 'Print this page if you want to keep your score: once you leave, you will not be able to see it again.',
    later: 'Your score will be published later.',
    waiting: 'Your score has not been published yet.',
    readThere: 'and you will be able to read your score there.',
    comment: 'Comment',
    sendTo: (address) => `When your score is published, you may receive a link to read it at ${address}.`,
    onlyYours: 'This link is only yours: anyone who has it can read your score and your answers.',
  },
  practice: {
    note: 'This quiz is for practice: you can check each answer and change it before you send it.',
    check: 'Check',
    again: 'Check again',
    blank: 'Answer first, and then check it.',
    changed: 'You have changed your answer.',
    failed: 'We could not check it. Try again.',
    byPerson: 'It cannot be checked: a person will mark it once you send it.',
    chosen: (hits, all, extra) =>
      `You have chosen ${hits < all ? `${hits} of the ${all} correct answers` : all === 1 ? 'the correct answer' : `the ${all} correct answers`}${extra === 0 ? '' : extra === 1 ? ', and 1 that is not correct' : `, and ${extra} that are not correct`}.`,
    rows: (hits, all) => `You have ${hits} of ${all} right.`,
    places: (hits, all) =>
      hits === 1 ? `1 of ${all} is in its place.` : `${hits} of ${all} are in their place.`,
    lookAgain: (rows) => `Look again at ${rows}.`,
    canChange: 'You can change it and check it again.',
    seeRight: 'Show the correct answer',
  },
  next: {
    title: 'You can now fill in',
    brings: (total) =>
      total === 1 ? 'One answer is already filled in.' : `${total} answers are already filled in.`,
    begin: 'Start',
    goOn: 'Continue',
    ask: (title) => `Start “${title}” again?`,
    detail:
      'In this browser there is an answer to that form that you have not sent. If you go on, it is lost.',
    replace: 'Start again',
    cancel: 'Keep the one I had',
    failed: 'The form could not be opened. Try again.',
  },
  own: {
    title: 'My submissions',
    missing: {
      title: 'Still to be sent',
      detail: 'You are listed as the person in charge of sending it.',
      seeAll: (total) => `See all: ${total}`,
      inTab: (total) => `${total} missing`,
    },
    change: 'Change',
    again: {
      action: 'Send another like this',
      ask: 'Replace the one you had started?',
      detail:
        'In this browser there is an answer to this form that you have not sent. If you go on, it is lost and you start with a copy of this one.',
      replace: 'Start with the copy',
      cancel: 'Keep the one I had',
      failed: 'The form could not be opened. Try again.',
    },
    follows: 'Follows on from',
    followedBy: 'You then sent',
    changedAt: (when) => `Changed on ${when}`,
    changeUntil: (when) => `You can change it until ${when}.`,
    over: 'It can no longer be changed.',
    justChanged: 'We have received the changes. These are your answers now.',
    told: 'Added by the people who received it',
    letters: {
      title: 'Documents',
      back: 'Back to what you sent',
      backToReceived: 'Back',
      advice: 'To keep it as a file, choose “Save as PDF” where the printer is chosen.',
      print: 'Print or save as PDF',
      foot: (number, day) => `Number ${number}, sent on ${day}`,
      footReceived: (number, day) => `Number ${number}, given on ${day}`,
      keep: 'Keep this link to read it again',
      onlyYours: 'This link is only yours: anyone who has it can read your answers.',
      gone: {
        title: 'This document cannot be read now',
        detail: 'It may not be ready yet, or it may no longer be needed. See how what you sent is going.',
      },
    },
    download: {
      action: 'Download',
      note: 'Everything you have sent with your account.',
      formats: { xlsx: 'Spreadsheet', json: 'Data for programs', zip: 'The files' },
    },
    columns: {
      form: 'Form',
      number: 'Number',
      when: 'Sent',
      date: 'Date',
      state: 'Status',
      actions: 'What you can do',
    },
    sent: 'Sent: ',
    receivedOn: 'Received: ',
    received: 'Received',
    forYou: 'It has been filled in for you.',
    ifWrong: ['If something is not right, write to', '.'],
    receivedOnlyYours: 'This link is only yours: anyone who has it can read what it says.',
    changes: {
      never: 'It cannot be changed',
      open: 'It can be changed',
      over: 'It can no longer be changed',
      until: (until) => `It can be changed ${until}`,
    },
    /** Somebody reviews it. */
    request: {
      title: 'Status',
      why: 'Why',
      onlyYours:
        'This link is only yours: anyone who has it can read what you asked for and what you have been told.',
      toCorrect: 'What you have to correct',
      until: (when) => `You have until ${when}.`,
      isLate: (when) =>
        `The deadline was ${when}, and it can no longer be corrected here. If you still want to do it, ask whoever is reviewing it.`,
      correct: 'Correct it',
      correctWhat: (title, number) => `Correct ${title}, ${number}`,
      yours: 'You corrected it',
      yourMessage: 'What you explained',
      amended: 'Corrected by whoever reviews it',
      before: 'Before',
      after: 'Now',
      justCorrected: 'We have received your corrections. It is being reviewed again.',
      withdraw: {
        action: 'Withdraw the request',
        ask: 'Withdraw the request?',
        detail:
          'Nobody will review it and you will not be able to change it. Your answers are not deleted: whoever received them can still see them.',
        why: 'Why you are withdrawing it, if you want to say',
        cancel: 'Keep it',
        failed: 'It could not be done. Check your connection and try again.',
        done: 'You have withdrawn the request.',
        isLate: 'It can no longer be withdrawn. See its status now.',
      },
    },
    /** What who reviews a request and who has sent it write to each other. */
    messages: {
      title: 'Messages',
      start: 'Write',
      answer: 'Reply',
      writing: {
        label: 'Message for whoever is reviewing your request',
        help: 'Whoever is reviewing your request reads it.',
        add: 'Send',
        blank: 'Write the message.',
        cancel: 'Cancel',
        failed: 'It could not be sent. Check your connection and try again.',
      },
      you: 'You',
      /** Without its name. */
      unit: 'Whoever is reviewing it',
      /** If it is not the address that is known. */
      from: (address: string) => `from ${address}`,
      arrivedAs: (number) => `arrived as ${number}`,
      files: (names: string) => `With ${names}.`,
      problems: {
        hasChanged: 'Another message arrived while you were writing. Read it before sending yours.',
        isOver: 'You can no longer write about this request.',
        isTooMuch: 'You have written a lot in a short time. Wait a while and try again.',
      },
    },
    score: {
      ready: 'Your score is ready',
      partly: 'Part of it still has to be marked',
      waiting: 'Your score has not been published yet',
    },
    see: 'View',
    changeWhat: (title, number) => `Change ${title}, ${number}`,
    seeWhat: (title, number) => `View ${title}, ${number}`,
    note: 'Anonymous answers are not listed here: nothing says which ones are yours.',
    empty: {
      title: 'You have not sent anything yet',
      detail: 'What you send after signing in will be here, except anything anonymous.',
    },
    notFound: {
      title: 'None of your submissions has that number',
      detail: 'It may be mistyped, or you may have sent it with another account.',
      goBack: 'View my submissions',
    },
    replyGone: {
      title: 'This cannot be seen now',
      detail:
        'It may have been hidden, or part of the link may be missing. Open it again as you received it and, if you still cannot see it, ask whoever asked you to answer.',
    },
    joined: {
      title: 'It is now with another request',
      detail: (number, into) =>
        `Your request ${number} and ${into} are about the same thing, and now they are only one: ${into}.`,
      open: (into) => `See ${into}`,
    },
  },
  app: {
    home: {
      name: 'Forms',
      intro: 'Here you will find the forms of the university, to fill them in on your phone or computer.',
      manage: 'Do you create or manage forms?',
      goToManage: 'Go to My forms',
      own: 'Have you answered with your account?',
      goToOwn: 'You will find it in My submissions',
      others: 'Other forms',
      search: 'Find a form',
      found: (total) => (total === 1 ? 'One form' : `${total.toLocaleString('en-GB')} forms`),
      notFound: { title: 'None of them has those words', detail: 'Try with fewer, or with others.' },
      seeAll: (total) => `See all ${total.toLocaleString('en-GB')}`,
      ofSection: (name) => ` from ${name}`,
      empty: {
        title: 'There are no forms here yet',
        detail: 'If you have been given the address of one, open it exactly as it was given to you.',
      },
    },
    section: {
      all: 'All the forms',
      contact: 'Contact',
      empty: {
        title: 'There are no forms open now',
        detail: 'When one opens, you will find it here.',
      },
    },
    notFound: {
      title: 'This page does not exist',
      detail: 'The address may be mistyped, or the form may no longer be published.',
      goHome: 'Go to the home page',
    },
    loadError: {
      title: 'The page could not be loaded',
      detail: 'Check your connection and try again.',
      retry: 'Try again',
    },
    navigation: 'Main',
    myForms: 'My forms',
    toReview: 'To review',
    reports: 'Reports',
    sections: 'Sections',
    waiting: 'to review',
    signOut: 'Sign out',
    signInFailed: {
      title: 'You could not be signed in',
      detail: 'You may have taken too long, or the accounts service may not be responding at the moment.',
      retry: 'Try again',
    },
  },
  doubts: {
    ask: 'Do you have a question? Ask it',
    solved: 'Did this answer your question?',
    thanks: 'Thanks for telling us.',
    askMore: 'Still not sure? Ask',
    title: 'Ask your question',
    about: 'What about',
    wholeForm: 'The whole form',
    wholePage: 'The whole page',
    text: 'Your question',
    noText: 'Write your question.',
    email: 'Your email',
    emailHelp: 'The answer will arrive there.',
    noEmail: 'Write your email, so that they can answer you.',
    withAnswers: 'Also send what I have answered on this page',
    withAllAnswers: 'Also send what I have answered so far',
    whoReads: 'It is read by whoever manages this form.',
    byEmail: (to) => `The answer will arrive at ${to}, and you will also see it here.`,
    here: 'You will see the answer here and in “My submissions”.',
    anonymous: 'Your question carries your name. What you answer in the form does not.',
    send: 'Send the question',
    cancel: 'Cancel',
    failed: 'The question could not be sent. Check your connection and try again.',
    tooMany: 'There are too many questions at the same time. Wait a few minutes and try again.',
    over: 'This form no longer takes questions.',
    sent: 'Question sent',
    sentTo: (to) => `The answer will arrive at ${to}. Meanwhile, you can go on.`,
    sentHere: 'You will see the answer here and in “My submissions”. Meanwhile, you can go on.',
    trial: 'This is a trial: nobody has received it.',
    back: 'Back to where you were',
    another: 'Ask something else',
    mine: 'Your questions',
    answeredHere: (total) => (total === 1 ? 'Answer to your question' : 'Answers to your questions'),
    waitingHere: (total) =>
      total === 1 ? 'Your question, not answered yet' : 'Your questions, not answered yet',
    asked: (when) => `You asked (${when})`,
    answer: (when) => `Answer (${when})`,
    waiting: 'Not answered yet',
    answered: 'Answered',
    closed: 'Closed without an answer',
    openForm: 'Open the form',
    seeAll: (total) => `See all: ${total}`,
  },
  report: {
    warning: 'Never type passwords in a form.',
    link: 'Does it look like a scam?',
    back: 'Back to the form',
    title: 'Report this form',
    detail: (institution) =>
      `Whoever runs the forms of ${institution} will review it. Whoever created it will not know who reported it.`,
    why: 'What looks wrong?',
    reasons: {
      passwords: 'It asks for passwords, PINs or bank details',
      impostor: 'It pretends to be another person or a service',
      personal: 'It asks for personal data without saying why',
      offensive: 'It is offensive or hurts somebody',
      other: 'Something else',
    },
    noReason: 'Choose at least one.',
    details: 'Tell us more',
    detailsHelp: 'If you want. Do not type any password here.',
    noDetails: 'Tell us what it is.',
    email: 'Your email',
    emailHelp: 'If you want us to be able to ask you something.',
    cancel: 'Cancel',
    send: 'Report',
    failed: 'It could not be reported. Check your connection and try again.',
    tooMany: 'There are too many reports at the same time. Wait a few minutes and try again.',
    done: {
      title: 'Thank you for telling us',
      detail: 'We are going to review it. Meanwhile, do not fill it in.',
      password: ['Had you already typed your password?', 'Change it now and write to', '.'],
    },
  },
  noMoreEmails: {
    title: 'No more emails about this form?',
    detail:
      'You will not receive any more invitations or reminders. You can still answer, and whoever wrote to you will see that you do not want more.',
    action: 'I do not want more emails',
    failed: 'It could not be saved. Please try again.',
    done: 'You will not receive more emails about this form',
    still: 'If you want to answer, you still can.',
    goToForm: 'Go to the form',
    again: 'Receive emails again',
  },
  refused: {
    suspended: {
      title: 'You cannot answer right now',
      detail: (institution) =>
        `${institution} is reviewing this form. It does so whenever someone reports one, and it does not mean that anything is wrong with it.`,
      later: 'Try again later.',
      laterOrWrite: ['Try again later or write to', '.'],
    },
    stopped: {
      title: 'This form has been closed',
      detail: (institution) => `${institution} has closed it, and it can no longer be answered.`,
      write: ['If you have any questions, write to', '.'],
    },
    notYet: {
      title: 'It is not open yet',
      opens: 'It opens on',
      closes: 'and closes on',
    },
    closed: {
      title: 'This form is closed',
      detail: 'If you think you should still be able to answer, ask whoever gave you the address.',
      askContact: 'If you think you should still be able to answer, write to the contact of the form.',
    },
    signIn: {
      title: 'Sign in to answer',
      named: 'Your name will be kept with your answers.',
      anonymous: 'Your answers will be anonymous: your name is not kept with them.',
      action: 'Sign in',
    },
    delivered: {
      signIn: {
        title: 'Sign in to read what is yours',
        detail: 'Each person reads here only what is for them.',
      },
      received: {
        title: 'There is something for you',
        several: (total) => `There are ${total}, from the last one to the first one.`,
        one: (number, day) => `Number ${number}, of ${day}`,
        read: 'Read it',
      },
      nothing: {
        title: 'There is nothing for you yet',
        detail: (account, hasContact) =>
          `You have signed in as ${account}.${hasContact ? ' If you think there should be something, write to the contact of the form.' : ''}`,
      },
    },
    notAllowed: {
      title: 'You are not among the people who can answer',
      detail: (account, hasContact) =>
        `You have signed in as ${account}.${hasContact ? ' If you think you should be able to answer, write to the contact of the form.' : ''}`,
      action: 'Sign in with another account',
    },
    full: {
      title: 'There are no places left',
      detail: 'They are all taken. If one becomes free, you will be able to answer at this same address.',
    },
    complete: {
      title: 'All the answers have arrived',
      detail: 'One was expected for each option, and they are all here.',
    },
    already: {
      title: 'You have already answered',
      detail: 'Each person can answer only once, and we already have your answers.',
      detailWhen: (when, canChange) =>
        `You sent your answers ${when}, and you can only do it once.${canChange ? ' But you can change them.' : ''}`,
      elsewhere: {
        title: 'You have already started to answer',
        detail:
          'Each person can answer only once. If you have not sent your answers yet, continue in the browser where you started.',
      },
      see: 'See my answers',
      seeOrChange: 'See or change my answers',
    },
  },
}
