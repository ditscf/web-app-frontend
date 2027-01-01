export type CashbookEntryType = 'INCOME' | 'EXPENSE';

export interface CashbookCategoryOption {
  code: string;
  group: string;
  label: string;
  entryType: CashbookEntryType;
}

export const CASHBOOK_INCOME_OPTIONS: CashbookCategoryOption[] = [
  {
    code: 'OTHER_INCOME',
    group: 'Income',
    label: 'Other income',
    entryType: 'INCOME',
  },
];

export const CASHBOOK_EXPENSE_OPTIONS: CashbookCategoryOption[] = [
  { code: 'FASTING_TEA_AND_SNACKS', group: 'Fasting', label: 'Tea and snacks', entryType: 'EXPENSE' },
  { code: 'SEMINAR_MINISTER_APPRECIATION', group: 'Seminar', label: 'Minister appreciation', entryType: 'EXPENSE' },
  { code: 'SEMINAR_EVENT_PREPARATION', group: 'Seminar', label: 'Event preparation', entryType: 'EXPENSE' },
  { code: 'WORD_OF_GOD_MINISTER_WATER', group: 'Word of God', label: 'Minister water', entryType: 'EXPENSE' },
  { code: 'INSTRUMENTS_BATTERY', group: 'Instruments', label: 'Battery', entryType: 'EXPENSE' },
  { code: 'INSTRUMENTS_SPEAKER_REPAIR', group: 'Instruments', label: 'Speaker repair', entryType: 'EXPENSE' },
  { code: 'INSTRUMENTS_INSTRUMENT_REPAIR', group: 'Instruments', label: 'Instrument repair', entryType: 'EXPENSE' },
  { code: 'EVANGELISM_BUS_FARE', group: 'Evangelism', label: 'Bus fare', entryType: 'EXPENSE' },
  { code: 'CHURCH_VISITATION_FARE', group: 'Church visitation', label: 'Fare', entryType: 'EXPENSE' },
  { code: 'OVERNIGHT_SNACKS', group: 'Overnight', label: 'Snacks', entryType: 'EXPENSE' },
  { code: 'ACADEMIC_MOVIE_NIGHT_SNACKS', group: 'Academic', label: 'Movie night snacks', entryType: 'EXPENSE' },
  { code: 'ACADEMIC_EXAMINATION_SUPPLIES', group: 'Academic', label: 'Examination supplies', entryType: 'EXPENSE' },
  { code: 'MEMBER_SUPPORT_SICKNESS', group: 'Member support', label: 'Sickness', entryType: 'EXPENSE' },
  { code: 'MEMBER_SUPPORT_TUITION_FEES', group: 'Member support', label: 'Tuition fees', entryType: 'EXPENSE' },
  { code: 'MEMBER_SUPPORT_PROJECT', group: 'Member support', label: 'Project', entryType: 'EXPENSE' },
  { code: 'LEADERSHIP_MEETING_FARE', group: 'Leadership meeting', label: 'Fare', entryType: 'EXPENSE' },
  { code: 'LEADERSHIP_MEETING_WATER_AND_SNACKS', group: 'Leadership meeting', label: 'Water and snacks', entryType: 'EXPENSE' },
];

export function categoryLabelForCode(
  code: string | null,
  entryType: CashbookEntryType,
): string {
  const list =
    entryType === 'INCOME' ? CASHBOOK_INCOME_OPTIONS : CASHBOOK_EXPENSE_OPTIONS;
  const found = list.find((item) => item.code === code);
  if (!found) return code ?? '—';
  return `${found.group} — ${found.label}`;
}

export function optionsForEntryType(entryType: CashbookEntryType): CashbookCategoryOption[] {
  return entryType === 'INCOME' ? CASHBOOK_INCOME_OPTIONS : CASHBOOK_EXPENSE_OPTIONS;
}