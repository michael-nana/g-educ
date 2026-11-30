# Architecture de G-Éduc

État relevé dans le dépôt le 25 novembre 2026. Ce document décrit le code présent ; il ne confirme pas à lui seul la configuration des services hébergés ni l’état de la base de données de production.

## Vue d’ensemble

G-Éduc est une plateforme éducative composée d’une API, d’un back-office web et d’une application mobile.

```mermaid
flowchart LR
  Admin[Back-office React / Vite] -->|HTTP API| API[NestJS /api/v1]
  Mobile[Application Expo / React Native] -->|HTTP API| API
  API --> DB[(PostgreSQL via Prisma)]
  API --> Files[Stockage objet S3 compatible]
  API --> Push[Firebase Cloud Messaging]
  API --> SMS[Adaptateur SMS de développement]
  Mobile --> Local[(SQLite / stockage sécurisé)]
```

## Applications

### API (`api-g-educ`)

- NestJS, TypeScript et Prisma avec PostgreSQL.
- Préfixe REST global : `/api/v1` ; documentation Swagger : `/api/docs`.
- Les modules couvrent l’authentification et les utilisateurs, la structure académique et les leçons, les exercices et quiz, la progression et les flammes, la planification, les événements, les notifications, le tableau de bord et l’audit.
- La validation des entrées, la limitation de débit et les protections HTTP sont configurées au niveau de l’application.
- Les vidéos et autres fichiers passent par un stockage objet S3 compatible (configuration utilisée pour Backblaze B2).
- Les notifications push utilisent Firebase Admin et les jetons d’appareils enregistrés.

### Administration web (`g-educ/admin-g-educ`)

- React, TypeScript, Vite et React Router.
- Gère notamment les utilisateurs, les années et structures scolaires, les cours, les évaluations, les événements, les notifications et l’audit.
- Les listes de cours, exercices et quiz ont une zone de tableau limitée à cinq lignes visibles et défilable ; le menu latéral peut être réduit.

### Application mobile (`g-educ/mobile-g-educ`)

- Expo, React Native et Expo Router.
- Parcours élève pour les cours, les exercices et quiz, la progression, les événements et les notifications.
- SQLite et le stockage sécurisé sont utilisés côté appareil ; le projet configure également `expo-notifications`.
- Les états de chargement de contenu utilisent des squelettes dans les écrans concernés.

## Données et parcours pédagogiques

Prisma porte notamment les comptes et profils, années scolaires, classes, matières, chapitres et leçons, fichiers, évaluations/questions/tentatives, événements, notifications, activités et historiques d’audit.

Une évaluation (`Assessment`) peut référencer une leçon via un `lessonId` facultatif. Le lien est donc optionnel : les évaluations peuvent rester au niveau du chapitre. Quand un exercice est lié à une leçon, l’écran de la leçon peut proposer cet exercice à l’élève.

Les activités quotidiennes comprennent la leçon terminée, l’exercice terminé et le quiz terminé. Le système de flammes compte la première activité admissible de la journée et l’API expose son résultat au parcours mobile.

## Notifications de rappel de flamme

Un travail planifié est configuré à minuit dans le fuseau `Africa/Ouagadougou`. Il cible les comptes élève actifs non anonymisés qui n’ont pas désactivé le rappel. Le message actuel est : « C’est le moment d’allumer ta flamme ! » avec le texte « Termine une leçon, un exercice ou un quiz aujourd’hui. » La notification dans l’application est créée pour les comptes ciblés ; une notification push dépend de la présence d’un jeton d’appareil.

Le rappel est planifié dans le processus API. Son exécution à l’heure prévue suppose donc qu’un processus avec ce planificateur soit en fonctionnement. Le modèle conserve aussi une préférence `streakReminderTime` (valeur par défaut `18:00`), mais le rappel décrit ici utilise minuit fixe ; seule la préférence booléenne d’activation est consultée par ce traitement.

## Points à finaliser et limites

- L’intégration d’un fournisseur SMS de production n’est pas configurée. L’adaptateur actuellement utilisé journalise les messages ; un fournisseur et ses identifiants doivent être choisis et configurés pour envoyer de vrais SMS.
- La migration « assessment_lesson_link » est présente et a été appliquée à la base locale : Prisma retourne « Database schema is up to date » (six migrations détectées). L’état des autres bases, notamment de production, n’est pas vérifié.
- L’inventaire des endpoints `api-g-educ/ENDPOINTS-FRONTEND.md` porte une date antérieure (11 novembre 2026) et doit être comparé aux routes actuelles avant de servir de référence exhaustive.

## Évolutions récentes reflétées dans cette version

- Les quiz et exercices terminés peuvent maintenant contribuer à l’allumage de la flamme quotidienne, comme une leçon terminée.
- Le rappel quotidien de flamme à minuit et son message sont documentés.
- Le lien facultatif entre exercice/quiz et leçon, ainsi que l’affichage des exercices associés dans le parcours de leçon, sont documentés.
- Les squelettes de chargement mobile, les tableaux d’administration à cinq lignes visibles avec défilement, les métadonnées des cours, le menu latéral réductible, l’aperçu d’une leçon, le téléchargement hors ligne des chapitres et l’historique des annonces dans le back-office sont en place. L’historique conserve les nouvelles diffusions, sans reprise de celles antérieures.

## Vérifications à faire lors d’une mise en production

- Contrôler que les migrations Prisma sont présentes et appliquées à la base ciblée.
- Configurer les secrets et services externes nécessaires (base, JWT, stockage objet, Firebase et fournisseur SMS de production).
- Garder le planificateur de rappel actif dans le déploiement API et vérifier son fuseau horaire.
- Synchroniser l’inventaire des endpoints et ce document après les changements d’API. Choisir et configurer un fournisseur SMS de production.
