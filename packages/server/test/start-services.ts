import { startServices } from './database.ts'

export const setup = () => startServices('database', 'mail', 'inbox')
