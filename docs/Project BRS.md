# DITSCF Management System — Business Requirements Specification

This is the current business requirements specification for the DITSCF Management System.

The system shall provide one source of truth for fellowship membership, ministries, leadership, events, and member access, and shall preserve history.

## 1. Membership

The system shall:

- Register an applicant with email (primary unique identifier), first name, last name, phone number, class, course, year of study, and date of birth.
- Set self-service applications to Pending until a secretary approves.
- Let either the General Secretary or the Vice General Secretary approve a self-service registration once. That approval is complete: no second officer is required.
- Let the General Secretary submit a registration on a person's behalf while the year is OPEN when they know the person in person. That assisted registration creates Active Membership immediately (Fellowship ID and activation email), with no pending queue step.
- Generate a Fellowship ID when membership is created, and set the person to Active Member.
- Keep self-service Pending applications until they are approved. They do not expire on a time limit.
- Allow self registration and approval while a fellowship year is OPEN or CLOSED. GS-assisted registration is allowed only while the year is OPEN.
- Allow only the member to change their own profile fields after approval, except date of birth.
- Apply a change of email only after the member confirms a code sent to the new address.
- Keep date of birth fixed after registration, visible to the member only.
- Keep membership history. Do not delete the person.

## 2. Graduation and Associate status

The system shall:

- Let the Chairman appoint a Graduation Chairman for the operative fellowship year (replaceable while the year is OPEN). Graduation Treasurer and Graduation General Secretary are out of the first version.
- Let an Active Member apply for graduation once a Graduation Chairman is appointed.
- Let the applicant cancel a pending application.
- Change the member to Associate only after the Graduation Chairman confirms. The Graduation Chairman may reject a pending application.
- Keep the Associate in the system.
- Disable the Associate’s account and end open sessions.
- Remove the Associate from ministries and events.
- End the person's current ministry leadership and event roles. The ministry may then have no leader until the Chairman appoints one.
- Not end fellowship offices on graduation (graduates do not hold those offices in fellowship practice).
- Not provide Associate sign-in in the first version.

## 3. Leadership and roles

The system shall support these offices:

- Chairman, Vice Chairman, General Secretary, Vice General Secretary, Treasurer.
- Ministry Leader, appointed by the Chairman for one ministry in one fellowship year.
- Event Chairman, Event Treasurer, and Event Secretary, appointed by the Chairman for one event.

While a fellowship year is OPEN, the Chairman may start the year, create events, appoint Ministry Leaders and event committees, and manage ministry membership and event records.

Ministry leadership rules:

- In a fellowship year, a ministry has at most one current leader, and a person leads at most one ministry.
- The appointee must be an Active Member. They may also hold a fellowship office. Appointment makes them a member of that ministry if they are not one already.
- A leader changes only by replacement. The same person may be appointed again later in that year.
- Leadership does not carry over to a new fellowship year. Earlier leadership remains as history.

An office, ministry leadership, or event role counts only when it has not ended and belongs to the operative fellowship year, which is the one year that is OPEN or CLOSED. Fellowship officers are not replaced during a year in the first version.

The fellowship Treasurer records anonymous daily fellowship offerings (whole TZS) while the year is OPEN. The Chairman, Vice Chairman, General Secretary, Vice General Secretary, and Treasurer may view the offering list. While the year is CLOSED, only the Chairman may correct offerings. Event contributions are managed by the Event Treasurer for each event.

The Vice Chairman may correct a CLOSED event and archive it. While a fellowship year is OPEN or CLOSED, the Vice Chairman may also view the fellowship member directory (see Member access).

The General Secretary and Vice General Secretary share responsibility for approving self-service registrations; either one may complete an approval. While a fellowship year is OPEN or CLOSED, both may view the fellowship member directory (see Member access).

While a fellowship year is OPEN or CLOSED, the Chairman and the General Secretary may view the fellowship member directory (see Member access).

## 4. Ministry management

The system shall:

- Use ministries that already exist. Do not create or delete ministries in the first version.
- Let a member select one or more ministries during onboarding.
- Prevent the member from changing ministry membership after onboarding.
- Let a Ministry Leader of the current fellowship year add or remove a member, including a member who did not ask to join, while the year is OPEN.
- Let a Ministry Leader see and manage membership only in the ministry they lead. The Chairman sees and manages membership in every ministry.

Ministry attendance, engagement scoring, and advanced ministry tools are out of the first version.

## 5. Event management

The system shall:

- Let the Chairman create an event and appoint the event committee.
- Allow a person at most one current committee role per event.
- Treat participant and attendee as one list.
- Allow only an Active Member or an Associate to participate.
- While the event is ACTIVE and the year is OPEN, let an onboarded member join an event as a self participant, and withdraw if they joined themselves.
- While the event is ACTIVE, let the Event Chairman add committee participants manually (tagged as committee). Those members cannot withdraw themselves.
- While the event is ACTIVE, let the Event Chairman manage venue, committee participants, and event operations.
- While the event is ACTIVE, let the Event Chairman or Event Secretary create event sessions and mark present-only attendance for current participants. Fellowship-wide attendance and engagement scoring stay out of the first version.
- Let the Event Treasurer manage that event’s contributions and event financial records (pledges and payments in whole TZS), not fellowship-wide finance. The Event Chairman and Event Secretary may view that event’s contribution ledger. The Vice Chairman may correct contributions while the event is CLOSED.
- Let the Event Secretary handle day-to-day event administration, including activities and attendance marking.

Event lifecycle:

- ACTIVE: event leaders may operate the event, subject to the fellowship year being OPEN.
- CLOSED: set by the Event Chairman. Only the Vice Chairman may correct the event.
- ARCHIVED: set by the Vice Chairman. Nobody may change the event. Its committee roles are no longer current.

## 6. Fellowship year, closure, and preservation

The system shall:

- Let the Chairman start a fellowship year. After the first year, a super admin (not a fellowship office) may open a later year during the holiday and assign the five offices to existing Active Members. The super admin may also view the member directory and a selected year’s offerings. Those views are read-only.
- Keep a holiday period between years. Do not open the next year immediately.
- Let the General Secretary request closure.
- Keep that request pending for 12 hours. If the Chairman does not confirm it, expire the request. Do not close the year automatically.
- Let the Chairman move the year to CLOSED, and later to ARCHIVED.
- Refuse to close a year while any of its events is ACTIVE.
- Refuse to archive a year until every one of its events is ARCHIVED.
- When an event or a year is archived, record an end date on its assignments that are still open, for history.

When the year is CLOSED:

- Ministry Leaders and Event Leaders cannot continue operational changes.
- The Chairman may correct CLOSED year records.
- Members may view CLOSED records.
- Self-service registration and secretary approval continue.

When the year is ARCHIVED, nobody may change the data, including the Chairman. A member may still view archived history.

## 7. Member access

The system shall give an Active Member an account from which they can view:

- their profile
- their Fellowship ID
- their ministries
- the events they belong to
- records from CLOSED and ARCHIVED fellowship years

The member may edit only their own profile fields. They shall not edit ministry membership, event membership, leadership records, closure records, or another member’s records.

While a fellowship year is OPEN or CLOSED, the Chairman, Vice Chairman, General Secretary, and Vice General Secretary may view a fellowship-wide member directory of Active Members and Associates. Each row shows name and Fellowship ID only (not email, phone, or date of birth). They may search and filter that list and view composition summaries (counts by status, onboarding, and year of study). Ministry Leaders do not receive this directory. This is operational oversight, not the deferred reporting and analytics module.

## 8. First version

The first version shall implement:

1. Member Management
2. Ministry Management
3. Leadership and Roles
4. Event Management
5. Member Access

It shall also implement fellowship-year governance, closure and preservation, and the role boundaries in this document.

The first version shall not implement fellowship-wide attendance and engagement scoring, full fellowship-wide financial management beyond offerings, full reporting and analytics, communication, or advanced ministry-specific tools. Event-scoped attendance, the officer member directory, event contributions (pledges and payments), and fellowship offerings (anonymous daily totals) are in scope.

## 9. Success

The first version is ready for detailed module design when the rules in this document are implemented for the five modules and the cross-cutting year, closure, and access rules.
