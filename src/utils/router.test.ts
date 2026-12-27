import test from 'node:test';
import assert from 'node:assert/strict';
import { buildAdminPath, parseAppRoute } from './router';

test('parseAppRoute maps student paths correctly', () => {
  assert.deepEqual(parseAppRoute('/'), { kind: 'student' });
  assert.deepEqual(parseAppRoute('/discover'), { kind: 'student' });
  assert.deepEqual(parseAppRoute('/profile/aarav'), { kind: 'student' });
});

test('parseAppRoute maps /admin/login and trailing slash', () => {
  assert.deepEqual(parseAppRoute('/admin/login'), { kind: 'admin_login' });
  assert.deepEqual(parseAppRoute('/admin/login/'), { kind: 'admin_login' });
});

test('parseAppRoute maps admin dashboard sub-sections and defaults unknown subpaths safely', () => {
  assert.deepEqual(parseAppRoute('/admin'), { kind: 'admin', section: 'overview' });
  assert.deepEqual(parseAppRoute('/admin/students'), { kind: 'admin', section: 'students' });
  assert.deepEqual(parseAppRoute('/admin/posts'), { kind: 'admin', section: 'posts' });
  assert.deepEqual(parseAppRoute('/admin/reports'), { kind: 'admin', section: 'posts' });
  assert.deepEqual(parseAppRoute('/admin/opportunities'), { kind: 'admin', section: 'opportunities' });
  assert.deepEqual(parseAppRoute('/admin/activity'), { kind: 'admin', section: 'activity' });
  assert.deepEqual(parseAppRoute('/admin/unknown'), { kind: 'admin', section: 'overview' });
});

test('buildAdminPath produces canonical URLs', () => {
  assert.equal(buildAdminPath('overview'), '/admin');
  assert.equal(buildAdminPath('students'), '/admin/students');
  assert.equal(buildAdminPath('opportunities'), '/admin/opportunities');
});
