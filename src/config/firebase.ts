import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAnalytics, isSupported, type Analytics } from 'firebase/analytics';
import { getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore, type Firestore } from 'firebase/firestore';

export const ADMIN_BOOTSTRAP_EMAIL = 'parthobasu274@gmail.com';

export const firebaseConfig = {
  apiKey: 'AIzaSyARLpR53Qxc-VpQZjjsUK66T7_YFCWHvAU',
  authDomain: 'bdquestionsbank.firebaseapp.com',
  projectId: 'bdquestionsbank',
  storageBucket: 'bdquestionsbank.firebasestorage.app',
  messagingSenderId: '238922466175',
  appId: '1:238922466175:web:ab49d3ac57a808028e104a',
  measurementId: 'G-31V2ET3X24',
};

export const firebaseApp: FirebaseApp =
  getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

export const auth: Auth = getAuth(firebaseApp);
export const db: Firestore = getFirestore(firebaseApp);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

let analyticsInstance: Analytics | null = null;

export async function initFirebaseAnalytics(): Promise<Analytics | null> {
  if (typeof window === 'undefined' || analyticsInstance) return analyticsInstance;
  try {
    const supported = await isSupported();
    if (supported) {
      analyticsInstance = getAnalytics(firebaseApp);
    }
  } catch {
    analyticsInstance = null;
  }
  return analyticsInstance;
}

let connectionTested = false;

export async function validateFirestoreConnection(): Promise<boolean> {
  if (connectionTested) return true;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'appSettings', 'global'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('ফায়ারবেস সংযোগ বিচ্ছিন্ন আছে। অনুগ্রহ করে কনফিগারেশন যাচাই করুন।');
    }
    return false;
  }
}
