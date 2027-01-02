export * from './amend.ts'
export * from './answers.ts'
export {
  canJump,
  deciderOf,
  isBranched,
  isOrdered,
  jumpsOf,
  mistakeIn,
  outcomesOf,
  routeOf,
  seenWith,
  type Sent,
  teamWith,
} from './branching.ts'
export { canWrite, colourOf, over, readColour, themeColours, toWrite, usualColour } from './colour.ts'
export * from './compare-forms.ts'
export * from './edit.ts'
export * from './edit-states.ts'
export {
  formatAccepted,
  formatAmount,
  formatDay,
  formatLongDay,
  formatNumber,
  formatSize,
  formatWeekday,
  formatYesNo,
  isMoney,
  weekdayOf,
  withUnit,
} from './format.ts'
export { longestUnit } from './questions/number.ts'
export * from './form.ts'
export { type FormPart, partsIn } from './form-parts.ts'
export * from './help.ts'
export {
  type DocumentContents,
  documentProblem,
  documentsOf,
  isDocumentData,
  newDocument,
} from './documents.ts'
export { type ImageContents, imagesOf, isImageData } from './images.ts'
export {
  type Backdrop,
  backdrops,
  type Background,
  type Banner,
  type Cover,
  covers,
  type Focus,
  focuses,
  type FormLogo,
  type FormLook,
  type Theme,
  themes,
} from './look.ts'
export { acceptedText, cellProblemText, mistakeText, patternText, problemText } from './messages.ts'
export {
  type Clash,
  merge,
  type Merged,
  partOfPlace,
  putBack,
  readText,
  stillClashing,
  touchedIn,
  withTheirs,
  type Written,
  writeText,
} from './merge.ts'
export * from './new-parts.ts'
export * from './next-form.ts'
export { isSame } from './nodes.ts'
export { simplified } from './simplified.ts'
export * from './team.ts'
export * from './letter.ts'
export * from './edit-letters.ts'
export * from './write-letter.ts'
export * from './sheet-cells.ts'
export { typedNumber, withoutUnit } from './typed-number.ts'
export { type Answer, type Question, type QuestionTypeName, questionTypes } from './questions/index.ts'
export {
  type Check,
  checksOf,
  type Condition,
  type ConditionName,
  conditionWith,
  isAnyEnough,
  mostChecks,
  requiredIfOf,
  theEnd,
} from './questions/branches.ts'
export { dayIn, onDay, workingDaysBetween } from './on-day.ts'
export {
  calculate,
  canCalculate,
  faultIn,
  type Known,
  kindInFormula,
  kindOfColumn,
} from './calculation/calculate.ts'
export {
  columnKinds,
  type FunctionName,
  functionNames,
  type Kind,
  type Wanted,
} from './calculation/functions.ts'
export {
  type Fault,
  type FaultCode,
  longestFormula,
  questionsIn,
  readAnswer,
  tokensOf,
  writeAnswer,
} from './calculation/parse.ts'
export { usedToCalculate } from './calculation/rows.ts'
export {
  type Calculation,
  calculationOf,
  isCalculated,
  type RowCalculation,
  rowCalculationOf,
} from './questions/calculation.ts'
export {
  fixedOf,
  isFrom,
  isFromToday,
  type LimitFrom,
  limitsFrom,
  mostPlus,
  placeOfLimit,
} from './questions/limits.ts'
export {
  type Choice,
  expectedOptions,
  mostPlaces,
  newOption,
  type Option,
  placeAtTheEnd,
} from './questions/options.ts'
export { type FoundEmail, readEmail, readEmails, withoutEmails } from './questions/email.ts'
export {
  acceptOf,
  fileKinds,
  type FileKind,
  fileProblem,
  isFileId,
  endingOf,
  kindOfFile,
  kindsOf,
  largestFileOf,
  largestSize,
  mostFiles,
  mostFilesOf,
  type SentFile,
} from './questions/file.ts'
export {
  dashOf,
  type DatumWay,
  datumWays,
  type Ink,
  inks,
  type Line,
  linesOf,
  linkOf,
  type Look,
  Mark,
  type Paragraph,
  paragraphsIn,
  paragraphsOf,
  type Run,
  runsOf,
  tidyMarks,
  withoutDashes,
} from './questions/format.ts'
export { type FormDocument, largestDocument, mostDocuments } from './questions/document.ts'
export type { Image, OptionImage } from './questions/image.ts'
export { type Video, type VideoSource, videoSites, videoSourceOf } from './questions/video.ts'
export { mostColumns, newRow } from './questions/matrix.ts'
export {
  type Cell,
  type CellProblem,
  cellText,
  type ColumnType,
  columnTypeNames,
  longestCell,
  longestRowName,
  mostRows,
  mostTableColumns,
  newColumn,
  type Row,
  rowNameOf,
  type TableColumn,
} from './questions/table.ts'
export {
  type DayOff,
  mostDaysOff,
  mostSlots,
  newDayOff,
  type Session,
  sessionsOf,
  type Slot,
  slotText,
  type Timetable,
  totalText,
  weekdays,
} from './questions/schedule.ts'
export { type Scale, scaleOf } from './questions/rating.ts'
export { cleanText, lengthOf } from './questions/clean.ts'
export {
  longestPatternText,
  mostPatternTexts,
  type Pattern,
  type PatternRule,
  patternTexts,
} from './questions/pattern.ts'
export { longestText } from './questions/text.ts'
export type { Mistake, MistakeCode, Outcome, Problem, ProblemCode } from './questions/type.ts'
export { type Blank, blankPattern, blanksOf } from './blanks.ts'
export { withNumber, withNumbers } from './numbers.ts'
export * from './places.ts'
export { readForm, readFormFile, type WholeForm } from './read-form.ts'
export {
  canBeGiven,
  canBeRight,
  canScore,
  type Corrector,
  correctorOf,
  gistOf,
  pointsOf,
  rightText,
  rounded,
  scoredIn,
  totalOf,
  withoutKey,
  withoutKeys,
  withoutPoints,
} from './quiz.ts'
export {
  everyStateOf,
  isOwnKind,
  isUndecided,
  longestStateName,
  mostOwnStates,
  type NamedState,
  nextStates,
  type OwnKind,
  ownKinds,
  type OwnState,
  type Phase,
  phases,
  type RequestState,
  stateName,
  statesToPut,
  statesOf,
  type UsualState,
  usualStates,
} from './request.ts'
export {
  type GivenPoints,
  isCorrectedAlone,
  offeredScore,
  OfferedScore,
  QuestionScore,
  type Result,
  resultOf,
  Score,
  scoreOf,
  Told,
  type Tried,
  tryAnswer,
  Verdict,
  withPoints,
} from './score.ts'
export { acceptedIn, withAccepted, withoutAccepted } from './accepted.ts'
export { type KeyChange, keyChangesOf, regraded } from './regrade.ts'
export { emailIn, emailQuestionOf } from './written-email.ts'
export {
  answersOfEmail,
  type EmailAnswers,
  type EmailPart,
  emailParts,
  knownEmailAnswers,
  questionsForEmail,
  usualEmailAnswers,
} from './by-email.ts'
export { mostPoints } from './questions/answer-key.ts'
export { rightRange } from './questions/number.ts'
export { reviewBranches } from './review-branches.ts'
export { reviewForm } from './review-form.ts'
export { diffOf, type Piece } from './diff.ts'
export {
  addLanguage,
  confirmTranslation,
  offerLanguage,
  type PlacedText,
  type Progress,
  progressOf,
  removeLanguage,
  repeatedOf,
  type Said,
  stateOf,
  textsByPage,
  textsToTranslate,
  translate,
  type TranslationState,
} from './translate.ts'
export { canPrefill, type Given, readPrefill, writePrefill } from './prefill.ts'
export { isShuffled, shuffled } from './shuffle.ts'
export { isSlug, slugFrom } from './slug.ts'
export { directionOf, languageFor, languageName, languagePattern, ownLanguageName } from './languages.ts'
export {
  answeredIn,
  asOffered,
  type FormText,
  inItsLanguages,
  labelKeyOf,
  languagesOf,
  type TextKind,
  textsOf,
  type Translatable,
  translated,
  type Translation,
  type Translations,
  translationOf,
  untranslatedIn,
} from './translations.ts'
export {
  type Direction,
  directionsOf,
  type AllNeeded,
  type Needed,
  neededFor,
  type Offered,
  offeredFor,
  type Stop,
  stopAfter,
} from './paper.ts'
export { primaryOf, type WordLanguage, wordLanguageOf, wordLanguages, wordsOf } from './words/index.ts'
export {
  commonest,
  countHits,
  Hits,
  hitsOf,
  measureScores,
  SaidAnswers,
  saidIn,
  ScoreSummary,
  summarizeScores,
} from './summarize-quiz.ts'
export {
  Compared,
  compareGroups,
  compareKinds,
  compareNumbers,
  type Group,
  groupsBy,
  isCompared,
  makesGroups,
} from './compare-groups.ts'
export { type Gathered, gatherAnswers, missesOf, type Only, summaryOf, writtenIn } from './summarize.ts'
export { summarizeDays, summarizeNumbers, Summary } from './questions/summary.ts'
export {
  enoughForScores,
  QuizPart,
  SafeHits,
  safeHitsOf,
  SafeQuiz,
  SafeScores,
  safeScoresOf,
} from './safe-quiz.ts'
export {
  type Amount,
  canBePublished,
  enoughToPublish,
  fewest,
  formOfResults,
  isUntold,
  SafeSummary,
  safeSummaryOf,
  type Untold,
} from './safe-summary.ts'
export { writeForm } from './write-form.ts'
