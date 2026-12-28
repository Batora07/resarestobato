# RésaResto

Socle technique et API de gestion des membres. Utiliser Node.js 22.23 et npm.

1. Lancer `npm install` puis versionner le fichier `package-lock.json` généré. Les installations suivantes utilisent `npm ci`.
2. Lancer `npm run dev` puis ouvrir http://localhost:3000.
3. Pour PostgreSQL et Mailpit, lancer `docker compose up -d db mailpit`. Pour exécuter aussi le site dans Docker, utiliser `docker compose up --build` à la place du serveur local.

Les identifiants Docker sont réservés au développement local. Mailpit est visible sur http://localhost:8025.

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
