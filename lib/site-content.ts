import type { LucideIcon } from 'lucide-react';
import {
  BarChart3,
  BookOpenText,
  CalendarDays,
  ClipboardCheck,
  HeartHandshake,
  Megaphone,
  Music2,
  Network,
  Send,
  ShieldCheck,
  UsersRound,
} from 'lucide-react';
import type { IconType } from 'react-icons';
import { FaInstagram, FaYoutube } from 'react-icons/fa';
import type { StaticImageData } from 'next/image';
import praiseWorshipImage from '@/public/images/landing/praise-worship.webp';
import galleryWorshipImage from '@/public/images/gallery/praise-worship.webp';
import mediaTeamImage from '@/public/images/landing/media-team.webp';
import dancersMinistryImage from '@/public/images/landing/dancers-ministry.webp';
import evangelism from '@/public/images/landing/evangelism.webp';
import teacher from '@/public/images/landing/teachers-word.webp';
import instrumentalists from '@/public/images/landing/instrumentalists.webp';
import chairperson from '@/public/images/leadership/chairperson.webp';
import viceChairperson from '@/public/images/leadership/vice-chairperson.webp';
import secretary from '@/public/images/leadership/general-secretary.webp';
import viceSecretary from '@/public/images/leadership/vice-general-secretary.webp';
import treasurer from '@/public/images/leadership/treasurer.webp';
import outreachImage from '@/public/images/gallery/outreach.webp';
import ditscfLogo from '@/public/brand/ditscf-logo.png';
import togetherPost from '@/public/images/events/together-in-praise.webp';
import galleryPrayerImage from '@/public/images/gallery/prayer.webp';
import heroCommunityImage from '@/public/images/hero/community.webp';
import aboutImageSrc from '@/public/images/landing/about.webp';
import galleryConferencesImage from '@/public/images/gallery/conferences.webp';
import galleryFellowshipImage from '@/public/images/gallery/fellowship.webp';
import galleryLeadershipImage from '@/public/images/gallery/leadership.webp';
import associateChairman from '@/public/associates/AC.webp';
import associateViceChairman from '@/public/associates/AVC.webp';
import associateGeneralSecretary from '@/public/associates/AGS.webp';
import associateViceTreasurer from '@/public/associates/AVT.webp';
import type { AssociateOffice } from '@/lib/auth/access';

export type Stat = {
  label: string;
  value: number;
};

export type ValueItem = {
  title: string;
  text: string;
};

export type Ministry = {
  title: string;
  image: StaticImageData;
  description: string;
  activities: string[];
};

export type Testimonial = {
  quote: string;
  name: string;
  role: string;
};

export type PlatformFeature = {
  label: string;
  icon: LucideIcon;
};

export type Leader = {
  role: string;
  name: string;
  text: string;
  image: StaticImageData;
};

/** Public `/associates` executive line-up (static; dashboard governance still uses the API). */
export type AssociatePublicLeader = {
  office: AssociateOffice;
  name: string;
  role: string;
  text: string;
  image?: StaticImageData;
};

export type GalleryItem = {
  label: string;
  image: StaticImageData;
};

export type Pillar = {
  label: string;
  icon: LucideIcon;
};

export type SocialLink = {
  label: string;
  href: string;
  icon: IconType;
};

export const ditscfLogoImage = ditscfLogo;

export const navItems = ['About', 'Ministries', 'Events', 'Platform'] as const;

/** Public marketing page for alumni (not the signed-in `/associates/dashboard` zone). */
export const associatesPublicNav = {
  label: 'Associates',
  href: '/associates',
} as const;

export const heroImages = [galleryPrayerImage, heroCommunityImage, mediaTeamImage];

export const aboutImage = aboutImageSrc;

/** Background URLs for event cards and similar full-bleed placeholders */
export const eventPhotoUrls = [
  '/images/events/album-cover.webp',
  '/images/gallery/outreach.webp',
  '/images/landing/about.webp',
  '/images/gallery/prayer.webp',
  '/images/gallery/conferences.webp',
] as const;

export const heroStats: Stat[] = [
  { label: 'Students Reached', value: 2500 },
  { label: 'Leaders Developed', value: 180 },
  { label: 'Outreach Missions', value: 64 },
  { label: 'Prayer Sessions', value: 420 },
];

export const values: ValueItem[] = [
  {
    title: 'Mission',
    text: 'To equip students with full knowledge of Jesus Christ though Gospel so as to be competent in prayer, evangelism and all life aspects.',
  },
  {
    title: 'Vision',
    text: 'To be a consolidated students’ Christian Family',
  },
  {
    title: 'Doctrinal Basis ofFaith',
    text: 'Believe in the Holy trinity, Sovereignty of God, Universal sinfulness and guilty of all men and Redemption from the guilty',
  },
  {
    title: 'Love',
    text: 'We create a home where every student is known, cared for, and encouraged.',
  },
  {
    title: 'Integrity',
    text: 'We lead transparently and steward people, time, and resources with honor.',
  },
  {
    title: 'Excellence',
    text: 'We serve God and people with preparation, creativity, and discipline.',
  },
  {
    title: 'Service',
    text: 'We turn worship into action through outreach, care, and community impact.',
  },
  {
    title: 'Unity',
    text: 'We celebrate diverse gifts and departments as one body in Christ.',
  },
  {
    title: 'Leadership',
    text: 'We develop leaders who influence the campus and the world beyond graduation.',
  },
];

export const ministries: Ministry[] = [
  {
    title: 'Praise & Worship Team',
    image: praiseWorshipImage,
    description: 'Leading the fellowship into heartfelt worship with spiritual depth and musical excellence.',
    activities: ['Sunday worship', 'Vocal training', 'Worship nights'],
  },
  {
    title: 'Media Team',
    image: mediaTeamImage,
    description: 'Telling the DITSCF story through photography, livestreams, design, and digital communication.',
    activities: ['Photography', 'Livestream', 'Design'],
  },
  {
    title: 'Dancers Ministry',
    image: dancersMinistryImage,
    description: 'Expressing worship, testimony, and gospel joy through disciplined creative movement.',
    activities: ['Choreography', 'Event ministration', 'Training'],
  },
  {
    title: 'Evangelism & Missions',
    image: evangelism,
    description: 'Reaching students and communities with compassion, prayer, discipleship, and service.',
    activities: ['Campus missions', 'Community outreach', 'Follow-up'],
  },
  {
    title: 'Teachers of the Word',
    image: teacher,
    description: 'Equipping believers through biblical teaching, discipleship classes, and study groups.',
    activities: ['Bible study', 'Discipleship', 'Apologetics'],
  },
  {
    title: 'Instrumentalists',
    image: instrumentalists,
    description: 'Serving the sound of worship with skill, humility, rehearsal culture, and unity.',
    activities: ['Band practice', 'Mentorship', 'Live sessions'],
  },
];

export const events = [
  'Together in Praise & Worship',
  'Gospel Outreaches & Missions',
  'Prayer Camps',
  'Overnight Prayer Meetings',
  'Leadership Conferences',
  'Bible Study Competitions',
  'Community Service Activities',
];

export const featuredEvent = {
  title: 'Together in Praise & Worship',
  image: togetherPost,
  description:
    'A campus-wide worship experience gathering students for praise, prayer, testimony, and surrender to Christ.',
  schedule: '8th Jan, 2027 || 0800 Hours - till dawn',
};

export const testimonials: Testimonial[] = [
  {
    quote:
      'DITSCF gave me more than friends. It shaped my devotion, discipline, leadership, and courage to live for Christ on campus.',
    name: 'Grace Emmanuel',
    role: 'Alumni, Computer Engineering',
  },
  {
    quote:
      'Through the fellowship I found a spiritual family that prayed with me, taught me the Word, and helped me discover purpose.',
    name: 'Joshua Mrema',
    role: 'Member, Electrical Engineering',
  },
  {
    quote:
      'The leadership culture here is serious, humble, and excellent. DITSCF prepared me to serve beyond university life.',
    name: 'Neema Joseph',
    role: 'Former Ministry Coordinator',
  },
];

export const platformFeatures: PlatformFeature[] = [
  { label: 'Membership Management', icon: UsersRound },
  { label: 'Event Management', icon: CalendarDays },
  { label: 'Attendance Tracking', icon: ClipboardCheck },
  { label: 'Ministry Coordination', icon: Network },
  { label: 'Communication', icon: Megaphone },
  { label: 'Analytics & Reporting', icon: BarChart3 },
];

export const attendanceBars = [38, 58, 46, 72, 88, 64, 96];

export const leaders: Leader[] = [
  {
    role: 'Chairperson',
    name: 'Godbless Kalist',
    text: 'Spiritual direction, unity, and vision alignment',
    image: chairperson,
  },
  {
    role: 'Vice Chairperson',
    name: 'Peaceness Frederick',
    text: 'Ministry operations and team coordination',
    image: viceChairperson,
  },
  {
    role: 'General Secretary',
    name: 'Martin Joseph',
    text: 'Records, communication, and governance',
    image: secretary,
  },
  {
    role: 'Vice General Secretary',
    name: 'Jephthah Maguru',
    text: 'Member follow-up and documentation',
    image: viceSecretary,
  },
  {
    role: 'Treasurer',
    name: 'Naomi Mollel',
    text: 'Finance stewardship and accountability',
    image: treasurer,
  },
];

export const associatePublicLeaders: AssociatePublicLeader[] = [
  {
    office: 'CHAIRMAN',
    name: 'Gilbert Kajuni',
    role: 'Associate Chairman',
    text: 'Spiritual direction, unity, and vision for the associate fellowship.',
    image: associateChairman,
  },
  {
    office: 'VICE_CHAIRMAN',
    name: 'Winstone Balozi',
    role: 'Associate Vice Chairman',
    text: 'Operations, coordination, and support to the chairman.',
    image: associateViceChairman,
  },
  {
    office: 'GENERAL_SECRETARY',
    name: 'Elizabeth Ambele',
    role: 'Associate General Secretary',
    text: 'Records, communication, and governance for alumni.',
    image: associateGeneralSecretary,
  },
  {
    office: 'VICE_GENERAL_SECRETARY',
    name: 'Shamil Karama',
    role: 'Associate Vice General Secretary',
    text: 'Follow-up, documentation, and secretariat support.',
  },
  {
    office: 'TREASURER',
    name: 'Dorcas Salvatory',
    role: 'Associate Treasurer',
    text: 'Finance stewardship and accountability for associate giving.',
  },
  {
    office: 'VICE_TREASURER',
    name: 'Abela Pangani',
    role: 'Associate Vice Treasurer',
    text: 'Treasury support, reporting, and financial records.',
    image: associateViceTreasurer,
  },
];

export const gallery: GalleryItem[] = [
  { label: 'Praise & Worship', image: galleryWorshipImage },
  { label: 'Prayer', image: galleryPrayerImage },
  { label: 'Outreach', image: outreachImage },
  { label: 'Conferences', image: galleryConferencesImage },
  { label: 'Fellowship', image: galleryFellowshipImage },
  { label: 'Leadership', image: galleryLeadershipImage },
];

export const impactStats: Stat[] = [
  { label: 'Students Reached', value: 2500 },
  { label: 'Leaders Developed', value: 180 },
  { label: 'Outreach Missions', value: 64 },
  { label: 'Prayer Sessions', value: 420 },
  { label: 'Events Hosted', value: 210 },
  { label: 'Graduates Impacted', value: 900 },
];

export const pillars: Pillar[] = [
  { label: 'Spiritual Growth', icon: BookOpenText },
  { label: 'Discipleship', icon: UsersRound },
  { label: 'Worship', icon: Music2 },
  { label: 'Evangelism', icon: Send },
  { label: 'Leadership', icon: ShieldCheck },
  { label: 'Community Impact', icon: HeartHandshake },
];

export const socialLinks: SocialLink[] = [
  {
    label: 'Instagram',
    href: 'https://www.instagram.com/fellowshipditscf',
    icon: FaInstagram,
  },
  {
    label: 'YouTube',
    href: 'https://www.youtube.com/@ditscffellowship',
    icon: FaYoutube,
  },
];
