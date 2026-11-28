/**
 * Terms of Service, Privacy Policy and cookie categories, word for word from the mobile app (app/src/lib/legal.ts).
 * The website and the app must show the same legal text: when the app copy changes, copy it here too
 * (and bump the `updated` dates there first).
 */

export type LegalSection = { heading: string; body: string[] };
export type LegalDoc = { title: string; updated: string; intro: string; sections: LegalSection[] };

export const SUPPORT_HOURS = 'Mon – Sat, 8am – 8pm WAT';

export const TERMS: LegalDoc = {
  title: 'Terms of Service',
  updated: '14 November 2026',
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
      heading: '4. Payments, escrow and fees',
      body: [
        'Payments are processed by our licensed payment partner (Paystack). Card and bank details are handled by them and never stored by RentCreeb.',
        'Where a payment is held in escrow, we release it to the recipient once the agreed condition is met (for example, a confirmed inspection or an approved repair), minus the platform fee displayed before you pay.',
        'All prices and payments on RentCreeb are in Nigerian Naira (₦). Refunds, where due, are returned to your RentCreeb wallet or original payment method.',
        'You must never ask for, make or accept payment outside RentCreeb for a transaction that started on RentCreeb. Doing so removes our protection and may lead to account suspension.',
      ],
    },
    {
      heading: '5. RentKeepa',
      body: [
        'RentKeepa lets tenants set aside money towards rent on a schedule. Savings are held for you and can be applied to rent or withdrawn under the rules shown in the RentKeepa screen. RentKeepa is not a deposit account or investment product and does not earn interest unless clearly stated.',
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
  updated: '14 November 2026',
  intro:
    'This policy explains what personal data RentCreeb collects, why we collect it, and the choices you have. We process personal data in line with the Nigeria Data Protection Act 2023.',
  sections: [
    {
      heading: 'What we collect',
      body: [
        'Account details: name, email address, phone number, role, profile photo, bio, username, gender and date of birth if you add them.',
        'Verification data: NIN and a selfie, used only to confirm your identity through our verification partner.',
        'Activity: listings, bookings, messages, reviews, maintenance requests, and payment records (amount, reference, status). We do not store card numbers.',
        'Device data: app version, device type, push-notification token, and — only when you allow it — your location, camera and photos.',
      ],
    },
    {
      heading: 'How we use it',
      body: [
        'To run your account and the services you ask for, such as bookings, payments, escrow and RentKeepa.',
        'To keep RentCreeb safe: verifying identities, preventing fraud and scams, and investigating reports.',
        'To send you notifications you have chosen in Notification Settings.',
        'With your consent, to understand how the app is used (analytics), personalise property suggestions, and send promotional offers. You can change these choices any time in Cookie Preferences.',
      ],
    },
    {
      heading: 'Who we share it with',
      body: [
        'Other users, as needed for a transaction — for example your name and rating are shown to an agent when you book an inspection.',
        'Service providers who act on our instructions: payment processing (Paystack), identity verification, cloud hosting and storage, email and SMS delivery.',
        'Authorities, where the law requires it or to protect users from harm.',
        'We never sell your personal data.',
      ],
    },
    {
      heading: 'How long we keep it',
      body: [
        'We keep your data while your account is active. When you delete your account we anonymise your profile straight away, but keep payment and transaction records for as long as financial regulations require.',
      ],
    },
    {
      heading: 'Your rights',
      body: [
        'You can access, correct or delete your data, object to or restrict certain processing, withdraw consent, and request a copy of your data. Use Settings → Privacy Settings → Request my data, or contact support.',
        'If you are unhappy with how we handle your data, you can complain to the Nigeria Data Protection Commission (NDPC).',
      ],
    },
    {
      heading: 'Security',
      body: [
        'Data is encrypted in transit, sign-in tokens are kept in your phone’s secure storage, and access to personal data inside RentCreeb is limited to staff who need it.',
      ],
    },
    {
      heading: 'Children',
      body: ['RentCreeb is not intended for anyone under 18 and we do not knowingly collect their data.'],
    },
    {
      heading: 'Changes to this policy',
      body: ['If we make significant changes we will tell you in the app. The date at the top shows when it was last updated.'],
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
    body: 'Anonymous usage and crash data that help us find bugs and improve the app.',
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
