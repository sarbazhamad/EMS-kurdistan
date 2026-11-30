import { AppState, ExamDay, ExamHall, OfficialHeader, Teacher } from '../types/schedule';
import { generateFairSchedule } from '../utils/scheduler';

export const STORAGE_KEY = 'kurdish_exam_proctor_scheduler_v1';

export const DEFAULT_HEADER: OfficialHeader = {
  regionTitle: 'حکومەتی هەرێمی کوردستان - عێراق',
  ministryTitle: 'وەزارەتی پەروەردە',
  directorateName: 'بەڕێوەبەرایەتی پەروەردەی ڕانیە',
  schoolName: 'ئامادەیی (زەند)ی وێژەیی',
  academicYear: '٢٠٢٥ - ٢٠٢٦',
  examType: 'خشتەی چاودێری تاقیکردنەوەکانی کۆتایی وەرزی دووەم (خولی یەکەم)',
  principalName: 'محمد پیرۆت عبداللە',
  committeeName: 'لیژنەی باڵای تاقیکردنەوەکان',
  docNumber: '٢١٤',
  issueDate: '٢٠٢٦/٠٥/٠٦',
  footerNote:
    'تێبینی: تکایە مامۆستایانی بەڕێز ٢٠ خولەک پێش دەستپێکردنی تاقیکردنەوە لە بەردەم هۆڵەکان ئامادە بن و لە کاتی بوونی هەر ڕێگرییەک پێشوەختە لیژنەی تاقیکردنەوە ئاگادار بکەنەوە.',
};

export const DEFAULT_DAYS: ExamDay[] = [
  {
    id: 'day-1',
    dayName: 'یەکشەممە',
    date: '٢٠٢٦/٠٥/١٠',
    subject: 'زمانی کوردی',
    session: '٠٨:٣٠ بەیانی',
  },
  {
    id: 'day-2',
    dayName: 'دووشەممە',
    date: '٢٠٢٦/٠٥/١١',
    subject: 'بیرکاری',
    session: '٠٨:٣٠ بەیانی',
  },
  {
    id: 'day-3',
    dayName: 'سێشەممە',
    date: '٢٠٢٦/٠٥/١٢',
    subject: 'زمانی ئینگلیزی',
    session: '٠٨:٣٠ بەیانی',
  },
  {
    id: 'day-4',
    dayName: 'چوارشەممە',
    date: '٢٠٢٦/٠٥/١٣',
    subject: 'فیزیا',
    session: '٠٨:٣٠ بەیانی',
  },
  {
    id: 'day-5',
    dayName: 'پێنجشەممە',
    date: '٢٠٢٦/٠٥/١٤',
    subject: 'کیمیا',
    session: '٠٨:٣٠ بەیانی',
  },
  {
    id: 'day-6',
    dayName: 'شەممە',
    date: '٢٠٢٦/٠٥/١٦',
    subject: 'زیندەزانی',
    session: '٠٨:٣٠ بەیانی',
  },
];

export const DEFAULT_HALLS: ExamHall[] = [
  { id: 'hall-1', name: 'هۆڵی ١', location: 'قاتی یەکەم' },
  { id: 'hall-2', name: 'هۆڵی ٢', location: 'قاتی یەکەم' },
  { id: 'hall-3', name: 'هۆڵی ٣', location: 'قاتی یەکەم' },
  { id: 'hall-4', name: 'هۆڵی ٤', location: 'قاتی دووەم' },
  { id: 'hall-5', name: 'هۆڵی ٥', location: 'قاتی دووەم' },
  { id: 'hall-6', name: 'هۆڵی ٦', location: 'قاتی دووەم' },
];

export const DEFAULT_TEACHERS: Teacher[] = [
  { id: 't-1', name: 'م. کاروان ئەحمەد', loadType: 'normal', unavailableDayIds: [], note: '' },
  { id: 't-2', name: 'م. شیلان عومەر', loadType: 'normal', unavailableDayIds: [], note: '' },
  { id: 't-3', name: 'م. سەرباز حەمەد', loadType: 'normal', unavailableDayIds: ['day-3'], note: 'مۆڵەتی کاتی لە ڕۆژی سێشەممە' },
  { id: 't-4', name: 'م. ئاواز ئیبراهیم', loadType: 'normal', unavailableDayIds: [], note: '' },
  { id: 't-5', name: 'م. هێمن کەریم', loadType: 'reduced', unavailableDayIds: [], note: 'ئەرکی کارگێڕی و پشکنینی هۆڵەکان' },
  { id: 't-6', name: 'م. دڵنیا سەعید', loadType: 'normal', unavailableDayIds: [], note: '' },
  { id: 't-7', name: 'م. ڕێبین محەمەد', loadType: 'normal', unavailableDayIds: [], note: '' },
  { id: 't-8', name: 'م. سۆزان مستەفا', loadType: 'normal', unavailableDayIds: ['day-5'], note: 'مۆڵەتی نەخۆشی' },
  { id: 't-9', name: 'م. پشتیوان عەلی', loadType: 'normal', unavailableDayIds: [], note: '' },
  { id: 't-10', name: 'م. ڕۆژان جەلال', loadType: 'normal', unavailableDayIds: [], note: '' },
  { id: 't-11', name: 'م. ئارام حەسەن', loadType: 'custom', maxDuties: 2, unavailableDayIds: [], note: 'ئەندامی لیژنەی هەڵسەنگاندن (زۆرترین ٢ جار)' },
  { id: 't-12', name: 'م. تریفە قادر', loadType: 'normal', unavailableDayIds: [], note: '' },
  { id: 't-13', name: 'م. زانا تاهیر', loadType: 'normal', unavailableDayIds: [], note: '' },
  { id: 't-14', name: 'م. گۆران سابیر', loadType: 'normal', unavailableDayIds: [], note: '' },
  { id: 't-15', name: 'م. پەریخان فەتاح', loadType: 'normal', unavailableDayIds: [], note: '' },
  { id: 't-16', name: 'م. بێستون ڕەشید', loadType: 'reduced', unavailableDayIds: [], note: 'یاریدەدەری بەڕێوەبەر' },
  { id: 't-17', name: 'م. چنار نەوزاد', loadType: 'normal', unavailableDayIds: [], note: '' },
  { id: 't-18', name: 'م. دیار عەبدوڵڵا', loadType: 'normal', unavailableDayIds: [], note: '' },
];

export function createSampleAppState(): AppState {
  const proctorsPerHall = 2;
  const generated = generateFairSchedule(
    DEFAULT_TEACHERS,
    DEFAULT_HALLS,
    DEFAULT_DAYS,
    proctorsPerHall,
    20260510
  );

  return {
    header: { ...DEFAULT_HEADER },
    teachers: DEFAULT_TEACHERS.map((t) => ({ ...t, unavailableDayIds: [...t.unavailableDayIds] })),
    halls: DEFAULT_HALLS.map((h) => ({ ...h })),
    days: DEFAULT_DAYS.map((d) => ({ ...d })),
    proctorsPerHall,
    schedule: generated.schedule,
    printSettings: {
      orientation: 'landscape',
      includeStats: false,
      includeSignatures: true,
    },
    lastGeneratedAt: new Date().toISOString(),
  };
}

export function createEmptyAppState(): AppState {
  const halls: ExamHall[] = [
    { id: 'hall-1', name: 'هۆڵی ١', location: '' },
    { id: 'hall-2', name: 'هۆڵی ٢', location: '' },
    { id: 'hall-3', name: 'هۆڵی ٣', location: '' },
  ];
  const days: ExamDay[] = [
    { id: 'day-1', dayName: 'یەکشەممە', date: '٢٠٢٦/٠٥/١٠', subject: 'وانەی یەکەم', session: '٠٨:٣٠ بەیانی' },
    { id: 'day-2', dayName: 'دووشەممە', date: '٢٠٢٦/٠٥/١١', subject: 'وانەی دووەم', session: '٠٨:٣٠ بەیانی' },
  ];
  const proctorsPerHall = 2;
  const generated = generateFairSchedule([], halls, days, proctorsPerHall, 1);

  return {
    header: {
      ...DEFAULT_HEADER,
      schoolName: 'ئامادەیی (زەند)ی وێژەیی',
      principalName: 'محمد پیرۆت عبداللە',
      docNumber: '',
    },
    teachers: [],
    halls,
    days,
    proctorsPerHall,
    schedule: generated.schedule,
    printSettings: {
      orientation: 'landscape',
      includeStats: false,
      includeSignatures: true,
    },
    lastGeneratedAt: null,
  };
}
