import { Link } from 'react-router-dom';
import '../phase2.css';

export default function Terms() {
  return (
    <main className="wrap">
      <Link to="/register">Back to sign up</Link>
      <h1>ServiceBridge Terms &amp; Conditions</h1>
      <p className="card">By creating an account or using ServiceBridge, you agree to the terms below governing service requests, quotations, bookings, payments, and platform conduct.</p>

      <section className="card">
        <h2>1. About ServiceBridge</h2>
        <p>ServiceBridge is a local home-services marketplace that connects customers with nearby service professionals across categories such as plumbing, electrical, carpentry, painting, AC repair, home cleaning, and appliance repair. ServiceBridge provides the discovery, quotation, booking, and payment workflow; services are performed by independent professionals.</p>
      </section>

      <section className="card">
        <h2>2. Accounts, verification &amp; security</h2>
        <ul>
          <li>You must register with an accurate name, valid email address, and active 10-digit mobile number. Login is protected by password and one-time passcode (OTP) verification via email or SMS.</li>
          <li>Service professionals must complete profile, Aadhaar check, live camera photo, and live video verification review by an administrator before submitting quotations.</li>
          <li>For privacy and security, full Aadhaar numbers are never stored in plain text—only the last four digits and a one-way cryptographic fingerprint are retained for duplicate prevention.</li>
        </ul>
      </section>

      <section className="card">
        <h2>3. Requests, quotations &amp; OTP-verified bookings</h2>
        <ul>
          <li>Customers submit categorized requests with a description, preferred date/time, urgency, and service address. Exact customer addresses are withheld from professionals until a quotation is accepted.</li>
          <li>Accepting a quotation creates a confirmed booking at the quoted price and time slot.</li>
          <li>Both arrival (work start) and job completion are verified using 6-digit OTPs sent to the customer and entered by the professional.</li>
        </ul>
      </section>

      <section className="card">
        <h2>4. Payments, commission, refunds &amp; payouts</h2>
        <ul>
          <li>Payments are made in INR through Razorpay after a booking is marked completed.</li>
          <li>ServiceBridge deducts the applicable service category commission (default 15%, configured per category) from the booking amount and credits the remaining net share to the professional’s payout ledger.</li>
          <li>Customers may request a refund on paid bookings for administrator review. Approved refunds are issued via Razorpay, provided the corresponding professional payout has not already been settled.</li>
        </ul>
      </section>

      <section className="card">
        <h2>5. Customer referral program</h2>
        <ul>
          <li>Customers may invite new customers using their unique referral code at registration. Professional accounts are not eligible for referrals.</li>
          <li>A ₹100 referral reward is credited after the invited customer completes and pays for their first booking.</li>
          <li>Self-referrals, duplicate accounts, or abuse of the program are prohibited. If the qualifying booking is refunded, the referral reward is reversed.</li>
        </ul>
      </section>

      <section className="card">
        <h2>6. Reviews, complaints &amp; acceptable use</h2>
        <p>Customers may rate and review professionals after a booking is completed. Either party may file a complaint on a booking for administrator investigation. You agree not to submit false details, impersonate others, bypass platform safety checks, or use ServiceBridge for unsafe or unlawful activities. Accounts that violate these terms may be suspended or removed.</p>
      </section>
    </main>
  );
}
