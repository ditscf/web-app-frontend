# DITSCF membership registration — update for leaders

**Date:** December 2026  
**Why:** Feedback from test users and leaders before public launch.

---

## Summary

We simplified how new members join the online system. **Verification is still required** for people who sign up themselves. **In-person registrations by the General Secretary** are faster because the GS already knows the person.

---

## 1. Online sign-up (public form)

| Before | Now |
| --- | --- |
| General Secretary approves first, then Vice General Secretary | **Either** GS **or** VGS approves **once** |
| Application expired after **48 hours** if not finished | **No time limit** — stays in the queue until approved |
| Applicant told to wait for two steps | Still **“under review”** until one secretary approves |

**After approval:** the system creates the Fellowship ID, opens the member account, and sends the **activation email** (same as before).

**Where officers work:** Dashboard → **Applications** → review the queue → **Approve**.

---

## 2. General Secretary registers someone in person

| Before | Now |
| --- | --- |
| GS enters details, then VGS had to approve | GS enters details → **member is created immediately** |
| Showed in the approval queue | **Does not** appear in the pending queue |

**After submit:** Fellowship ID is issued and the **activation email** is sent right away.

**When:** Year must be **OPEN**. Only the **General Secretary** can use this form (Dashboard → Applications → **Register a member**).

---

## 3. What did not change

- Required registration fields (name, email, phone, class, course, intake year, date of birth).
- Sign-up and approval allowed while the fellowship year is **OPEN** or **CLOSED** (assisted registration only while **OPEN**).
- Passwordless login with email codes after activation.
- First-login onboarding (ministries, residency, etc.) after the member signs in.
- Audit trail of who approved or assisted.

---

## 4. Who does what

| Role | Self-service queue | In-person registration |
| --- | --- | --- |
| **General Secretary** | Can approve any pending sign-up | Can register someone immediately |
| **Vice General Secretary** | Can approve any pending sign-up | Cannot use assisted form |
| **Other officers** | No access to registration queue | — |

Either secretary can clear the queue; you do not need to wait for each other on the same application.

---

## 5. Practical tips for launch

1. Check **Applications** regularly for new online sign-ups.
2. Use **Register a member** only when you have met the person and verified their details (not for strangers).
3. Old test applications stuck from before this update may still appear in the queue until approved or cleaned up in the database.

---

*Technical details: `backend/docs/design/assisted-registration.md`, `backend/docs/Project BRS.md` (Membership section).*