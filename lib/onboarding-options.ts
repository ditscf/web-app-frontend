export const studyClasses = ["Master's Degree", "Bachelor's Degree", 'Ordinary Diploma'] as const;

export type StudyClass = (typeof studyClasses)[number];

export const coursesByStudyClass: Record<StudyClass, readonly string[]> = {
  'Ordinary Diploma': [
    'Civil Engineering',
    'Computer Engineering',
    'Electrical Engineering',
    'Renewable Energy Technology',
    'Biomedical Equipment Engineering',
    'Electronics and Telecommunications Engineering',
    'Mechanical Engineering',
    'Science and Laboratory Technology',
    'Mining Engineering',
    'Information Technology',
    'Communication System Technology',
    'Multimedia and Film Technology',
    'Food Science and Technology',
    'Biotechnology',
    'Leather Processing Technologies',
    'Industrial Automation Engineering',
    'Electrical and Renewable Energy Engineering',
  ],
  "Bachelor's Degree": [
    'Civil Engineering',
    'Computer Engineering',
    'Electrical Engineering',
    'Electronics and Telecommunications Engineering',
    'Mechanical Engineering',
    'Laboratory Sciences',
    'Oil and Gas Engineering',
    'Mining Engineering',
    'Bio Medical Engineering Equipment',
  ],
  "Master's Degree": [
    'Maintenance Management',
    'Computing and Communications',
    'Sustainable Energy Engineering',
    'Computational Science and Engineering',
    'Cyber Security and Digital Forensic',
    'Information Systems Engineering and Management',
    'Telecommunication Systems and Networks',
  ],
};

/** Academic intake years (e.g. 2025/2026), not fellowship year or “Year 1 / Year 2”. */
function buildIntakeYears(firstStartYear: number, lastStartYear: number): string[] {
  const years: string[] = [];
  for (let y = firstStartYear; y <= lastStartYear; y += 1) {
    years.push(`${y}/${y + 1}`);
  }
  return years;
}

/** Current students (signup / assisted registration): from 2021/2022. */
export const studentIntakeYears = buildIntakeYears(2021, 2026) as readonly string[];

/** DIT alumni associate registration: from 2010/2011. */
export const associateIntakeYears = buildIntakeYears(2010, 2026) as readonly string[];

/** Profile edits: full associate range so any stored intake stays valid via `withSavedOption`. */
export const yearsOfStudy = associateIntakeYears;

export function intakeYearsForRegistration(
  kind: 'member' | 'associate',
): readonly string[] {
  return kind === 'associate' ? associateIntakeYears : studentIntakeYears;
}

/** Stored as `yearOfStudy` in the API — intake academic year, not “Year 1 / Year 2”. */
export const yearOfStudyJoinedLabel = 'Intake year';
export const yearOfStudyJoinedHint =
  'The academic year you started your programme';
export const yearOfStudyJoinedPlaceholder = 'Choose intake year';
export const yearOfStudyJoinedError = 'Choose the intake year you joined DIT.';

export const residencyTypes = ['IN_CAMPUS', 'OFF_CAMPUS'] as const;
export type ResidencyType = (typeof residencyTypes)[number];

export const campusBlocks = [
  'BLOCK_1',
  'BLOCK_2',
  'BLOCK_3',
  'BLOCK_4',
  'BLOCK_5',
  'RAFIKI_HOSTELS',
] as const;
export type CampusBlock = (typeof campusBlocks)[number];

export const campusBlockLabels: Record<CampusBlock, string> = {
  BLOCK_1: 'Block 1',
  BLOCK_2: 'Block 2',
  BLOCK_3: 'Block 3',
  BLOCK_4: 'Block 4',
  BLOCK_5: 'Block 5',
  RAFIKI_HOSTELS: 'Rafiki Hostels',
};

export function isCampusBlock(value: string): value is CampusBlock {
  return (campusBlocks as readonly string[]).includes(value);
}

export function isResidencyType(value: string): value is ResidencyType {
  return (residencyTypes as readonly string[]).includes(value);
}

export const ministryOptions = [
  'Praise Team',
  'Media Team',
  'Dancers',
  'Evangelists',
  'Teachers of the Word',
  'Instrumentalists',
] as const;

export function isStudyClass(value: string): value is StudyClass {
  return (studyClasses as readonly string[]).includes(value);
}

export function getCoursesForStudyClass(studyClass: string): readonly string[] {
  return isStudyClass(studyClass) ? coursesByStudyClass[studyClass] : [];
}
