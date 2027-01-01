'use client';

import Link from 'next/link';
import { MotionConfig } from 'framer-motion';
import { AssociateLeadership } from '@/components/landing/associate-leadership';
import { Footer } from '@/components/landing/footer';
import { Header } from '@/components/landing/header';
import { SectionHeader } from '@/components/landing/section-header';
import { Button } from '@/components/ui/button';
import { ASSOCIATE_SIGN_UP_PATH, SIGN_IN_PATH } from '@/constants/constant';
import { associatePublicLeaderImages } from '@/lib/associate-public-leader-images';

export function AssociatesPublicPage() {
  return (
    <MotionConfig reducedMotion="user">
      <main className="bg-background">
        <Header />
        <section className="bg-sidebar pt-28 pb-16 text-sidebar-foreground md:pt-32 md:pb-20">
          <div className="mx-auto w-full max-w-6xl px-4">
            <SectionHeader
              tone="dark"
              eyebrow="DITSCF Associates"
              title="Alumni who remain family in the fellowship."
              text="Associates are former members who served on campus-leading ministries, joining fellowship life, and taking part in outreach. Graduation marks a new season, not a farewell."
              secondaryText="They stay connected through the associate realm: supporting student welfare, standing with the fellowship in practical needs, and strengthening mission and community long after their student years."
            />
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="rounded-[0.7rem]">
                <Link href={SIGN_IN_PATH}>Sign in</Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="rounded-[0.7rem] border-sidebar-foreground/30 bg-transparent text-sidebar-foreground hover:bg-sidebar-foreground/10"
              >
                <Link href={ASSOCIATE_SIGN_UP_PATH}>Register as an associate</Link>
              </Button>
            </div>
          </div>
        </section>
        <AssociateLeadership showWhenEmpty leaderImages={associatePublicLeaderImages} />
        <Footer />
      </main>
    </MotionConfig>
  );
}