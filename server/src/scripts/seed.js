import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { connectDB } from '../config/db.js';
import { Product } from '../models/Product.js';
import { Vendor } from '../models/Vendor.js';
import { Roll } from '../models/Roll.js';
import { Transaction } from '../models/Transaction.js';
import { Enquiry } from '../models/Enquiry.js';

const VENDORS_DATA = [
  {
    name: 'Shreeji Polymers & Adhesives Pvt Ltd',
    contactPerson: 'Rajesh Mehta',
    phone: '+91-20-2712-4410',
    email: 'supply@shreejipolymers.in',
    address: 'Plot B-14, Chakan MIDC Phase II, Pune, Maharashtra 410501',
    isActive: true,
  },
  {
    name: 'Apex Coating & Backing Systems',
    contactPerson: 'Suresh Subramanian',
    phone: '+91-44-2625-8830',
    email: 'orders@apexcoatings.co.in',
    address: 'No. 42, Ambattur Industrial Estate, Chennai, Tamil Nadu 600058',
    isActive: true,
  },
  {
    name: 'Kaveri Industrial Tapes Corp',
    contactPerson: 'Anitha Nair',
    phone: '+91-80-2839-5102',
    email: 'dispatch@kaveritapes.in',
    address: 'Peenya Industrial Area, Stage III, Bengaluru, Karnataka 560058',
    isActive: true,
  },
  {
    name: 'Deccan Acrylic Formulations',
    contactPerson: 'Vikram Deshmukh',
    phone: '+91-240-255-7741',
    email: 'sales@deccanacrylics.in',
    address: 'Waluj MIDC Sector E, Chhatrapati Sambhajinagar, Maharashtra 431136',
    isActive: true,
  },
  {
    name: 'NorthStar Silicone & Liner Co',
    contactPerson: 'Harpreet Gill',
    phone: '+91-124-419-3300',
    email: 'b2b@northstarliners.in',
    address: 'Plot 88, IMT Manesar Sector 7, Gurugram, Haryana 122050',
    isActive: true,
  },
  {
    name: 'Gujarat Foam Extrusions Ltd',
    contactPerson: 'Nirav Patel',
    phone: '+91-2717-244-910',
    email: 'procurement@gujaratfoam.in',
    address: 'Sanand GIDC Estate, Gate 2, Ahmedabad, Gujarat 382110',
    isActive: true,
  },
  {
    name: 'Vanguard Reflective Substrates',
    contactPerson: 'Deepak Kulkarni',
    phone: '+91-20-6640-1982',
    email: 'accounts@vanguardsubstrates.in',
    address: 'Bhosari MIDC Block S, Pimpri-Chinchwad, Maharashtra 411026',
    isActive: true,
  },
  {
    name: 'Hosur Precision Slitting Works',
    contactPerson: 'Karthik Venkataraman',
    phone: '+91-4344-276-450',
    email: 'ops@hosurslitting.in',
    address: 'SIPCOT Industrial Complex Phase I, Hosur, Tamil Nadu 635126',
    isActive: true,
  },
  {
    name: 'Narmada Technical Films Pvt Ltd',
    contactPerson: 'Pooja Sharma',
    phone: '+91-731-248-6612',
    email: 'films@narmadatech.in',
    address: 'Pithampur Industrial Area Sector 3, Dhar, Madhya Pradesh 454775',
    isActive: true,
  },
  {
    name: 'Eastern Elastomers & Bonding',
    contactPerson: 'Subhajit Roy',
    phone: '+91-33-2401-7329',
    email: 'supply@easternelastomers.in',
    address: 'Joka Industrial Park, Kolkata, West Bengal 700104',
    isActive: true,
  },
  {
    name: 'Trident Graphic Media Supplies',
    contactPerson: 'Meenakshi Iyer',
    phone: '+91-44-4208-9140',
    email: 'media@tridentgraphics.in',
    address: 'Guindy Industrial Estate, Chennai, Tamil Nadu 600032',
    isActive: true,
  },
  {
    name: 'Sahyadri Harness Fabrics Ltd',
    contactPerson: 'Prakash Joshi',
    phone: '+91-253-238-4015',
    email: 'sales@sahyadricloth.in',
    address: 'Satpur MIDC Road C, Nashik, Maharashtra 422007',
    isActive: true,
  },
];

const CATEGORY_SPECS = [
  {
    category: 'Double-Sided Foam',
    code: 'DS',
    prefixes: [
      'PE Foam Trim Mounting Tape',
      'Acrylic Foam Emblem Tape',
      'High-Tack PU Weatherstrip Foam',
      'Cross-Linked Bumper Moulding Foam',
      'NVH Acoustic Damping Foam Tape',
      'Mirror Housing Dual-Coat Foam',
    ],
    thicknesses: ['0.5 mm', '0.8 mm', '1.0 mm', '1.2 mm', '1.6 mm', '2.0 mm'],
    widths: [6, 9, 12, 15, 19, 25, 38, 50],
    lengths: [25, 33, 50, 66],
    basePrice: 18,
  },
  {
    category: 'Masking',
    code: 'MK',
    prefixes: [
      'High-Temp 140C Paint Booth Masking',
      'Fine-Line PVC Two-Tone Masking',
      'Crepe Auto Refinish Masking Tape',
      'UV-Resistant Exterior Trim Masking',
      'E-Coat Oven Bake Masking Tape',
      'Wheel Arch Contour Masking Tape',
    ],
    thicknesses: ['110 micron', '130 micron', '150 micron', '175 micron'],
    widths: [12, 18, 24, 30, 36, 48, 50, 72],
    lengths: [45, 50, 60, 100],
    basePrice: 8,
  },
  {
    category: 'PET',
    code: 'PT',
    prefixes: [
      'High-Shear Polyester Bonding Tape',
      'Green Silicone Powder-Coat PET Tape',
      'Optically Clear Instrument Cluster PET',
      'Battery Pack Insulation PET Film Tape',
      'Differential-Adhesive Silicone/Acrylic PET',
      'Laser-Diecut Nameplate Carrier PET',
    ],
    thicknesses: ['50 micron', '75 micron', '100 micron', '125 micron', '205 micron'],
    widths: [9, 12, 19, 25, 38, 50, 75, 100],
    lengths: [50, 66, 100, 150],
    basePrice: 14,
  },
  {
    category: 'VHB',
    code: 'VH',
    prefixes: [
      'Structural Acrylic VHB Cladding Tape',
      'Low-Surface-Energy LSE VHB Tape',
      'Clear Acrylic VHB Headlamp Bezel Tape',
      'Heavy-Duty Roof Rail Structural VHB',
      'Conformable Grey VHB Spoiler Tape',
      'Thermal-Shock Resistant EV Pack VHB',
    ],
    thicknesses: ['0.4 mm', '0.6 mm', '0.8 mm', '1.1 mm', '1.6 mm', '2.3 mm'],
    widths: [9, 12, 15, 19, 25, 30, 50],
    lengths: [33, 50, 66],
    basePrice: 42,
  },
  {
    category: 'Protective Film',
    code: 'PF',
    prefixes: [
      'Anti-Chip Transit Paint Protection Film',
      'Bumper Gloss Surface Guard Film',
      'Chrome Grille Peel-Off Transit Film',
      'Interior Piano-Black Scratch Guard',
      'Door Sill Scuff Transit Mask Film',
      'Headlamp Lens Assembly Transit Film',
    ],
    thicknesses: ['50 micron', '70 micron', '100 micron', '150 micron', '200 micron'],
    widths: [50, 75, 100, 150, 200, 300],
    lengths: [100, 150, 200],
    basePrice: 22,
  },
  {
    category: 'Reflective',
    code: 'RF',
    prefixes: [
      'ECE-104 Microprismatic Contour Tape',
      'AIS-090 Commercial Fleet Red Reflective',
      'High-Intensity White Conspicuity Tape',
      'Fluorescent Amber Hazard Chevron Tape',
      'Flexible Tanker Curve Reflective Strip',
      'OEM Tailgate Safety Reflector Tape',
    ],
    thicknesses: ['220 micron', '300 micron', '380 micron', '450 micron'],
    widths: [25, 50, 75, 100],
    lengths: [45.7, 50],
    basePrice: 55,
  },
  {
    category: 'Branding & Graphics',
    code: 'BG',
    prefixes: [
      'Cast Vinyl OEM Pinstripe Graphic Film',
      'Matte Black Pillar Blackout Tape',
      'Metallic Silver Decal Transfer Tape',
      'Carbon-Texture Trim Accent Film',
      'High-Tack Fleet Livery Overlaminate',
      'Pre-Mask Application Transfer Tape',
    ],
    thicknesses: ['60 micron', '80 micron', '100 micron', '120 micron'],
    widths: [12, 19, 25, 50, 100, 150],
    lengths: [50, 100],
    basePrice: 28,
  },
  {
    category: 'Wire Harness & Cloth',
    code: 'WH',
    prefixes: [
      'PET Fleece Cabin Noise Harness Tape',
      'Engine-Bay 150C Woven Cloth Harness',
      'Abrasion-Resistant PVC Loom Tape',
      'Flannel Anti-Rattle Dashboard Cloth',
      'Glass-Cloth Thermal Exhaust Shield Tape',
      'High-Dielectric EV Orange Harness Tape',
    ],
    thicknesses: ['150 micron', '220 micron', '260 micron', '300 micron'],
    widths: [9, 15, 19, 25, 38],
    lengths: [25, 33, 50],
    basePrice: 16,
  },
];

const BRANDS = [
  'Motobond Pro',
  'Motobond Ultra',
  'Motobond Shield',
  'Motobond Core',
  'Tesa Automotive',
  '3M AutoGrade',
  'Nitto Denko',
  'Avery Dennison',
];

const CUT_JOBS = [
  'Tier-1 Door Trim Line #4 - Batch A',
  'OEM Bumper Moulding Sub-Assembly',
  'EV Battery Pack Die-Cut Order #EV-209',
  'Chassis Wire Loom Slitting Run',
  'Paint Shop Pre-Masking Dispatch',
  'Tier-2 Exterior Emblem Kit #774',
  'Pillar Blackout Stamping Batch',
  'Fleet Conspicuity Kit Packaging',
];

function buildProducts() {
  const products = [];
  let skuCounter = 1;

  // 8 categories x 26 variants = 208 products
  for (const spec of CATEGORY_SPECS) {
    for (let i = 0; i < 26; i += 1) {
      const prefix = spec.prefixes[i % spec.prefixes.length];
      const widthMm = spec.widths[i % spec.widths.length];
      const thickness = spec.thicknesses[(i + 1) % spec.thicknesses.length];
      const standardRollLength = spec.lengths[i % spec.lengths.length];
      const brand = BRANDS[(skuCounter + i) % BRANDS.length];
      const sku = `MB-${spec.code}-${String(skuCounter).padStart(4, '0')}`;

      const widthFactor = Math.max(0.5, widthMm / 25);
      const purchasePrice = Number(
        (spec.basePrice * widthFactor * (0.85 + (i % 5) * 0.08)).toFixed(2)
      );
      const sellingPrice = Number((purchasePrice * 1.28).toFixed(2));
      const minStockLevel = standardRollLength * (i % 4 === 0 ? 4 : 3);

      products.push({
        name: `${prefix} ${widthMm}mm`,
        sku,
        category: spec.category,
        widthMm,
        thickness,
        brand,
        standardRollLength,
        purchasePrice,
        sellingPrice,
        minStockLevel,
        isActive: skuCounter <= 204, // Keep 4 deactivated products for realism
        rollSequence: 0,
      });

      skuCounter += 1;
    }
  }

  return products;
}

async function seed() {
  try {
    await connectDB(env.mongodbUri);
    console.log('Connected to MongoDB. Clearing existing Motobond Industries data...');

    await Promise.all([
      Transaction.deleteMany({}),
      Roll.deleteMany({}),
      Product.deleteMany({}),
      Vendor.deleteMany({}),
      Enquiry.deleteMany({}),
    ]);

    const vendors = await Vendor.insertMany(VENDORS_DATA);
    const productDefs = buildProducts();
    const products = await Product.insertMany(productDefs);

    const rollsToInsert = [];
    const txToInsert = [];
    const now = Date.now();

    for (let pIdx = 0; pIdx < products.length; pIdx += 1) {
      const product = products[pIdx];
      const isLowStockTarget = pIdx < 18 && product.isActive;
      const rollsPerProduct = isLowStockTarget ? (pIdx % 3 === 0 ? 1 : 2) : 3 + (pIdx % 3);

      let seq = 0;
      const primaryVendor = vendors[pIdx % vendors.length];
      const secondaryVendor = vendors[(pIdx + 4) % vendors.length];

      for (let r = 0; r < rollsPerProduct; r += 1) {
        seq += 1;
        const vendor = r % 2 === 0 ? primaryVendor : secondaryVendor;
        const rollId = `${product.sku}-${String(seq).padStart(4, '0')}`;
        const originalLength = product.standardRollLength;
        const daysAgo = (pIdx + r * 2) % 13;
        const receivedAt = new Date(now - (daysAgo + 1) * 86400000);
        const unitCostPerMetre = Number(
          (product.purchasePrice * (r % 2 === 0 ? 1 : 0.97)).toFixed(2)
        );
        const purchaseRef = `PO-MB-${202600 + pIdx + r}`;

        let remainingLength = originalLength;
        let status = 'AVAILABLE';

        // Low-stock targets: keep remaining metres small or partially cut
        if (isLowStockTarget) {
          remainingLength =
            pIdx % 3 === 0
              ? Number((originalLength * 0.2).toFixed(2))
              : Number((originalLength * 0.35).toFixed(2));
        } else if (r === 0 && pIdx % 2 === 0) {
          // Partially cut roll
          remainingLength = Number((originalLength * 0.65).toFixed(2));
        } else if (r === 1 && pIdx % 5 === 0) {
          // Consumed roll
          remainingLength = 0;
          status = 'CONSUMED';
        } else if (r === 2 && pIdx % 11 === 0) {
          // Damaged roll
          remainingLength = 0;
          status = 'DAMAGED';
        }

        const rollObjectId = new mongoose.Types.ObjectId();

        rollsToInsert.push({
          _id: rollObjectId,
          rollId,
          product: product._id,
          vendor: vendor._id,
          originalLength,
          remainingLength,
          unitCostPerMetre,
          status,
          receivedAt,
          purchaseRef,
        });

        // Receipt transaction
        txToInsert.push({
          type: 'RECEIPT',
          product: product._id,
          roll: rollObjectId,
          vendor: vendor._id,
          quantity: originalLength,
          lengthBefore: 0,
          lengthAfter: originalLength,
          note: `Received via ${purchaseRef}`,
          createdAt: receivedAt,
        });

        // Additional movement transactions for realism
        if (status === 'AVAILABLE' && remainingLength < originalLength) {
          const cutAmt = Number((originalLength - remainingLength).toFixed(2));
          txToInsert.push({
            type: 'CUT',
            product: product._id,
            roll: rollObjectId,
            vendor: vendor._id,
            quantity: cutAmt,
            lengthBefore: originalLength,
            lengthAfter: remainingLength,
            note: CUT_JOBS[(pIdx + r) % CUT_JOBS.length],
            createdAt: new Date(receivedAt.getTime() + 12 * 3600000),
          });
        } else if (status === 'CONSUMED') {
          const firstCut = Number((originalLength * 0.6).toFixed(2));
          const secondCut = Number((originalLength - firstCut).toFixed(2));
          txToInsert.push(
            {
              type: 'CUT',
              product: product._id,
              roll: rollObjectId,
              vendor: vendor._id,
              quantity: firstCut,
              lengthBefore: originalLength,
              lengthAfter: secondCut,
              note: CUT_JOBS[pIdx % CUT_JOBS.length],
              createdAt: new Date(receivedAt.getTime() + 6 * 3600000),
            },
            {
              type: 'CUT',
              product: product._id,
              roll: rollObjectId,
              vendor: vendor._id,
              quantity: secondCut,
              lengthBefore: secondCut,
              lengthAfter: 0,
              note: 'Final roll consumption on slitting line',
              createdAt: new Date(receivedAt.getTime() + 18 * 3600000),
            }
          );
        } else if (status === 'DAMAGED') {
          txToInsert.push({
            type: 'DAMAGE',
            product: product._id,
            roll: rollObjectId,
            vendor: vendor._id,
            quantity: originalLength,
            lengthBefore: originalLength,
            lengthAfter: 0,
            note: 'Edge telescoping & adhesive contamination during transit',
            createdAt: new Date(receivedAt.getTime() + 8 * 3600000),
          });
        }

        // Occasional audit adjustment on select rolls
        if (pIdx % 19 === 0 && r === 0 && status === 'AVAILABLE') {
          const adjusted = Number(Math.max(5, remainingLength - 2.5).toFixed(2));
          txToInsert.push({
            type: 'ADJUSTMENT',
            product: product._id,
            roll: rollObjectId,
            vendor: vendor._id,
            quantity: Number(Math.abs(remainingLength - adjusted).toFixed(2)),
            lengthBefore: remainingLength,
            lengthAfter: adjusted,
            note: 'Cycle count trim-loss reconciliation',
            createdAt: new Date(receivedAt.getTime() + 20 * 3600000),
          });
          rollsToInsert[rollsToInsert.length - 1].remainingLength = adjusted;
        }
      }

      await Product.updateOne(
        { _id: product._id },
        { $set: { rollSequence: seq } }
      );
    }

    await Roll.insertMany(rollsToInsert);
    await Transaction.insertMany(txToInsert);

    await Enquiry.insertMany([
      {
        name: 'Arvind Krishnan',
        email: 'arvind.k@tier1autotech.in',
        phone: '+91-98400-11223',
        company: 'Kalyani Mobility Components',
        message:
          'Looking for bulk monthly supply of 1.1mm grey VHB tape (19mm and 25mm widths) for exterior cladding assembly.',
      },
      {
        name: 'Neha Kulkarni',
        email: 'neha.kulkarni@bharatcockpit.com',
        phone: '+91-98220-77451',
        company: 'Bharat Cockpit Systems Pvt Ltd',
        message:
          'Need technical datasheets and MOQ pricing for PET fleece wire harness tapes rated for 125C cabin zones.',
      },
      {
        name: 'Sanjay Verma',
        email: 'sverma@induscoatings.in',
        phone: '+91-98112-33490',
        company: 'Indus OEM Paint & Graphics',
        message:
          'Requesting samples of 140C fine-line PVC masking tape for two-tone EV roof painting line.',
      },
    ]);

    console.log(
      `Seeded Motobond Industries successfully: ${products.length} products, ${vendors.length} vendors, ${rollsToInsert.length} rolls, ${txToInsert.length} transactions.`
    );
    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err);
    process.exit(1);
  }
}

seed();
