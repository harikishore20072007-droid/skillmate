import type {
  Opportunity,
  OpportunityMode,
  OpportunityType,
  Post,
  PostType,
  StudentProfile,
  TeammateCall,
} from '../types';

export interface StudentFilterCriteria {
  search: string;
  skill: string;
  college: string;
  department: string;
  year: string;
  openOnly: boolean;
}

export function filterStudents(
  students: StudentProfile[],
  criteria: StudentFilterCriteria,
  excludeUid?: string
): StudentProfile[] {
  const q = criteria.search.trim().toLowerCase();
  const skillQ = criteria.skill.trim().toLowerCase();
  const collegeQ = criteria.college.trim().toLowerCase();
  const deptQ = criteria.department.trim().toLowerCase();
  const yearQ = criteria.year.trim().toLowerCase();

  return students.filter((s) => {
    if (excludeUid && s.uid === excludeUid) return false;
    if (criteria.openOnly && !s.openToCollaborate) return false;
    if (skillQ && !s.skills.some((sk) => sk.toLowerCase().includes(skillQ))) return false;
    if (collegeQ && s.collegeName.toLowerCase() !== collegeQ) return false;
    if (deptQ && s.department.toLowerCase() !== deptQ) return false;
    if (yearQ && s.yearOfStudy.toLowerCase() !== yearQ) return false;

    if (q) {
      const haystack = [
        s.fullName,
        s.username,
        s.collegeName,
        s.department,
        s.headline,
        ...s.skills,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export function filterPosts(
  posts: Post[],
  options: {
    tab: 'all' | 'following' | PostType;
    search: string;
    followingIds: Set<string>;
  }
): Post[] {
  const q = options.search.trim().toLowerCase();
  return posts.filter((post) => {
    if (options.tab === 'following' && !options.followingIds.has(post.authorId)) {
      return false;
    }
    if (
      options.tab !== 'all' &&
      options.tab !== 'following' &&
      post.postType !== options.tab
    ) {
      return false;
    }
    if (q) {
      const haystack = [
        post.title,
        post.content,
        post.authorName,
        post.authorUsername,
        post.authorCollege,
        ...post.skills,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export function filterTeammateCalls(
  calls: TeammateCall[],
  options: {
    status: 'all' | 'open' | 'closed';
    skill: string;
    search: string;
  }
): TeammateCall[] {
  const q = options.search.trim().toLowerCase();
  const skillQ = options.skill.trim().toLowerCase();
  return calls.filter((call) => {
    if (options.status !== 'all' && call.status !== options.status) return false;
    if (skillQ && !call.neededSkills.some((s) => s.toLowerCase().includes(skillQ))) return false;
    if (q) {
      const haystack = [
        call.title,
        call.eventOrProject,
        call.description,
        call.authorCollege,
        ...call.neededSkills,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export function filterOpportunities(
  opportunities: Opportunity[],
  options: {
    type: 'all' | 'saved' | OpportunityType;
    mode: 'all' | OpportunityMode;
    search: string;
    savedIds: Set<string>;
  }
): Opportunity[] {
  const q = options.search.trim().toLowerCase();
  return opportunities.filter((opp) => {
    if (options.type === 'saved' && !options.savedIds.has(opp.id)) return false;
    if (options.type !== 'all' && options.type !== 'saved' && opp.type !== options.type) {
      return false;
    }
    if (options.mode !== 'all' && opp.mode !== options.mode) return false;
    if (q) {
      const haystack = [
        opp.title,
        opp.organization,
        opp.location,
        opp.description,
        ...opp.skills,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export function rankSuggestedPeers(
  currentUser: StudentProfile,
  allStudents: StudentProfile[],
  followingIds: Set<string>,
  maxCount: number = 4
): Array<{ student: StudentProfile; sharedSkillsCount: number; sameCollege: boolean }> {
  const mySkills = new Set(currentUser.skills.map((s) => s.toLowerCase()));
  const myCollege = currentUser.collegeName.toLowerCase();

  return allStudents
    .filter((s) => s.uid !== currentUser.uid && !followingIds.has(s.uid))
    .map((student) => {
      const sharedSkillsCount = student.skills.filter((s) => mySkills.has(s.toLowerCase())).length;
      const sameCollege = student.collegeName.toLowerCase() === myCollege;
      const score = sharedSkillsCount * 3 + (sameCollege ? 2 : 0) + (student.openToCollaborate ? 1 : 0);
      return { student, sharedSkillsCount, sameCollege, score };
    })
    .sort((a, b) => b.score - a.score || b.student.followersCount - a.student.followersCount)
    .slice(0, maxCount)
    .map(({ student, sharedSkillsCount, sameCollege }) => ({
      student,
      sharedSkillsCount,
      sameCollege,
    }));
}

export function collectUniqueValues(items: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    const trimmed = item.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
  }
  return out.sort((a, b) => a.localeCompare(b));
}
