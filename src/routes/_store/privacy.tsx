import { createFileRoute } from '@tanstack/react-router'
import { PageShell } from '@/components/PageShell'

export const Route = createFileRoute('/_store/privacy')({
  head: () => ({ meta: [{ title: 'Privacy Policy | Mughal Treasure Tech' }] }), component: Page })

function Page() {
  return (
    <PageShell title="Privacy Policy">
      <p>We collect only what is needed to deliver your order: name, phone number, address and city. We never sell your data, and we use it only to process and deliver orders and to contact you about them.</p>
      <p>To ask for your data to be deleted, message us on WhatsApp or email us from the Contact page.</p>
          <p>Jhoote orders se bachne ke liye order ke waqt aap ke internet ka ek mehfooz (hashed) nishan rakha jata hai, jis se aap ki pehchan ya location maloom nahi hoti. Hum aap se aap ki location nahi mangte.</p>
          <p>AI madadgar chat mein jo sawal aap likhte hain wo hum apni service behtar karne ke liye mehfooz rakhte hain. Is chat mein apna phone number, address ya koi zaati maloomat na likhein.</p>
          <p>Agar aap WhatsApp offers mein apna number dete hain to hum us par sirf offers aur naye products ki khabar bhejte hain. Aap kabhi bhi STOP likh kar number hatwa sakte hain.</p>
    </PageShell>
  )
}
