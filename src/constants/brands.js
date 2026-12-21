export const PC_BRANDS = [
  { rang: 1, nom: "Lenovo", description: "Leader mondial. Gammes emblématiques : ThinkPad (entreprises) et IdeaPad (grand public)." },
  { rang: 2, nom: "HP", description: "Solide numéro 2. Très implanté dans l'éducation, les bureaux et le grand public (Pavilion, EliteBook)." },
  { rang: 3, nom: "Dell", description: "Référence pour le travail et le haut de gamme professionnel (XPS, Latitude, Alienware)." },
  { rang: 4, nom: "Apple", description: "Domine le segment haut de gamme et créatif grâce à sa gamme Mac (MacBook Air, MacBook Pro)." },
  { rang: 5, nom: "Asus", description: "Très fort sur le grand public (Vivobook, Zenbook) et le gaming (ROG, TUF)." },
  { rang: 6, nom: "Acer", description: "Incontournable sur l'entrée et le milieu de gamme pour les petits budgets (Aspire, Swift, Predator)." },
  { rang: 7, nom: "MSI", description: "Spécialiste taïwanais très populaire pour les PC portables de jeu (gaming) et la création vidéo." },
  { rang: 8, nom: "Samsung", description: "De plus en plus présent avec sa gamme d'ultrabooks légers Galaxy Book connectés à l'écosystème Android." },
  { rang: 9, nom: "Microsoft", description: "Gamme Surface axée sur les PC hybrides (tablettes/ordinateurs) tactiles et haut de gamme." },
  { rang: 10, nom: "Huawei / Razer", description: "Huawei (très populaire avec ses MateBook légers) ou Razer (référence du gaming premium)." },
];

export const PC_BRAND_NAMES = PC_BRANDS.map((b) => b.nom);

export const brandMatches = (selectedBrand, productMarque) => {
  if (!selectedBrand) return true;
  const target = String(productMarque || '').trim().toLowerCase();
  if (!target) return false;
  return selectedBrand
    .split('/')
    .map((part) => part.trim().toLowerCase())
    .includes(target);
};
