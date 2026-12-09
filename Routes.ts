const Routes = {
  home: '/',
  login: '/signin',
  signup: '/signup',
  resetPassword: '/reset/password',

  // Static pages
  aboutUs: '/about',
  contact: '/contact',
  services: '/services',
  faq: '/faq',
  blog: '/blog?status=coming-soon',
  careers: '/careers',
  inspection: '/for-rent', // inspections are booked from a listing
  terms: '/terms',
  privacy: '/privacy',
  legal: '/legal',

  // Listings
  buy: '/for-sale',
  rent: '/for-rent',
  shortLet: '/stays',
  newHomes: '/new-homes?status=coming-soon',
  luxury: '/luxury-homes?status=coming-soon',
  commercial: '/commercial?status=coming-soon',
  land: '/land?status=coming-soon',
  neighborhoods: '/neighborhoods?status=coming-soon',
  agents: '/agents',
  mortgage: '/mortgage?status=coming-soon',
  calculator: '/mortgage/calculator?status=coming-soon',
  map: "/map",
  gallery: '/gallery',
  rentkeepa: '/rentkeepa',
  appDemo: '/app-demo',
  mobileApp: '/mobile-app',
  oldHome: '/home', // previous homepage (search, featured listings)

  // Dashboard
  dashboard: {
        home: '/dashboard',
        'account management' : {
            'account information': '/dashboard/account',
            verification: '/dashboard/account/verification',
            'social profile': '/dashboard/account/socials',
            'password': '/dashboard/account/password',
        },
        'professional tools' : {
            'professional details': '/dashboard/tools/details',
            'my properties': '/dashboard/tools/properties',
            'add new properties': '/dashboard/tools/add-new',
            'my plan': '/dashboard/tools/plan',
        },
        engagement: {
            transactions: '/dashboard/engagement/transactions',
            message: '/dashboard/engagement/message',
            reviews: '/dashboard/engagement/reviews',
            favourites: '/dashboard/engagement/favourites',
            rentkeepa: '/dashboard/engagement/rentkeepa',
        },
        settings: {
            'alarm & nofitications': '/dashboard/settings/notifications',
        }
        
    }
};

export default Routes;
