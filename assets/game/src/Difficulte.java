public enum Difficulte {
    FACILE("Facile", 30, 10, 0.8),
    NORMAL("Normal", 65, 5, 1.0),
    DIFFICILE("Difficile", 140, 1, 1.2);

    public final String libelle;
    public final int maxEnnemisCap;
    public final int killsParPalierMult;
    public final double multiplicateurScore;

    Difficulte(String libelle, int maxEnnemisCap, int killsParPalierMult, double multiplicateurScore) {
        this.libelle = libelle;
        this.maxEnnemisCap = maxEnnemisCap;
        this.killsParPalierMult = killsParPalierMult;
        this.multiplicateurScore = multiplicateurScore;
    }
}