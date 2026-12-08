import { ArrowUpRight, Download, Github, Linkedin, Mail, MessageCircle } from "lucide-react";
import "./ContactHub.css";

const CHANNELS = [
  { label: "WhatsApp", href: "https://wa.me/18073571844", Icon: MessageCircle, title: "+1 (807) 357-1844", external: true },
  { label: "Email", href: "mailto:emiliodaniel02@hotmail.com", Icon: Mail, title: "emiliodaniel02@hotmail.com", external: false },
  { label: "LinkedIn", href: "https://linkedin.com/in/esantama", Icon: Linkedin, title: "Emilio on LinkedIn", external: true },
  { label: "GitHub", href: "https://github.com/watermelelon", Icon: Github, title: "Emilio on GitHub", external: true },
];

export default function Contact() {
  return <section id="contact" className="contact-hub" aria-labelledby="contact-heading">
    <div className="contact-hub__inner">
      <div className="contact-hub__intro">
        <p className="contact-hub__eyebrow">Get in touch</p>
        <h2 id="contact-heading">Let&apos;s <em>talk.</em></h2>
        <p className="contact-hub__copy">Have a project in mind, a role to discuss, or an idea to explore?</p>
        <div className="contact-hub__availability">
          <p>Currently open to</p>
          <ul aria-label="Available for">
            <li>Full-time roles</li><li>Freelance projects</li>
            <li>Research collaborations</li><li>Side-project partnerships</li>
          </ul>
        </div>
        <p className="contact-hub__location">Thunder Bay, ON / Quito, Ecuador</p>
      </div>
      <div className="contact-hub__actions">
        <nav className="contact-hub__channels" aria-label="Contact and social profiles">
          {CHANNELS.map(({ label, href, Icon, title, external }) => <a key={label}
            href={href} title={title} className="contact-hub__channel"
            target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined}>
            <Icon className="contact-hub__icon" size={28} strokeWidth={1.5} aria-hidden="true" />
            <span>{label}</span><ArrowUpRight className="contact-hub__arrow" size={16} aria-hidden="true" />
            {external && <span className="sr-only"> (opens in a new tab)</span>}
          </a>)}
        </nav>
        <a className="contact-hub__resume" href="/resume.pdf" download="Emilio-Santamaria-Resume.pdf">
          <Download size={20} strokeWidth={1.6} aria-hidden="true" />
          <span>Download résumé</span><span className="contact-hub__format">PDF</span>
        </a>
      </div>
    </div>
  </section>;
}
