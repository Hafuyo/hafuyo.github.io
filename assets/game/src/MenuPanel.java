import javax.swing.*;
import java.awt.*;

public class MenuPanel extends JPanel {
    private static Difficulte difficulteChoisie = Difficulte.FACILE;

    public MenuPanel(SpaceShooterFrame fenetre) {
        ResolutionJeu res = fenetre.getResolutionActuelle();
        setPreferredSize(new Dimension(res.largeur, res.hauteur));
        setBackground(Color.BLACK);
        setLayout(null);

        int centreX = res.largeur / 2;

        JLabel titre = new JLabel("SPACE SHOOTER", SwingConstants.CENTER);
        titre.setBounds(centreX - 200, 80, 400, 50);
        titre.setForeground(Color.WHITE);
        titre.setFont(new Font("Arial", Font.BOLD, 30));
        add(titre);

        JLabel lblArgent = new JLabel("Argent : " + JoueurStats.argent + " pts", SwingConstants.CENTER);
        lblArgent.setBounds(centreX - 160, 125, 320, 25);
        lblArgent.setForeground(Color.YELLOW);
        lblArgent.setFont(new Font("Arial", Font.BOLD, 14));
        add(lblArgent);

        JButton btnDifficulte = new JButton("DIFFICULTE : " + difficulteChoisie.libelle.toUpperCase());
        btnDifficulte.setBounds(centreX - 145, 165, 290, 42);
        btnDifficulte.setBackground(Color.LIGHT_GRAY);
        btnDifficulte.setForeground(Color.BLACK);
        btnDifficulte.setFont(new Font("Arial", Font.BOLD, 13));
        btnDifficulte.setFocusPainted(false);
        btnDifficulte.addActionListener(e -> {
            difficulteChoisie = suivant(difficulteChoisie);
            btnDifficulte.setText("DIFFICULTE : " + difficulteChoisie.libelle.toUpperCase());
        });
        add(btnDifficulte);

        JButton btnResolution = new JButton("RESOLUTION : " + res.libelle);
        btnResolution.setBounds(centreX - 145, 220, 290, 42);
        btnResolution.setBackground(Color.CYAN);
        btnResolution.setForeground(Color.BLACK);
        btnResolution.setFont(new Font("Arial", Font.BOLD, 13));
        btnResolution.setFocusPainted(false);
        btnResolution.addActionListener(e -> {
            fenetre.definirResolution(res.suivante());
            fenetre.afficherMenu();
        });
        add(btnResolution);

        JButton btnJouer = new JButton("JOUER");
        btnJouer.setBounds(centreX - 125, 290, 250, 50);
        btnJouer.setBackground(Color.GREEN);
        btnJouer.setForeground(Color.BLACK);
        btnJouer.setFont(new Font("Arial", Font.BOLD, 18));
        btnJouer.setFocusPainted(false);
        btnJouer.addActionListener(e -> fenetre.lancerJeu(difficulteChoisie));
        add(btnJouer);

        JButton btnAmeliorer = new JButton("GARAGE & PALIERS");
        btnAmeliorer.setBounds(centreX - 125, 360, 250, 50);
        btnAmeliorer.setBackground(Color.YELLOW);
        btnAmeliorer.setForeground(Color.BLACK);
        btnAmeliorer.setFont(new Font("Arial", Font.BOLD, 16));
        btnAmeliorer.setFocusPainted(false);
        btnAmeliorer.addActionListener(e -> fenetre.afficherAmeliorations());
        add(btnAmeliorer);
    }

    private Difficulte suivant(Difficulte act) {
        if (act == Difficulte.FACILE) {
            return Difficulte.NORMAL;
        }
        if (act == Difficulte.NORMAL) {
            return Difficulte.DIFFICILE;
        }
        return Difficulte.FACILE;
    }
}