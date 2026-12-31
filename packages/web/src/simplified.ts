/** To find something as it is remembered: without its accents, and in small letters. */
export const simplified = (value: string) => value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
