/**
 * Terms of Service, Privacy Policy, cookie categories and the Help FAQ, word for word from the mobile app
 * (app/src/lib/legal.ts). The website and the app must show the same text: when the app copy changes, copy it here
 * too (and bump the `updated` dates there first).
 */

export type LegalSection = { heading: string; body: string[] };
export type LegalDoc = { title: string; updated: string; intro: string; sections: LegalSection[] };

export const SUPPORT_HOURS = 'Mon – Sat, 8am – 8pm WAT';

export const TERMS: LegalDoc = {
  title: 'Terms of Service',
  updated: '28 November 2026',
  intro:
    'These Terms govern your use of the RentCreeb mobile app and services. By creating an account or using RentCreeb you agree to them. If you do not agree, please do not use the app.',
  sections: [
    {
      heading: '1. Who we are',
      body: [
        'RentCreeb is a marketplace that connects tenants, landlords, estate managers, agents and artisans in Nigeria. We provide tools for listing and finding properties, booking inspections, paying rent and fees, saving towards rent (RentKeepa) and managing maintenance.',
        'RentCreeb is not a party to any tenancy agreement between a landlord and a tenant, and is not an estate agent acting on anyone’s behalf.',
      ],
    },
    {
      heading: '2. Your account',
      body: [
        'You must be at least 18 years old and able to enter a binding contract. You agree to give accurate information and keep it up to date.',
        'Some features require identity verification (NIN and selfie). You authorise us to verify your details with our licensed verification partners.',
        'You are responsible for everything that happens under your account. Keep your password and one-time codes (OTPs) private — RentCreeb staff will never ask for them.',
      ],
    },
    {
      heading: '3. Listings and inspections',
      body: [
        'Agents and landlords must only list properties they are authorised to let, with accurate descriptions, photos and prices. We may review, edit, suspend or remove any listing.',
        'Inspection fees are paid through RentCreeb and held until the inspection is confirmed with the booking OTP. Cancellations are subject to the cancellation window and charge shown at the time of booking.',
      ],
    },
    {
      heading: '4. Payments, payment protection and fees',
      body: [
        'Payments are processed by our licensed payment partner (Paystack). Card and bank details are handled by them and never stored by RentCreeb.',
        'Where a payment is protected (held by RentCreeb through our payment provider), we release it to the recipient once the agreed condition is met (for example, a confirmed inspection or an approved repair), minus the platform fee displayed before you pay.',
        'All prices and payments on RentCreeb are in Nigerian Naira (₦). Refunds, where due, are returned to your RentCreeb wallet or original payment method.',
        'You must never ask for, make or accept payment outside RentCreeb for a transaction that started on RentCreeb. Doing so removes our protection and may lead to account suspension.',
      ],
    },
    {
      heading: '5. RentKeepa',
      body: [
        'RentKeepa is a rent savings and planning tool. You set a rent goal, choose how often to save, and track how ready you are for your next rent. Savings are held for you and can be applied to rent or withdrawn to your RentCreeb wallet under the rules shown in the RentKeepa screen. RentKeepa is not a deposit account or investment product and does not earn interest unless clearly stated.',
        'Savings may be held and processed by a licensed financial partner, whose own terms apply to the money it holds. RentKeepa progress, readiness and recommendations are guides based on the information you give us; they are not financial advice or a credit score.',
        'Where available, RentKeepa may let eligible users explore rent financing from a third-party lender. RentCreeb is not the lender: the lender alone decides eligibility, amount, interest, fees and repayment terms, and you repay the lender under your agreement with them. RentCreeb does not guarantee any loan or its approval, does not cover repayments or defaults, and saving with RentKeepa does not by itself qualify you for financing. We share your savings information with a lender only with your explicit consent.',
      ],
    },
    {
      heading: '6. Artisans and maintenance',
      body: [
        'Artisans are independent service providers, not RentCreeb employees. Quotes, schedules and workmanship are agreed between the artisan and the customer. We vet artisans and hold job payments until work is approved, but we do not guarantee the outcome of any job.',
      ],
    },
    {
      heading: '7. Acceptable use',
      body: [
        'You agree not to: post false, misleading or discriminatory content; impersonate anyone; harass other users; scrape or reverse-engineer the app; upload malware; or use RentCreeb for any unlawful purpose, including fraud or money laundering.',
      ],
    },
    {
      heading: '8. Reviews',
      body: [
        'Reviews must reflect a genuine experience. We may hide reviews that are abusive, irrelevant, fake or that breach these Terms. Agents may reply publicly to reviews about them.',
      ],
    },
    {
      heading: '9. Suspension and closing your account',
      body: [
        'We may suspend or close accounts that breach these Terms, put other users at risk, or where required by law. You can delete your account at any time from Settings → Delete Account; we keep records we are legally required to keep, such as payment history.',
      ],
    },
    {
      heading: '10. Liability',
      body: [
        'RentCreeb is provided “as is”. To the extent permitted by law we are not liable for indirect or consequential losses, or for the acts and omissions of other users. Nothing in these Terms limits liability that cannot be limited under Nigerian law.',
      ],
    },
    {
      heading: '11. Changes and governing law',
      body: [
        'We may update these Terms. If the changes are significant we will notify you in the app before they take effect. These Terms are governed by the laws of the Federal Republic of Nigeria, and disputes will be handled by the courts of Lagos State.',
      ],
    },
    {
      heading: '12. Contact',
      body: ['Questions about these Terms? Reach us from Settings → Contact Support.'],
    },
  ],
};

export const PRIVACY: LegalDoc = {
  title: 'Privacy Policy',
  updated: '16 December 2026',
  intro:
    'This policy explains what personal data RentCreeb collects, why, the legal basis we rely on, who we share it with, how long we keep it and the rights you have. RentCreeb is the data controller for the personal data described here, and we process it in line with the Nigeria Data Protection Act 2023 (NDPA), the General Application and Implementation Directive issued under it, and the Nigeria Data Protection Regulation 2019 where it still applies.',
  sections: [
    {
      heading: '1. Who we are and how to reach us',
      body: [
        'RentCreeb operates the RentCreeb mobile app and rentcreeb.com, a property marketplace for Nigeria.',
        'Our Data Protection Officer handles every privacy question, request and complaint: email privacy@rentcreeb.com, or use Settings → Help & Support in the app. We reply within 30 days at the latest. For other questions email support@rentcreeb.com; for billing, billings@rentcreeb.com; for legal notices, legal@rentcreeb.com.',
      ],
    },
    {
      heading: '2. What we collect',
      body: [
        'Account details: name, email address, phone number, role, password (stored only as a secure hash), profile photo, bio, username, and gender and date of birth if you add them.',
        'Identity verification: your NIN, the details returned by NIMC for it (name, date of birth, gender and NIMC photo), and the selfie you take for the face check. We store the NIN only as a one-way fingerprint and its last 3 digits.',
        'Activity: listings, bookings, inspections, applications, tenancies, messages and calls, reviews, maintenance and artisan jobs, support requests and reports.',
        'Money: payment records (amount, reference, status, channel), wallet and RentKeepa savings activity, and your payout bank account. Card numbers are entered on our payment provider’s page and never reach RentCreeb.',
        'Device and usage: app version, device type, push-notification token, and — only when you allow it — your location, camera, microphone and photos. On rentcreeb.com, a random visitor ID and the pages you view (only after you accept analytics).',
        'From others: a landlord, agent or co-tenant may add your name, phone or email when they invite you, record a payment or create a tenancy, and a referee may confirm a reference you asked for.',
      ],
    },
    {
      heading: '3. Why we use it and our legal basis',
      body: [
        'To provide the service you sign up for (contract, NDPA s.25(1)(b)): your account, listings, bookings, payments, payment protection, wallet, RentKeepa, messaging, tenancies and support.',
        'To meet legal duties (s.25(1)(c)): keeping financial and tax records, anti-fraud and anti-money-laundering checks, and answering lawful requests from regulators and law enforcement.',
        'For our legitimate interests (s.25(1)(e)), balanced against your rights: keeping RentCreeb safe (fraud and scam detection, investigating reports, securing accounts), and service messages about things you are part of.',
        'With your consent (s.25(1)(a) and s.26), which you can withdraw at any time without affecting what happened before: analytics, personalised suggestions, marketing messages, location, and identity verification.',
        'Identity verification uses sensitive personal data (your NIMC record and a face comparison, which is biometric). We do this only with your explicit consent, given when you start a check (s.30). Verification is optional, but some features — such as listing properties or getting paid — need a verified identity.',
      ],
    },
    {
      heading: '4. Automated decisions',
      body: [
        'When you verify your identity, a computer compares your selfie with your NIMC photo and your details with your NIMC record, and decides whether the check passes. If it does not pass, you can ask for a person to review it (Request manual review in the app), give your side and challenge the result (NDPA s.37). We do not make any other decision about you by automated means alone that has legal or similarly significant effects.',
      ],
    },
    {
      heading: '5. Who we share it with',
      body: [
        'Other users, only as a transaction needs — for example your name, photo and rating are shown to an agent when you book an inspection, and a landlord sees an application you send.',
        'Service providers (data processors) that act only on our instructions, under written contracts that require them to protect your data (NDPA s.29): payments (Paystack), identity verification with NIMC (BytID, and ninja.ng as a backup), database and sign-in (Supabase), file storage (Bunny.net), servers (Render), email (Resend), SMS (Sendchamp) and push notifications (Expo). Google, if you choose Google sign-in.',
        'Financial partners for RentKeepa: a savings partner that holds or processes your savings, and — only if you ask to explore rent financing and give your explicit consent — a lender, who receives the savings information shown to you before you agree. Your savings history is not presented as a credit score.',
        'Authorities and courts, where the law requires it, and others when needed to protect someone from harm or fraud.',
        'A buyer or successor if RentCreeb’s business is sold or merged, under this same policy.',
        'We never sell your personal data.',
      ],
    },
    {
      heading: '6. Transfers outside Nigeria',
      body: [
        'Some of our providers store or process data outside Nigeria, for example in the European Union or the United States. We transfer personal data abroad only where the NDPA allows it (s.41–43): to countries or under contractual safeguards that give adequate protection, or where a transfer is needed to perform our contract with you. You can ask us for details of the safeguards we use.',
      ],
    },
    {
      heading: '7. How long we keep it',
      body: [
        'Account and activity data: while your account is open. When you delete your account we immediately anonymise your profile, delete your identity photos and NIMC record, payout bank details, uploaded documents, saved searches and notifications, and stop all marketing.',
        'Identity checks: uploaded ID documents and manual-review selfies are deleted 30 days after the check. Your NIMC record and face-check photos are kept while your account is open, so we can show your verification and investigate fraud, and deleted when you close it.',
        'Payment, wallet and transaction records: at least six years after the transaction, as Nigerian company and tax law requires, even after the account is closed (under the anonymised profile).',
        'Records other people rely on — completed tenancies, bookings, reviews and messages you sent them — stay with the anonymised profile, so their history is not broken.',
        'Website analytics: up to 400 days. One-time sign-in codes: deleted a day after they expire.',
      ],
    },
    {
      heading: '8. Your rights',
      body: [
        'Under the NDPA (s.34–38) you can: be told how we use your data; get a copy of it (Settings → Privacy Settings → Request My Data emails it to you as a file you can move to another service, and rentcreeb.com → Dashboard → Privacy & data lets you download it); correct it (edit your profile, or ask us); have it deleted (Settings → Privacy Settings → Delete Account, or ask us); restrict or object to processing, including all direct marketing; withdraw consent at any time (Settings → Privacy Settings → Cookie & Tracking Preferences); and not be subject to a purely automated decision (see section 4).',
        'Exercising your rights is free. We may ask you to confirm who you are first, and we reply within 30 days at the latest.',
        'If you are unhappy with how we handle your data, please tell us first so we can put it right. You also have the right to complain to the Nigeria Data Protection Commission (NDPC) at ndpc.gov.ng.',
      ],
    },
    {
      heading: '9. Security and breaches',
      body: [
        'Data is encrypted in transit, our database is encrypted at rest, sign-in tokens are kept in your phone’s secure storage, passwords are hashed, identity photos are stored privately and shown only through short-lived links, and access to personal data inside RentCreeb is limited to staff who need it, with admin actions logged.',
        'If a breach of your personal data is likely to put your rights at risk, we will report it to the NDPC within 72 hours of becoming aware of it and tell you without undue delay, in plain language, with what happened and what you can do (NDPA s.40).',
      ],
    },
    {
      heading: '10. Cookies and similar technologies',
      body: [
        'The app and website use strictly necessary storage to keep you signed in, secure payments and remember settings. Analytics, personalisation and marketing are used only if you say yes — the app asks once and the website shows a banner, with "Only essential" as easy to choose as "Accept all". You can change your choice any time.',
      ],
    },
    {
      heading: '11. Children',
      body: ['RentCreeb is only for people aged 18 or over. We do not knowingly collect data from anyone under 18, and an identity check confirms age; if we learn we hold a child’s data we delete it (NDPA s.31).'],
    },
    {
      heading: '12. Changes to this policy',
      body: ['If we make significant changes we will tell you in the app before they take effect. The date at the top shows when it was last updated.'],
    },
  ],
};

/** Consent categories shown in Cookie Preferences. `essential` is locked on. */
export const COOKIE_CATEGORIES = [
  {
    key: 'essential', title: 'Strictly necessary', locked: true, icon: 'lock-closed-outline',
    body: 'Keep you signed in, secure your payments and remember your app settings. RentCreeb cannot work without these.',
  },
  {
    key: 'analytics', title: 'Analytics', locked: false, icon: 'bar-chart-outline',
    body: 'Anonymous usage, page-visit, performance and error data that help us find bugs and improve the app and website. Collected by RentCreeb itself (no third-party trackers, no IP addresses stored); turning this off, or turning on Do Not Track / Global Privacy Control in your browser, stops it.',
  },
  {
    key: 'personalisation', title: 'Personalisation', locked: false, icon: 'sparkles-outline',
    body: 'Use your searches and saved properties to suggest homes and artisans you are more likely to want.',
  },
  {
    key: 'marketing', title: 'Marketing', locked: false, icon: 'megaphone-outline',
    body: 'Promotional offers and partner deals, and measuring how well our campaigns work.',
  },
] as const;

export type FaqItem = { q: string; a: string };
export type FaqGroup = { title: string; icon: string; items: FaqItem[] };

export const FAQ: FaqGroup[] = [
  {
    title: 'Getting started', icon: 'rocket-outline',
    items: [
      { q: 'Why do I need to verify my identity?', a: 'Verification (NIN + selfie) keeps scammers off RentCreeb. Verified users get a badge, and some actions — like booking inspections, listing properties or receiving payouts — need it. Go to Settings → Identity Verification.' },
      { q: 'Can I change my account type?', a: 'Your role (tenant, landlord, agent, artisan…) is set during sign-up and can’t be changed afterwards. If you need a different role, contact support and we will help.' },
      { q: 'How do I update my phone number or email?', a: 'Open Settings → Personal Information. Changing your phone number requires a new OTP.' },
    ],
  },
  {
    title: 'Inspections & bookings', icon: 'calendar-outline',
    items: [
      { q: 'How does booking an inspection work?', a: 'Pick a date and time on the property page and pay the inspection fee. Your money is held safely until the inspection happens. At the property, share your booking OTP with the agent to confirm you attended.' },
      { q: 'When should I share my inspection OTP?', a: 'Only when you are physically at the property with the agent. Never share it over the phone or by message before you arrive.' },
      { q: 'Can I cancel or reschedule?', a: 'Yes, from My Bookings. Cancelling within the free-cancellation window is free; after that a small charge applies, shown before you confirm.' },
      { q: 'The agent didn’t show up. What now?', a: 'Open the booking and tap “Report agent”. We investigate every report and refund you if the agent was at fault.' },
    ],
  },
  {
    title: 'Payments & wallet', icon: 'wallet-outline',
    items: [
      { q: 'Is my money safe?', a: 'Payments go through Paystack, a licensed payment processor, and are held as protected payments until the service is delivered. RentCreeb never stores your card details.' },
      { q: 'How long do withdrawals take?', a: 'Withdrawals to your saved bank account are usually instant, but can take up to 24 hours depending on your bank.' },
      { q: 'Why was I charged a platform fee?', a: 'A small fee is deducted from payments to agents and artisans to cover payment protection, verification and support. It is always shown before you pay.' },
      { q: 'Which currencies are supported?', a: 'All payments on RentCreeb are in Nigerian Naira (₦).' },
    ],
  },
  {
    title: 'RentKeepa', icon: 'trending-up-outline',
    items: [
      { q: 'What is RentKeepa?', a: 'RentKeepa is RentCreeb’s rent savings and planning tool. Most people earn monthly but pay rent yearly; RentKeepa turns that large payment into a structured savings plan so you can prepare all year instead of scrambling when rent is due.' },
      { q: 'How do I start?', a: 'Create a rent goal: enter your rent, how often you pay it, your next rent date, anything you have already saved and any extras (moving costs, agency or legal fees, deposit, emergencies). RentKeepa works out your target, what is left and how much to save daily, weekly, monthly or on a custom schedule.' },
      { q: 'What if my income is irregular?', a: 'Choose Flexible and deposit any amount whenever you have money. RentKeepa shows how far you are from your target and suggests a monthly amount to stay on track.' },
      { q: 'What does “On track” or “Behind plan” mean?', a: 'RentKeepa compares what you have saved with where you should be by now to reach your target by your rent date, and how consistently you save. If you fall behind it tells you honestly and shows how much to save from now to catch up; you can raise your contribution, add a one-off deposit or adjust your goal.' },
      { q: 'Can I withdraw my savings?', a: 'Yes. Withdraw moves money from RentKeepa to your RentCreeb wallet, and from there you can send it to your bank. You can also pause your plan; your balance stays safe.' },
      { q: 'Can I pay rent with my savings?', a: 'Yes. When rent is due on a tenancy in RentCreeb, tap Pay Rent with RentKeepa to apply all or part of your balance.' },
      { q: 'Is RentKeepa a loan?', a: 'No. RentKeepa is a savings tool and RentCreeb is not a lender. In future, eligible savers may be able to explore rent financing from a licensed partner. The partner alone decides eligibility and terms, approval is never guaranteed, and we only share your savings information with them if you ask and consent.' },
    ],
  },
  {
    title: 'Maintenance & artisans', icon: 'construct-outline',
    items: [
      { q: 'How do I report a repair?', a: 'Tenants can raise a maintenance request from the Maintenance screen with photos. Your landlord reviews it and can assign a vetted artisan.' },
      { q: 'How are artisans vetted?', a: 'Artisans verify their identity, provide references and are rated after every job. Payment is only released when the landlord approves the completed work.' },
    ],
  },
  {
    title: 'Safety & account', icon: 'shield-checkmark-outline',
    items: [
      { q: 'Someone asked me to pay outside the app', a: 'Don’t. It is the most common scam. Payments outside RentCreeb aren’t protected. Report the user from the chat or booking, or contact support.' },
      { q: 'How do I delete my account?', a: 'Settings → Delete Account. You will need to withdraw any wallet balance and finish or cancel upcoming inspections first.' },
      { q: 'How do I get a copy of my data?', a: 'Settings → Privacy Settings → Request my data. We will email you a copy within 30 days.' },
    ],
  },
];
