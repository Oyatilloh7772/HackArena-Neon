import test from 'node:test';
import assert from 'node:assert/strict';
import {
  allowedWorkspaces,
  defaultWorkspaceForRole,
  getPasswordStrength,
  isValidHttpUrl,
} from './workspaces.ts';

test('participants have only their own dashboard', () => {
  for (const role of ['USER', 'PARTICIPANT', undefined] as const)
    assert.deepEqual(allowedWorkspaces(role, false), ['/dashboard']);
});

test('organizer and judge workspaces remain separate', () => {
  assert.deepEqual(allowedWorkspaces('ORGANIZER', false), ['/dashboard', '/organizer']);
  assert.deepEqual(allowedWorkspaces('JUDGE', false), ['/dashboard', '/judge']);
});

test('admins can switch workspaces', () => {
  assert.deepEqual(allowedWorkspaces('ADMIN', true), ['/dashboard', '/organizer', '/judge', '/admin']);
});

test('default workspace matches user role', () => {
  assert.equal(defaultWorkspaceForRole('USER', false), '/dashboard');
  assert.equal(defaultWorkspaceForRole('PARTICIPANT', false), '/dashboard');
  assert.equal(defaultWorkspaceForRole('ORGANIZER', false), '/organizer');
  assert.equal(defaultWorkspaceForRole('JUDGE', false), '/judge');
  assert.equal(defaultWorkspaceForRole('ADMIN', true), '/admin');
  assert.equal(defaultWorkspaceForRole('SUPER_ADMIN', true), '/admin');
  assert.equal(defaultWorkspaceForRole(undefined, false), '/dashboard');
});

test('URL validator rejects unsafe schemes', () => {
  assert.equal(isValidHttpUrl(''), true);
  assert.equal(isValidHttpUrl('https://github.com/hackarena'), true);
  assert.equal(isValidHttpUrl('javascript:alert(1)'), false);
  assert.equal(isValidHttpUrl('data:text/html,<script>'), false);
});

test('password strength increases with length and complexity', () => {
  assert.equal(getPasswordStrength('123').labelKey, 'weak');
  assert.equal(getPasswordStrength('Password1').labelKey, 'good');
  assert.equal(getPasswordStrength('Str0ng!Passphrase').labelKey, 'strong');
});
