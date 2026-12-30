# RésaResto

RésaResto est un **site de test de réservation en ligne** pour **Chez Lina**, un petit bistrot fictif à Paris. Le projet permet de gérer une réservation de A à Z. Le client choisit un créneau sans créer de compte, reçoit une confirmation par e-mail et peut annuler depuis le lien reçu. L’équipe suit les arrivées et les absences, enregistre les demandes par téléphone et règle le nombre de couverts par créneau.

Le principal défi est d’**éviter la surréservation lorsque deux clients réservent en même temps**. S’il reste deux places à 20 h et que deux groupes de deux valident au même moment, une seule réservation est confirmée. L’autre client peut choisir un nouvel horaire sans ressaisir ses coordonnées.

**[Ouvrir le site d’aperçu et de test (staging)](https://resarestobato-latest.onrender.com/)**

> Cet environnement est réservé aux essais. Le serveur SMTP est actuellement hors service en staging. Vous pouvez tester la réservation, mais vous ne recevrez pas d’e-mail de confirmation ni de lien d’annulation.

## Aperçu du projet

| Accueil                                                                                     | Carte du bistrot                                                                                                 |
| ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| ![Accueil de Chez Lina avec le bouton Réserver une table](public/photos/readmeCapture1.png) | ![Entrées, plats et desserts avec leurs prix](public/photos/readmeCapture2.png)                                  |
| **Infos pratiques**                                                                         | **Tableau de bord du personnel**                                                                                 |
| ![Horaires, adresse et lien vers l’itinéraire](public/photos/readmeCapture3.png)            | ![Services du midi et du soir avec le nombre de couverts par créneau](public/photos/readmeCapture4Dashboard.png) |

### Deux demandes pour les dernières places

Deux clients choisissent chacun une table pour deux à 20 h 30.

![Deux formulaires de réservation ouverts côte à côte pour le même créneau](public/photos/readmeCapture5ResaConcurrentielle1.png)

Après validation, le créneau est complet. À gauche, le formulaire conserve les coordonnées du client et l’invite à choisir un autre horaire.

![Message de créneau complet et coordonnées conservées dans le formulaire de gauche](public/photos/readmeCapture6ResaConcurentielle2.png)

## Développement local

Utiliser Node.js 22.23 et npm.

1. Lancer `npm install` puis versionner le fichier `package-lock.json` généré. Les installations suivantes utilisent `npm ci`.
2. Lancer `npm run dev` puis ouvrir http://localhost:3000.
3. Pour PostgreSQL et Mailpit, lancer `docker compose up -d db mailpit`. Pour exécuter aussi le site dans Docker, utiliser `docker compose up --build` à la place du serveur local.

Les identifiants Docker sont réservés au développement local. Mailpit est visible sur http://localhost:8025.

## Démo Docker isolée

La démo utilise son propre projet Docker Compose (`resaresto-demo`) et sa propre base PostgreSQL sur le port **5433**. Toutes les commandes ci-dessous se lancent à la racine du dépôt.

### Premier lancement

1. Démarrez Docker Desktop et vérifiez que les dépendances npm sont installées.
2. Lancez `npm run demo`. Attendez que la base soit prête (`healthy` dans `npm run demo:ps`).
3. Initialisez la base vide. Le démarrage de Docker seul ne crée ni les tables ni le compte du personnel. Seul un humain exécute les deux commandes suivantes, dans cet ordre.

> **Attention** — `seed` efface toutes les réservations de la démo et remet les 40 créneaux à 10 couverts. Conservez le préfixe `DATABASE_URL` sur chaque ligne pour cibler la base de démo.

```sh
DATABASE_URL=postgresql://demo:demo@127.0.0.1:5433/demo npm run migrate
DATABASE_URL=postgresql://demo:demo@127.0.0.1:5433/demo npm run seed
```

### Tester la démo

- **Client** — [Accueil](http://localhost:3100/) et [réservation](http://localhost:3100/reserver).
- **Personnel** — [Connexion](http://localhost:3100/login), [tableau de bord](http://localhost:3100/dashboard) et [capacités des créneaux](http://localhost:3100/dashboard/creneaux).
- **E-mails** — [Mailpit](http://localhost:8026/) reçoit les confirmations et permet de tester le lien d’annulation.

Connectez-vous avec `demo@example.com` et le mot de passe `demo1234`. Si le compte existe déjà, `seed` conserve son mot de passe.

Dans le tableau de bord, sélectionnez l’un des deux premiers jours d’ouverture à partir de la date d’initialisation, jour même inclus. Les dix réservations de démo sont réparties sur ces deux jours. Si vous initialisez la démo un dimanche ou un lundi, choisissez le mardi suivant. Le premier jour, le créneau de 12 h 30 est complet et celui de 20 h compte six couverts réservés.

### Arrêter et relancer

- `npm run demo:stop` arrête la démo et conserve les données PostgreSQL.
- `npm run demo` reconstruit l’image et relance les services. Inutile de relancer `seed` après un redémarrage. Reconnectez-vous, car le secret de session change à chaque redémarrage du conteneur applicatif.
- `npm run demo:ps` affiche les services de la démo. À la racine, `docker compose ps` cible le développement.
- `npm run demo:test` exécute Playwright sur la démo en cours, sans démarrer le site de développement.

### Dépannage

- **« Connexion indisponible » au premier lancement** — Vérifiez les services avec `npm run demo:ps` et assurez-vous que les deux commandes d’initialisation ont réussi sur le port 5433.
- **« Chargement du service… » persistant sur `127.0.0.1`** — Ouvrez la [connexion sur localhost](http://localhost:3100/login) et reconnectez-vous en gardant ce même hôte pour tout le parcours du personnel.

## Configuration locale

La page provisoire fonctionne sans configuration. Pour les futurs services, renseigner manuellement dans `.env` les variables nécessaires.

- `DATABASE_URL=postgresql://resaresto:resaresto@localhost:5432/resaresto`
- `APP_URL=http://localhost:3000`
- `SMTP_HOST=localhost`, `SMTP_PORT=1025`, éventuellement `SMTP_USER`, `SMTP_PASS` et `SMTP_FROM`
- `SESSION_SECRET` à générer localement (32 caractères minimum)

## Vérifications

- `npm test` utilise un double de PostgreSQL.
- `npx playwright install chromium` puis `npm run test:e2e` vérifient la page provisoire.
- `npm run lint`, `npm run format`, `npm run build` puis `npm start`.

## Base de données

Seul un humain lance `npm run migrate` et `npm run seed`. Les fichiers SQL de `migrations/` sont triés par nom et contiennent les marqueurs `-- up` puis `-- down` sur des lignes séparées. Seule la section montante est appliquée.
Après les migrations, lancer `npm run seed` depuis la machine hôte avec une base locale de démonstration uniquement (`localhost`, `127.0.0.1` ou `::1`). La commande refuse la production.

**Cette commande efface toutes les réservations** et remet les 40 capacités à 10. Elle recrée dix réservations sur les deux prochains jours d’ouverture, aujourd’hui compris. Le premier jour, 12 h 30 est complet et 6 couverts sont réservés à 20 h.

Le compte `demo@example.com` est créé avec le mot de passe `demo1234` uniquement s’il manque. Un compte existant conserve son mot de passe.
