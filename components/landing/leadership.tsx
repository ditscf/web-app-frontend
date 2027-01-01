'use client';

import Image from 'next/image';
import { SectionHeader } from '@/components/landing/section-header';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { leaders } from '@/lib/site-content';

export function Leadership() {
  return (
    <section className="bg-card py-20 md:py-24">
      <div className="mx-auto w-full max-w-6xl px-4">
      <SectionHeader
        center
        eyebrow='Leadership Team'
        title='Servant leadership with accountability, prayer, and excellence.'
      />
      <div className='mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-5'>
        {leaders.map((leader) => (
          <Card key={leader.role} className="overflow-hidden border border-border text-center shadow-none ring-0">
            <div className="relative aspect-[4/5] w-full overflow-hidden bg-muted">
              <Image
                src={leader.image}
                alt=""
                fill
                sizes="(min-width: 1024px) 220px, (min-width: 640px) 50vw, 100vw"
                className="object-cover object-top"
              />
            </div>
            <div className='p-5'>
              <p className='mt-1 font-bold text-accent'>{leader.name}</p>
              <CardTitle className="mt-1 text-sm font-semibold tracking-normal normal-case">
                {leader.role}
              </CardTitle>
              <CardDescription className='mt-3 text-sm leading-6'>
                {leader.text}
              </CardDescription>
            </div>
          </Card>
        ))}
      </div>
      </div>
    </section>
  );
}
