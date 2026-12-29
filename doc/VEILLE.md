# Audit de sécurité — RésaResto

**29 décembre 2026 · Revue statique en lecture seule**

**Verdict global 🟠 — Des corrections sont recommandées avant la mise en production.**

L’application dispose de bonnes fondations de sécurité, notamment pour les requêtes SQL, les transactions PostgreSQL et la protection des réservations. Les principaux risques concernent l’authentification, la gestion des sessions et la protection des données personnelles.

> **Suivi du 29 décembre 2026 — SEC-01 corrigé.** La [route de connexion](../app/api/auth/route.ts) applique désormais un [délai progressif et des quotas](../lib/login-limit.ts) par IP et par adresse normalisée. Les seuils et limites de déploiement figurent dans [SPEC.md](../SPEC.md), section 7. Le rapport ci-dessous conserve les constats de l’audit initial.

## 1. Synthèse

| Domaine | Évaluation | Risque résiduel |
| --- | --- | --- |
| Injection SQL | 🟢 Satisfaisant | Faible |
| Autorisation et authentification | 🟠 À renforcer | Élevé |
| Fuite de données | 🟠 À renforcer | Modéré |
| Transactions | 🟢 Satisfaisant | Faible |
| Formulaires intersites (CSRF) | 🟡 À consolider | Faible |
| E-mails | 🟠 À renforcer | Modéré |
| Secrets et configuration | 🟢 Satisfaisant sur le périmètre inspecté | Faible |

## 2. Injection SQL

### 🟢 Protections satisfaisantes

Les requêtes SQL examinées utilisent les paramètres PostgreSQL `$1`, `$2`, etc. Les fragments SQL interpolés proviennent de constantes internes. Les données saisies sont également validées côté serveur.

**Fichiers examinés**

- [lib/reservations.ts](../lib/reservations.ts)
- [lib/reservation-token.ts](../lib/reservation-token.ts)
- [lib/users.ts](../lib/users.ts)
- [lib/slots.ts](../lib/slots.ts)
- [app/api/auth/route.ts](../app/api/auth/route.ts)

Aucune injection SQL identifiée dans les requêtes examinées.

**Recommandation** — Conserver systématiquement cette convention pour les futures fonctionnalités.

## 3. Autorisation et authentification

### 🔴 SEC-01 — Absence de limitation des tentatives de connexion

**Gravité élevée** · [app/api/auth/route.ts](../app/api/auth/route.ts#L25)

La route de connexion ne limite pas le nombre de tentatives. Ce choix est explicitement documenté dans la [spécification](../SPEC.md).

Les risques comprennent les tentatives répétées de connexion et la saturation des ressources du serveur, notamment en raison du coût de calcul d’Argon2id.

**Corrections recommandées**

- Limiter les tentatives par adresse IP et par compte.
- Introduire un délai progressif après plusieurs échecs.
- Journaliser les échecs sans enregistrer les mots de passe.
- Conserver les messages d’erreur génériques.

Voir le [guide d’authentification OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html).

### 🟠 SEC-02 — Sessions impossibles à révoquer individuellement

**Gravité modérée** · [lib/session.ts](../lib/session.ts#L14) · [app/api/auth/route.ts](../app/api/auth/route.ts#L57)

Une session reste valable pendant 30 jours. La déconnexion supprime le cookie du navigateur, mais une copie de celui-ci reste utilisable jusqu’à son expiration, tant que le compte existe.

**Corrections recommandées**

- Prévoir une révocation des sessions côté serveur.
- Réduire leur durée de validité.
- Permettre la déconnexion de tous les appareils.

### 🟠 SEC-03 — Gestion insuffisante des comptes du personnel

**Gravité modérée** · [app/api/users/handlers.ts](../app/api/users/handlers.ts)

Tous les employés disposent des mêmes droits et peuvent créer de nouveaux comptes. L’application ne propose ni désactivation de compte ni changement de mot de passe. Le départ d’un employé nécessite donc une intervention directe en base.

**Corrections recommandées**

- Introduire un rôle administrateur.
- Réserver la gestion des comptes à ce rôle.
- Permettre la désactivation immédiate d’un compte.
- Permettre le changement des mots de passe.

Ces limites sont déjà documentées dans [SPEC.md](../SPEC.md).

### Points positifs

- Hachage Argon2id.
- Signature HMAC-SHA256 des sessions.
- Comparaison de signature en temps constant.
- Cookies `HttpOnly`, `Secure` et `SameSite=Lax`.
- Vérification de l’existence du compte à chaque authentification.
- Protection côté serveur des pages du personnel.
- Origine d’une réservation déterminée par la session.
- Réponse de connexion générique pour les comptes inconnus.

## 4. Fuite de données

### 🟠 SEC-04 — Journalisation trop détaillée des erreurs

**Gravité modérée** · [app/api/health/route.ts:18](../app/api/health/route.ts#L18) · [app/api/reservations/handlers.ts:132](../app/api/reservations/handlers.ts#L132)

La route de santé journalise directement l’objet d’erreur PostgreSQL. La route des réservations conserve également une partie de la pile d’exécution.

Selon l’erreur rencontrée, les journaux pourraient contenir des informations techniques internes ou des données sensibles. Aucune fuite effective n’a été constatée pendant cette revue.

**Correction recommandée** — Centraliser la journalisation et limiter les informations enregistrées aux codes d’erreur autorisés et à un identifiant de requête.

### 🟠 SEC-05 — Jetons d’annulation présents dans les URL

**Gravité modérée** · [lib/mailer.ts](../lib/mailer.ts#L6) · [lib/reservation-token.ts](../lib/reservation-token.ts)

Le lien d’annulation contient un jeton donnant accès à la réservation. Celui-ci peut être conservé dans l’historique du navigateur ou dans les journaux des infrastructures intermédiaires. La consultation reste également possible après la date de réservation.

**Corrections recommandées**

- Masquer les jetons dans les journaux HTTP.
- Appliquer `Referrer-Policy: no-referrer` aux pages concernées.
- Définir une expiration pour l’accès en consultation.
- Interdire la mise en cache des pages sensibles.

### 🟠 SEC-06 — Conservation des données personnelles

**Gravité modérée**

La durée de conservation des noms, téléphones, adresses e-mail et notes reste à définir dans la section 12 de [SPEC.md](../SPEC.md).

**Corrections recommandées**

- Définir une durée de conservation justifiée.
- Anonymiser ou supprimer les anciennes réservations.
- Documenter les droits des clients et l’utilisation de leurs données.

### Points positifs

- Jetons aléatoires de 32 octets.
- Stockage du hachage des jetons uniquement.
- Aucun mot de passe renvoyé par les API examinées.
- Les réponses par jeton excluent le nom, le téléphone, l’e-mail et les notes.
- Les API sensibles examinées utilisent `Cache-Control: no-store`.
- L’API de disponibilité renvoie uniquement un indicateur de disponibilité par créneau.

## 5. Transactions et réservations simultanées

### 🟢 Architecture satisfaisante

La [création d’une réservation](../lib/reservations.ts#L44) repose sur une transaction PostgreSQL correctement structurée.

| Protection | Résultat |
| --- | --- |
| Transaction explicite `BEGIN` | ✅ |
| Même connexion pendant la transaction | ✅ |
| Verrouillage du créneau `FOR UPDATE` | ✅ |
| Recalcul des places après verrouillage | ✅ |
| Verrou transactionnel par e-mail | ✅ |
| Validation avec `COMMIT` | ✅ |
| Annulation avec `ROLLBACK` | ✅ |
| Libération de la connexion dans `finally` | ✅ |
| Envoi de l’e-mail après validation | ✅ |

Les changements de statut et les annulations utilisent également des mises à jour SQL conditionnelles. La conception est cohérente avec l’objectif d’empêcher les réservations simultanées de dépasser la capacité.

### 🟡 SEC-07 — Limitation par IP conservée en mémoire

**Gravité faible à modérée selon le déploiement** · [app/api/reservations/handlers.ts](../app/api/reservations/handlers.ts#L37)

Le compteur est local au processus et dépend de la fiabilité de l’en-tête `X-Forwarded-For`. Il est réinitialisé au redémarrage et ne sera pas partagé entre plusieurs instances.

**Correction recommandée** — Vérifier la configuration du reverse proxy et prévoir un stockage partagé des compteurs si l’application évolue vers plusieurs instances.

**À valider** — Le comportement concurrent réel avec PostgreSQL reste à confirmer par un test d’intégration.

## 6. Formulaires intersites (CSRF)

### 🟡 SEC-08 — Protection présente, à consolider

**Gravité faible**

Les routes qui acceptent un corps JSON contrôlent le type de contenu. Les cookies utilisent également `SameSite=Lax`. Ces protections réduisent significativement le risque lié aux formulaires intersites classiques.

| Protection | Présence |
| --- | --- |
| Contrôle `Content-Type: application/json` | ✅ |
| Cookie `SameSite=Lax` | ✅ |
| Cookie `HttpOnly` | ✅ |
| Cookie `Secure` | ✅ |
| Annulation sans effet lors d’un simple GET | ✅ |
| Vérification explicite de `Origin` | ❌ |
| Jeton CSRF dédié | ❌ |

L’absence de jeton CSRF dédié ne constitue pas, à elle seule, une vulnérabilité démontrée dans cette architecture.

**Corrections recommandées**

- Contrôler l’origine des requêtes qui modifient des données.
- Centraliser cette protection pour les méthodes `POST`, `PUT`, `PATCH` et `DELETE`.
- Maintenir une politique CORS restrictive.

Voir le [guide de prévention CSRF OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html).

## 7. Sécurité des e-mails

### 🟠 SEC-09 — HTTPS non imposé pour les liens de réservation

**Gravité modérée** · [lib/mailer.ts:12](../lib/mailer.ts#L12)

La fonction de construction du lien accepte les protocoles HTTP et HTTPS, y compris en production. Une erreur de configuration pourrait donc conduire à l’envoi de liens de réservation non chiffrés.

**Correction recommandée** — Imposer HTTPS en production et réserver HTTP au développement local.

### 🟠 SEC-10 — Chiffrement SMTP conditionnel

**Gravité modérée** · [lib/mailer.ts:57](../lib/mailer.ts#L57)

Le chiffrement TLS est exigé lorsque des identifiants SMTP sont configurés. Sans identifiants, hors connexion TLS implicite, le chiffrement n’est pas obligatoire.

**Correction recommandée** — Exiger une connexion SMTP chiffrée en production, indépendamment de la présence d’identifiants.

Voir la [configuration SMTP de Nodemailer](https://nodemailer.com/smtp).

### 🟡 SEC-11 — Envoi possible à une adresse non vérifiée

**Gravité faible à modérée**

Une réservation publique déclenche un e-mail vers une adresse renseignée librement. Les limites existantes réduisent le risque d’abus, mais ne garantissent pas que le destinataire est à l’origine de la réservation.

**Corrections recommandées**

- Ajouter une limitation temporelle propre aux envois par destinataire.
- Renforcer la validation des adresses e-mail.
- Vérifier la configuration SPF, DKIM et DMARC du domaine d’envoi.

### Points positifs

- E-mails en texte brut.
- Aucun nom ni commentaire utilisateur dans le contenu.
- Expéditeur contrôlé par la configuration serveur.
- URL construite depuis `APP_URL`.
- Erreurs SMTP génériques.
- Aucun jeton journalisé explicitement par le service d’envoi.
- Une panne SMTP ne supprime pas la réservation.

## 8. Secrets et fichiers d’environnement

Les deux scripts de la compétence `audit-security` ont été exécutés.

| Contrôle | Résultat |
| --- | --- |
| Recherche de secrets dans les sources | Aucun secret réel confirmé |
| Protection de `.env` par Git | ✅ Fichier ignoré |
| Suivi de `.env` par Git | ✅ Non suivi |
| Lecture du contenu de `.env` | Non effectuée |
| Lecture du dossier `secrets` | Non effectuée |

Les candidats signalés par le scanner correspondent notamment à des noms de variables, des jetons générés dynamiquement, des données de test, des identifiants de démonstration et des scripts d’outillage.

Le scanner n’a pas détecté de fichier `.env` accessible à la racine. Les restrictions d’accès empêchent de tirer une conclusion sur sa présence réelle ou son contenu.

## 9. Plan de correction priorisé

| Priorité | Référence | Correction | Effort estimé |
| --- | --- | --- | --- |
| 🔴 P1 | SEC-01 | Limiter les tentatives de connexion | Moyen |
| 🟠 P2 | SEC-02 | Rendre les sessions révocables | Moyen |
| 🟠 P2 | SEC-03 | Administrer et désactiver les comptes | Important |
| 🟠 P2 | SEC-04 | Assainir les journaux | Faible |
| 🟠 P2 | SEC-05 | Protéger les URL contenant les jetons | Faible |
| 🟠 P2 | SEC-06 | Définir la conservation des données | Moyen |
| 🟠 P2 | SEC-09 | Imposer HTTPS en production | Faible |
| 🟠 P2 | SEC-10 | Imposer TLS pour SMTP | Faible |
| 🟡 P3 | SEC-07 | Fiabiliser les compteurs par IP | Moyen |
| 🟡 P3 | SEC-08 | Renforcer la protection CSRF | Faible |
| 🟡 P3 | SEC-11 | Renforcer la protection contre les abus d’e-mails | Moyen |

## 10. Conclusion

**11 points d’amélioration identifiés**, dont un risque élevé concernant la connexion.

Les protections SQL et transactionnelles sont les points forts de RésaResto. Les priorités avant l’ouverture au public sont l’authentification, la gestion des accès du personnel et la confidentialité des données.

### Limites de l’audit

Cette revue statique couvre les sources applicatives examinées et les contrôles de secrets. Elle ne comprend pas de test d’intrusion, d’audit des dépendances, de test de charge, ni de validation sur une véritable base PostgreSQL. La configuration AWS mentionnée dans la spécification n’a pas pu être vérifiée, le fichier `infra/stack.yml` étant absent.

Aucun fichier applicatif n’a été modifié lors de l’audit.
