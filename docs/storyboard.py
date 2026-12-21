#!/usr/bin/env python3
"""Genere le storyboard PDF de l'app GestionStock."""

from fpdf import FPDF
import os

OUTPUT = os.path.join(os.path.dirname(__file__), "GestionStock_Storyboard.pdf")

# -- Couleurs theme app ----------------------------------------------
PRIMARY = (46, 125, 50)       # #2E7D32
DARK = (26, 29, 46)           # #1A1D2E
MUTED = (142, 148, 166)       # #8E94A6
BG = (246, 247, 251)          # #F6F7FB
SURFACE = (255, 255, 255)
DANGER = (229, 57, 53)        # #E53935
WARNING = (245, 124, 0)       # #F57C00
INFO = (30, 136, 229)         # #1E88E5
LIGHT_GRAY = (238, 240, 246)  # #EEF0F6
PRIMARY_SOFT = (234, 244, 235) # #EAF4EB


class StoryboardPDF(FPDF):
    def __init__(self):
        super().__init__()
        self.set_auto_page_break(auto=True, margin=20)

    # -- Header / Footer ---------------------------------------------
    def header(self):
        if self.page_no() == 1:
            return
        self.set_font("Helvetica", "I", 8)
        self.set_text_color(*MUTED)
        self.cell(0, 8, "GestionStock - Storyboard", align="L")
        self.cell(0, 8, f"Page {self.page_no()}", align="R", new_x="LMARGIN", new_y="NEXT")
        self.set_draw_color(*LIGHT_GRAY)
        self.line(10, 14, 200, 14)
        self.ln(4)

    def footer(self):
        if self.page_no() == 1:
            return
        self.set_y(-15)
        self.set_font("Helvetica", "I", 7)
        self.set_text_color(*MUTED)
        self.cell(0, 8, "Storyboard Genere Automatiquement - Gestion de Stock v1.0", align="C")

    # -- Helpers ------------------------------------------------------
    def section_title(self, text):
        self.ln(4)
        self.set_font("Helvetica", "B", 16)
        self.set_text_color(*PRIMARY)
        self.cell(0, 10, text, new_x="LMARGIN", new_y="NEXT")
        self.set_draw_color(*PRIMARY)
        self.set_line_width(0.6)
        self.line(10, self.get_y(), 80, self.get_y())
        self.ln(4)

    def sub_title(self, text):
        self.set_font("Helvetica", "B", 12)
        self.set_text_color(*DARK)
        self.set_x(10)
        self.cell(0, 8, text, new_x="LMARGIN", new_y="NEXT")
        self.ln(1)

    def body_text(self, text):
        self.set_font("Helvetica", "", 10)
        self.set_text_color(*DARK)
        self.set_x(10)
        self.multi_cell(0, 5.5, text)
        self.ln(1)

    def bullet(self, text):
        self.set_font("Helvetica", "", 10)
        self.set_text_color(*DARK)
        self.set_x(14)
        self.multi_cell(0, 5.5, "- " + text)

    def label(self, text):
        self.set_font("Helvetica", "B", 9)
        self.set_text_color(*MUTED)
        self.set_x(10)
        self.cell(0, 5, text.upper(), new_x="LMARGIN", new_y="NEXT")

    def wireframe_box(self, title, elements, width=170, height=120):
        """Dessine un cadre simplifie representant l'ecran."""
        x0, y0 = self.get_x(), self.get_y()

        # Fond ecran
        self.set_fill_color(*BG)
        self.set_draw_color(*LIGHT_GRAY)
        self.set_line_width(0.4)
        self.rect(x0, y0, width, height, "DF")

        # Barre de statut
        self.set_fill_color(230, 230, 235)
        self.rect(x0, y0, width, 6, "F")
        self.set_font("Helvetica", "", 6)
        self.set_text_color(*MUTED)
        self.set_xy(x0 + 2, y0 + 1)
        self.cell(40, 4, "9:41")

        # Header
        self.set_fill_color(*SURFACE)
        self.rect(x0, y0 + 6, width, 12, "F")
        self.set_draw_color(*LIGHT_GRAY)
        self.line(x0, y0 + 18, x0 + width, y0 + 18)
        self.set_font("Helvetica", "B", 9)
        self.set_text_color(*DARK)
        self.set_xy(x0 + 4, y0 + 7)
        self.cell(0, 10, title)

        # Contenu
        cy = y0 + 22
        self.set_font("Helvetica", "", 8)
        self.set_text_color(*DARK)
        for elem in elements:
            if cy + 8 > y0 + height - 14:
                break
            if elem.startswith("[card]"):
                txt = elem.replace("[card] ", "")
                self.set_fill_color(*SURFACE)
                self.set_draw_color(*LIGHT_GRAY)
                self.rect(x0 + 4, cy, width - 8, 14, "DF")
                self.set_xy(x0 + 7, cy + 2)
                self.set_font("Helvetica", "B", 7)
                self.cell(0, 5, txt)
                cy += 16
            elif elem.startswith("[btn]"):
                txt = elem.replace("[btn] ", "")
                bw = min(len(txt) * 3 + 10, 50)
                self.set_fill_color(*PRIMARY)
                self.rect(x0 + 4, cy, bw, 8, "F")
                self.set_font("Helvetica", "B", 7)
                self.set_text_color(255, 255, 255)
                self.set_xy(x0 + 5, cy + 1)
                self.cell(bw - 2, 6, txt, align="C")
                self.set_text_color(*DARK)
                cy += 10
            elif elem.startswith("[input]"):
                txt = elem.replace("[input] ", "")
                self.set_fill_color(*SURFACE)
                self.set_draw_color(*LIGHT_GRAY)
                self.rect(x0 + 4, cy, width - 8, 10, "DF")
                self.set_font("Helvetica", "I", 7)
                self.set_text_color(*MUTED)
                self.set_xy(x0 + 7, cy + 2)
                self.cell(0, 6, txt)
                self.set_text_color(*DARK)
                cy += 12
            elif elem.startswith("[row]"):
                txt = elem.replace("[row] ", "")
                self.set_font("Helvetica", "", 7)
                self.set_xy(x0 + 6, cy)
                self.cell(0, 5, txt)
                cy += 7
            elif elem.startswith("[warn]"):
                txt = elem.replace("[warn] ", "")
                self.set_fill_color(253, 237, 236)
                self.set_draw_color(*DANGER)
                self.rect(x0 + 4, cy, width - 8, 10, "DF")
                self.set_font("Helvetica", "B", 7)
                self.set_text_color(*DANGER)
                self.set_xy(x0 + 7, cy + 2)
                self.cell(0, 6, txt)
                self.set_text_color(*DARK)
                cy += 12
            elif elem.startswith("[tabs]"):
                txt = elem.replace("[tabs] ", "").split("|")
                tw = (width - 12) / len(txt)
                for i, t in enumerate(txt):
                    fill = i == 0
                    c = PRIMARY if fill else SURFACE
                    self.set_fill_color(*c)
                    self.rect(x0 + 4 + i * tw, cy, tw - 2, 8, "DF")
                    self.set_font("Helvetica", "B", 6)
                    tc = (255, 255, 255) if fill else DARK
                    self.set_text_color(*tc)
                    self.set_xy(x0 + 4 + i * tw, cy + 1)
                    self.cell(tw - 2, 6, t.strip(), align="C")
                self.set_text_color(*DARK)
                cy += 10
            elif elem.startswith("[pill]"):
                txt = elem.replace("[pill] ", "")
                pw = len(txt) * 2.5 + 8
                self.set_fill_color(234, 244, 235)
                self.rect(x0 + 4, cy, pw, 6, "F")
                self.set_font("Helvetica", "B", 6)
                self.set_text_color(*PRIMARY)
                self.set_xy(x0 + 5, cy + 0.5)
                self.cell(pw - 2, 5, txt)
                self.set_text_color(*DARK)
                cy += 8
            else:
                self.set_font("Helvetica", "", 7)
                self.set_xy(x0 + 6, cy)
                self.cell(0, 5, elem)
                cy += 7

        # Tab bar
        self.set_fill_color(*SURFACE)
        self.rect(x0, y0 + height - 14, width, 14, "F")
        self.set_draw_color(*LIGHT_GRAY)
        self.line(x0, y0 + height - 14, x0 + width, y0 + height - 14)
        tabs = ["Accueil", "Stock", "Achats", "Recap", "Cmd", "Alertes"]
        tw = width / len(tabs)
        for i, t in enumerate(tabs):
            self.set_font("Helvetica", "", 6)
            if i == 0:
                self.set_text_color(*PRIMARY)
            else:
                self.set_text_color(*MUTED)
            self.set_xy(x0 + i * tw, y0 + height - 12)
            self.cell(tw, 10, t, align="C")
        self.set_text_color(*DARK)

        self.set_xy(x0, y0 + height + 4)

    def new_page_if_needed(self, h=80):
        if self.get_y() + h > 270:
            self.add_page()


# -- Generation ------------------------------------------------------
pdf = StoryboardPDF()
pdf.set_title("GestionStock - Storyboard")
pdf.set_author("Gestion de Stock")

# === PAGE 1 : COUVERTURE =========================================
pdf.add_page()
pdf.set_fill_color(*PRIMARY)
pdf.rect(0, 0, 210, 297, "F")

# Logo
pdf.set_fill_color(255, 255, 255)
pdf.rect(80, 60, 50, 50, "F")
pdf.set_font("Helvetica", "B", 28)
pdf.set_text_color(*PRIMARY)
pdf.set_xy(80, 68)
pdf.cell(50, 34, "GS", align="C")

# Titre
pdf.set_text_color(255, 255, 255)
pdf.set_font("Helvetica", "B", 36)
pdf.set_xy(10, 130)
pdf.cell(190, 16, "GestionStock", align="C")
pdf.set_font("Helvetica", "", 16)
pdf.set_xy(10, 150)
pdf.cell(190, 10, "Storyboard de l'application", align="C")

# Ligne
pdf.set_draw_color(255, 255, 255)
pdf.set_line_width(0.5)
pdf.line(60, 168, 150, 168)

# Description
pdf.set_font("Helvetica", "", 12)
pdf.set_xy(30, 178)
pdf.multi_cell(150, 7,
    "Application React Native de gestion de stock\n"
    "pour boutique de vente de PC.\n\n"
    "Inventaire temps reel, entrees/sorties,\n"
    "alertes stock bas, commandes,\n"
    "rapports et parametres.",
    align="C")

# Meta
pdf.set_font("Helvetica", "", 10)
pdf.set_xy(30, 230)
pdf.multi_cell(150, 6,
    "Version : 1.0.0\n"
    "Stack : React Native + Expo SDK 57\n"
    "Navigation : React Navigation 6\n"
    "Stockage : AsyncStorage + Expo SecureStore",
    align="C")

pdf.set_font("Helvetica", "I", 9)
pdf.set_xy(10, 270)
pdf.cell(190, 6, "Document genere automatiquement - Septembre 2026", align="C")

# === PAGE 2 : ARCHITECTURE & NAVIGATION ==========================
pdf.add_page()
pdf.section_title("1. Architecture & Navigation")

pdf.body_text(
    "L'application suit une architecture basee sur un Stack Navigator principal "
    "et un Bottom Tab Navigator pour les ecrans principaux."
)

pdf.sub_title("Structure de navigation")

pdf.set_font("Courier", "", 9)
pdf.set_text_color(*DARK)
tree = (
    "AppNavigator (Stack)\n"
    "|\n"
    "+-- [Non connecte] LoginScreen\n"
    "|\n"
    "+-- [Connecte]\n"
    "    |\n"
    "    +-- Main (BottomTabs)\n"
    "    |   |-- Accueil      -> DashboardScreen\n"
    "    |   |-- Stock         -> ProductsScreen\n"
    "    |   |                   +-- ProductDetailScreen (push)\n"
    "    |   |-- Achats-Ventes -> MovementsScreen\n"
    "    |   |-- Recap         -> RecapScreen\n"
    "    |   |-- Commandes     -> OrdersScreen\n"
    "    |   +-- Alertes       -> AlertsScreen\n"
    "    |\n"
    "    +-- ProductDetail (Stack.push)\n"
    "    +-- Settings (Stack.push)\n"
    "        |\n"
    "        +-- SettingsHome\n"
    "        +-- AccountSecurity\n"
    "        +-- DisplayLanguage\n"
    "        +-- Notifications\n"
    "        +-- StockInventory\n"
    "        +-- ScanDevice\n"
    "        +-- DataSync\n"
    "        +-- ImportExport\n"
    "        +-- HelpSupport\n"
    "        +-- AboutLegal"
)
pdf.multi_cell(0, 4.5, tree)
pdf.ln(4)

pdf.sub_title("Contextes globaux")
pdf.bullet("AuthContext : gestion session (login/logout, token SecureStore)")
pdf.bullet("SettingsContext : preferences (monnaie, langue, seuil defaut, unites)")
pdf.ln(2)

pdf.sub_title("Flow d'authentification")
pdf.body_text(
    "L'utilisateur voit l'ecran de connexion. Apres saisie identifiant/mot de passe, "
    "le_systeme verifie via le service auth. En cas de succes, l'etat isLoggedIn passe "
    "a true et le Stack Navigator affiche les tabs principaux. Le token est stocke dans "
    "Expo SecureStore (pas AsyncStorage pour des raisons de securite)."
)

# === PAGE 3 : ECRAN LOGIN =======================================
pdf.add_page()
pdf.section_title("2. Ecran de Connexion (LoginScreen)")

pdf.body_text(
    "Premier ecran visible par l'utilisateur. Il comprend une zone hero "
    "avec le logo et le slogan, un formulaire de connexion et des "
    "indicateurs de fonctionnalites."
)

pdf.wireframe_box("Connexion", [
    "[row]   Logo carre vert + marque 'GESTIONSTOCK'",
    "[row]   Titre : 'Votre stock, sous controle.'",
    "[row]   Sous-titre : description de l'app",
    "",
    "[card]  Connexion",
    "[input] Identifiant (ex: admin)",
    "[input] Mot de passe (--------)",
    "[btn]   Se connecter",
    "[pill]  Compte demo : admin / admin123",
    "",
    "[row]   [Inventaire] [Entrees/Sorties] [Alertes]",
])

pdf.sub_title("Interactions")
pdf.bullet("Validation cote client : champs vides -> message d'erreur")
pdf.bullet("Appel asynchrone a login() du service auth")
pdf.bullet("Setup automatique du compte admin a l'ouverture")
pdf.bullet("Loading state sur le bouton pendant la verification")
pdf.bullet("En cas d'echec : message d'erreur sous le champ mot de passe")

pdf.sub_title("Donnees")
pdf.bullet("username : string (champ texte)")
pdf.bullet("password : string (secureTextEntry)")
pdf.bullet("loading : boolean")
pdf.bullet("error : string")

# === PAGE 4 : DASHBOARD ========================================
pdf.add_page()
pdf.section_title("3. Tableau de Bord (DashboardScreen)")

pdf.body_text(
    "Ecran d'accueil affichant les KPI principaux du stock : total recu, "
    "nombre vendu, stock restant. Contient un lien vers les alertes."
)

pdf.wireframe_box("Stock : total / vendu / restant", [
    "[card]  Stock total recu : 142",
    "        12 modeles",
    "",
    "[card]  Nombre vendu : 87",
    "        sorties cumulees",
    "",
    "[card]  Nombre restant : 55",
    "        disponible en stock",
    "",
    "[warn]  2 produit(s) en stock bas - voir",
])

pdf.sub_title("Comportement")
pdf.bullet("Rechargement automatique au focus de l'ecran (useFocusEffect)")
pdf.bullet("3 cartes KPI avec couleurs dynamiques")
pdf.bullet("Carte 'restant' passe en rouge si alertes actives")
pdf.bullet("Lien cliquable vers l'ecran Alertes")
pdf.bullet("Donnees recuperees via getDashboardStats() et getAlertProducts()")

pdf.sub_title("Donnees affichees")
pdf.bullet("stockTotal : nombre total d'unites recues")
pdf.bullet("totalVendu : nombre total d'unites vendues")
pdf.bullet("stockRestant : stockTotal - totalVendu")
pdf.bullet("nbProduits : nombre de modeles distincts")
pdf.bullet("alerts : liste des produits en stock bas")

# === PAGE 5 : PRODUITS =========================================
pdf.add_page()
pdf.section_title("4. Ecran Stock (ProductsScreen)")

pdf.body_text(
    "Liste complete des produits avec recherche, filtres, statistiques "
    "et possibility d'ajout/modification via modal."
)

pdf.wireframe_box("Stock PC", [
    "[row] 12 Total  |  9 En stock  |  3 Alertes",
    "",
    "[input] Rechercher produit, ref, categorie...",
    "",
    "[pill] Tous | [pill] En stock | [pill] Alertes . 3",
    "",
    "[card] HP Pavilion 15 | Ref HP-001 | Stock: 5",
    "[card] Lenovo ThinkPad | Ref LT-002 | Stock: 12",
    "[card] Dell Inspiron | Ref DI-003 | Stock: 1",
    "...",
    "",
    "[btn]  + (FAB bouton rond, bas droite)",
])

pdf.sub_title("Fonctionnalites")
pdf.bullet("Barre de recherche multi-champs (nom, marque, ref, categorie)")
pdf.bullet("3 filtres : Tous, En stock, Alertes (stock <= seuil)")
pdf.bullet("Statistiques en en-tete : total, en stock, stock bas")
pdf.bullet("FlatList avec ProductCard pour chaque produit")
pdf.bullet("FAB (Floating Action Button) pour ajouter un produit")
pdf.bullet("Modal slide-up pour ajout/modification avec formulaire complet")

pdf.sub_title("Formulaire produit (Modal)")
pdf.bullet("Nom modele * (requis)")
pdf.bullet("Marque * (requis)")
pdf.bullet("Caracteristiques (optionnel, multiline)")
pdf.bullet("Reference (auto-generee si vide)")
pdf.bullet("Prix achat * / Prix vente * (cote a cote)")
pdf.bullet("Seuil min / Categorie (cote a cote)")
pdf.bullet("Boutons Annuler / Ajouter (ou Enregistrer si modification)")

pdf.new_page_if_needed(100)

pdf.sub_title("ProductCard (composant)")
pdf.body_text(
    "Chaque produit est affiche sous forme de carte avec : "
    "icone coloree (vert si stock ok, rouge si bas), nom + marque, "
    "reference, categorie, badge de stock, et indication de stock bas."
)

# === PAGE 6 : DETAIL PRODUIT ===================================
pdf.add_page()
pdf.section_title("5. Detail Produit (ProductDetailScreen)")

pdf.body_text(
    "Ecran de detail d'un produit avec stock actuel, boutons d'entree/sortie, "
    "barre de progression et historique des mouvements."
)

pdf.wireframe_box("Detail produit", [
    "[pill]  Icone | HP Pavilion 15 | Ref HP-001",
    "[pill]  Stock bas (si applicable)",
    "",
    "[card]  Stock actuel : 5 / 2 minimum",
    "        [==========    ] 62%",
    "        Achat: 450 000 FC  Vente: 650 000 FC",
    "",
    "[btn]  + Entree  |  [btn]  - Sortie",
    "",
    "Historique                     3 mouvements",
    "[row]  09/09/2026 - Entree - +3 - 450 000 FC",
    "[row]  08/09/2026 - Sortie - -1 - 650 000 FC",
    "[row]  05/09/2026 - Entree - +5 - 450 000 FC",
])

pdf.sub_title("Elements cles")
pdf.bullet("Header carte avec icone, nom, marque, reference, categorie")
pdf.bullet("Badge 'Stock bas' visible si stock <= seuil minimum")
pdf.bullet("Carte stock : valeur numerique, ratio en pourcentage, barre de progression")
pdf.bullet("Affichage des prix achat et vente formates")
pdf.bullet("Boutons Entree (+) et Sortie (-) avec styles distincts")
pdf.bullet("Liste des mouvements avec composant MovementItem")

pdf.sub_title("Modal mouvement")
pdf.bullet("Titre dynamique : 'Achat PC' ou 'Vente PC'")
pdf.bullet("Infos produit + date auto")
pdf.bullet("Champ Quantite * (validation > 0)")
pdf.bullet("Champ Prix unitaire * (pre-rempli selon type)")
pdf.bullet("Champ Note (optionnel)")
pdf.bullet("Validation : sortie impossible si stock insuffisant")
pdf.bullet("Feedback sonore apres ajout (playScanFeedback)")

# === PAGE 7 : MOUVEMENTS ======================================
pdf.add_page()
pdf.section_title("6. Achats & Ventes (MovementsScreen)")

pdf.body_text(
    "Historique complet de tous les mouvements (entrees et sorties) "
    "avec possibility d'ajout rapide depuis cet ecran."
)

pdf.wireframe_box("Achats & Ventes", [
    "[row]  12 mouvements",
    "[row]  Historique complet des entrees & sorties",
    "",
    "[btn]  + Achat  |  [btn]  - Vente",
    "",
    "[card]  09/09/2026 - HP Pavilion 15",
    "        Entree - +3 units - 450 000 FC",
    "[card]  08/09/2026 - Lenovo ThinkPad",
    "        Sortie - -1 unit - 650 000 FC",
    "[card]  05/09/2026 - Dell Inspiron",
    "        Entree - +5 units - 350 000 FC",
])

pdf.sub_title("Processus d'ajout")
pdf.bullet("Etape 1 : Cliquer + Achat ou - Vente")
pdf.bullet("Etape 2 : Modal de selection du produit (liste scrollable)")
pdf.bullet("Etape 3 : Modal de saisie (quantite, prix, note)")
pdf.bullet("Etape 4 : Validation et rafraichissement automatique")

pdf.sub_title("Product Picker (Modal)")
pdf.bullet("Liste de tous les produits avec icone, nom, reference")
pdf.bullet("Badge de stock (vert ou rouge selon seuil)")
pdf.bullet("Fermeture par bouton Annuler")

# === PAGE 8 : RECAP ===========================================
pdf.add_page()
pdf.section_title("7. Recapitulatif (RecapScreen)")

pdf.body_text(
    "Ecran de rapports avec onglets Jour / Semaine / Mois. "
    "Affiche les quantites, les totaux financiers et les benefices."
)

pdf.wireframe_box("Recap jour / semaine / mois", [
    "[tabs] Jour | Semaine | Mois",
    "",
    "[card]  14          |  [card]  8",
    "        Qte achetee  |          Qte vendue",
    "",
    "[card]  6 300 000   |  [card]  5 200 000",
    "        Total achats |          Total ventes",
    "",
    "[card]  Benefices : -1 100 000 FC",
    "                   12 mouvements",
    "",
    "[row]  HP Pavilion 15 - +5 / -3 - +300 000 FC",
    "[row]  Lenovo ThinkPad - +4 / -2 - +200 000 FC",
    "[row]  Dell Inspiron - +5 / -3 - -50 000 FC",
])

pdf.sub_title("Fonctionnement")
pdf.bullet("3 onglets : Jour, Semaine, Mois (filtre temporel)")
pdf.bullet("2 colonnes : quantite achetee / quantite vendue")
pdf.bullet("2 colonnes : total achats / total ventes (formate en monnaie)")
pdf.bullet("Carte benefice (fond vert, texte blanc)")
pdf.bullet("Liste detaillee par produit avec ratios +/- et benefice net")
pdf.bullet("Rechargement au changement de periode et au focus")

# === PAGE 9 : COMMANDES =======================================
pdf.add_page()
pdf.section_title("8. Commandes (OrdersScreen)")

pdf.body_text(
    "Gestion des achats prevus et commandes clients. "
    "Permet de planifier des achats fournisseur et de suivre les commandes."
)

pdf.wireframe_box("Achats & commandes prevus", [
    "[btn]  + Achat prevu  |  [btn]  + Commande",
    "",
    "[pill] Achat prevu",
    "[row]  HP x 5 pcs - 15/09/2026",
    "[row]  i7, 16Go, 512Go SSD - 2 250 000 FC estime",
    "[btn]  Termine   [btn]  Supprimer",
    "",
    "[pill] Commande client",
    "[row]  Lenovo x 3 pcs - 20/09/2026",
    "[row]  Client : Dupont - 1 950 000 FC estime",
    "[btn]  Termine   [btn]  Supprimer",
])

pdf.sub_title("Types de commandes")
pdf.bullet("Achat prevu (type='achat') : planification d'achat fournisseur")
pdf.bullet("Commande client (type='commande') : commande avec nom client")

pdf.sub_title("Formulaire (Modal)")
pdf.bullet("Marque PC * (requis)")
pdf.bullet("Caracteristiques (optionnel)")
pdf.bullet("Quantite * / Prix estime (cote a cote)")
pdf.bullet("Nom client * (uniquement pour commandes clients)")
pdf.bullet("Date prevue * (format AAAA-MM-JJ)")

pdf.sub_title("Actions sur une commande")
pdf.bullet("Marquer comme 'Termine' (bouton vert)")
pdf.bullet("Supprimer (bouton rouge, suppression definitive)")
pdf.bullet("Badge de statut : prevu ou termine")

# === PAGE 10 : ALERTES ========================================
pdf.add_page()
pdf.section_title("9. Alertes (AlertsScreen)")

pdf.body_text(
    " Liste des produits dont le stock est inferieur ou egal "
    "au seuil minimum configure. Interface visuelle avec couleurs d'alerte."
)

pdf.wireframe_box("Alertes", [
    "[warn]  !  2 produit(s) en alerte",
    "        Stock inferieur ou egal au seuil minimum",
    "",
    "[card]  ! HP Pavilion 15 | Ref HP-001",
    "        [-1]   (manquant)",
    "        Actuel: 1  |  Seuil: 2  |  Manquant: 1",
    "        [======          ]",
    "",
    "[card]  ! Dell Inspiron | Ref DI-003",
    "        [-2]   (manquant)",
    "        Actuel: 0  |  Seuil: 2  |  Manquant: 2",
    "        [======          ]",
])

pdf.sub_title("Elements visuels")
pdf.bullet("Banniere d'alerte en haut (icone jaune + compteur)")
pdf.bullet("Carte par produit avec bordure gauche orange")
pdf.bullet("Badge rouge avec nombre manquant (-N)")
pdf.bullet("3 colonnes : Actuel / Seuil / Manquant")
pdf.bullet("Barre de progression rouge (ratio stock/seuil)")
pdf.bullet("Etat vide : 'Aucune alerte - Tout votre stock est au-dessus'")

pdf.sub_title("Logique")
pdf.bullet("Filtrage : stock <= stockMin pour chaque produit")
pdf.bullet("Calcule du manquant : stockMin - stock (min 0)")
pdf.bullet("Rechargement automatique au focus")

# === PAGE 11 : PARAMETRES =====================================
pdf.add_page()
pdf.section_title("10. Parametres (SettingsScreen)")

pdf.body_text(
    "Ecran principal des parametres avec avatar utilisateur, "
    "9 sections accessibles via une liste de settings rows."
)

pdf.wireframe_box("Parametres", [
    "[pill] Avatar vert 'A' | admin",
    "[row]  Boutique unique . theme clair",
    "",
    "[card]  Compte & securite",
    "        Identifiant, mot de passe, session",
    "[card]  Langue & affichage",
    "        Langue, monnaie, format date",
    "[card]  Notifications",
    "        Alertes push stock & recap",
    "[card]  Stock & inventaire",
    "        Seuil defaut, categories, unites",
    "[card]  Scan & appareil",
    "        Son, vibration, camera",
    "[card]  Donnees & synchronisation",
    "        Stockage local, reinitialiser",
    "[card]  Import / Export",
    "        Fichiers CSV produits & mouvements",
    "[card]  Aide & support",
    "        Guide, FAQ, contact",
    "[card]  A propos & legal",
    "        Version, CGU, confidentialite",
])

pdf.sub_title("Sections detaillees")
pdf.bullet("Compte & securite : changement identifiant, mot de passe, deconnexion")
pdf.bullet("Langue & affichage : monnaie (FC/EUR/USD), format date, langue")
pdf.bullet("Notifications : configuration des alertes push")
pdf.bullet("Stock & inventaire : seuil defaut, categories, unites")
pdf.bullet("Scan & appareil : son/vibration feedback, camera")
pdf.bullet("Donnees & sync : reinitialisation, backup local")
pdf.bullet("Import/Export : CSV produits et mouvements (UTF-8, sep ';')")
pdf.bullet("Aide & support : guide utilisateur, FAQ")
pdf.bullet("A propos : version, CGU, politique de confidentialite")

# === PAGE 12 : COMPOSANTS =====================================
pdf.add_page()
pdf.section_title("11. Composants Reutilisables")

components = [
    ("Button", "Bouton avec variants : primary, outline, danger, ghost. "
     "Supporte loading, size (sm/md/lg), onPress."),
    ("Input", "Champ de saisie avec label, placeholder, error state, "
     "secureTextEntry, keyboardType, multiline."),
    ("ProductCard", "Carte de produit avec icone coloree, nom, marque, "
     "reference, categorie, badge stock, indication stock bas."),
    ("MovementItem", "Ligne d'historique de mouvement avec date, type "
     "(entree/sortie), quantite, prix formate, note."),
    ("EmptyState", "Etat vide avec icone, titre et message explicatif. "
     "Utilise quand les listes sont vides."),
    ("SettingsRow", "Ligne de parametre avec icone, titre, sous-titre "
     "et fleche de navigation."),
    ("GlossyIcon", "Icone avec effet glossy/gradient pour les tabs."),
    ("Icon", "Wrapper autour de Ionicons avec support de styles line/outline."),
]

for name, desc in components:
    pdf.new_page_if_needed(30)
    pdf.sub_title(name)
    pdf.body_text(desc)

# === PAGE 13 : SERVICES ========================================
pdf.add_page()
pdf.section_title("12. Services & Donnees")

pdf.sub_title("auth.js")
pdf.bullet("login(username, password) : verification des identifiants")
pdf.bullet("setupAdminAccount() : creation du compte admin par defaut")
pdf.bullet("changeUsername(currentPassword, newUsername)")
pdf.bullet("changePassword(currentPassword, newPassword)")
pdf.bullet("getAdminUsername() : lecture du nom d'utilisateur")
pdf.bullet("Stockage securise via Expo SecureStore")

pdf.sub_title("store.js")
pdf.bullet("getDashboardStats() : KPI globaux")
pdf.bullet("getAlertProducts() : produits en stock bas")
pdf.bullet("getStockForAllProducts() : liste produits avec stock")
pdf.bullet("getStockForProduct(id) : stock d'un produit")
pdf.bullet("addProduct(data) / updateProduct(id, data)")
pdf.bullet("getAllMovements() / getMovementsForProduct(id)")
pdf.bullet("addMovement(data) : entree ou sortie")
pdf.bullet("getRecap(period) : resume jour/semaine/mois")
pdf.bullet("getAllOrders() / addOrder(data) / updateOrderStatus(id, status)")
pdf.bullet("deleteOrder(id)")

pdf.sub_title("csv.js")
pdf.bullet("exportProductsCsv() : export CSV produits")
pdf.bullet("exportMovementsCsv() : export CSV mouvements")
pdf.bullet("importProductsCsv() : import depuis CSV")
pdf.bullet("csvNeedsInstall() : verifie les dependances")

pdf.sub_title("feedback.js")
pdf.bullet("playScanFeedback() : son + vibration apres mouvement")

# === PAGE 14 : THEME ==========================================
pdf.add_page()
pdf.section_title("13. Theme & Design System")

pdf.sub_title("Palette de couleurs")
colors_data = [
    ("Primary", "#2E7D32", "Vert principal - actions, accents"),
    ("Danger", "#E53935", "Rouge - erreurs, stock bas, sorties"),
    ("Warning", "#F57C00", "Orange - alertes, seuils"),
    ("Info", "#1E88E5", "Bleu - informations"),
    ("Background", "#F6F7FB", "Gris clair - fond d'ecran"),
    ("Surface", "#FFFFFF", "Blanc - cartes, modals"),
    ("Text", "#1A1D2E", "Noir bleute - texte principal"),
    ("Muted", "#8E94A6", "Gris - texte secondaire"),
]
for name, hex_val, desc in colors_data:
    pdf.bullet(f"{name} ({hex_val}) : {desc}")

pdf.ln(3)
pdf.sub_title("Espacement & Rayons")
pdf.bullet("Spacing : xs=4, sm=8, md=12, lg=16, xl=24, xxl=32")
pdf.bullet("Radius : sm=6, md=10, lg=14, xl=20, pill=100")
pdf.bullet("Shadows : soft (leger), card (moyen), fab (fort)")

pdf.ln(3)
pdf.sub_title("Typographie")
pdf.bullet("Titres : 17-34px, weight 800-900, letter-spacing -0.3 a -1")
pdf.bullet("Corps : 13-14px, weight 500-700")
pdf.bullet("Labels : 10-12px, weight 700-800, uppercase + letter-spacing")

pdf.ln(3)
pdf.sub_title("Patterns UI")
pdf.bullet("Modals : slide-up avec handle bar, overlay semi-transparent")
pdf.bullet("Cards : border 1px cardBorder, shadow soft, radius lg")
pdf.bullet("FAB : rond 56px, primary, shadow fort, position bottom-right")
pdf.bullet("Tabs : pill badges, dot indicator, icon pill focused")
pdf.bullet("Empty states : icone + titre + message centre")

# === PAGE 15 : FLUX UTILISATEUR ===============================
pdf.add_page()
pdf.section_title("14. Flux Utilisateur Principal")

flows = [
    ("1. Premiere ouverture", [
        "App se lance -> Splash screen",
        "LoginScreen affiche (setupAdminAccount() auto)",
        "Utilisateur saisit admin / admin123",
        "Verification -> succes -> isLoggedIn = true",
        "Affichage du Dashboard (onglet Accueil)"
    ]),
    ("2. Ajouter un produit", [
        "Onglet Stock -> ProductsScreen",
        "Cliquer le FAB (+) en bas a droite",
        "Modal 'Nouveau produit' s'ouvre",
        "Remplir formulaire (nom, marque, prix...)",
        "Cliquer 'Ajouter' -> validation -> sauvegarde",
        "Liste se rafraichit automatiquement"
    ]),
    ("3. Enregistrer une entree", [
        "Onglet Stock -> cliquer un produit",
        "ProductDetailScreen s'affiche",
        "Cliquer '+ Entree' -> modal s'ouvre",
        "Saisir quantite et prix d'achat",
        "Valider -> stock mis a jour, historique ajoute"
    ]),
    ("4. Enregistrer une vente", [
        "Onglet Achats-Ventes -> '- Vente'",
        "Selectionner un produit (modal picker)",
        "Saisir quantite et prix de vente",
        "Validation : erreur si stock insuffisant",
        "Valider -> stock decremente, mouvement enregistre"
    ]),
    ("5. Consulter les alertes", [
        "Onglet Alertes OU lien depuis Dashboard",
        "Liste des produits en stock bas",
        "Details : actuel, seuil, manquant, barre progression",
        "Action : aller au produit pour faire une entree"
    ]),
    ("6. Planifier une commande", [
        "Onglet Commandes",
        "Cliquer '+ Achat prevu' ou '+ Commande'",
        "Remplir formulaire (marque, quantite, date...)",
        "Pour commande client : saisir nom client",
        "Planifier -> carte ajoutee a la liste"
    ]),
    ("7. Voir les rapports", [
        "Onglet Recap",
        "Selectionner periode : Jour / Semaine / Mois",
        "Vue des quantites et totaux financiers",
        "Beneffices nets et detail par produit"
    ]),
]

for title, steps in flows:
    pdf.new_page_if_needed(40)
    pdf.sub_title(title)
    for i, step in enumerate(steps, 1):
        pdf.bullet(f"{i}. {step}")
    pdf.ln(2)

# === SAUVEGARDE ===============================================
pdf.output(OUTPUT)
print(f"Storyboard genere : {OUTPUT}")
print(f"Nombre de pages : {pdf.page_no()}")
