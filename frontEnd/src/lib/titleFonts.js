const TITLE_FONTS_URL = 'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;800&family=Sora:wght@500;800&family=Playfair+Display:ital,wght@0,600;0,800;1,600;1,800&family=Space+Grotesk:wght@500;700&family=Outfit:wght@500;800&family=Manrope:wght@500;800&family=Syne:wght@500;800&family=Poppins:wght@500;800&display=swap';

// Adds the section title fonts to the page once, however many titles use them.
// The font classes (.pl-font-*) are in index.css.
export const loadTitleFonts = () => {
  if (document.getElementById('title-fonts')) return;
  const link = document.createElement('link');
  link.id = 'title-fonts';
  link.rel = 'stylesheet';
  link.href = TITLE_FONTS_URL;
  document.head.appendChild(link);
};
