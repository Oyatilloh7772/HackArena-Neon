import type { UserRole } from '../types/hackarena.ts';

export function allowedWorkspaces(role: UserRole | undefined, admin: boolean) {
  const paths = ['/dashboard'];
  if (admin || role === 'ORGANIZER') paths.push('/organizer');
  if (admin || role === 'JUDGE') paths.push('/judge');
  if (admin) paths.push('/admin');
  return paths;
}

export function defaultWorkspaceForRole(role: UserRole | undefined, admin: boolean): string {
  if (admin || role === 'ADMIN' || role === 'SUPER_ADMIN') return '/admin';
  if (role === 'ORGANIZER') return '/organizer';
  if (role === 'JUDGE') return '/judge';
  return '/dashboard';
}

export function isValidHttpUrl(value: string): boolean {
  if (!value.trim()) return true;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getPasswordStrength(password: string): { score: number; labelKey: 'weak' | 'fair' | 'good' | 'strong' } {
  let score = 0;
  if (password.length >= 6) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (password.length >= 10 && /[^A-Za-z0-9]/.test(password)) score += 1;
  if (score <= 1) return { score, labelKey: 'weak' };
  if (score === 2) return { score, labelKey: 'fair' };
  if (score === 3) return { score, labelKey: 'good' };
  return { score, labelKey: 'strong' };
}
