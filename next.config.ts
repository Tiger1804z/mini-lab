// configuration Next.js - ajoute des headers HTTP  de securite a toutes les pages

// Importer le type NextConfig pour typage TypeScript
import type { NextConfig } from "next";

const isProduction = process.env.NODE_ENV === "production";

// tableau de tous les headers de securite a ajouter au reponses HTTP
// Tableau de tous les headers de securite a ajouter aux reponses HTTP
const securityHeaders = [
  // 1. X-Frame-Options : empeche le site d’etre affiche dans une iframe
  // Protege contre les attaques de clickjacking
  {
    key: "X-Frame-Options",
    value: "DENY", // DENY = aucun site ne peut integrer le notre dans une iframe
  },

  // 2. X-Content-Type-Options : empeche le navigateur de deviner le type MIME
  // Le navigateur doit respecter le Content-Type envoye par le serveur
  {
    key: "X-Content-Type-Options",
    value: "nosniff", // nosniff = pas de "sniffing" de type MIME
  },

  // 3. Referrer-Policy : controle les informations envoyees dans le header Referer
  // Evite de transmettre des URLs completes contenant des donnees sensibles
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin", // Envoie uniquement l’origine pour les requetes cross-origin
  },

  // 4. Permissions-Policy : desactive certaines APIs du navigateur non necessaires
  // Reduit la surface d’attaque en bloquant camera, micro, geolocalisation
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",

    // camera=() → desactive la camera
    // microphone=() → desactive le micro
    // geolocation=() → desactive la geolocalisation
    // interest-cohort=() → desactive l’ancien mecanisme de tracking FLoC
  },

  // 5. HSTS (Strict-Transport-Security) : force HTTPS - UNIQUEMENT en production
  // En developpement, on utilise http://localhost:3000 donc HSTS bloquerait tout
  ...(isProduction
    ? [
        {
          key: "Strict-Transport-Security",
          value: "max-age=63072000; includeSubDomains; preload",

          // max-age=63072000 → le navigateur se souvient pendant 2 ans
          // includeSubDomains → applique aussi aux sous-domaines
          // preload → permet d’etre ajoute a la liste de pre-chargement HSTS des navigateurs
        },
      ]
    : []), // En developpement : tableau vide (pas de HSTS)

  // 6. Content-Security-Policy (CSP) : controle ce que le navigateur peut charger
  // C’est le header de securite le plus puissant et le plus complexe
  {
    key: "Content-Security-Policy",

    value: [
      "default-src 'self'",

      // Scripts autorises : React + Stripe
      `script-src 'self' 'unsafe-inline' ${
        isProduction ? "" : "'unsafe-eval'"
      } https://js.stripe.com`,

      // Iframes Stripe uniquement
      "frame-src https://js.stripe.com https://checkout.stripe.com https://hooks.stripe.com",

      // Connexions API : notre site + API Stripe
      "connect-src 'self' https://api.stripe.com",

      // Images : locales, base64 et HTTPS
      "img-src 'self' data: https:",

      // Styles : locaux + inline (necessaire pour React)
      "style-src 'self' 'unsafe-inline'",

      // Polices : locales et data URI
      "font-src 'self' data:",

      // Objets (Flash, Java) : bloques completement
      "object-src 'none'",

      // Balise <base> : uniquement meme site
      "base-uri 'self'",

      // Formulaires : notre site + Stripe
      "form-action 'self' https://checkout.stripe.com",

      // Equivalent moderne de X-Frame-Options: DENY
      "frame-ancestors 'none'",
    ].join("; "), // Joindre toutes les directives avec un point-virgule
  },
];

// Configuration principale de Next.js
const nextConfig: NextConfig = {
  // Fonction async headers() : Next.js l’appelle pour ajouter des headers personnalises
  async headers() {
    return [
      {
        source: "/:path*",

        // Appliquer a TOUTES les routes du site
        headers: securityHeaders,
      },
    ];
  },
};

// Exporter la configuration pour que Next.js la lise
export default nextConfig;
  