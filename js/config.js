/*
 * Tow Rig Planner — site settings. This is the one file to edit when setting up accounts and payments.
 * Everything here is safe to publish: the Supabase "anon" key is designed to be public (row-level security protects the
 * data), and Lemon Squeezy checkout links and IDs are public too. Never put a secret / service-role key here.
 * See README.md, "Accounts and plans", for the setup steps.
 */
window.TOWRIG_CONFIG = {
  // Supabase (sign-in, profile, cloud backup). Project Settings → API: "Project URL" and the "anon public" key.
  // Leave blank to run with a local, on-device profile only.
  supabaseUrl: '',
  supabaseAnonKey: '',
  googleSignIn: false,        // true once Google is enabled under Authentication → Providers in Supabase

  // Lemon Squeezy (one-time Pro and Enterprise licenses). Create one product per plan with "Generate license keys" on.
  lemonSqueezy: {
    storeId: null,            // your store's numeric ID: keys from any other store are rejected
    proCheckoutUrl: '',       // the product's "Share" / checkout link, e.g. https://yourstore.lemonsqueezy.com/buy/…
    enterpriseCheckoutUrl: '',
    proProductIds: [],        // product (or variant) IDs that unlock Pro …
    enterpriseProductIds: [], // … and Enterprise; if left empty, a product name containing "Enterprise" means Enterprise
  },

  // Plan limits. false = preview: every feature stays unlocked and the plans are only shown (badges, account page).
  enforcePlans: false,
  freeLimits: { savedTrailers: 3, scaleTickets: 3 },

  // Shown on the account page for help and Enterprise enquiries (leave blank to hide).
  supportEmail: '',
};
