import java.awt.Color;

public class Ennemi {
    public double x, y, vitesseY;
    public int taille;
    public String type; // "ASTEROIDE", "PLANETE", "VAISSEAU_VISE", "VAISSEAU_GUIDE"
    public int degats;
    public int vieMax;
    public int vieActuelle;
    public double coefficientSuper;
    public Color couleur;

    private int timerTir = 0;
    private int cadenceTirVise = 85;
    private int cooldownTirGuide = 180;

    public Ennemi(double x, double y, String type, double multiplicateurStats) {
        this.x = x;
        this.y = y;
        this.type = type;

        int vieBase;
        int degatsBase;

        if (type.equals("PLANETE")) {
            this.taille = 60;
            this.vitesseY = 0.8;
            degatsBase = 3;
            vieBase = 6;
            this.coefficientSuper = 1.0;
            this.couleur = new Color(200, 100, 50);
        } else if (type.equals("VAISSEAU_VISE")) {
            this.taille = 35;
            this.vitesseY = 1.7;
            degatsBase = 1;
            vieBase = 2;
            this.coefficientSuper = 0.5;
            this.couleur = Color.RED;
        } else if (type.equals("VAISSEAU_GUIDE")) {
            this.taille = 35;
            this.vitesseY = 1.5;
            degatsBase = 1;
            vieBase = 2;
            this.coefficientSuper = 0.5;
            this.couleur = Color.ORANGE;
        } else { // ASTEROIDE
            this.taille = 30;
            this.vitesseY = 2.5;
            degatsBase = 1;
            vieBase = 1;
            this.coefficientSuper = 0.3;
            this.couleur = Color.GRAY;
        }

        long vieCalculee = Math.round(vieBase * multiplicateurStats);
        long degatsCalcules = Math.round(degatsBase * multiplicateurStats);
        this.vieMax = (int) Math.max(1L, Math.min(Integer.MAX_VALUE / 4L, vieCalculee));
        this.vieActuelle = this.vieMax;
        this.degats = (int) Math.max(1L, Math.min(Integer.MAX_VALUE / 4L, degatsCalcules));
    }

    public boolean peutTirer() {
        return type.equals("VAISSEAU_VISE") || type.equals("VAISSEAU_GUIDE");
    }

    public boolean doitTirer() {
        if (type.equals("VAISSEAU_VISE")) {
            timerTir++;
            if (timerTir >= cadenceTirVise) {
                timerTir = 0;
                return true;
            }
        } else if (type.equals("VAISSEAU_GUIDE")) {
            timerTir++;
            if (timerTir >= cooldownTirGuide) {
                timerTir = 0;
                return true;
            }
        }
        return false;
    }
}