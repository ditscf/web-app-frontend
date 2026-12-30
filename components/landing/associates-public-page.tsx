'use client';

import Link from 'next/link';
import { MotionConfig } from 'framer-motion';
import { AssociateLeadership } from '@/components/landing/associate-leadership';
import { Footer } from '@/components/landing/footer';
import { Header } from '@/components/landing/header';
import { SectionHeader } from '@/components/landing/section-header';
import { Button } from '@/components/ui/button';
import { ASSOCIATE_SIGN_UP_PATH, SIGN_IN_PATH } from '@/constants/constant';

export function AssociatesPublicPage() {
  return (
    <MotionConfig reducedMotion="user">
      <main className="bg-background">
        <Header />
        <section className="bg-sidebar pt-28 pb-16 text-sidebar-foreground md:pt-32 md:pb-20">
          <div className="mx-auto w-full max-w-6xl px-4">
            <SectionHeader
              tone="dark"
              eyebrow="DITSCF Alumni"
              title="Associates stay connected after campus."
              text="Graduates of the fellowship join mission and outreach, stay in community, and support the student body through the associate realm."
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
        <AssociateLeadership showWhenEmpty />
        <Footer />
      </main>
    </MotionConfig>
  );
}