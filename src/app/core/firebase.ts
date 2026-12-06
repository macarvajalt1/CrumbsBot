import { initializeApp } from 'firebase/app';
import { indexedDBLocalPersistence, initializeAuth } from 'firebase/auth';
import { initializeFirestore } from 'firebase/firestore';

import { environment } from '../../environments/environment';

export const app = initializeApp(environment.firebase);
export const auth = initializeAuth(app, { persistence: indexedDBLocalPersistence });
export const db = initializeFirestore(app, {
  experimentalAutoDetectLongPolling: true
});