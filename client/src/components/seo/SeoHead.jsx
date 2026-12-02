import { Helmet } from 'react-helmet-async';

const SITE_URL = (
  import.meta.env.VITE_SITE_URL || 'https://motobondindustries.com'
).replace(/\/$/, '');
const GA_ID = import.meta.env.VITE_GA_MEASUREMENT_ID || '';
const GSC_TOKEN = import.meta.env.VITE_GSC_VERIFICATION || '';

const ORGANIZATION_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'Motobond Industries',
  url: SITE_URL,
  logo: `${SITE_URL}/images/motobond-hero.webp`,
  description:
    'Motobond Industries is an automotive adhesive tape supplier serving Tier 1 and Tier 2 automotive OEM suppliers with double-sided foam, VHB, PET, masking, protective film, reflective, branding, and wire harness tapes.',
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Plot A-28, Chakan MIDC Industrial Area Phase II',
    addressLocality: 'Pune',
    addressRegion: 'Maharashtra',
    postalCode: '410501',
    addressCountry: 'IN',
  },
  contactPoint: {
    '@type': 'ContactPoint',
    telephone: '+91-20-6789-4100',
    contactType: 'sales',
    email: 'sales@motobondindustries.com',
  },
};

export default function SeoHead({
  title = 'Motobond Industries | Automotive Adhesive Tape Supplier for Tier 1 & Tier 2 OEMs',
  description = 'Motobond Industries supplies engineered VHB, double-sided foam, masking, PET, protective film, reflective, and wire harness adhesive tapes to Tier 1 and Tier 2 automotive manufacturers.',
  path = '/',
  noIndex = false,
  includeOrgSchema = false,
}) {
  const canonicalUrl = `${SITE_URL}${path === '/' ? '' : path}`;
  const ogImage = `${SITE_URL}/images/motobond-hero.webp`;

  return (
    <Helmet>
      <html lang="en" />
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={canonicalUrl} />

      {noIndex && <meta name="robots" content="noindex, nofollow" />}

      {GSC_TOKEN && (
        <meta name="google-site-verification" content={GSC_TOKEN} />
      )}

      {/* Open Graph */}
      <meta property="og:type" content="website" />
      <meta property="og:site_name" content="Motobond Industries" />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:image" content={ogImage} />

      {/* Twitter Card */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImage} />

      {/* Google Analytics (gtag) placeholder via env */}
      {GA_ID && GA_ID !== 'G-XXXXXXXXXX' && (
        <script
          async
          src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
        />
      )}
      {GA_ID && (
        <script>{`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', '${GA_ID}');
        `}</script>
      )}

      {/* JSON-LD Organization Schema */}
      {includeOrgSchema && (
        <script type="application/ld+json">
          {JSON.stringify(ORGANIZATION_SCHEMA)}
        </script>
      )}
    </Helmet>
  );
}
