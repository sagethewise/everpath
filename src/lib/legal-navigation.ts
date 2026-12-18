// Lightweight legal navigation metadata; full documents load only on legal routes.
export const legalTitles={
  "tr": {
    "privacy": "Gizlilik ve kişisel veriler",
    "terms": "Kullanım koşulları",
    "cookies": "Çerezler ve yerel depolama",
    "data-sources": "Veri kaynakları ve lisanslar",
    "addons": "Eklentiler ve veri katkısı",
    "contact": "Yasal iletişim"
  },
  "en": {
    "privacy": "Privacy and personal data",
    "terms": "Terms of use",
    "cookies": "Cookies and local storage",
    "data-sources": "Data sources and licenses",
    "addons": "Addons and data contributions",
    "contact": "Legal contact"
  },
  "de": {
    "privacy": "Datenschutz und personenbezogene Daten",
    "terms": "Nutzungsbedingungen",
    "cookies": "Cookies und lokale Speicherung",
    "data-sources": "Datenquellen und Lizenzen",
    "addons": "Addons und Datenbeiträge",
    "contact": "Rechtlicher Kontakt"
  }
} as const;
export type LegalLocale=keyof typeof legalTitles;
export type LegalSlug=keyof typeof legalTitles.en;
export const legalSlugs=Object.keys(legalTitles.en) as LegalSlug[];
export const isLegalSlug=(value:string):value is LegalSlug=>legalSlugs.some(s=>s===value);
