import javax.swing.*;
import java.awt.*;
import java.awt.event.*;
import java.util.ArrayList;
import java.util.Iterator;
import java.util.Random;

public class JeuPanel extends JPanel implements ActionListener, KeyListener {

    private static class ExplosionVisuelle {
        double x, y;
        int rayonMax;
        int framesRestantes;
        Color couleur;

        ExplosionVisuelle(double x, double y, int rayonMax, Color couleur) {
            this.x = x;
            this.y = y;
            this.rayonMax = rayonMax;
            this.framesRestantes = 14;
            this.couleur = couleur;
        }
    }

    private final SpaceShooterFrame fenetre;
    private final Difficulte difficulte;
    private final int largeurEcran;
    private final int hauteurEcran;
    double vitesseVaisseau = 6.0;

    double vaisseauX;
    double vaisseauY;
    int tailleVaisseau = 40;
    VaisseauType vaisseauActif;
    Image imageVaisseau;

    ArrayList<Tir> tirs = new ArrayList<>();
    ArrayList<TirEnnemi> tirsEnnemis = new ArrayList<>();
    ArrayList<Ennemi> ennemis = new ArrayList<>();
    ArrayList<Ennemi> ennemisASpawn = new ArrayList<>();
    ArrayList<Point> etoiles = new ArrayList<>();
    ArrayList<ExplosionVisuelle> explosions = new ArrayList<>();

    boolean gauche, droite, haut, bas, tirAppuye;
    int scorePartie = 0;
    int killsPartie = 0;
    int ticksPartie = 0;

    // Mode ultime temporaire (10 secondes ~ 625 ticks à 16 ms)
    int ticksModeUltRestants = 0;
    final int DUREE_MODE_ULT_TICKS = 625;
    int cooldownTirUlt = 0;

    int vieMax;
    int vieActuelle;

    SuperPouvoir superPouvoir = new SuperPouvoir();

    boolean gameOver = false;
    int cadenceTir = 0;
    int cadenceApparition = 0;

    final int intervalleSpawnInitial = 85;
    final int intervalleSpawnMin = 20;
    final int maxEnnemisInitial = 5;
    final double multiplicateurStatsMax = 100.0;

    Timer timer;
    Random rand = new Random();

    public JeuPanel(SpaceShooterFrame fenetre, Difficulte difficulte, ResolutionJeu resolution) {
        this.fenetre = fenetre;
        this.difficulte = difficulte;
        this.largeurEcran = resolution.largeur;
        this.hauteurEcran = resolution.hauteur;

        this.vaisseauActif = JoueurStats.getVaisseauActif();

        this.vaisseauX = (largeurEcran - tailleVaisseau) / 2.0;
        this.vaisseauY = hauteurEcran - 100.0;

        this.vieMax = JoueurStats.getVieMax();
        this.vieActuelle = this.vieMax;

        setPreferredSize(new Dimension(largeurEcran, hauteurEcran));
        setBackground(Color.BLACK);
        setFocusable(true);
        addKeyListener(this);

        genererEtoiles();
        timer = new Timer(16, this);
        timer.start();
    }

    public boolean estEnModeUlt() {
        return ticksModeUltRestants > 0;
    }

    public void genererEtoiles() {
        for (int i = 0; i < 80; i++) {
            etoiles.add(new Point(rand.nextInt(largeurEcran), rand.nextInt(hauteurEcran)));
        }
    }

    private int getMaxEnnemisActuel() {
        int bonusTemps = ticksPartie / 150;
        return Math.min(difficulte.maxEnnemisCap, maxEnnemisInitial + bonusTemps);
    }

    private int getIntervalleSpawnActuel() {
        int reductionTemps = ticksPartie / 75;
        return Math.max(intervalleSpawnMin, intervalleSpawnInitial - reductionTemps);
    }

    private double getMultiplicateurStats() {
        double mult = 1.0 + (killsPartie / difficulte.killsParPalierMult) * 0.1;
        return Math.min(multiplicateurStatsMax, mult);
    }

    private int calculerNombreAsteroidesPlanete() {
        int tirage600 = rand.nextInt(600);
        if (tirage600 == 0) {
            return 4;
        }
        int tirage300 = rand.nextInt(300);
        if (tirage300 == 0) {
            return 3;
        }
        return 2;
    }

    private void preparerFragmentationPlanete(Ennemi planete) {
        int nbAsteroides = calculerNombreAsteroidesPlanete();
        double multStats = getMultiplicateurStats();
        double centreX = planete.x + planete.taille / 2.0;
        double centreY = planete.y + planete.taille / 2.0;

        for (int i = 0; i < nbAsteroides; i++) {
            double decalageX = (i - (nbAsteroides - 1) / 2.0) * 18.0;
            double spawnX = Math.max(0.0, Math.min(largeurEcran - 30.0, centreX - 15.0 + decalageX));
            double spawnY = Math.max(0.0, Math.min(hauteurEcran - 30.0, centreY - 15.0));
            ennemisASpawn.add(new Ennemi(spawnX, spawnY, "ASTEROIDE", multStats));
        }
    }

    private void enregistrerElimination(Ennemi en) {
        killsPartie++;
        int pointsBase = en.type.equals("PLANETE") ? 250
                : (en.type.startsWith("VAISSEAU") ? 120 : 50);
        int pointsGagnes = Math.max(1, (int) Math.round(pointsBase * difficulte.multiplicateurScore));
        scorePartie += pointsGagnes;
        superPouvoir.chargerParKill(en.coefficientSuper);

        if (en.type.equals("PLANETE")) {
            preparerFragmentationPlanete(en);
        }
    }

    private void ajouterEnnemisEnAttente() {
        if (!ennemisASpawn.isEmpty()) {
            ennemis.addAll(ennemisASpawn);
            ennemisASpawn.clear();
        }
    }

    @Override
    public void actionPerformed(ActionEvent e) {
        if (!gameOver) {
            ticksPartie++;
            if (ticksModeUltRestants > 0) {
                ticksModeUltRestants--;
                if (ticksModeUltRestants == 0) {
                    superPouvoir.setEnCours(false);
                }
            }
            if (cooldownTirUlt > 0) {
                cooldownTirUlt--;
            }

            deplacerVaisseau();
            gererTirs();
            gererEnnemis();
            verifierCollisions();
            mettreAJourExplosions();
            superPouvoir.chargerParTemps();
        }
        repaint();
    }

    private void deplacerVaisseau() {
        if (gauche && vaisseauX > 0) vaisseauX -= vitesseVaisseau;
        if (droite && vaisseauX < largeurEcran - tailleVaisseau) vaisseauX += vitesseVaisseau;
        if (haut && vaisseauY > 0) vaisseauY -= vitesseVaisseau;
        if (bas && vaisseauY < hauteurEcran - tailleVaisseau) vaisseauY += vitesseVaisseau;

        int degatsBase = JoueurStats.getDegats();
        double centreX = vaisseauX + tailleVaisseau / 2.0 - 3;

        if (estEnModeUlt()) {
            String mode = vaisseauActif.modeUlt;
            if (mode.equals("RAFALE_PERFORANTE") && tirAppuye) {
                cadenceTir++;
                if (cadenceTir >= 4) {
                    tirs.add(new Tir(centreX, vaisseauY, 11.5, degatsBase, 0, true));
                    cadenceTir = 0;
                }
            } else if (mode.equals("RAFALE_DOUBLE") && tirAppuye) {
                cadenceTir++;
                if (cadenceTir >= 5) {
                    tirs.add(new Tir(centreX - 9, vaisseauY, 10.5, degatsBase, 0, false));
                    tirs.add(new Tir(centreX + 9, vaisseauY, 10.5, degatsBase, 0, false));
                    cadenceTir = 0;
                }
            } else if (mode.equals("TIR_ECLAIR") && tirAppuye) {
                cadenceTir++;
                if (cadenceTir >= 3) {
                    tirs.add(new Tir(centreX, vaisseauY, 14.0, Math.max(1, degatsBase), 0, false));
                    cadenceTir = 0;
                }
            } else if (mode.equals("ZONE_LENT") && cooldownTirUlt <= 0) {
                tirs.add(new Tir(centreX - 2, vaisseauY - 6, 4.5, degatsBase * 2, 75, false));
                cooldownTirUlt = 22;
            } else if (mode.equals("BOMBARDIER_LOURD") && cooldownTirUlt <= 0) {
                tirs.add(new Tir(centreX - 4, vaisseauY - 8, 3.5, degatsBase * 3, 105, false));
                cooldownTirUlt = 28;
            } else if (mode.equals("OBUS_GEANT") && cooldownTirUlt <= 0) {
                tirs.add(new Tir(centreX - 6, vaisseauY - 10, 2.8, degatsBase * 4, 140, false));
                cooldownTirUlt = 34;
            } else if (mode.equals("NOVA_CIRCULAIRE") && cooldownTirUlt <= 0) {
                appliquerDegatsZone(vaisseauX + tailleVaisseau / 2.0, vaisseauY + tailleVaisseau / 2.0, 120, degatsBase * 2, Color.ORANGE);
                cooldownTirUlt = 35;
            }
        } else if (tirAppuye) {
            cadenceTir++;
            if (cadenceTir >= 7) {
                tirs.add(new Tir(centreX, vaisseauY, 10.0, degatsBase, 0, false));
                cadenceTir = 0;
            }
        }
    }

    private void gererTirs() {
        Iterator<Tir> it = tirs.iterator();
        while (it.hasNext()) {
            Tir t = it.next();
            t.y -= t.vitesseY;
            if (t.y < -20) it.remove();
        }

        double centreJoueurX = vaisseauX + tailleVaisseau / 2.0;
        double centreJoueurY = vaisseauY + tailleVaisseau / 2.0;

        Iterator<TirEnnemi> itTE = tirsEnnemis.iterator();
        while (itTE.hasNext()) {
            TirEnnemi te = itTE.next();
            te.mettreAJour(centreJoueurX, centreJoueurY);
            if (te.estExpire() || te.y > hauteurEcran + 20 || te.y < -20 || te.x < -20 || te.x > largeurEcran + 20) {
                itTE.remove();
            }
        }
    }

    private void appliquerDegatsZone(double impactX, double impactY, int rayon, int degatsZone, Color couleurEffet) {
        explosions.add(new ExplosionVisuelle(impactX, impactY, rayon, couleurEffet));

        Iterator<Ennemi> itEn = ennemis.iterator();
        while (itEn.hasNext()) {
            Ennemi en = itEn.next();
            double centreEnX = en.x + en.taille / 2.0;
            double centreEnY = en.y + en.taille / 2.0;
            double distance = Math.hypot(centreEnX - impactX, centreEnY - impactY);

            if (distance <= rayon + en.taille / 2.0) {
                en.vieActuelle -= degatsZone;
                if (en.vieActuelle <= 0) {
                    itEn.remove();
                    enregistrerElimination(en);
                }
            }
        }
        ajouterEnnemisEnAttente();
    }

    private void mettreAJourExplosions() {
        Iterator<ExplosionVisuelle> it = explosions.iterator();
        while (it.hasNext()) {
            ExplosionVisuelle ex = it.next();
            ex.framesRestantes--;
            if (ex.framesRestantes <= 0) {
                it.remove();
            }
        }
    }

    private void gererEnnemis() {
        int maxEnnemis = getMaxEnnemisActuel();
        int intervalleSpawn = getIntervalleSpawnActuel();
        double multStats = getMultiplicateurStats();

        if (ennemis.size() < maxEnnemis) {
            cadenceApparition++;
            if (cadenceApparition >= intervalleSpawn) {
                cadenceApparition = 0;

                int nbASpawner = (rand.nextInt(100) < 35) ? 2 : 1;
                for (int i = 0; i < nbASpawner && ennemis.size() < maxEnnemis; i++) {
                    int choixType = rand.nextInt(12);
                    String type;
                    if (choixType < 4) {
                        type = "ASTEROIDE";
                    } else if (choixType < 7) {
                        type = "VAISSEAU_VISE";
                    } else if (choixType < 10) {
                        type = "VAISSEAU_GUIDE";
                    } else {
                        type = "PLANETE";
                    }

                    int x = rand.nextInt(Math.max(1, largeurEcran - 60));
                    ennemis.add(new Ennemi(x, -60, type, multStats));
                }
            }
        } else {
            cadenceApparition = 0;
        }

        double centreJoueurX = vaisseauX + tailleVaisseau / 2.0;
        double centreJoueurY = vaisseauY + tailleVaisseau / 2.0;

        Iterator<Ennemi> it = ennemis.iterator();
        while (it.hasNext()) {
            Ennemi en = it.next();
            en.y += en.vitesseY;

            if (en.doitTirer()) {
                double origineX = en.x + en.taille / 2.0 - 3;
                double origineY = en.y + en.taille;

                if (en.type.equals("VAISSEAU_VISE")) {
                    double dx = centreJoueurX - origineX;
                    double dy = centreJoueurY - origineY;
                    double dist = Math.hypot(dx, dy);
                    double vitesseBalle = 6.0;
                    double vx = (dist > 0) ? (dx / dist) * vitesseBalle : 0;
                    double vy = (dist > 0) ? (dy / dist) * vitesseBalle : vitesseBalle;
                    int degatsTir = Math.max(1, (int) Math.min(Integer.MAX_VALUE / 4L, Math.round(15 * multStats)));
                    tirsEnnemis.add(new TirEnnemi(origineX, origineY, vx, vy, degatsTir, false, vitesseBalle, 240));
                } else if (en.type.equals("VAISSEAU_GUIDE")) {
                    double vitesseBalle = 4.2;
                    int degatsGuide = Math.max(1, (int) Math.min(Integer.MAX_VALUE / 4L, Math.round(7 * multStats)));
                    tirsEnnemis.add(new TirEnnemi(origineX, origineY, 0, vitesseBalle, degatsGuide, true, vitesseBalle, 210));
                }
            }

            if (en.y > hauteurEcran) {
                it.remove();
            }
        }
    }

    private int ajusterDegatsRecus(int degatsBruts) {
        if (estEnModeUlt()) {
            if (vaisseauActif.modeUlt.equals("BOMBARDIER_LOURD") || vaisseauActif.modeUlt.equals("OBUS_GEANT")) {
                return Math.max(1, degatsBruts / 2);
            }
            if (vaisseauActif.modeUlt.equals("TIR_ECLAIR")) {
                return Math.max(1, (int) Math.round(degatsBruts * 0.65));
            }
        }
        return degatsBruts;
    }

    private void verifierCollisions() {
        Rectangle rectVaisseau = new Rectangle((int)vaisseauX, (int)vaisseauY, tailleVaisseau, tailleVaisseau);

        Iterator<Tir> itTir = tirs.iterator();
        while (itTir.hasNext()) {
            Tir t = itTir.next();
            int largeurTir = (t.rayonExplosion > 0) ? 12 : 6;
            int hauteurTir = (t.rayonExplosion > 0) ? 12 : 15;
            Rectangle rectTir = new Rectangle((int)t.x, (int)t.y, largeurTir, hauteurTir);

            Iterator<Ennemi> itEn = ennemis.iterator();
            while (itEn.hasNext()) {
                Ennemi en = itEn.next();
                Rectangle rectEn = new Rectangle((int)en.x, (int)en.y, en.taille, en.taille);

                if (rectTir.intersects(rectEn)) {
                    if (t.rayonExplosion > 0) {
                        double impactX = t.x + largeurTir / 2.0;
                        double impactY = t.y + hauteurTir / 2.0;
                        Color couleurExplo = vaisseauActif.modeUlt.equals("OBUS_GEANT") ? Color.RED
                                : (vaisseauActif.modeUlt.equals("BOMBARDIER_LOURD") ? Color.MAGENTA : Color.CYAN);
                        appliquerDegatsZone(impactX, impactY, t.rayonExplosion, t.degats, couleurExplo);
                        if (!t.perforant) {
                            itTir.remove();
                            break;
                        }
                    } else {
                        en.vieActuelle -= t.degats;
                        if (en.vieActuelle <= 0) {
                            itEn.remove();
                            enregistrerElimination(en);
                        }
                        if (!t.perforant) {
                            itTir.remove();
                            break;
                        }
                    }
                }
            }
        }
        ajouterEnnemisEnAttente();

        Iterator<TirEnnemi> itTE = tirsEnnemis.iterator();
        while (itTE.hasNext()) {
            TirEnnemi te = itTE.next();
            Rectangle rectTE = new Rectangle((int)te.x, (int)te.y, 8, 8);

            if (rectVaisseau.intersects(rectTE)) {
                itTE.remove();
                vieActuelle -= ajusterDegatsRecus(te.degats);
                if (vieActuelle <= 0) {
                    vieActuelle = 0;
                    declencherGameOver();
                }
                break;
            }
        }

        Iterator<Ennemi> itEn = ennemis.iterator();
        while (itEn.hasNext()) {
            Ennemi en = itEn.next();
            Rectangle rectEn = new Rectangle((int)en.x, (int)en.y, en.taille, en.taille);

            if (rectVaisseau.intersects(rectEn)) {
                itEn.remove();
                vieActuelle -= ajusterDegatsRecus(en.degats * 15);
                if (vieActuelle <= 0) {
                    vieActuelle = 0;
                    declencherGameOver();
                }
                break;
            }
        }
        ajouterEnnemisEnAttente();
    }

    private void declencherGameOver() {
        gameOver = true;
        JoueurStats.argent += scorePartie;
    }

    @Override
    protected void paintComponent(Graphics g) {
        super.paintComponent(g);
        Graphics2D g2d = (Graphics2D) g;
        g2d.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);

        g2d.setColor(Color.WHITE);
        for (Point p : etoiles) {
            g2d.fillRect(p.x, p.y, 2, 2);
        }

        for (Tir t : tirs) {
            if (t.rayonExplosion > 0) {
                g2d.setColor(vaisseauActif.modeUlt.equals("OBUS_GEANT") ? Color.RED
                        : (vaisseauActif.modeUlt.equals("BOMBARDIER_LOURD") ? Color.MAGENTA : Color.CYAN));
                g2d.fillOval((int)t.x, (int)t.y, 12, 12);
            } else if (t.perforant) {
                g2d.setColor(Color.GREEN);
                g2d.fillRect((int)t.x, (int)t.y, 6, 18);
            } else {
                g2d.setColor(Color.YELLOW);
                g2d.fillRect((int)t.x, (int)t.y, 6, 15);
            }
        }

        for (ExplosionVisuelle ex : explosions) {
            float progression = 1.0f - (ex.framesRestantes / 14.0f);
            int rayonActuel = Math.max(8, (int)(ex.rayonMax * progression));
            g2d.setColor(ex.couleur);
            g2d.drawOval((int)(ex.x - rayonActuel), (int)(ex.y - rayonActuel), rayonActuel * 2, rayonActuel * 2);
        }

        for (TirEnnemi te : tirsEnnemis) {
            g2d.setColor(te.guide ? Color.ORANGE : Color.MAGENTA);
            g2d.fillOval((int)te.x, (int)te.y, 8, 8);
        }

        for (Ennemi en : ennemis) {
            g2d.setColor(en.couleur);
            if (en.type.startsWith("VAISSEAU")) {
                int[] exX = {(int) en.x + en.taille / 2, (int) en.x, (int) en.x + en.taille};
                int[] exY = {(int) en.y + en.taille, (int) en.y, (int) en.y};
                g2d.fillPolygon(exX, exY, 3);
            } else {
                g2d.fillOval((int) en.x, (int) en.y, en.taille, en.taille);
            }
        }

        g2d.setColor(estEnModeUlt() ? Color.WHITE : vaisseauActif.couleur);
        int[] xPoints = {(int) vaisseauX + tailleVaisseau / 2, (int) vaisseauX, (int) vaisseauX + tailleVaisseau};
        int[] yPoints = {(int) vaisseauY, (int) vaisseauY + tailleVaisseau, (int) vaisseauY + tailleVaisseau};
        g2d.fillPolygon(xPoints, yPoints, 3);

        g2d.setColor(Color.WHITE);
        g2d.setFont(new Font("Arial", Font.BOLD, 14));
        g2d.drawString("Score : " + scorePartie, 15, 25);
        g2d.drawString(String.format("Mult : x%.1f (%d kills)", getMultiplicateurStats(), killsPartie), 165, 25);

        g2d.drawString("Vie:", 15, 50);
        g2d.setColor(Color.DARK_GRAY);
        g2d.fillRect(50, 38, 120, 16);
        g2d.setColor(Color.RED);
        g2d.fillRect(50, 38, (int)(120 * Math.max(0.0, Math.min(1.0, (double)vieActuelle / vieMax))), 16);
        g2d.setColor(Color.WHITE);
        g2d.drawRect(50, 38, 120, 16);

        g2d.drawString("Super (E):", 15, 75);
        g2d.setColor(Color.DARK_GRAY);
        g2d.fillRect(90, 63, 120, 16);
        g2d.setColor(estEnModeUlt() ? Color.ORANGE : Color.BLUE);
        double ratioBarre = estEnModeUlt()
                ? (ticksModeUltRestants / (double) DUREE_MODE_ULT_TICKS)
                : (superPouvoir.getJauge() / 100.0);
        g2d.fillRect(90, 63, (int)(120 * Math.max(0.0, Math.min(1.0, ratioBarre))), 16);
        g2d.setColor(Color.WHITE);
        g2d.drawRect(90, 63, 120, 16);

        if (estEnModeUlt()) {
            double secondesRestantes = ticksModeUltRestants * 0.016;
            g2d.setColor(Color.ORANGE);
            g2d.drawString(String.format("%s (%.1fs)", vaisseauActif.nomUlt, secondesRestantes), 220, 75);
        } else if (superPouvoir.estPret()) {
            g2d.setColor(Color.YELLOW);
            g2d.drawString("PRET !", 220, 75);
        }

        g2d.setColor(Color.LIGHT_GRAY);
        g2d.setFont(new Font("Arial", Font.PLAIN, 12));
        g2d.drawString(String.format("%s (x%.1f score) | Recharge : /%.2f",
                difficulte.libelle, difficulte.multiplicateurScore, superPouvoir.getMultiplicateurLenteur()), 15, 98);

        if (gameOver) {
            g2d.setColor(new Color(0, 0, 0, 220));
            g2d.fillRect(0, 0, largeurEcran, hauteurEcran);
            g2d.setColor(Color.RED);
            g2d.setFont(new Font("Arial", Font.BOLD, 32));
            g2d.drawString("GAME OVER", largeurEcran / 2 - 100, hauteurEcran / 2 - 40);
            g2d.setColor(Color.WHITE);
            g2d.setFont(new Font("Arial", Font.PLAIN, 16));
            g2d.drawString("Points gagnés : " + scorePartie, largeurEcran / 2 - 75, hauteurEcran / 2);
            g2d.drawString("Appuyez sur 'M' pour le Menu", largeurEcran / 2 - 100, hauteurEcran / 2 + 40);
        }
    }

    @Override
    public void keyPressed(KeyEvent e) {
        int code = e.getKeyCode();
        if (code == KeyEvent.VK_LEFT || code == KeyEvent.VK_Q) gauche = true;
        if (code == KeyEvent.VK_RIGHT || code == KeyEvent.VK_D) droite = true;
        if (code == KeyEvent.VK_UP || code == KeyEvent.VK_Z) haut = true;
        if (code == KeyEvent.VK_DOWN || code == KeyEvent.VK_S) bas = true;
        if (code == KeyEvent.VK_SPACE) tirAppuye = true;

        if (code == KeyEvent.VK_E && superPouvoir.estPret() && !estEnModeUlt()) {
            superPouvoir.utiliser();
            ticksModeUltRestants = DUREE_MODE_ULT_TICKS;
            cooldownTirUlt = 0;
        }

        if (code == KeyEvent.VK_M && gameOver) {
            fenetre.afficherMenu();
        }
    }

    @Override
    public void keyReleased(KeyEvent e) {
        int code = e.getKeyCode();
        if (code == KeyEvent.VK_LEFT || code == KeyEvent.VK_Q) gauche = false;
        if (code == KeyEvent.VK_RIGHT || code == KeyEvent.VK_D) droite = false;
        if (code == KeyEvent.VK_UP || code == KeyEvent.VK_Z) haut = false;
        if (code == KeyEvent.VK_DOWN || code == KeyEvent.VK_S) bas = false;
        if (code == KeyEvent.VK_SPACE) tirAppuye = false;
    }

    @Override
    public void keyTyped(KeyEvent e) {}
}
