public class SuperPouvoir {
    private double jauge = 0.0;
    private final double maxJauge = 100.0;
    private int nombreUtilisations = 0;
    private boolean enCours = false;

    public void setEnCours(boolean enCours) {
        this.enCours = enCours;
    }

    public boolean isEnCours() {
        return enCours;
    }

    public int getNombreUtilisations() {
        return nombreUtilisations;
    }

    // Plus on utilise l'ult, plus la jauge met de temps à se remplir
    public double getMultiplicateurLenteur() {
        return 1.0 + (nombreUtilisations * 0.25);
    }

    public void chargerParTemps() {
        if (enCours) {
            return; // Ne se recharge pas pendant l'ult
        }
        if (jauge < maxJauge) {
            double gain = 0.035 / getMultiplicateurLenteur();
            jauge = Math.min(maxJauge, jauge + gain);
        }
    }

    public void chargerParKill(double coefficient) {
        if (enCours) {
            return; // Ne se recharge pas pendant l'ult
        }
        double gain = (15.0 * coefficient) / getMultiplicateurLenteur();
        jauge = Math.min(maxJauge, jauge + gain);
    }

    public boolean estPret() {
        return !enCours && jauge >= maxJauge;
    }

    public void utiliser() {
        if (estPret()) {
            jauge = 0.0;
            nombreUtilisations++;
            enCours = true;
        }
    }

    public double getJauge() {
        return jauge;
    }
}