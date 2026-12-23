import { clear, load, save } from '../utils/storage';

// { code, token }: serve a riprendersi il posto nella stanza
const SESSION = 'room';
export const loadSession = () => load(SESSION);
export const saveSession = (session) => save(SESSION, session);
export const clearSession = () => clear(SESSION);
export const savedRoomCode = () => loadSession()?.code ?? null;
