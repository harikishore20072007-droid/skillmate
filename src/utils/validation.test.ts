import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatModerationActionLabel,
  formatOpportunityTypeLabel,
  formatRelativeTime,
  hasFieldErrors,
  normalizeUsername,
  parseSkills,
  validatePostInput,
  validateRegistration,
  validateReportInput,
  validateTeammateCallInput,
  isValidOptionalUrl,
} from './validation';

test('normalizeUsername sanitizes handles cleanly', () => {
  assert.equal(normalizeUsername('  @Arjun_Dev! '), 'arjun_dev');
  assert.equal(normalizeUsername('Maya-2026'), 'maya2026');
  assert.equal(normalizeUsername('a'.repeat(45)).length, 30);
});

test('parseSkills deduplicates, trims, and enforces caps', () => {
  assert.deepEqual(
    parseSkills('React, python, React,  TypeScript , , ', 5),
    ['React', 'python', 'TypeScript']
  );
  assert.equal(
    parseSkills('A,B,C,D,E,F,G,H,I,J', 4).length,
    4
  );
});

test('validateRegistration requires all 9 student fields with valid formats', () => {
  const empty = validateRegistration({
    fullName: '',
    username: '',
    email: '',
    password: '',
    registerNumber: '',
    collegeName: '',
    department: '',
    yearOfStudy: '',
    phoneNumber: '',
  });
  assert.equal(hasFieldErrors(empty), true);
  assert.ok(empty.fullName);
  assert.ok(empty.username);
  assert.ok(empty.email);
  assert.ok(empty.password);
  assert.ok(empty.registerNumber);
  assert.ok(empty.collegeName);
  assert.ok(empty.department);
  assert.ok(empty.yearOfStudy);
  assert.ok(empty.phoneNumber);

  const valid = validateRegistration({
    fullName: 'Priya Nair',
    username: 'priya_nair',
    email: 'priya.nair@iit.edu',
    password: 'strongPassword123',
    registerNumber: 'CS24B1042',
    collegeName: 'National Institute of Technology',
    department: 'Computer Science & Engineering',
    yearOfStudy: '3rd Year',
    phoneNumber: '+91 98765 43210',
  });
  assert.equal(hasFieldErrors(valid), false);
});

test('validatePostInput rejects bad URLs and short copy', () => {
  const bad = validatePostInput({
    title: 'Hi',
    content: 'Too short',
    postType: 'project',
    repoUrl: 'javascript:alert(1)',
    demoUrl: 'ftp://example.com',
  });
  assert.ok(bad.title);
  assert.ok(bad.content);
  assert.ok(bad.repoUrl);
  assert.ok(bad.demoUrl);

  const good = validatePostInput({
    title: 'Autonomous Solar Rover v2',
    content: 'Built a compact navigation stack with obstacle avoidance for our campus robotics challenge.',
    postType: 'project',
    repoUrl: 'https://github.com/example/rover',
    demoUrl: '',
  });
  assert.equal(hasFieldErrors(good), false);
});

test('validateTeammateCallInput enforces team size and required skills', () => {
  const bad = validateTeammateCallInput({
    title: 'Need dev',
    eventOrProject: 'H',
    description: 'short',
    teamSize: 1,
    neededSkills: [],
  });
  assert.ok(bad.eventOrProject);
  assert.ok(bad.description);
  assert.ok(bad.teamSize);
  assert.ok(bad.neededSkills);

  assert.equal(isValidOptionalUrl('/src/assets/images/project_robotics_rover_1797922699447.jpg'), true);
  assert.equal(isValidOptionalUrl('data:text/html,<script>'), false);
});

test('formatRelativeTime formats timestamps cleanly', () => {
  const now = 1_700_000_000_000;
  assert.equal(formatRelativeTime(now - 25_000, now), 'Just now');
  assert.equal(formatRelativeTime(now - 5 * 60_000, now), '5m ago');
  assert.equal(formatRelativeTime(now - 3 * 3600_000, now), '3h ago');
  assert.equal(formatRelativeTime(now - 2 * 86400_000, now), '2d ago');
});

test('validateReportInput enforces valid reasons and max detail length', () => {
  const badReason = validateReportInput({ reason: 'not_real', details: 'ok' });
  assert.ok(badReason.reason);

  const tooLong = validateReportInput({ reason: 'spam', details: 'x'.repeat(501) });
  assert.ok(tooLong.details);

  const valid = validateReportInput({ reason: 'inappropriate', details: 'Contains off-topic spam links.' });
  assert.equal(hasFieldErrors(valid), false);
});

test('formatOpportunityTypeLabel and formatModerationActionLabel cover new admin values', () => {
  assert.equal(formatOpportunityTypeLabel('competition'), 'Competition');
  assert.equal(formatModerationActionLabel('suspend_student'), 'Suspended student');
  assert.equal(formatModerationActionLabel('reactivate_student'), 'Reactivated student');
  assert.equal(formatModerationActionLabel('delete_post'), 'Removed post');
  assert.equal(formatModerationActionLabel('resolve_report'), 'Resolved report');
  assert.equal(formatModerationActionLabel('create_opportunity'), 'Added opportunity');
});
