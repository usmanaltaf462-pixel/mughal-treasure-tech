import { createFileRoute } from '@tanstack/react-router'
import { PageShell } from '@/components/PageShell'

export const Route = createFileRoute('/_store/shipping-returns')({
  head: () => ({ meta: [{ title: 'Shipping & Returns | Mughal Treasure Tech' }, { name: 'description', content: 'Delivery in 2-5 working days all over Pakistan and 7-day easy returns.' }] }), component: Page })

function Page() {
  return (
    <PageShell title="Shipping & Returns" ur="ڈیلیوری اور واپسی">
      <h2>Delivery</h2>
      <ul>
        <li>Nationwide delivery in 2–5 working days</li>
        <li>Free delivery on orders over Rs 5,000</li>
        <li>Cash on Delivery available everywhere in Pakistan</li>
      </ul>
      <h2>Returns &amp; exchanges</h2>
      <ul>
        <li>Report any issue within 7 days of receiving your parcel</li>
        <li>Items must be unused and in original packaging</li>
        <li>Wrong or damaged items are replaced at no extra cost</li>
      </ul>
      <h2>How to return or complain</h2>
      <ol>
        <li>Open the <a href="/track">Track Order</a> page and enter your Order ID and phone number.</li>
        <li>Press <b>Return / Complaint</b>, choose the problem, add a short note and a photo if you can.</li>
        <li>You get a ticket number. We reply within 24 hours on WhatsApp and on the same page.</li>
        <li>You can also message us on WhatsApp with your Order ID.</li>
      </ol>
    </PageShell>
  )
}
