import javax.swing.*;

public class SpaceShooterFrame extends JFrame {
    private ResolutionJeu resolutionActuelle = ResolutionJeu.MOBILE_450x800;
    private MenuPanel menuPanel;

    public SpaceShooterFrame() {
        setTitle("Space Shooter");
        setDefaultCloseOperation(JFrame.EXIT_ON_CLOSE);
        setResizable(false);
        afficherMenu();
        setVisible(true);
    }

    public ResolutionJeu getResolutionActuelle() {
        return resolutionActuelle;
    }

    public void definirResolution(ResolutionJeu nouvelleRes) {
        this.resolutionActuelle = nouvelleRes;
        appliquerTailleFenetre();
    }

    private void appliquerTailleFenetre() {
        pack();
        setLocationRelativeTo(null);
        revalidate();
        repaint();
    }

    public void afficherMenu() {
        getContentPane().removeAll();
        menuPanel = new MenuPanel(this);
        add(menuPanel);
        appliquerTailleFenetre();
    }

    public void afficherAmeliorations() {
        getContentPane().removeAll();
        AmeliorationPanel panel = new AmeliorationPanel(this);
        add(panel);
        appliquerTailleFenetre();
    }

    public void lancerJeu(Difficulte difficulte) {
        getContentPane().removeAll();
        JeuPanel jeu = new JeuPanel(this, difficulte, resolutionActuelle);
        add(jeu);
        appliquerTailleFenetre();
        jeu.requestFocusInWindow();
    }
}