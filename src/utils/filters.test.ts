import test from 'node:test';
import assert from 'node:assert/strict';
import {
  collectUniqueValues,
  filterOpportunities,
  filterPosts,
  filterStudents,
  rankSuggestedPeers,
} from './filters';
import type { Opportunity, Post, StudentProfile } from '../types';

const me: StudentProfile = {
  uid: 'u1',
  fullName: 'Aarav Patel',
  username: 'aarav_p',
  collegeName: 'State Engineering College',
  department: 'Computer Science & Engineering',
  yearOfStudy: '3rd Year',
  headline: 'Full-stack builder',
  bio: 'Building student tools.',
  skills: ['React', 'TypeScript', 'Firebase'],
  avatarUrl: '',
  openToCollaborate: true,
  followersCount: 12,
  followingCount: 4,
  postsCount: 2,
  visibility: 'public',
};

const peerA: StudentProfile = {
  ...me,
  uid: 'u2',
  fullName: 'Meera Iyer',
  username: 'meera_i',
  skills: ['React', 'TypeScript', 'UI/UX Design'],
  followersCount: 20,
};

const peerB: StudentProfile = {
  ...me,
  uid: 'u3',
  fullName: 'Daniel Kim',
  username: 'daniel_k',
  collegeName: 'Metro University',
  department: 'Mechanical Engineering',
  yearOfStudy: '2nd Year',
  skills: ['CAD', 'Robotics'],
  openToCollaborate: false,
  followersCount: 5,
};

test('filterStudents filters by skill, college, and open status', () => {
  const bySkill = filterStudents(
    [me, peerA, peerB],
    { search: '', skill: 'robotics', college: '', department: '', year: '', openOnly: false },
    me.uid
  );
  assert.deepEqual(bySkill.map((s) => s.uid), ['u3']);

  const openOnly = filterStudents(
    [me, peerA, peerB],
    { search: '', skill: '', college: '', department: '', year: '', openOnly: true },
    me.uid
  );
  assert.deepEqual(openOnly.map((s) => s.uid), ['u2']);
});

test('rankSuggestedPeers prioritizes shared skills and same college', () => {
  const ranked = rankSuggestedPeers(me, [me, peerA, peerB], new Set(), 4);
  assert.equal(ranked[0].student.uid, 'u2');
  assert.equal(ranked[0].sharedSkillsCount, 2);
  assert.equal(ranked[0].sameCollege, true);
});

test('filterPosts respects tab and following set', () => {
  const posts: Post[] = [
    {
      id: 'p1',
      authorId: 'u2',
      authorName: 'Meera Iyer',
      authorUsername: 'meera_i',
      authorCollege: 'State Engineering College',
      authorDepartment: 'CS',
      authorAvatarUrl: '',
      postType: 'project',
      title: 'Campus Bus Tracker',
      content: 'Live campus route app built in React.',
      skills: ['React'],
      mediaUrl: '',
      likesCount: 4,
      commentsCount: 1,
      visibility: 'public',
    },
    {
      id: 'p2',
      authorId: 'u3',
      authorName: 'Daniel Kim',
      authorUsername: 'daniel_k',
      authorCollege: 'Metro University',
      authorDepartment: 'ME',
      authorAvatarUrl: '',
      postType: 'achievement',
      title: 'Robotics Regional Finalist',
      content: 'Placed first in autonomous navigation.',
      skills: ['Robotics'],
      mediaUrl: '',
      likesCount: 9,
      commentsCount: 2,
      visibility: 'public',
    },
  ];

  assert.deepEqual(
    filterPosts(posts, { tab: 'following', search: '', followingIds: new Set(['u2']) }).map((p) => p.id),
    ['p1']
  );
  assert.deepEqual(
    filterPosts(posts, { tab: 'achievement', search: '', followingIds: new Set() }).map((p) => p.id),
    ['p2']
  );
});

test('filterOpportunities handles saved tab and mode filter', () => {
  const opps: Opportunity[] = [
    {
      id: 'o1',
      authorId: 'u2',
      authorName: 'Meera',
      authorCollege: 'SEC',
      title: 'Frontend Summer Intern',
      organization: 'OpenLab',
      type: 'internship',
      mode: 'remote',
      location: 'Remote',
      deadline: '2027-02-15',
      applyUrl: 'https://example.com',
      description: 'Work with React and TypeScript.',
      skills: ['React'],
      visibility: 'public',
    },
  ];
  assert.equal(
    filterOpportunities(opps, { type: 'saved', mode: 'remote', search: '', savedIds: new Set(['o1']) }).length,
    1
  );
  assert.equal(
    filterOpportunities(opps, { type: 'saved', mode: 'onsite', search: '', savedIds: new Set(['o1']) }).length,
    0
  );
  assert.deepEqual(collectUniqueValues(['React', 'react', 'Python']), ['Python', 'React']);
});
