'use client';

import { WordmarkRevealFooter } from '../ui/wordmark-reveal-footer';
import type { FooterColumn, FooterSocial } from '../ui/wordmark-reveal-footer';

const COLUMNS: FooterColumn[] = [
  {
    title: 'Sitio',
    links: [
      { label: 'Inicio', href: '/' },
      { label: 'Servicios', href: '/servicios' },
      { label: 'Planes', href: '/planes' },
      { label: 'Casos', href: '/casos' },
      { label: 'Nosotros', href: '/nosotros' },
    ],
  },
  {
    title: 'Plataforma',
    links: [
      { label: 'Iniciar sesión', href: '/login' },
      { label: 'Ir al panel', href: '/dashboard' },
    ],
  },
  {
    title: 'Recursos',
    links: [
      { label: 'Soporte', href: '/contacto' },
      { label: 'Preguntas frecuentes', href: '/faq' },
      { label: 'Privacidad', href: '/privacidad' },
      { label: 'Términos', href: '/terminos' },
    ],
  },
];

function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  );
}

function TikTokIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect width="18" height="18" x="3" y="3" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
    </svg>
  );
}

function YouTubeIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect width="20" height="14" x="2" y="5" rx="4" />
      <path d="m10 9 5 3-5 3z" fill="currentColor" stroke="none" />
    </svg>
  );
}

const SOCIALS: FooterSocial[] = [
  { label: 'ezweb en Facebook', href: '#', icon: <FacebookIcon /> },
  { label: 'ezweb en TikTok', href: '#', icon: <TikTokIcon /> },
  { label: 'ezweb en Instagram', href: '#', icon: <InstagramIcon /> },
  { label: 'ezweb en YouTube', href: '#', icon: <YouTubeIcon /> },
];

const MARK = (
  <img src="/ezweb-logo.svg" alt="" className="size-7 object-contain" />
);

export default function SiteFooter() {
  return (
    <WordmarkRevealFooter
      wordmark="ezweb"
      brand={{
        name: 'ezweb',
        mark: MARK,
        blurb:
          'Marketing e inteligencia artificial para negocios. Automatizamos tu contenido, publicación y análisis desde un solo panel.',
      }}
      columns={COLUMNS}
      status={{ label: 'Todos los sistemas operativos', tone: 'ok' }}
      offices={[{ city: 'Monterrey', timeZone: 'America/Monterrey' }]}
      newsletter={{
        placeholder: 'tu@empresa.com',
        label: 'Correo electrónico',
        buttonLabel: 'Suscribirme',
        doneLabel: 'Listo',
        onSubscribe: async (email) => {
          const res = await fetch('/api/contact', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: 'Newsletter',
              email,
              message: 'Suscripción al newsletter',
            }),
          });
          if (!res.ok) throw new Error('No se pudo completar la suscripción');
        },
      }}
      socials={SOCIALS}
      legal={[
        { label: 'Privacidad', href: '/privacidad' },
        { label: 'Términos', href: '/terminos' },
      ]}
      reflection
      reveal="inView"
      className="footer-dark border-t border-border"
    />
  );
}
