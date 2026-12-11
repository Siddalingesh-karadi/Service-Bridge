import { ServiceItem } from './serviceItem.model.js';

const DEFAULT_ITEMS = [
  { categorySlug: 'ac-repair', name: 'AC Service & Repair', price: 599, etaLabel: '44 mins' },
  { categorySlug: 'ac-repair', name: 'AC Gas Refill & Leak Check', price: 1999, etaLabel: '60 mins' },
  { categorySlug: 'ac-repair', name: 'AC Installation & Uninstallation', price: 1499, etaLabel: '90 mins' },
  { categorySlug: 'appliance-repair', name: 'Washing Machine Repair', price: 499, etaLabel: '44 mins' },
  { categorySlug: 'appliance-repair', name: 'Refrigerator Repair', price: 499, etaLabel: '44 mins' },
  { categorySlug: 'appliance-repair', name: 'Television Repair', price: 599, etaLabel: '45 mins' },
  { categorySlug: 'appliance-repair', name: 'Air Purifier Service', price: 399, etaLabel: '40 mins' },
  { categorySlug: 'plumbing', name: 'Tap, Mixer & Flush Repair', price: 249, etaLabel: '30 mins' },
  { categorySlug: 'plumbing', name: 'Pipe Leakage & Drain Unclogging', price: 399, etaLabel: '45 mins' },
  { categorySlug: 'plumbing', name: 'Water Tank & Motor Service', price: 699, etaLabel: '60 mins' },
  { categorySlug: 'electrical', name: 'Fan & Switchboard Repair', price: 249, etaLabel: '30 mins' },
  { categorySlug: 'electrical', name: 'MCB & Wiring Inspection', price: 499, etaLabel: '45 mins' },
  { categorySlug: 'electrical', name: 'Inverter & Appliance Point Setup', price: 599, etaLabel: '60 mins' },
  { categorySlug: 'carpentry', name: 'Door Lock & Hinge Repair', price: 299, etaLabel: '40 mins' },
  { categorySlug: 'carpentry', name: 'Furniture Assembly & Repair', price: 499, etaLabel: '60 mins' },
  { categorySlug: 'carpentry', name: 'Wardrobe & Cabinet Alignment', price: 599, etaLabel: '60 mins' },
  { categorySlug: 'painting', name: 'Room & Wall Touch-up', price: 1499, etaLabel: '120 mins' },
  { categorySlug: 'painting', name: 'Waterproofing & Crack Filling', price: 1299, etaLabel: '90 mins' },
  { categorySlug: 'home-cleaning', name: 'Bathroom Deep Cleaning', price: 499, etaLabel: '60 mins' },
  { categorySlug: 'home-cleaning', name: 'Kitchen Deep Cleaning', price: 899, etaLabel: '90 mins' },
  { categorySlug: 'home-cleaning', name: 'Sofa & Carpet Shampooing', price: 699, etaLabel: '60 mins' },
];

let seeded = false;
export async function ensureDefaultServiceItems() {
  if (seeded) return;
  const count = await ServiceItem.countDocuments();
  if (count === 0) {
    await ServiceItem.insertMany(DEFAULT_ITEMS);
  }
  seeded = true;
}
