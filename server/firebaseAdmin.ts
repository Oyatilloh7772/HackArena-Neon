import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cert, getApps, initializeApp, type ServiceAccount } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const BOOTSTRAPPED_OWNER_EMAIL = 'naaaan7772@gmail.com';

interface AppletFirebaseConfig {
  projectId?: string;
  firestoreDatabaseId?: string;
}

function readAppletConfig(): AppletFirebaseConfig {
  try {
    const raw = fs.readFileSync(path.resolve(__dirname, '..', 'firebase-applet-config.json'), 'utf8');
    return JSON.parse(raw) as AppletFirebaseConfig;
  } catch {
    return {};
  }
}

export interface AdminContext {
  configured: boolean;
  projectId: string;
  databaseId: string;
  db: Firestore | null;
  auth: Auth | null;
  reason?: string;
}

let cachedContext: AdminContext | null = null;

export function getFirebaseAdmin(): AdminContext {
  if (cachedContext) return cachedContext;

  const cfg = readAppletConfig();
  const projectId = cfg.projectId || process.env.FIREBASE_PROJECT_ID || '';
  const databaseId = cfg.firestoreDatabaseId || process.env.FIRESTORE_DATABASE_ID || '(default)';

  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  const credFile = process.env.GOOGLE_APPLICATION_CREDENTIALS?.trim();

  if (!rawJson && (!credFile || !fs.existsSync(credFile))) {
    cachedContext = {
      configured: false,
      projectId,
      databaseId,
      db: null,
      auth: null,
      reason: 'FIREBASE_SERVICE_ACCOUNT_JSON_MISSING',
    };
    return cachedContext;
  }

  try {
    let serviceAccount: ServiceAccount;
    if (rawJson) {
      serviceAccount = JSON.parse(rawJson) as ServiceAccount;
    } else {
      serviceAccount = JSON.parse(fs.readFileSync(credFile!, 'utf8')) as ServiceAccount;
    }

    const app =
      getApps().length > 0
        ? getApps()[0]
        : initializeApp({
            credential: cert(serviceAccount),
            projectId: projectId || serviceAccount.projectId,
          });

    const db =
      databaseId && databaseId !== '(default)'
        ? getFirestore(app, databaseId)
        : getFirestore(app);
    const auth = getAuth(app);

    cachedContext = {
      configured: true,
      projectId: projectId || serviceAccount.projectId || '',
      databaseId,
      db,
      auth,
    };
    return cachedContext;
  } catch (err) {
    console.error('Failed to initialize Firebase Admin SDK:', err instanceof Error ? err.message : 'unknown');
    cachedContext = {
      configured: false,
      projectId,
      databaseId,
      db: null,
      auth: null,
      reason: 'FIREBASE_SERVICE_ACCOUNT_INVALID',
    };
    return cachedContext;
  }
}

export async function getCallerRole(
  db: Firestore,
  uid: string,
  email?: string,
  emailVerified?: boolean,
): Promise<{ role: string; isAdmin: boolean; isOrganizer: boolean; isSuperAdmin: boolean }> {
  if (emailVerified && email?.toLowerCase() === BOOTSTRAPPED_OWNER_EMAIL.toLowerCase()) {
    return { role: 'SUPER_ADMIN', isAdmin: true, isOrganizer: true, isSuperAdmin: true };
  }
  const [adminSnap, userSnap] = await Promise.all([
    db.collection('admins').doc(uid).get(),
    db.collection('users').doc(uid).get(),
  ]);
  const userData = userSnap.exists ? (userSnap.data() as { role?: string; status?: string }) : undefined;
  const active = !userData || userData.status !== 'SUSPENDED' && userData.status !== 'BANNED';
  const role = active ? userData?.role || 'USER' : 'USER';
  const isSuperAdmin = active && role === 'SUPER_ADMIN';
  const isAdmin = isSuperAdmin || adminSnap.exists || (active && role === 'ADMIN');
  const isOrganizer = isAdmin || (active && role === 'ORGANIZER');
  return { role, isAdmin, isOrganizer, isSuperAdmin };
}
