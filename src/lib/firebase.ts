import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

const firestoreDbId =
  (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId ||
  'ai-studio-1c9ddf7c-ebe0-4f35-b096-e6ff84eab095';

export const db = getFirestore(app, firestoreDbId);
export const auth = getAuth(app);

// Standard Google Sign-In provider for Gmail / Google account login
const baseGoogleProvider = new GoogleAuthProvider();
baseGoogleProvider.setCustomParameters({ prompt: 'select_account' });

// Dedicated Workspace Google Chat provider (kept in-memory only)
const chatGoogleProvider = new GoogleAuthProvider();
chatGoogleProvider.addScope('https://www.googleapis.com/auth/chat.spaces.readonly');
chatGoogleProvider.addScope('https://www.googleapis.com/auth/chat.messages.readonly');
chatGoogleProvider.addScope('https://www.googleapis.com/auth/chat.messages.create');
chatGoogleProvider.setCustomParameters({ prompt: 'consent' });

let cachedChatAccessToken: string | null = null;

export const signInWithGoogle = async () => {
  return signInWithPopup(auth, baseGoogleProvider);
};

export const connectGoogleChatAccess = async (): Promise<{
  user: User;
  accessToken: string;
}> => {
  const result = await signInWithPopup(auth, chatGoogleProvider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  if (!credential?.accessToken) {
    throw new Error('Could not obtain a Google Chat access token from sign-in.');
  }
  cachedChatAccessToken = credential.accessToken;
  return { user: result.user, accessToken: cachedChatAccessToken };
};

export const getChatAccessToken = (): string | null => cachedChatAccessToken;

export const clearChatAccessToken = (): void => {
  cachedChatAccessToken = null;
};

export const logOut = async () => {
  cachedChatAccessToken = null;
  await signOut(auth);
};

export async function authFetch(input: string, init: RequestInit = {}): Promise<Response> {
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user) {
    throw new Error('You must be signed in to perform this action.');
  }
  const token = await user.getIdToken();
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return fetch(input, { ...init, headers });
}

export async function testFirestoreConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Firestore appears offline. Please check your Firebase configuration.');
    }
  }
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}
