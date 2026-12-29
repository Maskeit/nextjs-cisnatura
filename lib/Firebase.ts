import { initializeApp, getApps, FirebaseApp } from "firebase/app";
import {
    getAuth,
    getAdditionalUserInfo,
    signInWithPopup,
    GoogleAuthProvider,
    Auth,
    UserCredential,
    signOut as firebaseSignOut,
} from "firebase/auth";

const firebaseConfig = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const app: FirebaseApp = !getApps().length ? initializeApp(firebaseConfig) : getApps()[0];
export const auth: Auth = getAuth(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('profile');
googleProvider.addScope('email');
googleProvider.setCustomParameters({ prompt: 'select_account' });

export interface GoogleAuthData {
    /** ID token de Firebase: es lo único que se envía al backend. */
    firebaseToken: string;
    user: {
        uid: string;
        email: string | null;
        displayName: string | null;
        photoURL: string | null;
        emailVerified: boolean;
    };
    isNewUser: boolean;
}

export type { FirebaseAuthError } from '@/lib/FirebaseErrors';

/**
 * Abre el popup de Google y devuelve el ID token de Firebase.
 * Lanza el error de Firebase (con `code`) para que la página lo muestre en español
 * con getFirebaseErrorMessage() de lib/FirebaseErrors.ts.
 */
export async function loginWithGoogle(): Promise<GoogleAuthData> {
    const result: UserCredential = await signInWithPopup(auth, googleProvider);
    const firebaseToken = await result.user.getIdToken();

    return {
        firebaseToken,
        user: {
            uid: result.user.uid,
            email: result.user.email,
            displayName: result.user.displayName,
            photoURL: result.user.photoURL,
            emailVerified: result.user.emailVerified,
        },
        isNewUser: getAdditionalUserInfo(result)?.isNewUser ?? false,
    };
}

export async function signOutFirebase(): Promise<boolean> {
    try {
        await firebaseSignOut(auth);
        return true;
    } catch (error) {
        console.error('Error al cerrar sesión de Firebase:', error);
        return false;
    }
}

export async function getFirebaseToken(forceRefresh: boolean = false): Promise<string | null> {
    try {
        const currentUser = auth.currentUser;
        if (!currentUser) return null;
        return await currentUser.getIdToken(forceRefresh);
    } catch (error) {
        console.error('Error al obtener token de Firebase:', error);
        return null;
    }
}

export function isFirebaseAuthenticated(): boolean {
    return auth.currentUser !== null;
}

export function getCurrentFirebaseUser() {
    return auth.currentUser;
}
