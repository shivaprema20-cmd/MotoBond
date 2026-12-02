import { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Layers,
  ArrowRight,
  ChevronRight,
  Send,
  CheckCircle2,
  Phone,
  Mail,
  MapPin,
  Factory,
  Shield,
  Ruler,
  Zap,
  Boxes,
  Truck,
  Award,
  Clock,
  Users,
  Target,
  Scissors,
  Menu,
  X,
} from 'lucide-react';
import SeoHead from '../components/seo/SeoHead';
import { submitEnquiry } from '../api/inventoryApi';
import { extractErrorMessage } from '../api/client';

const TAPE_CATEGORIES = [
  {
    name: 'Double-Sided Foam',
    slug: 'double-sided-foam',
    img: '/images/tape-double-sided.webp',
    desc: 'PE, PU, and acrylic foam tapes for trim, emblem, and moulding mounting on body panels.',
  },
  {
    name: 'VHB Structural',
    slug: 'vhb-structural',
    img: '/images/tape-vhb.webp',
    desc: 'High-bond acrylic VHB tapes replacing mechanical fasteners on cladding, roof rails, and spoilers.',
  },
  {
    name: 'Automotive Masking',
    slug: 'automotive-masking',
    img: '/images/tape-masking.webp',
    desc: 'High-temp and fine-line masking for two-tone paint, e-coat ovens, and refinish applications.',
  },
  {
    name: 'PET Film',
    slug: 'pet-film',
    img: '/images/tape-pet.webp',
    desc: 'Polyester carrier tapes for insulation, nameplate bonding, and powder-coat masking in EV battery packs.',
  },
  {
    name: 'Protective Film',
    slug: 'protective-film',
    img: '/images/tape-protective.webp',
    desc: 'Transit scratch guards and anti-chip films for bumpers, door sills, headlamps, and piano-black interiors.',
  },
  {
    name: 'Reflective Tape',
    slug: 'reflective-tape',
    img: '/images/tape-reflective.webp',
    desc: 'ECE-104 and AIS-090 conspicuity tapes for commercial vehicles, trailers, and tanker contour marking.',
  },
  {
    name: 'Branding & Graphics',
    slug: 'branding-graphics',
    img: '/images/tape-branding.webp',
    desc: 'Cast vinyl, pillar blackout, metallic decal, and fleet livery overlaminate tapes for OEM graphics.',
  },
  {
    name: 'Wire Harness & Cloth',
    slug: 'wire-harness-cloth',
    img: '/images/tape-harness.webp',
    desc: 'PET fleece, engine-bay cloth, and high-dielectric harness wrapping tapes for cabin and EV HV looms.',
  },
];

const INDUSTRIES = [
  {
    title: 'Tier 1 Automotive Suppliers',
    img: '/images/industry-tier1.webp',
    points: [
      'Body-in-white trim & moulding assembly lines',
      'Paint shop masking and two-tone programs',
      'Structural bonding for aluminium & composite closures',
      'Wire harness wrapping and NVH damping',
    ],
  },
  {
    title: 'Tier 2 Component Manufacturers',
    img: '/images/industry-tier1.webp',
    points: [
      'Lighting module lens and bezel bonding',
      'HVAC duct sealing and insulation',
      'Sensor, camera, and ADAS housing assembly',
      'EV battery module insulation and thermal barriers',
    ],
  },
  {
    title: 'OEM Branding & Stickering',
    img: '/images/industry-oem.webp',
    points: [
      'Emblem and nameplate mounting to body panels',
      'Pillar blackout and chrome-delete accent films',
      'Fleet livery and commercial vehicle graphics',
      'Conspicuity marking for regulatory compliance',
    ],
  },
];

const CAPABILITIES = [
  {
    icon: Scissors,
    title: 'Precision Slitting & Converting',
    desc: 'Log-to-slit conversion from 6 mm to 300 mm widths, with ±0.5 mm tolerance on servo-guided lines.',
  },
  {
    icon: Factory,
    title: 'Die-Cut & Kiss-Cut Parts',
    desc: 'Rotary and flatbed die-cutting for shaped gaskets, pads, and liner-retained kiss-cut components.',
  },
  {
    icon: Truck,
    title: 'JIT Kanban Delivery',
    desc: 'Consignment stocking, weekly call-off, and same-day dispatch from MIDC-adjacent warehousing.',
  },
  {
    icon: Shield,
    title: 'Incoming Quality Lab',
    desc: 'Peel adhesion, holding power, and thickness testing per ASTM D-3330, D-3654, and D-3652 standards.',
  },
  {
    icon: Award,
    title: 'OEM Homologation Support',
    desc: 'Full TDS, SDS, and test certificate packs aligned to customer PPAP and ISIR requirements.',
  },
  {
    icon: Clock,
    title: '20+ Years Automotive Experience',
    desc: "Serving India's leading Tier 1 integrators since 2004 with zero line-stoppage delivery record.",
  },
];

const STATS = [
  { value: '200+', label: 'Tape SKUs in catalogue' },
  { value: '12', label: 'Specialist tape suppliers' },
  { value: '800+', label: 'Rolls dispatched monthly' },
  { value: '99.7%', label: 'On-time delivery rate' },
];

export default function LandingPage() {
  const [mobileNav, setMobileNav] = useState(false);
  const contactRef = useRef(null);

  const [enquiryForm, setEnquiryForm] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    message: '',
  });
  const [enquiryErrors, setEnquiryErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  function scrollToContact() {
    contactRef.current?.scrollIntoView({ behavior: 'smooth' });
    setMobileNav(false);
  }

  function validateEnquiry() {
    const errs = {};
    if (enquiryForm.name.trim().length < 2) errs.name = 'Name is required.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(enquiryForm.email.trim()))
      errs.email = 'Valid email is required.';
    if (enquiryForm.phone.trim().length < 5) errs.phone = 'Phone is required.';
    if (enquiryForm.company.trim().length < 2)
      errs.company = 'Company name is required.';
    if (enquiryForm.message.trim().length < 10)
      errs.message = 'Please enter at least 10 characters.';
    setEnquiryErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleEnquirySubmit(e) {
    e.preventDefault();
    if (!validateEnquiry()) return;
    setSubmitting(true);
    try {
      await submitEnquiry(enquiryForm);
      setSubmitted(true);
      setEnquiryForm({ name: '', email: '', phone: '', company: '', message: '' });
    } catch (err) {
      setEnquiryErrors({ _api: extractErrorMessage(err) });
    } finally {
      setSubmitting(false);
    }
  }

  function InputField({ id, label, type = 'text', value, onChange, error, placeholder }) {
    return (
      <div>
        <label htmlFor={id} className="block text-sm font-medium text-slate-700 mb-1.5">
          {label} <span className="text-rose-500">*</span>
        </label>
        <input
          id={id}
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 focus-ring ${
            error ? 'border-rose-400' : 'border-slate-200 focus:border-blue-500'
          }`}
        />
        {error && <p className="text-xs text-rose-600 mt-1">{error}</p>}
      </div>
    );
  }

  return (
    <>
      <SeoHead
        title="Motobond Industries | Automotive Adhesive Tape Supplier for Tier 1 & Tier 2 OEMs"
        description="Motobond Industries supplies engineered VHB, double-sided foam, masking, PET, protective film, reflective, and wire harness adhesive tapes to Tier 1 and Tier 2 automotive manufacturers across India."
        path="/"
        includeOrgSchema
      />

      {/* ───── STICKY NAV ───── */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-slate-200 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-2.5 group" aria-label="Motobond Industries Home">
            <div className="h-9 w-9 rounded-lg bg-blue-600 flex items-center justify-center shadow-sm">
              <Layers className="h-5 w-5 text-white" />
            </div>
            <div>
              <span className="font-display text-sm font-bold text-slate-900 leading-tight block">
                Motobond Industries
              </span>
              <span className="text-[11px] text-slate-500 hidden sm:block">
                Automotive Adhesive Tapes
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-700" aria-label="Main navigation">
            <a href="#products" className="hover:text-blue-600 transition">Products</a>
            <a href="#industries" className="hover:text-blue-600 transition">Industries</a>
            <a href="#capabilities" className="hover:text-blue-600 transition">Capabilities</a>
            <button onClick={scrollToContact} className="hover:text-blue-600 transition">
              Contact
            </button>
            <span className="h-5 w-px bg-slate-200" />
            <Link to="/employee" className="text-slate-600 hover:text-blue-600 transition">
              Employee Portal
            </Link>
            <Link
              to="/admin"
              className="rounded-lg bg-slate-900 px-3.5 py-2 text-white hover:bg-slate-800 transition text-xs font-semibold"
            >
              Admin Portal
            </Link>
          </nav>

          <button
            type="button"
            onClick={() => setMobileNav((v) => !v)}
            aria-label="Toggle mobile menu"
            aria-expanded={mobileNav}
            className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
          >
            {mobileNav ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileNav && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 pb-5 pt-3 space-y-2">
            <a href="#products" onClick={() => setMobileNav(false)} className="block py-2 text-sm font-medium text-slate-700">Products</a>
            <a href="#industries" onClick={() => setMobileNav(false)} className="block py-2 text-sm font-medium text-slate-700">Industries</a>
            <a href="#capabilities" onClick={() => setMobileNav(false)} className="block py-2 text-sm font-medium text-slate-700">Capabilities</a>
            <button onClick={scrollToContact} className="block py-2 text-sm font-medium text-slate-700">Contact</button>
            <div className="pt-3 border-t border-slate-100 flex gap-3">
              <Link to="/employee" onClick={() => setMobileNav(false)} className="flex-1 text-center rounded-lg border border-slate-200 py-2 text-sm font-medium text-slate-700">Employee</Link>
              <Link to="/admin" onClick={() => setMobileNav(false)} className="flex-1 text-center rounded-lg bg-slate-900 py-2 text-sm font-semibold text-white">Admin</Link>
            </div>
          </div>
        )}
      </header>

      <main>
        {/* ───── HERO ───── */}
        <section className="relative bg-slate-950 text-white overflow-hidden">
          <img
            src="/images/motobond-hero.webp"
            alt="Motobond Industries automotive adhesive tape manufacturing facility"
            loading="eager"
            className="absolute inset-0 w-full h-full object-cover opacity-30"
            width={1920}
            height={800}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/70 to-slate-950/50" />
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 sm:py-32 lg:py-40">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full bg-blue-600/15 border border-blue-500/25 px-4 py-1.5 text-xs font-semibold text-blue-300 mb-6">
                <Factory className="h-3.5 w-3.5" />
                Automotive Adhesive Tape Specialist Since 2004
              </span>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1]">
                Engineered Bonding Solutions for{' '}
                <span className="text-blue-400">Automotive Excellence</span>
              </h1>
              <p className="mt-6 text-lg text-slate-300 leading-relaxed max-w-xl">
                Motobond Industries supplies precision-converted adhesive tapes to Tier 1 and Tier 2
                automotive OEM suppliers — from structural VHB bonding to wire harness wrapping,
                high-temp masking to transit protection films.
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                <button
                  onClick={scrollToContact}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-500 shadow-lg shadow-blue-600/25 transition focus-ring"
                >
                  Request a Quote
                  <ArrowRight className="h-4 w-4" />
                </button>
                <a
                  href="#products"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-500 px-6 py-3 text-sm font-semibold text-slate-200 hover:bg-slate-800 transition focus-ring"
                >
                  Explore Products
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* ───── STATS BAR ───── */}
        <section className="bg-slate-900 border-t border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-2 lg:grid-cols-4 gap-6">
            {STATS.map((stat) => (
              <div key={stat.label} className="text-center">
                <p className="text-3xl font-bold text-white tracking-tight">{stat.value}</p>
                <p className="mt-1 text-xs text-slate-400 uppercase tracking-wider font-medium">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* ───── COMPANY OVERVIEW ───── */}
        <section className="bg-white py-20 sm:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl mx-auto text-center">
              <span className="text-xs font-bold uppercase tracking-widest text-blue-600">
                About Motobond Industries
              </span>
              <h2 className="mt-3 font-display text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                India's Trusted Automotive Tape Partner
              </h2>
              <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed">
                Headquartered near Pune's automotive corridor, Motobond Industries is a specialist
                converter and distributor of industrial adhesive tapes purpose-built for the
                automotive assembly ecosystem. We serve Tier 1 system integrators and Tier 2
                component manufacturers with a 200+ SKU catalogue spanning eight critical tape
                categories — backed by in-house slitting, quality testing, and JIT kanban delivery
                from our MIDC-adjacent warehousing.
              </p>
              <div className="mt-10 grid grid-cols-2 md:grid-cols-4 gap-5">
                {[
                  { icon: Target, label: 'Zero Line Stoppages', sub: 'Delivery commitment' },
                  { icon: Ruler, label: '±0.5 mm Tolerance', sub: 'Slit width precision' },
                  { icon: Zap, label: 'Same-Day Dispatch', sub: 'Stocked items' },
                  { icon: Users, label: 'Dedicated Account Teams', sub: 'Per OEM programme' },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.label} className="rounded-xl border border-slate-100 bg-slate-50/50 p-4">
                      <Icon className="h-5 w-5 text-blue-600 mx-auto" />
                      <p className="mt-2 text-sm font-semibold text-slate-900">{item.label}</p>
                      <p className="text-xs text-slate-500">{item.sub}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* ───── PRODUCTS / TAPE CATEGORIES ───── */}
        <section id="products" className="bg-slate-50 py-20 sm:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-14">
              <span className="text-xs font-bold uppercase tracking-widest text-blue-600">
                Product Catalogue
              </span>
              <h2 className="mt-3 font-display text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                Automotive Adhesive Tape Families
              </h2>
              <p className="mt-4 text-base text-slate-600">
                Eight specialized tape categories engineered for the demanding thermal, chemical, and
                mechanical environments of vehicle assembly and finishing.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {TAPE_CATEGORIES.map((cat) => (
                <article
                  key={cat.slug}
                  className="group rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs hover:shadow-md transition"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-slate-100">
                    <img
                      src={cat.img}
                      alt={`${cat.name} automotive adhesive tape by Motobond Industries`}
                      loading="lazy"
                      width={640}
                      height={480}
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <div className="p-4">
                    <h3 className="font-display text-base font-bold text-slate-900">{cat.name}</h3>
                    <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{cat.desc}</p>
                    <button
                      onClick={scrollToContact}
                      className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
                    >
                      Enquire Now <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ───── INDUSTRIES SERVED ───── */}
        <section id="industries" className="bg-white py-20 sm:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-14">
              <span className="text-xs font-bold uppercase tracking-widest text-blue-600">
                Industries We Serve
              </span>
              <h2 className="mt-3 font-display text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                Embedded in India's Automotive Supply Chain
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {INDUSTRIES.map((ind) => (
                <article
                  key={ind.title}
                  className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs"
                >
                  <div className="aspect-video overflow-hidden bg-slate-100">
                    <img
                      src={ind.img}
                      alt={`${ind.title} — Motobond Industries`}
                      loading="lazy"
                      width={640}
                      height={480}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="p-5">
                    <h3 className="font-display text-lg font-bold text-slate-900">{ind.title}</h3>
                    <ul className="mt-3 space-y-2">
                      {ind.points.map((point) => (
                        <li key={point} className="flex items-start gap-2 text-sm text-slate-600">
                          <ChevronRight className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                          {point}
                        </li>
                      ))}
                    </ul>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ───── CAPABILITIES ───── */}
        <section id="capabilities" className="bg-slate-50 py-20 sm:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-14">
              <span className="text-xs font-bold uppercase tracking-widest text-blue-600">
                Why Motobond Industries
              </span>
              <h2 className="mt-3 font-display text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                Capabilities That Power Your Production Line
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {CAPABILITIES.map((cap) => {
                const Icon = cap.icon;
                return (
                  <div
                    key={cap.title}
                    className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs hover:shadow-sm transition"
                  >
                    <div className="h-10 w-10 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600 mb-4">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-base font-bold text-slate-900">{cap.title}</h3>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">{cap.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ───── CONTACT & ENQUIRY FORM ───── */}
        <section ref={contactRef} id="contact" className="bg-white py-20 sm:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16">
              {/* Left — Contact Info */}
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-blue-600">
                  Get In Touch
                </span>
                <h2 className="mt-3 font-display text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                  Partner with Motobond Industries
                </h2>
                <p className="mt-4 text-base text-slate-600 leading-relaxed">
                  Whether you need bulk supply of VHB structural tape, a custom slit width, or
                  technical datasheet support for your PPAP pack — our automotive-specialist team
                  is ready to help.
                </p>

                <div className="mt-8 space-y-5">
                  <div className="flex items-start gap-4">
                    <div className="h-10 w-10 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600 shrink-0">
                      <MapPin className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">Registered Office</p>
                      <p className="text-sm text-slate-600">
                        Plot A-28, Chakan MIDC Industrial Area Phase II,
                        <br />
                        Pune, Maharashtra 410501, India
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <div className="h-10 w-10 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600 shrink-0">
                      <Phone className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">Sales Hotline</p>
                      <p className="text-sm text-slate-600">+91-20-6789-4100</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <div className="h-10 w-10 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600 shrink-0">
                      <Mail className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">Email</p>
                      <p className="text-sm text-slate-600">sales@motobondindustries.com</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <div className="h-10 w-10 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600 shrink-0">
                      <Boxes className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">Warehouse</p>
                      <p className="text-sm text-slate-600">
                        Motobond Industries Bonded Warehouse,
                        <br />
                        Chakan MIDC Phase II, Gate 3
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right — Enquiry Form */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-6 sm:p-8 shadow-xs">
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Send an Enquiry
                </h3>
                <p className="text-sm text-slate-600 mt-1 mb-6">
                  Share your tape requirements and our team will respond within one business day.
                </p>

                {submitted ? (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-center">
                    <CheckCircle2 className="h-10 w-10 text-emerald-600 mx-auto" />
                    <h4 className="mt-3 text-base font-bold text-slate-900">
                      Thank You for Reaching Out
                    </h4>
                    <p className="mt-1.5 text-sm text-slate-600">
                      A Motobond Industries sales engineer will contact you shortly regarding
                      your adhesive tape enquiry.
                    </p>
                    <button
                      type="button"
                      onClick={() => setSubmitted(false)}
                      className="mt-4 text-sm font-semibold text-blue-600 hover:underline"
                    >
                      Submit Another Enquiry
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleEnquirySubmit} noValidate className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <InputField
                        id="enquiry-name"
                        label="Full Name"
                        value={enquiryForm.name}
                        onChange={(e) => {
                          setEnquiryForm((f) => ({ ...f, name: e.target.value }));
                          setEnquiryErrors((p) => ({ ...p, name: '' }));
                        }}
                        error={enquiryErrors.name}
                        placeholder="Arvind Krishnan"
                      />
                      <InputField
                        id="enquiry-company"
                        label="Company"
                        value={enquiryForm.company}
                        onChange={(e) => {
                          setEnquiryForm((f) => ({ ...f, company: e.target.value }));
                          setEnquiryErrors((p) => ({ ...p, company: '' }));
                        }}
                        error={enquiryErrors.company}
                        placeholder="Kalyani Mobility Components"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <InputField
                        id="enquiry-email"
                        label="Work Email"
                        type="email"
                        value={enquiryForm.email}
                        onChange={(e) => {
                          setEnquiryForm((f) => ({ ...f, email: e.target.value }));
                          setEnquiryErrors((p) => ({ ...p, email: '' }));
                        }}
                        error={enquiryErrors.email}
                        placeholder="arvind@tier1autotech.in"
                      />
                      <InputField
                        id="enquiry-phone"
                        label="Phone"
                        type="tel"
                        value={enquiryForm.phone}
                        onChange={(e) => {
                          setEnquiryForm((f) => ({ ...f, phone: e.target.value }));
                          setEnquiryErrors((p) => ({ ...p, phone: '' }));
                        }}
                        error={enquiryErrors.phone}
                        placeholder="+91-98400-11223"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="enquiry-message"
                        className="block text-sm font-medium text-slate-700 mb-1.5"
                      >
                        Your Tape Requirement <span className="text-rose-500">*</span>
                      </label>
                      <textarea
                        id="enquiry-message"
                        rows={4}
                        value={enquiryForm.message}
                        onChange={(e) => {
                          setEnquiryForm((f) => ({ ...f, message: e.target.value }));
                          setEnquiryErrors((p) => ({ ...p, message: '' }));
                        }}
                        placeholder="e.g. Need 19mm and 25mm grey VHB tape (1.1mm) for exterior cladding assembly. Monthly volume: ~50 rolls."
                        className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 focus-ring ${
                          enquiryErrors.message
                            ? 'border-rose-400'
                            : 'border-slate-200 focus:border-blue-500'
                        }`}
                      />
                      {enquiryErrors.message && (
                        <p className="text-xs text-rose-600 mt-1">{enquiryErrors.message}</p>
                      )}
                    </div>
                    {enquiryErrors._api && (
                      <p className="text-xs text-rose-600">{enquiryErrors._api}</p>
                    )}
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 transition focus-ring flex items-center justify-center gap-2"
                    >
                      <Send className="h-4 w-4" />
                      {submitting ? 'Sending Enquiry...' : 'Send Enquiry to Motobond Industries'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* ───── FOOTER ───── */}
      <footer className="bg-slate-950 text-slate-400 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="md:col-span-2">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="h-8 w-8 rounded-lg bg-blue-600 flex items-center justify-center">
                  <Layers className="h-4 w-4 text-white" />
                </div>
                <span className="font-display text-sm font-bold text-white">
                  Motobond Industries
                </span>
              </div>
              <p className="text-sm leading-relaxed max-w-md">
                Specialist converter and distributor of automotive adhesive tapes for Tier 1 and
                Tier 2 OEM suppliers. Precision slitting, die-cutting, and JIT kanban delivery
                from our Pune MIDC facility.
              </p>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-widest text-slate-300 mb-4">
                Tape Categories
              </h4>
              <ul className="space-y-2 text-sm">
                {TAPE_CATEGORIES.slice(0, 5).map((cat) => (
                  <li key={cat.slug}>
                    <a href="#products" className="hover:text-white transition">
                      {cat.name}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-widest text-slate-300 mb-4">
                Quick Links
              </h4>
              <ul className="space-y-2 text-sm">
                <li>
                  <a href="#capabilities" className="hover:text-white transition">
                    Capabilities
                  </a>
                </li>
                <li>
                  <a href="#industries" className="hover:text-white transition">
                    Industries Served
                  </a>
                </li>
                <li>
                  <button onClick={scrollToContact} className="hover:text-white transition">
                    Contact & Enquiry
                  </button>
                </li>
                <li>
                  <Link to="/employee" className="hover:text-white transition">
                    Employee Portal
                  </Link>
                </li>
                <li>
                  <Link to="/admin" className="hover:text-white transition">
                    Admin Portal
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
            <p>© {new Date().getFullYear()} Motobond Industries. All rights reserved.</p>
            <p>
              Plot A-28, Chakan MIDC Phase II, Pune 410501 · +91-20-6789-4100 ·
              sales@motobondindustries.com
            </p>
          </div>
        </div>
      </footer>
    </>
  );
}
